"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, CheckCircle2, Shield, Sparkles, Terminal } from "lucide-react";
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

  const passwordLength = password.length;
  const passwordValid = passwordLength >= 6;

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
                v1.4 Provisioning
              </Badge>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-emerald-400/90 border border-emerald-500/20 bg-emerald-500/10 rounded-full px-2 py-0.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Ready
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
              Initialize your structured learning twin & concept telemetry
            </CardDescription>
          </CardHeader>

          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label
                  htmlFor="fullName"
                  className="text-caption text-muted-foreground"
                >
                  Full name
                </label>
                <Input
                  id="fullName"
                  type="text"
                  placeholder="Ada Lovelace"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  autoComplete="name"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="email"
                  className="text-caption text-muted-foreground"
                >
                  Email
                </label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="password"
                    className="text-caption text-muted-foreground"
                  >
                    Password
                  </label>
                  {passwordLength > 0 && (
                    <span className={`text-[11px] font-mono ${passwordValid ? "text-emerald-400" : "text-amber-400"}`}>
                      {passwordValid ? "Secure length" : `${6 - passwordLength} more required`}
                    </span>
                  )}
                </div>
                <Input
                  id="password"
                  type="password"
                  placeholder="Minimum 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  autoComplete="new-password"
                />
                {passwordLength > 0 && (
                  <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
                    <motion.div
                      className={`h-full ${passwordValid ? "bg-emerald-400" : "bg-amber-400"}`}
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, (passwordLength / 8) * 100)}%` }}
                      transition={TACTILE_SPRING}
                    />
                  </div>
                )}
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
                className="w-full"
                disabled={loading}
              >
                {loading ? "Provisioning workspace..." : "Create account"}
                {!loading ? <ArrowRight className="h-4 w-4" /> : null}
              </Button>

              <div className="flex items-center justify-center gap-1.5 pt-1 text-center font-mono text-[11px] text-muted-foreground/75">
                <Shield className="h-3 w-3 text-accent-violet" />
                <span>Deterministic encryption & local session storage</span>
              </div>
            </CardContent>
          </form>

          <CardFooter className="justify-center border-t border-border pt-6">
            <p className="text-caption text-muted-foreground">
              Already have an account?{" "}
              <Link
                href="/login"
                className="text-foreground underline-offset-4 hover:underline"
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
