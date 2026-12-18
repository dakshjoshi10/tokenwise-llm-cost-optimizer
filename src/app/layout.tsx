import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TokenWise by Meterline — Smarter models. Lower costs.",
  description:
    "Discover where your LLM budget goes and find cheaper models, caching strategies, and smarter routing without sacrificing the quality you need.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen overflow-x-hidden bg-white text-slate-900 antialiased selection:bg-teal-100 selection:text-teal-950">
        {children}
      </body>
    </html>
  );
}
