"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, KeyRound, Zap } from "lucide-react";
import Navbar from "./Navbar";
import Footer from "./Footer";
import { useAuth } from "../context/AuthContext";

export default function ResetPasswordForm({ email, token }) {
  const { API_URL } = useAuth();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [complete, setComplete] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, token, new_password: password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.detail || "This reset link is invalid or expired.");
      }
      setComplete(true);
    } catch (requestError) {
      setError(requestError.message || "Could not connect to the GridAI server.");
    } finally {
      setLoading(false);
    }
  };

  const validLink = Boolean(email && token);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-secondary)] text-[var(--text-primary)] transition-colors duration-200">
      <Navbar />
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <div className="card w-full max-w-md space-y-6 bg-[var(--bg-primary)] p-8">
          <div className="space-y-2 text-center">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <Zap className="h-5 w-5 fill-current" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">Choose a New Password</h1>
            <p className="text-xs text-[var(--text-secondary)]">
              {validLink ? `Resetting password for ${email}` : "This password reset link is incomplete."}
            </p>
          </div>

          {complete ? (
            <div className="space-y-4 py-5 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
              <p className="text-sm font-semibold">Your password has been updated.</p>
              <Link href="/login" className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700">
                Return to Sign In
              </Link>
            </div>
          ) : validLink ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && <p className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300" role="alert">{error}</p>}
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[var(--text-secondary)]">New password</span>
                <span className="relative block">
                  <KeyRound className="absolute left-3 top-3 h-4 w-4 text-[var(--text-muted)]" />
                  <input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    minLength={6}
                    autoComplete="new-password"
                    required
                    className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] py-2.5 pl-9 pr-3.5 text-xs focus:border-blue-600 focus:outline-none"
                  />
                </span>
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[var(--text-secondary)]">Confirm new password</span>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  minLength={6}
                  autoComplete="new-password"
                  required
                  className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] px-3.5 py-2.5 text-xs focus:border-blue-600 focus:outline-none"
                />
              </label>
              <button type="submit" disabled={loading} className="w-full rounded-lg bg-blue-600 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50">
                {loading ? "Updating password…" : "Update Password"}
              </button>
            </form>
          ) : (
            <p className="rounded-lg border border-amber-400/40 bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/30 dark:text-amber-200" role="alert">
              Request another reset link from the forgot-password page.
            </p>
          )}

          <div className="border-t border-[var(--border-color)] pt-4 text-center">
            <Link href="/forgot-password" className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-blue-600">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to password recovery
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
