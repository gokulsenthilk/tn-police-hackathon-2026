"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, SegmentedControl } from "@/components/ui";

type Theme = "light" | "dark";

function readTheme(): Theme {
  if (typeof document === "undefined") return "dark";
  const attr = document.documentElement.getAttribute("data-theme");
  return attr === "light" ? "light" : "dark";
}

export function applyTheme(theme: Theme) {
  document.documentElement.setAttribute("data-theme", theme);
  document.documentElement.style.colorScheme = theme;
  try {
    localStorage.setItem("kaval-theme", theme);
  } catch {
    /* ignore quota / private mode */
  }
}

export default function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    setTheme(readTheme());
  }, []);

  const set = (next: Theme) => {
    setTheme(next);
    applyTheme(next);
  };

  if (compact) {
    return (
      <Button
        variant="icon"
        size="sm"
        onClick={() => set(theme === "dark" ? "light" : "dark")}
        title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      >
        {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </Button>
    );
  }

  return (
    <SegmentedControl
      ariaLabel="Color theme"
      size="sm"
      value={theme}
      onChange={set}
      options={[
        {
          value: "light",
          label: (
            <span className="inline-flex items-center gap-1">
              <Sun className="h-3.5 w-3.5" /> Light
            </span>
          ),
        },
        {
          value: "dark",
          label: (
            <span className="inline-flex items-center gap-1">
              <Moon className="h-3.5 w-3.5" /> Dark
            </span>
          ),
        },
      ]}
    />
  );
}

export const THEME_BOOT_SCRIPT = `(function(){try{var k='kaval-theme';var t=localStorage.getItem(k);if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';}document.documentElement.setAttribute('data-theme',t);document.documentElement.style.colorScheme=t;}catch(e){document.documentElement.setAttribute('data-theme','dark');}})();`;
