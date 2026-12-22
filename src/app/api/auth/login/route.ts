import { NextRequest, NextResponse } from "next/server";
import { RowDataPacket } from "mysql2";
import {
  createSessionToken,
  DEMO_ACCOUNTS,
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
  verifyPassword,
} from "@/lib/auth";
import { ensureUsersTable, getTiDbPool, isTiDbConfigured } from "@/lib/db";
import type { SessionUser, UserRole } from "@/lib/types";

export const dynamic = "force-dynamic";

interface DbUserRow extends RowDataPacket {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email dan kata sandi wajib diisi." },
        { status: 400 }
      );
    }

    let matchedUser: SessionUser | null = null;

    if (isTiDbConfigured()) {
      try {
        await ensureUsersTable();
        const db = getTiDbPool();
        const [rows] = await db.query<DbUserRow[]>(
          `SELECT id, name, email, password_hash, role FROM users WHERE email = ? LIMIT 1`,
          [email]
        );
        if (rows.length > 0 && verifyPassword(password, rows[0].password_hash)) {
          matchedUser = {
            id: rows[0].id,
            name: rows[0].name,
            email: rows[0].email,
            role: rows[0].role,
          };
        }
      } catch (err) {
        console.error("TiDB login lookup error, checking demo fallback:", err);
      }
    }

    // Fallback in-memory untuk 2 akun demo saat TiDB belum dikonfigurasi/offline
    if (!matchedUser && !isTiDbConfigured()) {
      const demo = DEMO_ACCOUNTS.find(
        (a) => a.email.toLowerCase() === email && a.password === password
      );
      if (demo) {
        matchedUser = {
          id: demo.id,
          name: demo.name,
          email: demo.email,
          role: demo.role,
        };
      }
    }

    if (!matchedUser) {
      return NextResponse.json(
        { error: "Email atau kata sandi salah. Periksa kembali lalu coba lagi." },
        { status: 401 }
      );
    }

    const token = createSessionToken(matchedUser);
    const res = NextResponse.json({ user: matchedUser }, { status: 200 });
    res.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    return res;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Gagal memproses login. Coba lagi." },
      { status: 500 }
    );
  }
}
