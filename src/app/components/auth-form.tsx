"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoaderCircle, LockKeyhole, Mail, UserRound } from "lucide-react";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isRegister = mode === "register";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/auth/" + mode, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "অনুরোধটি সম্পন্ন করা যায়নি।");
      router.replace("/dashboard");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "কিছু একটা সমস্যা হয়েছে।");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      {isRegister && <div className="field"><label htmlFor="name">তোমার নাম</label><div style={{position:"relative"}}><UserRound size={17} style={{position:"absolute",left:13,top:14,color:"#71839e"}}/><input id="name" value={name} onChange={e=>setName(e.target.value)} placeholder="নাম লিখো" required minLength={2} maxLength={70} style={{paddingLeft:40}}/></div></div>}
      <div className="field"><label htmlFor="email">ইমেইল</label><div style={{position:"relative"}}><Mail size={17} style={{position:"absolute",left:13,top:14,color:"#71839e"}}/><input id="email" type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@example.com" required autoComplete="email" style={{paddingLeft:40}}/></div></div>
      <div className="field"><label htmlFor="password">পাসওয়ার্ড</label><div style={{position:"relative"}}><LockKeyhole size={17} style={{position:"absolute",left:13,top:14,color:"#71839e"}}/><input id="password" type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="কমপক্ষে ৮ অক্ষর" required minLength={8} autoComplete={isRegister ? "new-password" : "current-password"} style={{paddingLeft:40}}/></div></div>
      {error && <div className="message">{error}</div>}
      <button className="btn btn-primary" type="submit" disabled={busy} style={{width:"100%",marginTop:8}}>
        {busy ? <><LoaderCircle size={17} className="spin"/> অপেক্ষা করো...</> : (isRegister ? "অ্যাকাউন্ট তৈরি করো" : "লগইন করো")}
      </button>
      <div className="auth-foot">{isRegister ? "আগে থেকেই অ্যাকাউন্ট আছে? " : "নতুন এসেছ? "}<Link href={isRegister ? "/login" : "/register"}>{isRegister ? "লগইন করো" : "অ্যাকাউন্ট খোলো"}</Link></div>
    </form>
  );
}