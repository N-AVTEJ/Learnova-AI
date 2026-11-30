"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Shield, Sparkles, Terminal } from "lucide-react";
import { SNAPPY_SPRING } from "@/lib/motion";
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
} from "@/components/ui";
import { PageTransition } from "@/components/shared/page-transition";

export default function SignUpPage() {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();

  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const hasLength = password.length >= 8;
  const hasMixed = /[A-Z]/.test(password) && /[0-9!@#$%^&*]/.test(password);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          email,
          password,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.detail || "Unable to create account.");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign up.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background bg-radial-spotlight px-6 py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-grid-masked"
      />
      <PageTransition className="w-full max-w-md">
        <Card variant="glass" className="w-full max-w-md border-border/80 shadow-surface">
          <CardHeader className="text-center pb-4">
            <div className="flex items-center justify-center gap-2 mb-3">
              <Badge variant="accent" className="font-mono text-[11px] uppercase tracking-wider py-0.5 px-2.5">
                <Terminal className="h-3 w-3 mr-1 text-accent-violet" />
                Adaptive Twin
              </Badge>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-blue-400/90 border border-blue-500/20 bg-blue-500/10 rounded-full px-2 py-0.5">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
                Deterministic DAG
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
            <CardTitle className="text-h2 tracking-tight">Create your account</CardTitle>
            <CardDescription className="text-muted-foreground text-caption">
              Initialize your personalized learning twin and concept map
            </CardDescription>
          </CardHeader>

          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4 pt-1">
              <div className="space-y-1.5">
                <label
                  htmlFor="fullName"
                  className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground"
                >
                  Full Name
                </label>
                <Input
                  id="fullName"
                  type="text"
                  placeholder="Ada Lovelace"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  autoComplete="name"
                  className="bg-surface-elevated/70 focus:ring-accent-violet/50"
                />
              </div>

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
                <label
                  htmlFor="password"
                  className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground"
                >
                  Password
                </label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  className="bg-surface-elevated/70 focus:ring-accent-violet/50"
                />
                {password.length > 0 ? (
                  <div className="flex items-center gap-3 pt-1 text-[11px] font-mono">
                    <span className={`inline-flex items-center gap-1 ${hasLength ? "text-emerald-400" : "text-muted-foreground"}`}>
                      <Check className="h-3 w-3" /> 8+ chars
                    </span>
                    <span className={`inline-flex items-center gap-1 ${hasMixed ? "text-emerald-400" : "text-muted-foreground"}`}>
                      <Check className="h-3 w-3" /> Uppercase & symbol/num
                    </span>
                  </div>
                ) : null}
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
                disabled={loading}
              >
                {loading ? (
                  <span className="inline-flex items-center gap-2">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-white" />
                    Creating account...
                  </span>
                ) : (
                  <>
                    Initialize Learning Twin
                    <ArrowRight className="h-4 w-4 ml-1.5" />
                  </>
                )}
              </Button>

              <div className="flex items-center justify-center gap-2 pt-1 font-mono text-[11px] text-muted-foreground">
                <Shield className="h-3 w-3 text-muted-foreground/80" />
                <span>Zero third-party tracking · SQLite encrypted storage</span>
              </div>
            </CardContent>
          </form>

          <CardFooter className="justify-center border-t border-border pt-4 pb-5">
            <p className="text-caption text-muted-foreground">
              Already have an account?{" "}
              <Link
                href="/login"
                className="text-foreground font-medium underline-offset-4 hover:underline hover:text-accent-blue"
              >
                Sign in
              </Link>
            </p>
          </CardFooter>
        </Card>
      </PageTransition>
    </main>
  );
}