import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getSql } from "@/lib/db";
import { setSession } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (!email || !password) return NextResponse.json({ error: "ইমেইল ও পাসওয়ার্ড দাও।" }, { status: 400 });
    const sql = getSql();
    const rows = await sql`SELECT id, name, email, password_hash FROM users WHERE email = ${email} LIMIT 1`;
    const user = rows[0] as { id: string; name: string; email: string; password_hash: string } | undefined;
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return NextResponse.json({ error: "ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।" }, { status: 401 });
    }
    await setSession({ id: user.id, name: user.name, email: user.email });
    return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("DATABASE_NOT_CONFIGURED")) return NextResponse.json({ error: "Database এখনো সংযুক্ত করা হয়নি।" }, { status: 503 });
    if (message.includes("SESSION_SECRET")) return NextResponse.json({ error: "Session secret সেট করা হয়নি।" }, { status: 503 });
    return NextResponse.json({ error: "লগইন করা যায়নি। Database সংযোগ পরীক্ষা করো।" }, { status: 500 });
  }
}