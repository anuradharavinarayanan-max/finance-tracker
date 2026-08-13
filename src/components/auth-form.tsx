"use client";

import { FormEvent, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export function AuthForm({ mode }: { mode: "LOGIN" | "SIGNUP" }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mobile, setMobile] = useState(searchParams.get("mobile") ?? "");
  const [name, setName] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"details" | "otp">("details");
  const [devOtp, setDevOtp] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function requestOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/auth/start", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mobile, name: mode === "SIGNUP" ? name : undefined, purpose: mode }) });
      const result = await response.json() as { error?: string; needsSignup?: boolean; otp?: string };
      if (result.needsSignup) { router.push(`/signup?mobile=${encodeURIComponent(mobile)}`); return; }
      if (!response.ok) throw new Error(result.error ?? "Unable to send OTP.");
      setDevOtp(result.otp ?? ""); setStep("otp");
    } catch (requestError) { setError(requestError instanceof Error ? requestError.message : "Unable to send OTP."); }
    finally { setLoading(false); }
  }

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/auth/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mobile, otp, purpose: mode }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Unable to verify OTP.");
      router.replace("/"); router.refresh();
    } catch (verifyError) { setError(verifyError instanceof Error ? verifyError.message : "Unable to verify OTP."); }
    finally { setLoading(false); }
  }

  return <main className="auth-shell"><section className="auth-card"><div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 42 }}><div style={{ background: "#d8ebda", color: "#183b2d", width: 36, height: 36, borderRadius: 11, display: "grid", placeItems: "center", fontWeight: 800 }}>A</div><strong style={{ fontSize: 18, letterSpacing: "-.05em" }}>AnuSpends</strong></div><p className="mono" style={{ color: "var(--green)", fontSize: 10, letterSpacing: ".12em", margin: "0 0 14px" }}>{mode === "SIGNUP" ? "NEW WORKSPACE" : "WELCOME BACK"}</p><h1 className="display" style={{ fontSize: "clamp(2rem, 8vw, 3rem)", margin: 0 }}>{step === "details" ? (mode === "SIGNUP" ? "Start tracking." : "Welcome back.") : "Check your phone."}</h1><p style={{ color: "var(--muted)", fontSize: 13, lineHeight: 1.6, margin: "16px 0 28px" }}>{step === "details" ? (mode === "SIGNUP" ? "Create your personal finance space with your mobile number." : "Enter your mobile number to receive a one-time passcode.") : <>We sent a six-digit code to <strong>{mobile}</strong>.</>}</p>{error && <p role="alert" style={{ color: "var(--red)", background: "#fff0ed", border: "1px solid #f2c9c1", borderRadius: 8, padding: "10px 12px", fontSize: 12 }}>{error}</p>}{step === "details" ? <form onSubmit={requestOtp}>{mode === "SIGNUP" && <label style={{ display: "block", fontSize: 12, color: "var(--muted)", marginBottom: 16 }}>Your name<input className="auth-input" required value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Anu Sharma" /></label>}<label style={{ display: "block", fontSize: 12, color: "var(--muted)" }}>Mobile number<input className="auth-input" required value={mobile} onChange={(event) => setMobile(event.target.value)} placeholder="+91 98765 43210" inputMode="tel" /></label><button disabled={loading} style={{ width: "100%", border: 0, borderRadius: 8, background: "var(--green)", color: "white", padding: 13, marginTop: 24, fontWeight: 800 }}>{loading ? "Sending…" : "Send OTP"}</button></form> : <form onSubmit={verify}><label style={{ display: "block", fontSize: 12, color: "var(--muted)" }}>One-time passcode<input className="auth-input" required value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="••••••" inputMode="numeric" autoComplete="one-time-code" /></label>{devOtp && <p style={{ background: "#fff5e8", color: "#8b5a2e", borderRadius: 8, padding: "10px 12px", fontSize: 12, margin: "14px 0 0" }}>Development OTP: <strong>{devOtp}</strong></p>}<button disabled={loading} style={{ width: "100%", border: 0, borderRadius: 8, background: "var(--green)", color: "white", padding: 13, marginTop: 24, fontWeight: 800 }}>{loading ? "Verifying…" : "Verify and continue"}</button><button type="button" onClick={() => setStep("details")} style={{ width: "100%", border: 0, background: "transparent", color: "var(--muted)", padding: 12, marginTop: 8, fontSize: 12 }}>Use a different number</button></form>}<p style={{ textAlign: "center", color: "var(--muted)", fontSize: 12, margin: "28px 0 0" }}>{mode === "SIGNUP" ? <>Already have an account? <a href="/login" style={{ color: "var(--green)", fontWeight: 800 }}>Log in</a></> : <>New to AnuSpends? <a href="/signup" style={{ color: "var(--green)", fontWeight: 800 }}>Sign up</a></>}</p></section></main>;
}
