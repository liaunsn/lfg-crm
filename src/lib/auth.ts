import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const SESSION_COOKIE = "lfg_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12;

export type AdminSession = {
  email: string;
  expiresAt: number;
};

export function verifyAdminCredentials(email: string, password: string) {
  return email === getAdminEmail() && password === getAdminPassword();
}

export async function createAdminSession(email: string) {
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const token = signSession({ email, expiresAt });
  const cookieStore = await cookies();

  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_TTL_SECONDS,
    path: "/"
  });
}

export async function clearAdminSession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function getCurrentAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  return verifySession(token);
}

export async function requireAdmin() {
  const session = await getCurrentAdmin();

  if (!session) {
    redirect("/login");
  }

  return session;
}

export function verifySession(token?: string | null) {
  if (!token) {
    return null;
  }

  const parts = token.split(".");
  if (parts.length !== 3) {
    return null;
  }

  const [encodedEmail, expiresAtRaw, signature] = parts;
  const email = decodeBase64Url(encodedEmail);
  const expiresAt = Number(expiresAtRaw);

  if (!email || !expiresAt || expiresAt < Math.floor(Date.now() / 1000)) {
    return null;
  }

  const expected = signPayload(email, expiresAt);
  if (!safeEqual(signature, expected)) {
    return null;
  }

  return { email, expiresAt };
}

export function getSessionFromCookieHeader(cookieHeader: string | null) {
  const token = cookieHeader
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`))
    ?.split("=")[1];

  return verifySession(token);
}

function signSession(session: AdminSession) {
  const encodedEmail = encodeBase64Url(session.email);
  return `${encodedEmail}.${session.expiresAt}.${signPayload(session.email, session.expiresAt)}`;
}

function signPayload(email: string, expiresAt: number) {
  return crypto
    .createHmac("sha256", getAuthSecret())
    .update(`${email}.${expiresAt}`)
    .digest("hex");
}

function safeEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);

  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(leftBuffer, rightBuffer);
}

function getAdminEmail() {
  return process.env.ADMIN_EMAIL || "admin@lfg.local";
}

function getAdminPassword() {
  return process.env.ADMIN_PASSWORD || "admin123";
}

function getAuthSecret() {
  return process.env.AUTH_SECRET || "local-dev-secret-change-before-production";
}

function encodeBase64Url(value: string) {
  return Buffer.from(value, "utf8").toString("base64url");
}

function decodeBase64Url(value: string) {
  try {
    return Buffer.from(value, "base64url").toString("utf8");
  } catch {
    return null;
  }
}
