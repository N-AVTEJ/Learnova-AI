import type { Metadata } from "next";
import localFont from "next/font/local";
import { AppProviders } from "@/components/shared/app-providers";
import "./globals.css";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
  display: "swap",
});

const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Learnova — Adaptive Computer Science Workspace",
  description:
    "Map prerequisite concepts, run diagnostic assessments, and work through problems with a context-aware tutor.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} min-h-screen bg-background font-sans text-foreground antialiased selection:bg-accent-primary/25 selection:text-white`}
      >
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
