import Link from "next/link";
import { BrainCircuit } from "lucide-react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { AuthForm } from "@/app/components/auth-form";

export default async function RegisterPage() {
  if (await getSessionUser()) redirect("/dashboard");
  return <main className="auth-wrap"><section className="auth-card">
    <Link href="/" className="brand"><span className="brand-mark"><BrainCircuit size={21}/></span> পরীক্ষা দাও</Link>
    <h1>অ্যাকাউন্ট তৈরি করো</h1><p>ইমেইল ও পাসওয়ার্ড দিয়ে শুরু করো। কোনো OTP বা ইমেইল ভেরিফিকেশন লাগবে না।</p>
    <AuthForm mode="register"/>
  </section></main>;
}