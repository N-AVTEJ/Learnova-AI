import type { Metadata } from "next";
import localFont from "next/font/local";
import { Fraunces, Inter } from "next/font/google";
import { AppProviders } from "@/components/shared/app-providers";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["500", "600", "700"],
  display: "swap",
});

const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-mono",
  weight: "100 900",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Learnova AI — Adaptive Mastery & Knowledge Graphs",
  description:
    "Precision AI learning platform built around structured knowledge graphs and adaptive mastery.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${inter.variable} ${fraunces.variable} ${geistMono.variable} min-h-screen bg-background font-sans text-foreground antialiased selection:bg-accent-violet/30 selection:text-white`}
      >
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
