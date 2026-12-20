"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useApp } from "./AppProviders";
import { clearSession, getSession } from "@/lib/auth";
import type { AuthSession } from "@/lib/types";

const NAV_ITEMS = [
  { href: "/", label: "Overview" },
  { href: "/loop", label: "Rescue Loop" },
  { href: "/map", label: "Dispatch Ledger" },
  { href: "/donate", label: "Donate" },
  { href: "/workspaces", label: "Workspaces" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isDark, toggleTheme, showToast } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [session, setSessionState] = useState<AuthSession | null>(null);

  useEffect(() => {
    setSessionState(getSession());
  }, [pathname]);

  const handleSignOut = () => {
    clearSession();
    setSessionState(null);
    showToast("Signed out of Cognito session.");
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Floating Capsule Header */}
      <header className="sticky top-0 z-30 pt-4 px-3 sm:px-6">
        <div className="max-w-[1232px] mx-auto px-2.5 sm:px-4 py-2 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-[0_2px_6px_0_rgba(30,26,23,0.06)] flex items-center justify-between gap-2 sm:gap-4">
          <Link href="/" className="flex items-center gap-2 sm:gap-3 pl-1 sm:pl-2 min-w-0">
            <span className="w-8 h-8 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary inline-flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                pets
              </span>
            </span>
            <span className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface truncate">
              StrayShield
            </span>
          </Link>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-1 p-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container"
          >
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={
                    active
                      ? "px-3.5 py-1.5 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-high font-label text-label-lg text-light-on-surface dark:text-dark-on-surface shadow-[0_1px_2px_0_rgba(30,26,23,0.05)] whitespace-nowrap"
                      : "px-3.5 py-1.5 rounded-full font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors whitespace-nowrap"
                  }
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle light or dark theme"
              className="w-9 h-9 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant inline-flex items-center justify-center hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">
                {isDark ? "light_mode" : "dark_mode"}
              </span>
            </button>

            {session ? (
              <button
                type="button"
                onClick={handleSignOut}
                title={`Signed in as ${session.email} (${session.role}) — Click to sign out`}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high font-mono text-label-sm whitespace-nowrap transition-colors cursor-pointer"
              >
                <span className="w-2 h-2 rounded-full bg-success" />
                <span>{session.role}</span>
              </button>
            ) : (
              <Link
                href="/login"
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high font-label text-label-lg whitespace-nowrap transition-colors"
              >
                Sign In
              </Link>
            )}

            <Link
              href="/report"
              className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 h-9 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container dark:hover:bg-dark-primary-container shadow-[0_1px_2px_0_rgba(30,26,23,0.18)] active:translate-y-px cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                add_location_alt
              </span>
              <span className="font-label text-label-lg whitespace-nowrap">
                Report<span className="hidden sm:inline"> Stray</span>
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              className="md:hidden w-9 h-9 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant inline-flex items-center justify-center cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">menu</span>
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden max-w-[1232px] mx-auto mt-2 p-2 rounded-3xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-[0_4px_12px_0_rgba(30,26,23,0.1)] flex flex-wrap items-center gap-1.5">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={
                    active
                      ? "px-3.5 py-1.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
                      : "px-3.5 py-1.5 rounded-full font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  }
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="px-3.5 py-1.5 rounded-full font-label text-label-lg text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant"
            >
              {session ? `${session.role}` : "Sign In"}
            </Link>
          </div>
        )}
      </header>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-6 py-8 flex flex-col gap-10">
        {children}
      </main>

      <footer className="max-w-[1280px] w-full mx-auto px-6 py-6 flex flex-wrap items-center justify-between gap-4 border-t border-light-outline-variant dark:border-dark-outline-variant">
        <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          STRAYSHIELD · SCULPTED ORGANIC EDITION
        </span>
        <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          [T] Theme · [R] Report · [D] Donate
        </span>
      </footer>
    </div>
  );
}

