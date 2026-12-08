import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getSql } from "@/lib/db";
import { ExamClient } from "./exam-client";

export const dynamic = "force-dynamic";

export default async function ExamPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const { id } = await params;
  try {
    const sql = getSql();
    const rows = await sql`
      SELECT ps.id, ps.ends_at, ps.status, qs.id AS question_set_id, qs.title, qs.subject, qs.questions
      FROM practice_sessions ps
      JOIN question_sets qs ON qs.id = ps.question_set_id
      WHERE ps.id = ${id} AND ps.user_id = ${user.id}
      LIMIT 1
    `;
    if (!rows.length) notFound();
    const row = rows[0] as Record<string, unknown>;
    const submissions = await sql`SELECT evaluation, total_marks, max_marks FROM submissions WHERE practice_session_id = ${id} AND user_id = ${user.id} LIMIT 1`;
    const existing = submissions[0] || null;
    return <ExamClient
      sessionId={String(row.id)}
      endsAt={new Date(String(row.ends_at)).toISOString()}
      status={String(row.status)}
      title={String(row.title)}
      subject={String(row.subject)}
      questions={Array.isArray(row.questions) ? row.questions : []}
      initialResult={existing}
    />;
  } catch {
    notFound();
  }
}