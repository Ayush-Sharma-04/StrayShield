"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AuthShell } from "@/components/AuthShell";
import { useApp } from "@/components/AppProviders";

export default function ResetPasswordPage() {
  const { showToast } = useApp();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSent(true);
    showToast(`Cognito recovery code dispatched to ${email}.`);
  };

  return (
    <AuthShell>
      <div className="w-full max-w-[460px] p-6 sm:p-8 rounded-3xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-[0_2px_8px_0_rgba(30,26,23,0.06)] flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <span className="self-start px-3 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-label-sm text-light-primary dark:text-dark-primary">
            COGNITO RECOVERY
          </span>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mt-1">
            Reset your password
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Enter your StrayShield email address to receive a verification code.
          </p>
        </div>

        {sent ? (
          <div className="p-4 rounded-2xl bg-success/10 border border-success/30 font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
            Recovery instructions sent to <span className="font-mono">{email}</span>.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                Email address
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@strayshield.org"
                className="w-full px-3.5 py-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
              />
            </label>

            <button
              type="submit"
              className="w-full px-5 py-3 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer"
            >
              Send Recovery Code →
            </button>
          </form>
        )}

        <div className="pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between">
          <Link
            href="/login"
            className="font-label text-label-lg text-light-primary dark:text-dark-primary hover:underline"
          >
            ← Back to Sign In
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}

