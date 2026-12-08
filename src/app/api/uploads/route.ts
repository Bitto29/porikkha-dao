import { NextRequest, NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { randomUUID } from "crypto";
import { getSessionUser } from "@/lib/auth";

export const runtime = "nodejs";
export const maxDuration = 30;

const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "লগইন প্রয়োজন।" }, { status: 401 });

    const form = await request.formData();
    const file = form.get("file");
    const kind = String(form.get("kind") || "answers");
    if (!(file instanceof File)) return NextResponse.json({ error: "একটি ছবি নির্বাচন করো।" }, { status: 400 });
    if (!allowedTypes.has(file.type)) return NextResponse.json({ error: "শুধু JPG, PNG অথবা WebP ছবি দেওয়া যাবে।" }, { status: 415 });
    if (file.size > 4 * 1024 * 1024) return NextResponse.json({ error: "প্রতি ছবির সাইজ ৪ MB-এর মধ্যে রাখো।" }, { status: 413 });
    if (kind !== "questions" && kind !== "answers") return NextResponse.json({ error: "Invalid upload type." }, { status: 400 });

    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const blob = await put(user.id + "/" + kind + "/" + randomUUID() + "." + ext, file, {
      access: "private",
      addRandomSuffix: false,
      contentType: file.type,
      cacheControlMaxAge: 60
    });
    return NextResponse.json({ pathname: blob.pathname, contentType: file.type, size: file.size });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("BLOB_READ_WRITE_TOKEN")) return NextResponse.json({ error: "Private Vercel Blob এখনো যুক্ত করা হয়নি।" }, { status: 503 });
    return NextResponse.json({ error: "ছবি আপলোড হয়নি। Blob Storage সংযুক্ত আছে কি না পরীক্ষা করো।" }, { status: 500 });
  }
}