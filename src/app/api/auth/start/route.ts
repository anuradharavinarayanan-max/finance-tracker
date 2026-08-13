import { NextResponse } from "next/server";
import { z } from "zod";
import { createOtpChallenge } from "@/lib/auth";
import { mobileSchema, normalizeMobile } from "@/lib/validation";
import { prisma } from "@/lib/prisma";

const startSchema = z.object({ mobile: mobileSchema, name: z.string().trim().min(1).max(80).optional(), purpose: z.enum(["LOGIN", "SIGNUP"]) });

export async function POST(request: Request) {
  const parsed = startSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid mobile number and name." }, { status: 400 });
  const mobile = normalizeMobile(parsed.data.mobile);
  const existing = await prisma.user.findUnique({ where: { mobile } });
  if (parsed.data.purpose === "LOGIN" && !existing) return NextResponse.json({ needsSignup: true }, { status: 200 });
  if (parsed.data.purpose === "SIGNUP" && existing) return NextResponse.json({ error: "This mobile number is already registered. Please log in." }, { status: 409 });
  if (parsed.data.purpose === "SIGNUP" && !parsed.data.name) return NextResponse.json({ error: "Name is required to sign up." }, { status: 400 });
  const otp = await createOtpChallenge(mobile, parsed.data.purpose, parsed.data.name);
  return NextResponse.json({ otp: process.env.NODE_ENV === "production" ? undefined : otp, mobile });
}
