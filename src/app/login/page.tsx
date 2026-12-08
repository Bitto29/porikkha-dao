import Link from "next/link";
import { BrainCircuit } from "lucide-react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { AuthForm } from "@/app/components/auth-form";

export default async function LoginPage() {
  if (await getSessionUser()) redirect("/dashboard");
  return <main className="auth-wrap"><section className="auth-card">
    <Link href="/" className="brand"><span className="brand-mark"><BrainCircuit size={21}/></span> পরীক্ষা দাও</Link>
    <h1>আবার স্বাগতম</h1><p>তোমার অনুশীলন চালিয়ে যেতে লগইন করো।</p>
    <AuthForm mode="login"/>
  </section></main>;
}