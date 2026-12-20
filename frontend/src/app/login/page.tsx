"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { useApp } from "@/components/AppProviders";
import { signInDemo } from "@/lib/auth";
import type { RoleGroup } from "@/lib/types";

const ROLES: { role: RoleGroup; label: string; dest: string }[] = [
  { role: "VOLUNTEER", label: "VOLUNTEER", dest: "/responder" },
  { role: "VET", label: "VET (LICENSED)", dest: "/responder" },
  { role: "SHELTER", label: "SHELTER", dest: "/shelter" },
  { role: "CITIZEN", label: "CITIZEN / DONOR", dest: "/donate" },
];

export default function LoginPage() {
  const { showToast } = useApp();
  const router = useRouter();
  const [email, setEmail] = useState("elena.vance@strayshield.org");
  const [password, setPassword] = useState("WinterRelief#2026");
  const [showPw, setShowPw] = useState(false);
  const [role, setRole] = useState<RoleGroup>("VOLUNTEER");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = ROLES.find((r) => r.role === role) || ROLES[0];
    signInDemo(email, role);
    showToast(`Cognito JWT issued · Group: ${role}`);
    router.push(target.dest);
  };

  return (
    <AuthShell>
      <div className="w-full max-w-[460px] p-6 sm:p-8 rounded-3xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-[0_2px_8px_0_rgba(30,26,23,0.06)] flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <span className="self-start px-3 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-label-sm text-light-primary dark:text-dark-primary">
            AMAZON COGNITO · JWT AUTH
          </span>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mt-1">
            Sign in to StrayShield
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
            Access your role workspace to claim rescue leases, triage vet emergencies, or manage shelter stock.
          </p>
        </div>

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
              className="w-full px-3.5 py-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary dark:focus:border-dark-primary focus:ring-0"
            />
          </label>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="login-password"
                className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
              >
                Password
              </label>
              <Link
                href="/reset-password"
                className="font-label text-label-lg text-light-primary dark:text-dark-primary hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                id="login-password"
                type={showPw ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-3.5 pr-11 py-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary dark:focus:border-dark-primary focus:ring-0"
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                aria-label="Show or hide password"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface inline-flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">
                  {showPw ? "visibility_off" : "visibility"}
                </span>
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              COGNITO RBAC GROUP
            </span>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Cognito role group">
              {ROLES.map((r) => {
                const selected = role === r.role;
                return (
                  <button
                    key={r.role}
                    type="button"
                    aria-checked={selected}
                    onClick={() => setRole(r.role)}
                    className={
                      selected
                        ? "px-3 py-2 rounded-xl bg-light-primary/10 dark:bg-dark-primary/15 border border-light-primary dark:border-dark-primary font-mono text-label-sm text-light-primary dark:text-dark-primary text-left cursor-pointer"
                        : "px-3 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-left cursor-pointer"
                    }
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            className="w-full mt-2 px-5 py-3 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container dark:hover:bg-dark-primary-container font-label text-label-lg shadow-[0_2px_4px_0_rgba(30,26,23,0.16)] active:translate-y-px cursor-pointer inline-flex items-center justify-center gap-2"
          >
            <span>Sign In with Cognito</span>
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        </form>

        <div className="pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-2">
          <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            New to StrayShield?
          </span>
          <Link
            href="/signup"
            className="font-label text-label-lg text-light-primary dark:text-dark-primary hover:underline"
          >
            Create an account →
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}

