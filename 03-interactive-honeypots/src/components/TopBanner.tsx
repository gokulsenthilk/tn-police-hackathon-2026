"use client";

import { useEffect, useState } from "react";
import { Menu, ShieldCheck } from "lucide-react";

export function TopBanner({ onOpenNav }: { onOpenNav?: () => void }) {
  const [istTime, setIstTime] = useState<string>("");

  useEffect(() => {
    const update = () => {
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
        }).format(new Date()) + " IST"
      );
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="demo-bar sticky top-0 z-40">
      <div className="flex items-center gap-2 font-medium">
        {onOpenNav && (
          <button type="button" className="rounded-md p-1 text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] lg:hidden" onClick={onOpenNav} aria-label="Open navigation">
            <Menu className="h-4 w-4" />
          </button>
        )}
        <ShieldCheck className="h-3.5 w-3.5 text-[var(--ok)] shrink-0" />
        <span className="font-semibold text-[var(--text-primary)]">DEMO</span>
        <span className="text-[var(--text-muted)]">·</span>
        <span>Authorised test harness · AI output is decision support only</span>
      </div>
      <div className="flex items-center gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--ok-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ok)]">
          <span className="live-dot" />
          Simulated harness
        </span>
        <span className="font-mono-code text-[11px] text-[var(--text-muted)]">{istTime || "Loading IST..."}</span>
      </div>
    </div>
  );
}
