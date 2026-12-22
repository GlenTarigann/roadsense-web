import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  createSessionToken,
  getSessionCookieOptions,
  hashPassword,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import { ensureUsersTable, getTiDbPool, isTiDbConfigured } from "@/lib/db";
import type { SessionUser } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body.name || "").trim().slice(0, 120);
    const email = String(body.email || "").trim().toLowerCase().slice(0, 160);
    const password = String(body.password || "");

    if (name.length < 2) {
      return NextResponse.json(
        { error: "Nama lengkap minimal 2 karakter." },
        { status: 400 }
      );
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Format email tidak valid." },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "Kata sandi minimal 6 karakter." },
        { status: 400 }
      );
    }

    const user: SessionUser = {
      id: `usr-${crypto.randomUUID()}`,
      name,
      email,
      role: "citizen", // Pendaftaran publik selalu sebagai Masyarakat
    };

    if (isTiDbConfigured()) {
      await ensureUsersTable();
      const db = getTiDbPool();
      const passwordHash = hashPassword(password);
      try {
        await db.execute(
          `INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, 'citizen')`,
          [user.id, user.name, user.email, passwordHash]
        );
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code;
        if (code === "ER_DUP_ENTRY") {
          return NextResponse.json(
            { error: "Email ini sudah terdaftar. Silakan masuk dengan akun Anda." },
            { status: 409 }
          );
        }
        throw err;
      }
    }

    const token = createSessionToken(user);
    const res = NextResponse.json({ user }, { status: 201 });
    res.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    return res;
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "Gagal mendaftarkan akun. Coba beberapa saat lagi." },
      { status: 500 }
    );
  }
}
