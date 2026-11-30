import type { Metadata } from "next";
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

export const metadata: Metadata = {
  title: "Learnova AI — A clearer way to learn",
  description:
    "Find your next step, make sense of tough subjects, and build lasting understanding at your own pace.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${inter.variable} ${fraunces.variable} min-h-screen bg-background font-sans text-foreground antialiased selection:bg-accent-violet/30 selection:text-white`}
      >
        <AppProviders>{children}</AppProviders>
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[60] bg-noise-overlay opacity-[0.025]"
        />
      </body>
    </html>
  );
}
