"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, CheckCircle2, KeyRound, Shield, Sparkles, Terminal } from "lucide-react";
import { SNAPPY_SPRING, TACTILE_SPRING } from "@/lib/motion";
import {
  Badge,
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
import { PageTransition } from "@/components/shared/page-transition";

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
    <Card variant="glass" className="w-full max-w-md border-border/80 shadow-surface">
      <CardHeader className="text-center pb-4">
        <div className="flex items-center justify-center gap-2 mb-3">
          <Badge variant="accent" className="font-mono text-[11px] uppercase tracking-wider py-0.5 px-2.5">
            <Terminal className="h-3 w-3 mr-1 text-accent-violet" />
            v1.4 Gateway
          </Badge>
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-emerald-400/90 border border-emerald-500/20 bg-emerald-500/10 rounded-full px-2 py-0.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Online
          </span>
        </div>

        <motion.div
          whileHover={prefersReducedMotion ? undefined : { rotate: 8, scale: 1.08 }}
          whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
          transition={SNAPPY_SPRING}
          className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-gradient shadow-glow shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]"
        >
          <Sparkles className="h-5 w-5 text-white" />
        </motion.div>
        <CardTitle className="text-h2 tracking-tight">Welcome back</CardTitle>
        <CardDescription className="text-muted-foreground text-caption">
          Sign in to your Learnova AI workspace & learning twin
        </CardDescription>
      </CardHeader>

      {/* One-Click Demo Access Card */}
      <div className="px-6 pb-2">
        <motion.div
          whileHover={prefersReducedMotion ? undefined : { y: -1 }}
          transition={TACTILE_SPRING}
          className="relative overflow-hidden rounded-lg border border-accent-violet/30 bg-accent-violet/[0.06] p-3 text-left"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <KeyRound className="h-3.5 w-3.5 text-accent-violet" />
                <span className="font-mono text-[11px] font-semibold text-foreground uppercase tracking-wider">
                  One-Click Demo Account
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Prefilled test learner with completed concepts & streak data
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={loading || demoLoading}
              onClick={handleQuickDemoSignIn}
              className="shrink-0 text-caption h-8 font-medium shadow-sm hover:border-accent-violet/50"
            >
              {demoLoading ? (
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 animate-spin rounded-full border-2 border-white/20 border-t-white" />
                  Entering...
                </span>
              ) : (
                "Instant Demo"
              )}
            </Button>
          </div>
        </motion.div>
      </div>

      <div className="relative my-3 px-6">
        <div className="absolute inset-0 flex items-center px-6">
          <div className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-surface px-2 text-[10px] font-mono tracking-widest text-muted-foreground">
            or sign in with email
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4 pt-1">
          <div className="space-y-1.5">
            <label htmlFor="email" className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
              Email Address
            </label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="bg-surface-elevated/70 focus:ring-accent-violet/50"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="password"
                className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground"
              >
                Password
              </label>
            </div>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="bg-surface-elevated/70 focus:ring-accent-violet/50"
            />
          </div>

          <AnimatePresence>
            {error ? (
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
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
            className="w-full mt-2 font-medium shadow-glow"
            disabled={loading || demoLoading}
          >
            {loading ? (
              <span className="inline-flex items-center gap-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-white" />
                Signing in...
              </span>
            ) : (
              <>
                Sign in to Learnova
                <ArrowRight className="h-4 w-4 ml-1.5" />
              </>
            )}
          </Button>

          <div className="flex items-center justify-center gap-2 pt-1 font-mono text-[11px] text-muted-foreground">
            <Shield className="h-3 w-3 text-muted-foreground/80" />
            <span>Encrypted with HS256 JWT & httpOnly storage</span>
          </div>
        </CardContent>
      </form>

      <CardFooter className="justify-center border-t border-border pt-4 pb-5">
        <p className="text-caption text-muted-foreground">
          Don&apos;t have an account?{" "}
          <Link
            href="/signup"
            className="text-foreground font-medium underline-offset-4 hover:underline hover:text-accent-blue"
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
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background bg-radial-spotlight px-6 py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-grid-masked"
      />
      <PageTransition className="w-full max-w-md">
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
      </PageTransition>
    </main>
  );
}
