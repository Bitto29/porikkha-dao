import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getSql } from "@/lib/db";
import { DashboardClient } from "./dashboard-client";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  let questionSets: Array<Record<string, unknown>> = [];
  let databaseReady = true;
  try {
    const sql = getSql();
    questionSets = await sql`SELECT id, title, subject, questions, answer_key_source, created_at FROM question_sets WHERE user_id = ${user.id} ORDER BY created_at DESC LIMIT 100`;
  } catch {
    databaseReady = false;
  }

  return <DashboardClient user={user} initialSets={questionSets} databaseReady={databaseReady}/>;
}