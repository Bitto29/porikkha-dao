import { NextRequest, NextResponse } from "next/server";
import { get } from "@vercel/blob";
import { getSessionUser } from "@/lib/auth";
import { askGemini, parseJsonResponse } from "@/lib/gemini";

export const runtime = "nodejs";
export const maxDuration = 60;

type ParsedQuestion = {
  id: string;
  number: string;
  section: string;
  text: string;
  marks: number;
  expectedAnswer: string;
  markingPoints: string[];
};

async function blobPart(pathname: string, userId: string) {
  if (!pathname.startsWith(userId + "/questions/")) throw new Error("INVALID_FILE_PATH");
  const blob = await get(pathname, { access: "private" });
  if (!blob || blob.statusCode !== 200 || !blob.stream) throw new Error("FILE_NOT_FOUND");
  const buffer = Buffer.from(await new Response(blob.stream).arrayBuffer());
  if (buffer.length > 5 * 1024 * 1024) throw new Error("FILE_TOO_LARGE");
  return {
    inline_data: {
      mime_type: blob.blob.contentType || "image/jpeg",
      data: buffer.toString("base64")
    }
  };
}

export async function POST(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "লগইন প্রয়োজন।" }, { status: 401 });

  try {
    const body = await request.json();
    const paths = Array.isArray(body.imagePaths) ? body.imagePaths.slice(0, 6).map(String) : [];
    const note = String(body.note || "").slice(0, 5000);
    if (!paths.length && !note.trim()) return NextResponse.json({ error: "প্রশ্নের ছবি অথবা প্রশ্নের লেখা দাও।" }, { status: 400 });

    const parts: Array<{ text: string } | { inline_data: { mime_type: string; data: string } }> = [];
    parts.push({ text: "Read the attached HSC question paper images. " + note });
    for (const path of paths) parts.push(await blobPart(path, user.id));

    const system = [
      "You are an accurate HSC examination question-paper reader for Bangladesh.",
      "Read Bengali and English printed or handwritten question text carefully.",
      "Return JSON only with keys: title, subject, questions.",
      "questions must be an array of objects: id, number, section, text, marks, expectedAnswer, markingPoints.",
      "For creative questions, create separate entries for ক, খ, গ, ঘ. Preserve their section labels and separate marks.",
      "If marks are not visible, make a conservative estimate and set marks to 0 when truly unknown.",
      "Create a model answer and a short list of marking points for each question. Mark these answers as AI-generated in your output context.",
      "Do not invent unreadable text. Use [অস্পষ্ট] where a question cannot be read.",
      "Use Bengali for Bengali questions and answers. Keep equations and scientific terms accurate.",
      "Never claim that AI-generated answer keys are official or verified."
    ].join(" ");

    const raw = await askGemini(parts, system);
    const parsed = parseJsonResponse<{ title?: string; subject?: string; questions?: ParsedQuestion[] }>(raw);
    if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) {
      return NextResponse.json({ error: "ছবি থেকে প্রশ্ন শনাক্ত করা যায়নি। পরিষ্কার ছবি বা টাইপ করা প্রশ্ন ব্যবহার করো।" }, { status: 422 });
    }

    const questions = parsed.questions.slice(0, 80).map((q, index) => ({
      id: String(q.id || "q" + (index + 1)).slice(0, 60),
      number: String(q.number || index + 1).slice(0, 30),
      section: String(q.section || "").slice(0, 20),
      text: String(q.text || "").slice(0, 5000),
      marks: Math.max(0, Math.min(100, Number(q.marks) || 0)),
      expectedAnswer: String(q.expectedAnswer || "").slice(0, 8000),
      markingPoints: Array.isArray(q.markingPoints) ? q.markingPoints.slice(0, 20).map((p: unknown) => String(p).slice(0, 500)) : []
    }));

    return NextResponse.json({
      title: String(parsed.title || body.title || "নতুন প্রশ্নসেট").slice(0, 120),
      subject: String(parsed.subject || body.subject || "অনির্ধারিত").slice(0, 80),
      questions,
      answerKeySource: "ai_generated"
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("GEMINI_NOT_CONFIGURED")) return NextResponse.json({ error: "Gemini API Key এখনো যুক্ত করা হয়নি।" }, { status: 503 });
    if (message.includes("BLOB_READ_WRITE_TOKEN")) return NextResponse.json({ error: "Private Blob Storage সংযুক্ত করা হয়নি।" }, { status: 503 });
    if (message.includes("INVALID_FILE_PATH")) return NextResponse.json({ error: "এই ছবির অ্যাক্সেস অনুমোদিত নয়।" }, { status: 403 });
    if (message.includes("FILE_NOT_FOUND")) return NextResponse.json({ error: "আপলোড করা ছবিটি পাওয়া যায়নি।" }, { status: 404 });
    return NextResponse.json({ error: message.startsWith("GEMINI_ERROR:") ? message.replace("GEMINI_ERROR: ", "") : "AI প্রশ্ন পড়তে পারেনি। আবার চেষ্টা করো।" }, { status: 500 });
  }
}