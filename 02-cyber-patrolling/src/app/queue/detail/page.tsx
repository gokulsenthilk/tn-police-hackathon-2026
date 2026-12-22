"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import RecordDetailClient from "@/components/RecordDetailClient";

function RecordDetailInner() {
  const searchParams = useSearchParams();
  return <RecordDetailClient id={searchParams.get("id") ?? ""} />;
}

export default function RecordDetailPage() {
  return (
    <Suspense fallback={<div className="card p-10 text-center text-sm text-[var(--muted)]">Loading evidence record…</div>}>
      <RecordDetailInner />
    </Suspense>
  );
}
