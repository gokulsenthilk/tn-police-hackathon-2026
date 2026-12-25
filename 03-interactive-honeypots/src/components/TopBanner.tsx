"use client";

import { useEffect, useState } from "react";
import { Menu, ShieldCheck } from "lucide-react";

export function TopBanner({ onOpenNav }: { onOpenNav?: () => void }) {
  const [istTime, setIstTime] = useState<string>("");
  const [istTimeShort, setIstTimeShort] = useState<string>("");

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setIstTime(
        new Intl.DateTimeFormat("en-IN", {
          timeZone: "Asia/Kolkata",
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        }).format(now) + " IST"
      );
      setIstTimeShort(
        new Intl.DateTimeFormat("en-IN", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }).format(now) + " IST"
      );
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="demo-bar sticky top-0 z-40">
      <div className="flex min-w-0 items-center gap-2 font-medium">
        {onOpenNav && (
          <button
            type="button"
            className="icon-hit rounded-md p-1 text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] lg:hidden"
            onClick={onOpenNav}
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>
        )}
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[var(--ok)]" />
        <span className="font-semibold text-[var(--text-primary)]">DEMO</span>
        <span className="demo-bar-copy text-[var(--text-muted)]">·</span>
        <span className="demo-bar-copy min-w-0 truncate">
          Authorised test harness · AI output is decision support only
        </span>
      </div>
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--ok-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ok)]">
          <span className="live-dot" />
          <span className="hidden sm:inline">Simulated harness</span>
          <span className="sm:hidden">Simulated</span>
        </span>
        <span className="demo-bar-clock hidden font-mono-code text-[11px] text-[var(--text-muted)] sm:inline">
          {istTime || "Loading IST..."}
        </span>
        <span className="demo-bar-clock font-mono-code text-[11px] text-[var(--text-muted)] sm:hidden">
          {istTimeShort || "IST"}
        </span>
      </div>
    </div>
  );
}
