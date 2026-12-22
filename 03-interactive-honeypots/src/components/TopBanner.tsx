"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, Radio, Clock } from "lucide-react";

export function TopBanner() {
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
    <div className="sticky top-0 z-40 border-b border-amber-500/30 bg-[#080f1f]/95 backdrop-blur px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
      <div className="flex items-center gap-2 text-amber-200 font-medium">
        <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
        <span className="font-bold tracking-wide text-amber-300">DEMO</span>
        <span className="text-slate-400">·</span>
        <span>
          Authorised Test Harness &amp; Consenting Test Accounts · AI Output is Decision Support Only
        </span>
      </div>
      <div className="flex items-center gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
          <Radio className="w-3 h-3 animate-pulse" />
          Simulated Test Harness (Live Webhooks Ready)
        </span>
        <span className="inline-flex items-center gap-1.5 font-mono-code text-[11px] text-slate-300 bg-slate-900 border border-slate-700/80 rounded px-2 py-0.5">
          <Clock className="w-3 h-3 text-amber-400" />
          {istTime || "Loading IST..."}
        </span>
      </div>
    </div>
  );
}
