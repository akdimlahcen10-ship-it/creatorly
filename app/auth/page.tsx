
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";

export default function AuthPage() {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"email" | "verify">("email");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;

    const timer = window.setTimeout(
      () => setResendCooldown((value) => Math.max(0, value - 1)),
      1000
    );

    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  async function sendCode(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      setError("Please enter your email address.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.signInWithOtp({
        email: normalizedEmail,
        options: { shouldCreateUser: true },
      });

      if (error) throw error;

      setEmail(normalizedEmail);
      setOtp("");
      setStep("verify");
      setResendCooldown(60);
      setMessage("Verification code sent. Please check your inbox.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to send verification code."
      );
    } finally {
      setLoading(false);
    }
  }

  async function resendCode() {
    if (loading || resendCooldown > 0) return;

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim().toLowerCase(),
        options: { shouldCreateUser: true },
      });

      if (error) throw error;

      setOtp("");
      setResendCooldown(60);
      setMessage("A new verification code has been sent.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to resend verification code."
      );
    } finally {
      setLoading(false);
    }
  }

  async function verifyCode(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter a valid 6-digit code.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: otp,
        type: "email",
      });

      if (error) throw error;

      window.location.replace("/dashboard");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Invalid or expired verification code."
      );
      setLoading(false);
    }
  }

  async function signInWithGoogle() {
    setLoading(true);
    setError("");

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
        },
      });

      if (error) throw error;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Google sign-in failed."
      );
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#080812] text-white flex items-center justify-center px-5 py-12">
      <div className="w-full max-w-md">
        <a href="/" className="inline-block text-2xl font-black tracking-tight mb-10">
          CREATORLY<span className="text-fuchsia-500">.</span>
        </a>

        <div className="rounded-3xl border border-white/10 bg-[#11111f] p-7 sm:p-9 shadow-2xl">
          <div className="mb-8">
            <p className="text-sm text-fuchsia-400 font-semibold mb-3">
              YOUR CREATIVE WORKSPACE
            </p>

            <h1 className="text-3xl font-bold tracking-tight">
              {step === "email" ? "Welcome to Creatorly" : "Verify your email"}
            </h1>

            <p className="text-gray-400 mt-2 text-sm">
              {step === "email"
                ? "Sign in or create your account to continue."
                : `Enter the 6-digit code sent to ${email}`}
            </p>
          </div>

          {step === "email" ? (
            <>
              <form onSubmit={sendCode} className="space-y-5">
                <div>
                  <label className="block text-sm text-gray-300 mb-2">
                    Email address
                  </label>

                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl bg-[#090914] border border-white/10 px-4 py-3.5 text-white outline-none focus:border-fuchsia-500"
                  />
                </div>

                {error && (
                  <div role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-gradient-to-r from-fuchsia-600 to-blue-600 py-4 font-bold text-white transition hover:opacity-90 disabled:opacity-50"
                >
                  {loading ? "Sending..." : "Continue with Email"}
                </button>
              </form>

              <div className="flex items-center gap-4 my-7">
                <div className="h-px bg-white/10 flex-1" />
                <span className="text-xs text-gray-500">OR</span>
                <div className="h-px bg-white/10 flex-1" />
              </div>

              <button
                type="button"
                onClick={signInWithGoogle}
                disabled={loading}
                className="w-full rounded-xl border border-white/15 bg-white/[0.04] py-4 font-semibold text-white transition hover:bg-white/10 disabled:opacity-50 flex items-center justify-center gap-3"
              >
                <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.6 17.74 9.5 24 9.5Z"/>
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.72 7.18l7.27 5.64c4.24-3.91 6.69-9.67 6.69-17.29Z"/>
                  <path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.75-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.88.93 7.56 2.56 10.78l7.97-6.19Z"/>
                  <path fill="#34A853" d="M24 48c6.47 0 11.92-2.13 15.89-5.81l-7.27-5.64c-2.02 1.35-4.61 2.15-8.62 2.15-6.26 0-11.57-4.1-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"/>
                </svg>
                Continue with Google
              </button>

              {error && (
                <div role="alert" className="mt-4 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
                  {error}
                </div>
              )}
            </>
          ) : (
            <form onSubmit={verifyCode} className="space-y-5">
              <div>
                <label className="block text-sm text-gray-300 mb-2">
                  Verification Code
                </label>

                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  minLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="000000"
                  className="w-full rounded-xl bg-[#090914] border border-white/10 px-4 py-4 text-center text-2xl tracking-[0.5em] text-white outline-none focus:border-fuchsia-500"
                />
              </div>

              {message && (
                <div role="status" className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-300">
                  {message}
                </div>
              )}

              {error && (
                <div role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="w-full rounded-xl bg-gradient-to-r from-fuchsia-600 to-blue-600 py-4 font-bold text-white transition hover:opacity-90 disabled:opacity-50"
              >
                {loading ? "Verifying..." : "Verify & Continue"}
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  setStep("email");
                  setOtp("");
                  setError("");
                  setMessage("");
                }}
                className="w-full py-2 text-sm text-gray-400 hover:text-white disabled:opacity-50"
              >
                Change email address
              </button>

              <button
                type="button"
                disabled={loading || resendCooldown > 0}
                onClick={resendCode}
                className="w-full text-sm text-fuchsia-400 hover:text-fuchsia-300 disabled:opacity-50"
              >
                {loading
                  ? "Sending..."
                  : resendCooldown > 0
                    ? `Resend code in ${resendCooldown}s`
                    : "Resend verification code"}
              </button>
            </form>
          )}

          <p className="text-center text-xs text-gray-500 mt-7">
            By continuing, you agree to our Terms of Service and Privacy Policy.
          </p>
        </div>

        <p className="text-center text-sm text-gray-500 mt-7">
          © 2026 CREATORLY. All rights reserved.
        </p>
      </div>
    </main>
  );
}
