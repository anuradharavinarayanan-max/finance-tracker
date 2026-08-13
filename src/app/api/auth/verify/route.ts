import { NextResponse } from "next/server";
import { createSession, verifyOtp } from "@/lib/auth";
import { mobileSchema, normalizeMobile, otpSchema } from "@/lib/validation";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const verifySchema = z.object({ mobile: mobileSchema, otp: otpSchema, purpose: z.enum(["LOGIN", "SIGNUP"]) });

export async function POST(request: Request) {
  const parsed = verifySchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Enter the 6-digit OTP." }, { status: 400 });
  const mobile = normalizeMobile(parsed.data.mobile);
  const challenge = await verifyOtp(mobile, parsed.data.purpose, parsed.data.otp);
  if (!challenge) return NextResponse.json({ error: "Invalid or expired OTP." }, { status: 401 });
  let user = await prisma.user.findUnique({ where: { mobile } });
  if (parsed.data.purpose === "SIGNUP") {
    if (user) return NextResponse.json({ error: "This mobile number is already registered." }, { status: 409 });
    user = await prisma.user.create({ data: { mobile, name: challenge.name ?? "User" } });
  }
  if (!user) return NextResponse.json({ error: "Account not found. Please sign up first." }, { status: 404 });
  await createSession(user.id);
  return NextResponse.json({ user: { id: user.id, name: user.name, mobile: user.mobile } });
}
