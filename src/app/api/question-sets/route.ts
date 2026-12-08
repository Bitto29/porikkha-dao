import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getSql } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "লগইন প্রয়োজন।" }, { status: 401 });
  try {
    const sql = getSql();
    const rows = await sql`SELECT id, title, subject, questions, answer_key_source, created_at FROM question_sets WHERE user_id = ${user.id} ORDER BY created_at DESC LIMIT 100`;
    return NextResponse.json({ questionSets: rows });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("DATABASE_NOT_CONFIGURED")) return NextResponse.json({ error: "Database এখনো সংযুক্ত করা হয়নি।" }, { status: 503 });
    return NextResponse.json({ error: "প্রশ্নব্যাংক লোড করা যায়নি। schema.sql চালানো হয়েছে কি না দেখো।" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "লগইন প্রয়োজন।" }, { status: 401 });
  try {
    const body = await request.json();
    const title = String(body.title || "নতুন প্রশ্নসেট").trim().slice(0, 120);
    const subject = String(body.subject || "অনির্ধারিত").trim().slice(0, 80);
    const questions = Array.isArray(body.questions) ? body.questions.slice(0, 80) : [];
    const imagePaths = Array.isArray(body.imagePaths) ? body.imagePaths.slice(0, 6).map(String) : [];
    if (!questions.length) return NextResponse.json({ error: "প্রশ্ন শনাক্ত করা হয়নি।" }, { status: 400 });
    if (imagePaths.some((path: string) => !path.startsWith(user.id + "/questions/"))) {
      return NextResponse.json({ error: "প্রশ্নের ছবির অনুমতি নেই।" }, { status: 403 });
    }
    const answerKey = questions.map((q: { id: string; expectedAnswer: string; markingPoints: string[]; marks: number }) => ({
      questionId: q.id,
      expectedAnswer: q.expectedAnswer,
      markingPoints: q.markingPoints,
      marks: q.marks
    }));
    const sql = getSql();
    const rows = await sql`INSERT INTO question_sets (user_id, title, subject, question_images, questions, answer_key, answer_key_source)
      VALUES (${user.id}, ${title}, ${subject}, ${JSON.stringify(imagePaths)}::jsonb, ${JSON.stringify(questions)}::jsonb, ${JSON.stringify(answerKey)}::jsonb, 'ai_generated')
      RETURNING id, title, subject, questions, answer_key_source, created_at`;
    return NextResponse.json({ questionSet: rows[0] }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("DATABASE_NOT_CONFIGURED")) return NextResponse.json({ error: "Database এখনো সংযুক্ত করা হয়নি।" }, { status: 503 });
    return NextResponse.json({ error: "প্রশ্নসেট সংরক্ষণ করা যায়নি। Database schema পরীক্ষা করো।" }, { status: 500 });
  }
}