import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getSql } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "লগইন প্রয়োজন।" }, { status: 401 });
  try {
    const body = await request.json();
    const questionSetId = String(body.questionSetId || "");
    const duration = Math.max(5, Math.min(180, Number(body.durationMinutes) || 30));
    const sql = getSql();
    const sets = await sql`SELECT id, title FROM question_sets WHERE id = ${questionSetId} AND user_id = ${user.id} LIMIT 1`;
    if (!sets.length) return NextResponse.json({ error: "প্রশ্নসেট পাওয়া যায়নি।" }, { status: 404 });
    const rows = await sql`INSERT INTO practice_sessions (user_id, question_set_id, ends_at)
      VALUES (${user.id}, ${questionSetId}, NOW() + (${duration} || ' minutes')::interval)
      RETURNING id, ends_at`;
    return NextResponse.json({ session: rows[0] }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("DATABASE_NOT_CONFIGURED")) return NextResponse.json({ error: "Database এখনো সংযুক্ত করা হয়নি।" }, { status: 503 });
    return NextResponse.json({ error: "পরীক্ষা শুরু করা যায়নি।" }, { status: 500 });
  }
}