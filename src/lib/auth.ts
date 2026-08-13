import { createHash, randomBytes, randomInt } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

const SESSION_COOKIE = "anuspends_session";
const OTP_TTL_MS = 5 * 60 * 1000;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_ATTEMPTS = 5;

function hash(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export function generateOtp() {
  return randomInt(100000, 1000000).toString();
}

export async function createOtpChallenge(mobile: string, purpose: "LOGIN" | "SIGNUP", name?: string) {
  const code = generateOtp();
  await prisma.otpChallenge.create({ data: { mobile, name, purpose, codeHash: hash(code), expiresAt: new Date(Date.now() + OTP_TTL_MS) } });
  console.info(`[AnuSpends] ${purpose} OTP for ${mobile}: ${code}`);
  return code;
}

export async function verifyOtp(mobile: string, purpose: "LOGIN" | "SIGNUP", code: string) {
  const challenge = await prisma.otpChallenge.findFirst({ where: { mobile, purpose, consumedAt: null, expiresAt: { gt: new Date() } }, orderBy: { createdAt: "desc" } });
  if (!challenge || challenge.attempts >= MAX_ATTEMPTS) return null;
  await prisma.otpChallenge.update({ where: { id: challenge.id }, data: { attempts: { increment: 1 } } });
  if (hash(code) !== challenge.codeHash) return null;
  await prisma.otpChallenge.update({ where: { id: challenge.id }, data: { consumedAt: new Date() } });
  return challenge;
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("hex");
  await prisma.session.create({ data: { userId, tokenHash: hash(token), expiresAt: new Date(Date.now() + SESSION_TTL_MS) } });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_TTL_MS / 1000 });
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await prisma.session.findFirst({ where: { tokenHash: hash(token), expiresAt: { gt: new Date() } }, include: { user: true } });
  return session?.user ?? null;
}

export async function clearSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) await prisma.session.deleteMany({ where: { tokenHash: hash(token) } });
  cookieStore.delete(SESSION_COOKIE);
}
