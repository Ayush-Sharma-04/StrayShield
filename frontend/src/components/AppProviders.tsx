"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

interface AppContextValue {
  isDark: boolean;
  toggleTheme: () => void;
  showToast: (message: string) => void;
}

const AppContext = createContext<AppContextValue>({
  isDark: true,
  toggleTheme: () => {},
  showToast: () => {},
});

export function useApp() {
  return useContext(AppContext);
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [isDark, setIsDark] = useState(true);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const router = useRouter();

  useEffect(() => {
    const html = document.documentElement;
    let initialDark = true;
    try {
      const saved = localStorage.getItem("strayshield-theme");
      if (saved === "light") initialDark = false;
      else if (saved === "dark") initialDark = true;
    } catch {
      // default dark
    }
    setIsDark(initialDark);
    if (initialDark) html.classList.add("dark");
    else html.classList.remove("dark");
  }, []);

  const toggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      const html = document.documentElement;
      if (next) html.classList.add("dark");
      else html.classList.remove("dark");
      try {
        localStorage.setItem("strayshield-theme", next ? "dark" : "light");
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMsg(message);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setToastMsg(null);
    }, 2800);
  }, []);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === "t" || e.key === "T") {
        toggleTheme();
      } else if (e.key === "r" || e.key === "R") {
        router.push("/report");
      } else if (e.key === "d" || e.key === "D") {
        router.push("/donate");
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [toggleTheme, router]);

  return (
    <AppContext.Provider value={{ isDark, toggleTheme, showToast }}>
      {children}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-full bg-light-inverse-surface dark:bg-dark-inverse-surface text-light-inverse-on-surface dark:text-dark-inverse-on-surface border border-light-outline dark:border-dark-outline shadow-[0_2px_6px_0_rgba(30,26,23,0.2)]"
        >
          <span className="font-mono text-label-sm">{toastMsg}</span>
        </div>
      )}
    </AppContext.Provider>
  );
}

