"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Camera, CheckCircle2, Clock3, FileImage, LoaderCircle, Send, Sparkles } from "lucide-react";

type Question = { id: string; number: string; section: string; text: string; marks: number; expectedAnswer?: string };
type Evaluation = { totalMarks: number; maxMarks: number; overallFeedback: string; answers: Array<{ questionId: string; earnedMarks: number; maxMarks: number; status: string; feedback: string; extractedAnswer: string; confidence: number; manualReview: boolean }> };

export function ExamClient({
  sessionId, endsAt, status, title, subject, questions, initialResult
}: {
  sessionId: string; endsAt: string; status: string; title: string; subject: string;
  questions: Question[]; initialResult: Record<string, unknown> | null;
}) {
  const router = useRouter();
  const [seconds, setSeconds] = useState(Math.max(0, Math.floor((new Date(endsAt).getTime() - Date.now()) / 1000)));
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Evaluation | null>((initialResult && initialResult.evaluation ? initialResult.evaluation : null) as Evaluation | null);
  const [uploadLabel, setUploadLabel] = useState("");

  useEffect(() => {
    if (result || status !== "active") return;
    const timer = window.setInterval(() => setSeconds(Math.max(0, Math.floor((new Date(endsAt).getTime() - Date.now()) / 1000))), 1000);
    return () => window.clearInterval(timer);
  }, [endsAt, result, status]);

  const timeLabel = useMemo(() => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return [h, m, s].map(n=>String(n).padStart(2,"0")).join(":");
  }, [seconds]);

  function updateAnswer(id: string, value: string) {
    setAnswers(current => ({ ...current, [id]: value }));
  }

  async function submitExam() {
    if (busy || result) return;
    setBusy(true);
    setError("");
    try {
      const imagePaths: string[] = [];
      for (let i = 0; i < files.length; i++) {
        setUploadLabel("উত্তরপত্র আপলোড হচ্ছে (" + (i + 1) + "/" + files.length + ")");
        const form = new FormData();
        form.append("file", files[i]);
        form.append("kind", "answers");
        const upload = await fetch("/api/uploads", { method: "POST", body: form });
        const uploaded = await upload.json();
        if (!upload.ok) throw new Error(uploaded.error || "উত্তরপত্র আপলোড হয়নি।");
        imagePaths.push(uploaded.pathname);
      }
      setUploadLabel("Gemini AI উত্তর মূল্যায়ন করছে...");
      const response = await fetch("/api/ai/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, answers, imagePaths })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "মূল্যায়ন করা যায়নি।");
      setResult(data.evaluation);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "সাবমিশন সম্পন্ন হয়নি।");
    } finally {
      setBusy(false);
      setUploadLabel("");
    }
  }

  if (result) {
    return <main className="exam-layout">
      <Link href="/dashboard" className="btn btn-ghost"><ArrowLeft size={16}/> ড্যাশবোর্ডে ফিরো</Link>
      <div className="result-card">
        <span className="eyebrow"><CheckCircle2 size={14}/> AI মূল্যায়ন সম্পন্ন</span>
        <h1 style={{margin:"14px 0 3px"}}>{title}</h1><p className="helper">{subject}</p>
        <div className="result-score">{result.totalMarks} / {result.maxMarks}</div>
        <p style={{color:"#b9d1c8",lineHeight:1.7}}>{result.overallFeedback}</p>
        <p className="helper">এটি AI-এর প্রাথমিক মূল্যায়ন। ভুল বা অস্পষ্ট হাতের লেখা থাকলে নম্বর পরিবর্তিত হতে পারে।</p>
      </div>
      <h2>প্রশ্নভিত্তিক মূল্যায়ন</h2>
      {result.answers?.map((item,index)=><article className="question-block" key={item.questionId || index}>
        <div className="set-top"><h3>প্রশ্ন {index+1}</h3><span className="subject-tag">{item.earnedMarks} / {item.maxMarks}</span></div>
        <p>{item.feedback}</p>
        {item.extractedAnswer && <p className="helper">AI পড়েছে: {item.extractedAnswer}</p>}
        <p className="helper">Confidence: {Math.round((item.confidence || 0)*100)}% {item.manualReview ? "· পুনরায় যাচাই করা ভালো" : ""}</p>
      </article>)}
      <Link href="/dashboard" className="btn btn-primary" style={{marginTop:18}}>ড্যাশবোর্ডে ফিরে যাও</Link>
    </main>;
  }

  return <main className="exam-layout">
    <div className="exam-head">
      <div><Link href="/dashboard" className="btn btn-ghost" style={{paddingLeft:0}}><ArrowLeft size={16}/> ড্যাশবোর্ড</Link><h1 style={{margin:"12px 0 3px",fontSize:27}}>{title}</h1><p className="helper" style={{margin:0}}>{subject} · {questions.length}টি প্রশ্ন</p></div>
      <div className="timer"><Clock3 size={16} style={{display:"inline",verticalAlign:"-3px",marginRight:6}}/>{timeLabel}</div>
    </div>

    <div className="panel" style={{marginBottom:18}}>
      <strong>পরীক্ষার নির্দেশনা</strong>
      <p className="helper">প্রতিটি প্রশ্নের নিচে লিখে উত্তর দিতে পারো অথবা হাতে লেখা খাতার ছবি জমা দিতে পারো। সময় শেষ হওয়ার আগে সাবমিট করো।</p>
    </div>

    {questions.map((q,index)=><article className="question-block" key={q.id || index}>
      <div className="set-top"><h3>প্রশ্ন {q.number || index+1} {q.section ? "("+q.section+")" : ""}</h3><span className="subject-tag">{q.marks || 0} নম্বর</span></div>
      <p>{q.text}</p>
      <textarea value={answers[q.id] || ""} onChange={e=>updateAnswer(q.id,e.target.value)} placeholder="এখানে উত্তর লিখতে পারো..."/>
    </article>)}

    <section className="panel" style={{marginTop:18}}>
      <h2 style={{fontSize:20,margin:"0 0 7px"}}><Camera size={19} style={{display:"inline",verticalAlign:"-3px"}}/> হাতে লেখা উত্তরপত্র</h2>
      <p className="helper">মোবাইল ক্যামেরা দিয়ে উত্তরপত্রের ছবি তোলো অথবা আগে থেকে থাকা ছবি নির্বাচন করো। সর্বোচ্চ ৮টি ছবি, প্রতিটি ৪ MB-এর মধ্যে।</p>
      <label className="upload-area" htmlFor="answer-files" style={{minHeight:115}}>
        <FileImage size={25}/><strong>উত্তরপত্রের ছবি যোগ করো</strong><span>JPG, PNG, WebP</span>
        <input id="answer-files" className="file-input" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" multiple onChange={e=>{
          const selected = Array.from(e.target.files || []);
          if (selected.length > 8 || selected.some(f=>!["image/jpeg","image/png","image/webp"].includes(f.type) || f.size > 4*1024*1024)) {
            setError("সর্বোচ্চ ৮টি ছবি দাও, প্রতিটি ৪ MB-এর মধ্যে হতে হবে।"); return;
          }
          setError(""); setFiles(selected);
        }}/>
      </label>
      {files.length > 0 && <p className="helper">{files.length}টি ছবি নির্বাচিত হয়েছে: {files.map(f=>f.name).join(", ")}</p>}
      {error && <div className="message">{error}</div>}
      {busy && <p className="helper">{uploadLabel || "প্রসেস হচ্ছে..."}</p>}
      <button className="btn btn-primary" onClick={submitExam} disabled={busy || (!files.length && !Object.values(answers).some(v=>v.trim()))} style={{marginTop:15,width:"100%"}}>
        {busy ? <><LoaderCircle size={17}/> মূল্যায়ন চলছে...</> : <><Send size={16}/> উত্তর জমা দাও ও AI দিয়ে যাচাই করো</>}
      </button>
    </section>
  </main>;
}