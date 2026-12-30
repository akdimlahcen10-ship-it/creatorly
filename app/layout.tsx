
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import PaddleProvider from "@/components/providers/paddle-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "CREATORLY — Creative Intelligence",
    template: "%s | CREATORLY",
  },
  description:
    "Your all-in-one creative workspace. Powerful tools for creators, designers, and digital professionals.",
  applicationName: "CREATORLY",
  keywords: [
    "CREATORLY",
    "Creative Tools",
    "AI Tools",
    "Image Tools",
    "Video Tools",
    "Creator Workspace",
  ],
};

export default function RootLayout({
  children,
}: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
  <PaddleProvider>
    {children}
  </PaddleProvider>
</body>
    </html>
  );
}
