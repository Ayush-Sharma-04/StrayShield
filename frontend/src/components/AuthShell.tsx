"use client";

import React from "react";
import Link from "next/link";
import { useApp } from "./AppProviders";

export function AuthShell({ children }: { children: React.ReactNode }) {
  const { isDark, toggleTheme } = useApp();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="pt-5 px-4 sm:px-6">
        <div className="max-w-[1232px] mx-auto flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary inline-flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                pets
              </span>
            </span>
            <span className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              StrayShield
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle light or dark theme"
              className="w-9 h-9 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant inline-flex items-center justify-center hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">
                {isDark ? "light_mode" : "dark_mode"}
              </span>
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant hover:text-light-on-surface dark:hover:text-dark-on-surface font-label text-label-lg whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                arrow_back
              </span>
              <span>Overview</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-10">
        {children}
      </main>
    </div>
  );
}

