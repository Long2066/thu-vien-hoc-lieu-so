import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { LibraryProvider } from "@/context/LibraryContext";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { QuickPreviewModal } from "@/components/QuickPreviewModal";
import { QuickDownloadModal } from "@/components/QuickDownloadModal";
import { ToastContainer } from "@/components/ToastContainer";
import { AuthModal } from "@/components/AuthModal";

const inter = Inter({
  subsets: ["latin", "vietnamese"],
  variable: "--font-inter",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "vietnamese"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin", "vietnamese"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Học Liệu Số · Slide & Giáo án THPT (KNTT) · Slide Đại học",
  description:
    "Nền tảng học liệu số hiện đại: Slide bài giảng, Giáo án THPT Kết nối tri thức và Slide Đại học.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="vi"
      className={`${inter.variable} ${jakarta.variable} ${jetbrains.variable}`}
    >
      <body className="min-h-screen flex flex-col bg-[#F6F9FF] text-slate-900 selection:bg-blue-600 selection:text-white">
        <LibraryProvider>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <QuickDownloadModal />
          <QuickPreviewModal />
          <AuthModal />
          <ToastContainer />
        </LibraryProvider>
      </body>
    </html>
  );
}
