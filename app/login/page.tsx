"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, KeyRound, Shield } from "lucide-react";
import { DURATION_FAST, GENTLE_EASE } from "@/lib/motion";
import {
  BorderBeam,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Input,
  Skeleton,
} from "@/components/ui";
import { PageContent } from "@/components/shared/page-transition";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefersReducedMotion = useReducedMotion();
  const redirectTo = searchParams.get("redirectedFrom") || "/dashboard";

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [demoLoading, setDemoLoading] = React.useState(false);

  async function performLogin(loginEmail: string, loginPass: string) {
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPass }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.detail || "Invalid email or password.");
        return false;
      }

      router.push(redirectTo);
      router.refresh();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.");
      return false;
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    await performLogin(email, password);
    setLoading(false);
  }

  async function handleQuickDemoSignIn() {
    setDemoLoading(true);
    setEmail("testuser@learnova.ai");
    setPassword("Password123!");
    await performLogin("testuser@learnova.ai", "Password123!");
    setDemoLoading(false);
  }

  return (
    <Card variant="glass" spotlight className="w-full max-w-md border-border-strong">
      <BorderBeam size={85} duration={7} delay={0.2} />
      <CardHeader className="pb-4 text-center">
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-md border border-border-strong bg-surface-elevated">
          <svg
            viewBox="0 0 20 20"
            className="h-5 w-5 text-accent-primary"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="5" cy="10" r="2" />
            <circle cx="15" cy="5.5" r="2" />
            <circle cx="15" cy="14.5" r="2" />
            <path d="M6.8 9.1L13.2 6.4M6.8 10.9L13.2 13.6" />
          </svg>
        </div>
        <CardTitle className="text-h2 tracking-tight">Sign in to Learnova</CardTitle>
        <CardDescription className="text-caption text-muted-foreground">
          Access your learning map, diagnostics, and tutor history
        </CardDescription>
      </CardHeader>

      {/* One-Click Demo Access */}
      <div className="px-6 pb-2">
        <div className="rounded-lg border border-border-strong bg-surface-elevated/60 p-3 text-left">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-1.5">
                <KeyRound className="h-3.5 w-3.5 text-accent-primary" strokeWidth={1.6} />
                <span className="font-mono text-[11px] font-medium text-foreground">
                  Demo workspace
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Pre-seeded account with courses and mastery telemetry
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={loading || demoLoading}
              onClick={handleQuickDemoSignIn}
              className="h-8 shrink-0 text-caption"
            >
              {demoLoading ? (
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 animate-spin rounded-full border-2 border-foreground/20 border-t-foreground" />
                  Signing in
                </span>
              ) : (
                "Launch demo"
              )}
            </Button>
          </div>
        </div>
      </div>

      <div className="relative my-3 px-6">
        <div className="absolute inset-0 flex items-center px-6">
          <div className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="bg-surface px-2 font-mono text-[11px] text-muted-foreground">
            or continue with email
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4 pt-1">
          <div className="space-y-1.5">
            <label htmlFor="email" className="font-mono text-[11px] text-muted-foreground">
              Email address
            </label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="bg-surface-elevated/70"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="password" className="font-mono text-[11px] text-muted-foreground">
              Password
            </label>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="bg-surface-elevated/70"
            />
          </div>

          <AnimatePresence>
            {error ? (
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: DURATION_FAST, ease: GENTLE_EASE }}
                role="alert"
                className="rounded-md border border-status-danger/30 bg-status-danger/10 p-3 text-caption text-status-danger"
              >
                {error}
              </motion.div>
            ) : null}
          </AnimatePresence>

          <Button
            type="submit"
            variant="primary"
            className="mt-2 w-full"
            disabled={loading || demoLoading}
          >
            {loading ? (
              <span className="inline-flex items-center gap-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-background/20 border-t-background" />
                Signing in...
              </span>
            ) : (
              <>
                Sign in
                <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
              </>
            )}
          </Button>

          <div className="flex items-center justify-center gap-1.5 pt-1 font-mono text-[11px] text-muted-foreground">
            <Shield className="h-3 w-3" strokeWidth={1.6} />
            <span>Protected workspace session</span>
          </div>
        </CardContent>
      </form>

      <CardFooter className="justify-center border-t border-border pb-5 pt-4">
        <p className="text-caption text-muted-foreground">
          No account yet?{" "}
          <Link
            href="/signup"
            className="font-medium text-foreground underline-offset-4 hover:text-accent-primary hover:underline"
          >
            Create an account
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-6 py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-grid-masked"
      />
      <PageContent className="w-full max-w-md">
        <React.Suspense
          fallback={
            <Card variant="glass" className="w-full max-w-md space-y-4 p-8">
              <Skeleton className="mx-auto h-10 w-10 rounded-md" />
              <Skeleton className="mx-auto h-6 w-40" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </Card>
          }
        >
          <LoginForm />
        </React.Suspense>
      </PageContent>
    </main>
  );
}
