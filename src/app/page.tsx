import Link from "next/link";
import { ArrowRight, BrainCircuit, Clock3, FileImage, ShieldCheck, Sparkles } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function Home() {
  const user = await getSessionUser();
  if (user) redirect("/dashboard");

  return (
    <main>
      <div className="shell">
        <header className="topbar">
          <Link href="/" className="brand"><span className="brand-mark"><BrainCircuit size={22}/></span> পরীক্ষা দাও</Link>
          <nav className="nav-actions">
            <Link href="/login" className="btn btn-ghost">লগইন</Link>
            <Link href="/register" className="btn btn-primary">শুরু করো <ArrowRight size={16}/></Link>
          </nav>
        </header>
        <section className="hero">
          <div>
            <div className="eyebrow"><Sparkles size={14}/> HSC শিক্ষার্থীদের জন্য AI Practice</div>
            <h1>পরীক্ষার প্রস্তুতি হোক <span className="gradient-text">আরও স্মার্ট।</span></h1>
            <p>নিজের প্রশ্নপত্র আপলোড করো, হাতে লিখে উত্তর দাও, তারপর Gemini AI দিয়ে উত্তর যাচাই করে নম্বর ও বিস্তারিত ফিডব্যাক দেখো।</p>
            <div className="hero-actions">
              <Link href="/register" className="btn btn-primary">ফ্রি অ্যাকাউন্ট খোলো <ArrowRight size={17}/></Link>
              <Link href="/login" className="btn">আমার অ্যাকাউন্ট আছে</Link>
            </div>
          </div>
          <div className="preview-card">
            <div className="preview-head"><span>AI Evaluation Preview</span><span className="live-pill">● Ready to review</span></div>
            <div className="mock-question">
              <small>পদার্থবিজ্ঞান · সৃজনশীল প্রশ্ন</small>
              <h3>নিউটনের গতিসূত্র ব্যাখ্যা করো।</h3>
              <div className="mock-line"></div><div className="mock-line mid"></div><div className="mock-line short"></div>
            </div>
            <div className="mock-result"><div><small style={{color:"#88dcb9"}}>AI মূল্যায়ন</small><div style={{fontWeight:700,marginTop:4}}>উত্তর বিশ্লেষণ সম্পন্ন</div></div><div className="score">৮ / ১০</div></div>
          </div>
        </section>
        <section className="feature-grid">
          <article className="feature"><div className="feature-icon"><FileImage size={21}/></div><h3>প্রশ্ন ও খাতা আপলোড</h3><p>মোবাইল ক্যামেরা দিয়ে প্রশ্নপত্র ও হাতে লেখা উত্তরপত্রের ছবি জমা দাও।</p></article>
          <article className="feature"><div className="feature-icon"><BrainCircuit size={21}/></div><h3>Gemini AI যাচাই</h3><p>বাংলা ও ইংরেজি উত্তর পড়ে ধারণা, সঠিকতা এবং নম্বর মূল্যায়ন করবে।</p></article>
          <article className="feature"><div className="feature-icon"><Clock3 size={21}/></div><h3>সময় ধরে অনুশীলন</h3><p>প্রতিটি অনুশীলনের জন্য টাইমার, সাবমিশন এবং ফলাফলের হিসাব থাকবে।</p></article>
        </section>
        <footer className="footer">পরীক্ষা দাও · AI সহায়ক অনুশীলন প্ল্যাটফর্ম। AI-এর নম্বর প্রাথমিক মূল্যায়ন, চূড়ান্ত বোর্ড মূল্যায়ন নয়।</footer>
      </div>
    </main>
  );
}