import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "识字乐园 - 幼小衔接识字学习",
  description: "趣味识字学习，精选幼小衔接、小羊上山、四五快读等字表，让孩子轻松掌握常用汉字。",
  keywords: ["识字", "幼小衔接", "幼儿识字", "汉字学习", "小学入学"],
  authors: [{ name: "Z.ai Team" }],
  icons: {
    icon: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
  },
  openGraph: {
    title: "识字乐园 - 幼小衔接识字学习",
    description: "趣味识字学习，让孩子轻松掌握常用汉字。",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: "#21C978",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased text-foreground`}
        style={{ backgroundColor: '#E7F6F1' }}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
