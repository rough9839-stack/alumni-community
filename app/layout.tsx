import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "동창회 커뮤니티",
  description: "대학교 동문을 위한 커뮤니티",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
