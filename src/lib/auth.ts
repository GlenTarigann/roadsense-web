import crypto from "crypto";
import { cookies } from "next/headers";
import type { SessionUser, UserRole } from "./types";

export const SESSION_COOKIE_NAME = "roadsense_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 hari

// shortcut: fallback secret deterministik untuk dev/demo lokal; wajib set AUTH_SECRET di Vercel production.
function getAuthSecret(): string {
  return process.env.AUTH_SECRET || "roadsense-ai-dev-secret-2026-telu-maranatha";
}

export interface DemoAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    id: "demo-citizen-1",
    name: "Warga Demo (Bandung)",
    email: "warga@roadsense.id",
    password: "warga123",
    role: "citizen",
  },
  {
    id: "demo-pu-1",
    name: "Petugas Dinas PU Demo",
    email: "pu@roadsense.id",
    password: "pu123",
    role: "pu_officer",
  },
];

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, "hex");
  const derived = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuf, derived);
}

interface SessionPayload extends SessionUser {
  exp: number;
}

function signPayload(encoded: string): string {
  return crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");
}

export function createSessionToken(user: SessionUser): string {
  const payload: SessionPayload = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    exp: Date.now() + SESSION_TTL_SECONDS * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = signPayload(encoded);
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionUser | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = signPayload(encoded);
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as SessionPayload;
    if (
      !parsed ||
      typeof parsed.id !== "string" ||
      typeof parsed.email !== "string" ||
      typeof parsed.name !== "string" ||
      (parsed.role !== "citizen" && parsed.role !== "pu_officer") ||
      typeof parsed.exp !== "number" ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }
    return {
      id: parsed.id,
      name: parsed.name,
      email: parsed.email,
      role: parsed.role,
    };
  } catch {
    return null;
  }
}

export async function getServerSession(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function getSessionCookieOptions(maxAge = SESSION_TTL_SECONDS) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}
