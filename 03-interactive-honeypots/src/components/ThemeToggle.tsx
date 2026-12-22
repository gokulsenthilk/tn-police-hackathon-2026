"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

type Theme = "light" | "dark";

function readTheme(): Theme {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
}

export function applyTheme(theme: Theme) {
  document.documentElement.setAttribute("data-theme", theme);
  document.documentElement.style.colorScheme = theme;
  try {
    localStorage.setItem("kaval-theme", theme);
  } catch {
    /* ignore */
  }
}

export default function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const [theme, setTheme] = useState<Theme>("dark");
  useEffect(() => { setTheme(readTheme()); }, []);
  const set = (next: Theme) => { setTheme(next); applyTheme(next); };

  if (compact) {
    return (
      <button
        type="button"
        className="inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 text-[var(--text-secondary)] transition hover:bg-[var(--surface-hover)]"
        onClick={() => set(theme === "dark" ? "light" : "dark")}
        title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      >
        {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>
    );
  }

  return (
    <div className="theme-toggle" role="group" aria-label="Color theme">
      <button type="button" aria-pressed={theme === "light"} onClick={() => set("light")}>
        <span className="inline-flex items-center gap-1"><Sun className="h-3.5 w-3.5" /> Light</span>
      </button>
      <button type="button" aria-pressed={theme === "dark"} onClick={() => set("dark")}>
        <span className="inline-flex items-center gap-1"><Moon className="h-3.5 w-3.5" /> Dark</span>
      </button>
    </div>
  );
}

export const THEME_BOOT_SCRIPT = `(function(){try{var k='kaval-theme';var t=localStorage.getItem(k);if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';}document.documentElement.setAttribute('data-theme',t);document.documentElement.style.colorScheme=t;}catch(e){document.documentElement.setAttribute('data-theme','dark');}})();`;
