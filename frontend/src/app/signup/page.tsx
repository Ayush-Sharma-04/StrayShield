"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { useApp } from "@/components/AppProviders";
import { isValidVetLicenseId, signInDemo } from "@/lib/auth";
import type { RoleGroup } from "@/lib/types";

export default function SignUpPage() {
  const { showToast } = useApp();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<RoleGroup>("VOLUNTEER");
  const [vetLicenseId, setVetLicenseId] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (role === "VET" && !isValidVetLicenseId(vetLicenseId)) {
      setError("Pre-Sign-Up validation failed: Expected format like VET-CA-48291.");
      return;
    }
    signInDemo(email, role, role === "VET" ? vetLicenseId : undefined);
    showToast(`Account created · Cognito group ${role} assigned.`);
    router.push("/workspaces");
  };

  return (
    <AuthShell>
      <div className="w-full max-w-[480px] p-6 sm:p-8 rounded-3xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-[0_2px_8px_0_rgba(30,26,23,0.06)] flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <span className="self-start px-3 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-label-sm text-light-primary dark:text-dark-primary">
            PRE-SIGN-UP LAMBDA GUARD
          </span>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mt-1">
            Create StrayShield account
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Veterinary responders must supply a valid license ID verified during Cognito Pre-Sign-Up.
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
              placeholder="responder@strayshield.org"
              className="w-full px-3.5 py-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
              Password
            </span>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="w-full px-3.5 py-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
              Role Group
            </span>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as RoleGroup)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-label-sm"
            >
              <option value="CITIZEN">CITIZEN / DONOR</option>
              <option value="VOLUNTEER">VOLUNTEER</option>
              <option value="VET">VET (LICENSED)</option>
              <option value="SHELTER">SHELTER COORDINATOR</option>
            </select>
          </label>

          {role === "VET" && (
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                Veterinary License ID
              </span>
              <input
                type="text"
                required
                value={vetLicenseId}
                onChange={(e) => setVetLicenseId(e.target.value)}
                placeholder="VET-CA-48291"
                className="w-full px-3.5 py-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-label-sm"
              />
            </label>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-error/10 border border-error/30 font-mono text-label-sm text-error">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="w-full mt-2 px-5 py-3 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer"
          >
            Register Account →
          </button>
        </form>

        <div className="pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between">
          <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Already registered?
          </span>
          <Link
            href="/login"
            className="font-label text-label-lg text-light-primary dark:text-dark-primary hover:underline"
          >
            Sign in →
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}

