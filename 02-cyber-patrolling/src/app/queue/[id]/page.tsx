"use client";
import { useParams } from "next/navigation";
import RecordDetailClient from "@/components/RecordDetailClient";

export default function RecordPage() {
  const params = useParams<{ id: string }>();
  return <RecordDetailClient id={params.id} />;
}
