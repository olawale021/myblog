import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AnalyticsTracker from "@/components/AnalyticsTracker";

export const metadata: Metadata = {
  title: "Olawale Filani — Claude Code & AI Tutorials",
  description: "Learn Claude Code, AI tools, and automation. Free tutorials, guides, and resources by Olawale Filani.",
  openGraph: {
    title: "Olawale Filani — Claude Code & AI Tutorials",
    description: "Learn Claude Code, AI tools, and automation. Free tutorials, guides, and resources.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased bg-background text-foreground min-h-screen">
        <div className="noise-overlay" />
        <Navbar />
        <main className="pt-16">
          {children}
        </main>
        <Footer />
        <AnalyticsTracker />
      </body>
    </html>
  );
}
