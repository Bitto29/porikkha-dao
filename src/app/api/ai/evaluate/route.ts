import { NextRequest, NextResponse } from "next/server";
import { get } from "@vercel/blob";
import { getSessionUser } from "@/lib/auth";
import { getSql } from "@/lib/db";
import { askGemini, parseJsonResponse } from "@/lib/gemini";

export const runtime = "nodejs";
export const maxDuration = 60;

type Question = { id: string; text: string; marks: number; expectedAnswer?: string; markingPoints?: string[]; section?: string };
type ScoredAnswer = { questionId: string; earnedMarks: number; maxMarks: number; status: string; feedback: string; extractedAnswer: string; confidence: number; manualReview: boolean };

async function getAnswerImage(pathname: string, userId: string) {
  if (!pathname.startsWith(userId + "/answers/")) throw new Error("INVALID_IMAGE_PATH");
  const blob = await get(pathname, { access: "private" });
  if (!blob || blob.statusCode !== 200 || !blob.stream) throw new Error("IMAGE_NOT_FOUND");
  const buffer = Buffer.from(await new Response(blob.stream).arrayBuffer());
  if (buffer.length > 5 * 1024 * 1024) throw new Error("IMAGE_TOO_LARGE");
  return {
    inline_data: { mime_type: blob.blob.contentType || "image/jpeg", data: buffer.toString("base64") }
  };
}

export async function POST(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "লগইন প্রয়োজন।" }, { status: 401 });

  try {
    const body = await request.json();
    const sessionId = String(body.sessionId || "");
    const answers = body.answers && typeof body.answers === "object" ? body.answers : {};
    const imagePaths = Array.isArray(body.imagePaths) ? body.imagePaths.slice(0, 8).map(String) : [];
    if (!imagePaths.length && !Object.values(answers).some(value => String(value).trim())) {
      return NextResponse.json({ error: "লিখিত উত্তর অথবা উত্তরপত্রের ছবি যোগ করো।" }, { status: 400 });
    }

    const sql = getSql();
    const rows = await sql`
      SELECT ps.id, ps.ends_at, ps.status, qs.title, qs.subject, qs.questions, qs.answer_key
      FROM practice_sessions ps JOIN question_sets qs ON qs.id = ps.question_set_id
      WHERE ps.id = ${sessionId} AND ps.user_id = ${user.id}
      LIMIT 1
    `;
    if (!rows.length) return NextResponse.json({ error: "পরীক্ষাটি পাওয়া যায়নি।" }, { status: 404 });
    const session = rows[0] as Record<string, unknown>;
    if (session.status !== "active") return NextResponse.json({ error: "এই পরীক্ষা ইতিমধ্যে জমা দেওয়া হয়েছে।" }, { status: 409 });
    const deadline = new Date(String(session.ends_at)).getTime();
    if (Date.now() > deadline + 2 * 60 * 1000) return NextResponse.json({ error: "পরীক্ষার সময়সীমা শেষ হয়েছে।" }, { status: 403 });

    const questions = Array.isArray(session.questions) ? session.questions as Question[] : [];
    const maxMarks = questions.reduce((sum, q) => sum + Math.max(0, Number(q.marks) || 0), 0);
    const parts: Array<{ text: string } | { inline_data: { mime_type: string; data: string } }> = [];
    parts.push({
      text: [
        "Evaluate this student's HSC answer sheet.",
        "Question set: " + String(session.title),
        "Subject: " + String(session.subject),
        "Questions and AI-generated model answers: " + JSON.stringify(questions),
        "Student typed answers by question ID: " + JSON.stringify(answers),
        "Use Bengali when giving feedback. Accept conceptually correct alternative wording.",
        "Award partial marks only for demonstrated correct ideas. Do not invent text from unreadable handwriting.",
        "For unclear or mismatched answers set manualReview=true and lower confidence.",
        "Return JSON with totalMarks, maxMarks, overallFeedback, answers array.",
        "Each answers item must contain questionId, earnedMarks, maxMarks, status, feedback, extractedAnswer, confidence (0 to 1), manualReview."
      ].join("\n")
    });
    for (const path of imagePaths) parts.push(await getAnswerImage(path, user.id));

    const system = "You are a careful HSC examiner in Bangladesh. Mark the student's written responses against the provided questions and model answers. Model answers are AI-generated guidance, not official board marking schemes. Be fair, award partial credit based on accurate concepts, and flag uncertainty rather than guessing. Output valid JSON only.";

    const raw = await askGemini(parts, system);
    const parsed = parseJsonResponse<{ totalMarks?: number; maxMarks?: number; overallFeedback?: string; answers?: ScoredAnswer[] }>(raw);
    if (!Array.isArray(parsed.answers)) throw new Error("INVALID_EVALUATION");

    const normalized: ScoredAnswer[] = parsed.answers.slice(0, questions.length).map((item, index) => {
      const question = questions.find(q => q.id === item.questionId) || questions[index];
      const cap = Math.max(0, Number(question && question.marks) || Number(item.maxMarks) || 0);
      const score = Math.max(0, Math.min(cap, Number(item.earnedMarks) || 0));
      const confidence = Math.max(0, Math.min(1, Number(item.confidence) || 0));
      return {
        questionId: String(item.questionId || (question ? question.id : index + 1)),
        earnedMarks: Number(score.toFixed(2)),
        maxMarks: cap,
        status: String(item.status || "review").slice(0, 40),
        feedback: String(item.feedback || "উত্তরটি ম্যানুয়ালি যাচাই করা ভালো।").slice(0, 2000),
        extractedAnswer: String(item.extractedAnswer || "").slice(0, 5000),
        confidence,
        manualReview: Boolean(item.manualReview) || confidence < 0.65
      };
    });
    const total = Number(normalized.reduce((sum, item) => sum + item.earnedMarks, 0).toFixed(2));
    const max = maxMarks || normalized.reduce((sum, item) => sum + item.maxMarks, 0);
    const evaluation = {
      totalMarks: total,
      maxMarks: max,
      overallFeedback: String(parsed.overallFeedback || "উত্তর মূল্যায়ন সম্পন্ন হয়েছে।").slice(0, 3000),
      answers: normalized
    };
    const submissionStatus = normalized.some(item => item.manualReview) ? "needs_review" : "evaluated";

    await sql`INSERT INTO submissions (user_id, practice_session_id, answers, answer_image_paths, evaluation, total_marks, max_marks, status, evaluated_at)
      VALUES (${user.id}, ${sessionId}, ${JSON.stringify(answers)}::jsonb, ${JSON.stringify(imagePaths)}::jsonb, ${JSON.stringify(evaluation)}::jsonb, ${total}, ${max}, ${submissionStatus}, NOW())
      ON CONFLICT (practice_session_id) DO UPDATE SET evaluation = EXCLUDED.evaluation, total_marks = EXCLUDED.total_marks, max_marks = EXCLUDED.max_marks, status = EXCLUDED.status, evaluated_at = NOW()`;
    await sql`UPDATE practice_sessions SET status = 'evaluated' WHERE id = ${sessionId} AND user_id = ${user.id}`;
    return NextResponse.json({ evaluation, status: submissionStatus });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("DATABASE_NOT_CONFIGURED")) return NextResponse.json({ error: "Database এখনো সংযুক্ত করা হয়নি।" }, { status: 503 });
    if (message.includes("GEMINI_NOT_CONFIGURED")) return NextResponse.json({ error: "Gemini API Key এখনো যুক্ত করা হয়নি।" }, { status: 503 });
    if (message.includes("INVALID_IMAGE_PATH")) return NextResponse.json({ error: "উত্তরপত্রের ছবির অনুমতি নেই।" }, { status: 403 });
    if (message.includes("IMAGE_NOT_FOUND")) return NextResponse.json({ error: "আপলোড করা উত্তরপত্র পাওয়া যায়নি।" }, { status: 404 });
    return NextResponse.json({ error: message.startsWith("GEMINI_ERROR:") ? message.replace("GEMINI_ERROR: ", "") : "AI মূল্যায়ন সম্পন্ন হয়নি। আবার চেষ্টা করো।" }, { status: 500 });
  }
}