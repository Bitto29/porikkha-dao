import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "পরীক্ষা দাও | AI Examination",
  description: "HSC শিক্ষার্থীদের জন্য AI-সহায়তায় অনুশীলন ও উত্তরপত্র মূল্যায়ন।"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="bn">
      <body>{children}</body>
    </html>
  );
}