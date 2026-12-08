import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getSql } from "@/lib/db";
import { setSession } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const name = String(body.name || "").trim().slice(0, 70);
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8 || password.length > 100) {
      return NextResponse.json({ error: "নাম, সঠিক ইমেইল ও কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড দাও।" }, { status: 400 });
    }
    const sql = getSql();
    const existing = await sql`SELECT id FROM users WHERE email = ${email} LIMIT 1`;
    if (existing.length) return NextResponse.json({ error: "এই ইমেইল দিয়ে আগে অ্যাকাউন্ট তৈরি হয়েছে।" }, { status: 409 });
    const hash = await bcrypt.hash(password, 12);
    const rows = await sql`INSERT INTO users (name, email, password_hash) VALUES (${name}, ${email}, ${hash}) RETURNING id, name, email`;
    const user = rows[0] as { id: string; name: string; email: string };
    await setSession(user);
    return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email } }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("DATABASE_NOT_CONFIGURED")) return NextResponse.json({ error: "Database এখনো সংযুক্ত করা হয়নি। Vercel-এ Neon DATABASE_URL সেট করতে হবে।" }, { status: 503 });
    if (message.includes("SESSION_SECRET")) return NextResponse.json({ error: "Session secret এখনো সেট করা হয়নি।" }, { status: 503 });
    return NextResponse.json({ error: "অ্যাকাউন্ট তৈরি করা যায়নি। Database schema চালানো হয়েছে কি না দেখো।" }, { status: 500 });
  }
}