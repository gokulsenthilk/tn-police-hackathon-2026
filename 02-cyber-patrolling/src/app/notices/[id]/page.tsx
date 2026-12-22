"use client";
import { useParams } from "next/navigation";
import NoticeDetailClient from "@/components/NoticeDetailClient";

export default function NoticePage() {
  const params = useParams<{ id: string }>();
  return <NoticeDetailClient id={params.id} />;
}
