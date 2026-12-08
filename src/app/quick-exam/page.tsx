import type { Metadata } from "next";
import { QuickExamClient } from "./quick-exam-client";

export const metadata: Metadata = {
  title: "রসায়ন সংজ্ঞা পরীক্ষা | Porikkha Dao",
  description: "সময় নির্ধারণ করে ৯টি রসায়নের সংজ্ঞাভিত্তিক প্রশ্নের পরীক্ষা দাও।"
};

export default async function QuickExamPage({
  searchParams
}: {
  searchParams: Promise<{ minutes?: string }>;
}) {
  const params = await searchParams;
  const requested = Number(params.minutes || 15);
  const initialMinutes = Number.isFinite(requested) ? Math.max(1, Math.min(180, requested)) : 15;
  return <QuickExamClient initialMinutes={initialMinutes} />;
}
