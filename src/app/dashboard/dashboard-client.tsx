"use client";

import { ChangeEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BookOpen, BrainCircuit, Camera, CheckCircle2, Clock3, FileImage, LogOut, Plus, Sparkles, UploadCloud } from "lucide-react";

type QuestionSet = {
  id: string;
  title: string;
  subject: string;
  questions: Array<{ id: string; text: string; marks: number }>;
  answer_key_source: string;
  created_at: string;
};
type User = { id: string; name: string; email: string };

export function DashboardClient({
  user,
  initialSets,
  databaseReady
}: {
  user: User;
  initialSets: Array<Record<string, unknown>>;
  databaseReady: boolean;
}) {
  const router = useRouter();
  const [sets, setSets] = useState<QuestionSet[]>(initialSets as unknown as QuestionSet[]);
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [note, setNote] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [duration, setDuration] = useState("30");
  const [startingId, setStartingId] = useState("");

  async function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files || []);
    if (selected.length > 6) {
      setError("একসঙ্গে সর্বোচ্চ ৬টি ছবি নির্বাচন করা যাবে।");
      return;
    }
    if (selected.some(file => !["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 4 * 1024 * 1024)) {
      setError("JPG, PNG বা WebP ছবি দাও। প্রতিটি ছবি সর্বোচ্চ ৪ MB হতে পারবে।");
      return;
    }
    setError("");
    setFiles(selected);
  }

  async function createQuestionSet(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setStatus("");
    if (!files.length && !note.trim()) {
      setError("প্রশ্নপত্রের ছবি অথবা প্রশ্নের লেখা যোগ করো।");
      return;
    }
    setBusy(true);
    try {
      const imagePaths: string[] = [];
      for (let i = 0; i < files.length; i++) {
        setStatus("প্রশ্নপত্র আপলোড হচ্ছে (" + (i + 1) + "/" + files.length + ")...");
        const form = new FormData();
        form.append("file", files[i]);
        form.append("kind", "questions");
        const uploadResponse = await fetch("/api/uploads", { method: "POST", body: form });
        const uploadResult = await uploadResponse.json();
        if (!uploadResponse.ok) throw new Error(uploadResult.error || "ছবি আপলোড হয়নি।");
        imagePaths.push(uploadResult.pathname);
      }

      setStatus("Gemini AI প্রশ্ন পড়ছে এবং মডেল উত্তর তৈরি করছে...");
      const parseResponse = await fetch("/api/ai/parse-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imagePaths, note, title, subject })
      });
      const parsed = await parseResponse.json();
      if (!parseResponse.ok) throw new Error(parsed.error || "প্রশ্ন পড়া যায়নি।");

      setStatus("প্রশ্নব্যাংকে সংরক্ষণ হচ্ছে...");
      const saveResponse = await fetch("/api/question-sets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || parsed.title,
          subject: subject.trim() || parsed.subject,
          questions: parsed.questions,
          imagePaths
        })
      });
      const saved = await saveResponse.json();
      if (!saveResponse.ok) throw new Error(saved.error || "প্রশ্ন সংরক্ষণ করা যায়নি।");
      setSets(current => [saved.questionSet, ...current]);
      setFiles([]);
      setTitle("");
      setSubject("");
      setNote("");
      setStatus("প্রশ্নসেট তৈরি হয়েছে। AI-generated উত্তরগুলো পরীক্ষা করে নেওয়া ভালো।");
      const input = document.getElementById("question-files") as HTMLInputElement | null;
      if (input) input.value = "";
    } catch (e) {
      setError(e instanceof Error ? e.message : "কিছু একটা সমস্যা হয়েছে।");
    } finally {
      setBusy(false);
    }
  }

  async function startPractice(questionSetId: string) {
    setStartingId(questionSetId);
    setError("");
    try {
      const response = await fetch("/api/practice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionSetId, durationMinutes: Number(duration) })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "পরীক্ষা শুরু হয়নি।");
      router.push("/exam/" + result.session.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "পরীক্ষা শুরু করা যায়নি।");
    } finally {
      setStartingId("");
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/");
    router.refresh();
  }

  return <main className="dashboard-shell">
    <header className="dash-header">
      <div className="dash-title"><Link href="/" className="brand" style={{fontSize:19}}><span className="brand-mark"><BrainCircuit size={20}/></span> পরীক্ষা দাও</Link><p style={{marginTop:8}}>নিজের প্রশ্নব্যাংক ও অনুশীলন</p></div>
      <div className="profile-chip"><span>স্বাগতম, {user.name}</span><div className="avatar">{user.name.slice(0,1)}</div><button className="btn btn-ghost" onClick={logout} title="লগআউট"><LogOut size={17}/></button></div>
    </header>

    <div className="dash-main">
      {!databaseReady && <div className="message">Database এখনো সংযুক্ত হয়নি। Vercel-এ Neon যোগ করে DATABASE_URL সেট করতে হবে, তারপর db/schema.sql একবার চালাতে হবে।</div>}
      <div className="section-heading"><div><h2>তোমার অনুশীলন</h2><p>প্রশ্নপত্র যোগ করো, AI দিয়ে পড়াও, তারপর পরীক্ষা দাও।</p></div><span className="eyebrow"><Sparkles size={14}/> Gemini AI</span></div>
      <section className="stats">
        <div className="stat"><div className="stat-label">প্রশ্নসেট</div><div className="stat-value">{sets.length}</div></div>
        <div className="stat"><div className="stat-label">AI দিয়ে তৈরি</div><div className="stat-value">{sets.length}</div></div>
        <div className="stat"><div className="stat-label">অ্যাকাউন্ট</div><div className="stat-value" style={{fontSize:18,marginTop:12}}>Active</div></div>
      </section>

      <section className="panel upload-panel">
        <div className="section-heading"><div><h2><Plus size={19} style={{display:"inline",verticalAlign:"-3px"}}/> নতুন প্রশ্নসেট</h2><p>প্রশ্নপত্রের ছবি আপলোড করলে AI প্রশ্ন ও মডেল উত্তর সাজাবে।</p></div></div>
        <form onSubmit={createQuestionSet}>
          <div className="upload-grid">
            <div className="field"><label>প্রশ্নসেটের নাম (ঐচ্ছিক)</label><input value={title} onChange={e=>setTitle(e.target.value)} placeholder="যেমন: পদার্থবিজ্ঞান ১ম পত্র · অধ্যায় ২"/></div>
            <div className="field"><label>বিষয় (ঐচ্ছিক)</label><input value={subject} onChange={e=>setSubject(e.target.value)} placeholder="যেমন: পদার্থবিজ্ঞান"/></div>
          </div>
          <label className="upload-area" htmlFor="question-files">
            <UploadCloud size={27}/><strong>প্রশ্নপত্রের ছবি নির্বাচন করো</strong>
            <span>JPG, PNG, WebP · সর্বোচ্চ ৬টি ছবি · প্রতিটি ৪ MB</span>
            <input id="question-files" className="file-input" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" multiple onChange={handleFiles}/>
          </label>
          {files.length > 0 && <p className="helper">{files.length}টি ছবি নির্বাচন করা হয়েছে: {files.map(f=>f.name).join(", ")}</p>}
          <div className="field"><label>প্রশ্ন সম্পর্কে অতিরিক্ত নির্দেশনা (ঐচ্ছিক)</label><textarea rows={2} value={note} onChange={e=>setNote(e.target.value)} placeholder="যেমন: শুধু সৃজনশীল প্রশ্নগুলো পড়বে, মোট নম্বর ৩০..."/></div>
          <p className="helper">AI তৈরি করা মডেল উত্তরগুলো অফিসিয়াল Answer Key নয়। গুরুত্বপূর্ণ পরীক্ষার আগে নিজে মিলিয়ে নিও।</p>
          {busy && <><p className="helper">{status}</p><div className="progress"><span/></div></>}
          {error && <div className="message">{error}</div>}
          {!error && status && !busy && <div className="helper" style={{color:"#82e7bd"}}><CheckCircle2 size={15} style={{display:"inline",verticalAlign:"-3px"}}/> {status}</div>}
          <button className="btn btn-primary" type="submit" disabled={busy || !databaseReady} style={{marginTop:10}}><Sparkles size={16}/>{busy ? "প্রসেস হচ্ছে..." : "AI দিয়ে প্রশ্ন তৈরি করো"}</button>
        </form>
      </section>

      <div className="section-heading"><div><h2>আমার প্রশ্নব্যাংক</h2><p>তোমার আপলোড করা প্রশ্নসেটগুলো শুধু তুমিই দেখতে পারবে।</p></div><div className="field" style={{margin:0,minWidth:132}}><select value={duration} onChange={e=>setDuration(e.target.value)} aria-label="সময় নির্বাচন"><option value="15">১৫ মিনিট</option><option value="30">৩০ মিনিট</option><option value="45">৪৫ মিনিট</option><option value="60">৬০ মিনিট</option><option value="90">৯০ মিনিট</option><option value="120">১২০ মিনিট</option></select></div></div>
      {sets.length ? <div className="set-grid">{sets.map(set=><article className="set-card" key={set.id}>
        <div className="set-top"><span className="subject-tag">{set.subject || "HSC"}</span><span className="helper" style={{margin:0}}>{Array.isArray(set.questions) ? set.questions.length : 0}টি প্রশ্ন</span></div>
        <h3>{set.title}</h3>
        <div className="set-meta">AI-generated Answer Key · {new Date(set.created_at).toLocaleDateString("bn-BD")}</div>
        <div className="set-actions"><span className="helper" style={{margin:0}}>ব্যক্তিগত প্রশ্নসেট</span><button className="btn btn-primary" disabled={startingId===set.id} onClick={()=>startPractice(set.id)}><BookOpen size={15}/>{startingId===set.id ? "শুরু হচ্ছে..." : "অনুশীলন শুরু"}</button></div>
      </article>)}</div> : <div className="empty"><FileImage size={28} style={{margin:"0 auto 10px",opacity:.65}}/><strong style={{display:"block",color:"#cbd8e9"}}>এখনো কোনো প্রশ্নসেট নেই</strong><span style={{fontSize:13}}>উপর থেকে প্রথম প্রশ্নপত্র আপলোড করো।</span></div>}
      <p className="helper" style={{marginTop:28}}>AI-এর মূল্যায়ন শিক্ষামূলক সহায়তা। অস্পষ্ট হাতের লেখা বা ভুলভাবে পড়া প্রশ্নের ক্ষেত্রে নম্বর ভুল হতে পারে।</p>
    </div>
  </main>;
}