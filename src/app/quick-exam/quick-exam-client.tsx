"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Clock3, Copy, Link2, Send } from "lucide-react";

const questions = [
  "বিস্তরণ বল কাকে বলে?",
  "ফাজানের নীতি কাকে বলে?",
  "সংকোচন কাকে বলে?",
  "পোলারায়ন কাকে বলে?",
  "চালকোজেন কাকে বলে?",
  "পোলারিটি কাকে বলে?",
  "অসমঞ্জস বল কাকে বলে?",
  "ইলেকট্রনের শক্তি কাকে বলে?",
  "পাই (π) বন্ধন কাকে বলে?"
];

export function QuickExamClient({ initialMinutes }: { initialMinutes: number }) {
  const [minutes, setMinutes] = useState(initialMinutes);
  const [started, setStarted] = useState(false);
  const [seconds, setSeconds] = useState(initialMinutes * 60);
  const [answers, setAnswers] = useState<string[]>(Array(questions.length).fill(""));
  const [submitted, setSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!started || submitted) return;
    const timer = window.setInterval(() => {
      setSeconds(current => {
        if (current <= 1) {
          window.clearInterval(timer);
          setSubmitted(true);
          return 0;
        }
        return current - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [started, submitted]);

  const timeLabel = useMemo(() => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return [m, s].map(n => String(n).padStart(2, "0")).join(":");
  }, [seconds]);

  function shareLink() {
    const url = new URL(window.location.href);
    url.searchParams.set("minutes", String(minutes));
    navigator.clipboard.writeText(url.toString()).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }).catch(() => {
      window.prompt("এই লিংকটি কপি করো:", url.toString());
    });
  }

  function startExam() {
    setSeconds(minutes * 60);
    setStarted(true);
    const url = new URL(window.location.href);
    url.searchParams.set("minutes", String(minutes));
    window.history.replaceState({}, "", url.toString());
  }

  const answered = answers.filter(answer => answer.trim().length > 0).length;

  if (submitted) {
    return <main className="exam-layout">
      <Link href="/" className="btn btn-ghost"><ArrowLeft size={16}/> হোমে ফিরো</Link>
      <section className="result-card" style={{marginTop:20}}>
        <span className="eyebrow"><CheckCircle2 size={15}/> পরীক্ষা জমা হয়েছে</span>
        <h1 style={{margin:"14px 0 6px"}}>পরীক্ষা সম্পন্ন</h1>
        <div className="result-score">{answered} / {questions.length}</div>
        <p style={{color:"#c2d1e5",lineHeight:1.7}}>তুমি {questions.length}টি প্রশ্নের মধ্যে {answered}টির উত্তর লিখেছ। এটি শুধু উত্তর দেওয়ার হিসাব, কোনো নম্বর বা সঠিক-ভুল যাচাই নয়।</p>
        <p className="helper">এই পরীক্ষার উত্তর এই ব্রাউজারেই ছিল। পেজ বন্ধ করলে উত্তর সংরক্ষিত থাকবে না।</p>
        <button className="btn btn-primary" onClick={() => { setAnswers(Array(questions.length).fill("")); setSeconds(minutes * 60); setSubmitted(false); setStarted(false); }}>আবার পরীক্ষা দাও</button>
      </section>
    </main>;
  }

  return <main className="exam-layout">
    <div className="exam-head">
      <div>
        <Link href="/" className="btn btn-ghost" style={{paddingLeft:0}}><ArrowLeft size={16}/> Porikkha Dao</Link>
        <h1 style={{margin:"12px 0 3px",fontSize:27}}>রসায়ন | সংজ্ঞা পরীক্ষা</h1>
        <p className="helper" style={{margin:0}}>৯টি সংক্ষিপ্ত প্রশ্ন · প্রতিটি ১ নম্বর · মোট ৯ নম্বর</p>
      </div>
      {started && <div className="timer"><Clock3 size={16} style={{display:"inline",verticalAlign:"-3px",marginRight:6}}/>{timeLabel}</div>}
    </div>

    {!started ? <section className="panel">
      <span className="eyebrow"><Clock3 size={14}/> পরীক্ষার সেটিংস</span>
      <h2 style={{margin:"14px 0 4px"}}>সময় নির্ধারণ করো</h2>
      <p className="helper">সময় নির্বাচন করে পরীক্ষা শুরু করো। একই সময়সহ লিংকটি অন্য কাউকে পাঠাতে পারবে।</p>
      <div className="field" style={{maxWidth:260}}>
        <label htmlFor="exam-minutes">পরীক্ষার সময় (মিনিট)</label>
        <select id="exam-minutes" value={minutes} onChange={e=>setMinutes(Math.max(1, Math.min(180, Number(e.target.value))))}>
          {[5,10,15,20,30,45,60].map(value=><option key={value} value={value}>{value} মিনিট</option>)}
        </select>
      </div>
      <div style={{display:"flex",gap:10,flexWrap:"wrap",marginTop:14}}>
        <button className="btn btn-primary" onClick={startExam}><Clock3 size={16}/> পরীক্ষা শুরু করো</button>
        <button className="btn" onClick={shareLink}><Copy size={15}/> {copied ? "লিংক কপি হয়েছে" : "সময়-সহ লিংক কপি"}</button>
      </div>
      <p className="helper" style={{marginTop:14}}>পরীক্ষা শুরু হলে টাইমার চলবে। সময় শেষ হলে উত্তর স্বয়ংক্রিয়ভাবে জমা হবে।</p>
    </section> : <>
      <section className="panel" style={{marginBottom:16}}>
        <strong>নির্দেশনা</strong>
        <p className="helper">প্রতিটি প্রশ্নের উত্তর নিজের ভাষায় লেখো। সময় শেষ হলে উত্তর স্বয়ংক্রিয়ভাবে জমা হবে। চাইলে আগেই জমা দিতে পারো।</p>
        <div className="set-top"><span className="subject-tag">উত্তর দেওয়া হয়েছে: {answered}/{questions.length}</span><span className="helper" style={{margin:0}}>সময়: {minutes} মিনিট</span></div>
      </section>
      {questions.map((question, index) => <article className="question-block" key={index}>
        <div className="set-top"><h3>প্রশ্ন {index + 1}</h3><span className="subject-tag">১ নম্বর</span></div>
        <p>{question}</p>
        <textarea value={answers[index]} onChange={e=>setAnswers(current=>current.map((value,i)=>i===index?e.target.value:value))} placeholder="এখানে উত্তর লেখো..." />
      </article>)}
      <button className="btn btn-primary" style={{width:"100%",marginTop:8}} onClick={()=>setSubmitted(true)}><Send size={16}/> পরীক্ষা জমা দাও</button>
    </>}
    <p className="helper" style={{marginTop:20}}>দ্রষ্টব্য: এটি পরীক্ষার অনুশীলন পরিবেশ। এই সংস্করণে উত্তর শিক্ষক/AI দিয়ে যাচাই হয় না এবং জমা দেওয়া উত্তর সার্ভারে সংরক্ষিত হয় না।</p>
  </main>;
}
