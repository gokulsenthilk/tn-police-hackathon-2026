"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import NoticeDetailClient from "@/components/NoticeDetailClient";

function NoticeDetailInner() {
  const searchParams = useSearchParams();
  return <NoticeDetailClient id={searchParams.get("id") ?? ""} />;
}

export default function NoticeDetailPage() {
  return (
    <Suspense fallback={<div className="card p-10 text-center text-sm text-[var(--muted)]">Loading draft notice…</div>}>
      <NoticeDetailInner />
    </Suspense>
  );
}
