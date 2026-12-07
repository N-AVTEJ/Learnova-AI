"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Shield } from "lucide-react";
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
} from "@/components/ui";
import { PageContent } from "@/components/shared/page-transition";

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
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-6 py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-grid-masked"
      />
      <PageContent className="w-full max-w-md">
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
            <CardTitle className="text-h2 tracking-tight">Create your account</CardTitle>
            <CardDescription className="text-caption text-muted-foreground">
              Set up your personal learning map and diagnostic history
            </CardDescription>
          </CardHeader>

          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4 pt-1">
              <div className="space-y-1.5">
                <label htmlFor="fullName" className="font-mono text-[11px] text-muted-foreground">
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
                  className="bg-surface-elevated/70"
                />
              </div>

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
                  minLength={6}
                  autoComplete="new-password"
                  className="bg-surface-elevated/70"
                />
                <AnimatePresence>
                  {password.length > 0 ? (
                    <motion.div
                      initial={prefersReducedMotion ? false : { opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
                      transition={{ duration: DURATION_FAST, ease: GENTLE_EASE }}
                      className="flex items-center gap-3 pt-1 font-mono text-[11px]"
                    >
                      <span
                        className={`inline-flex items-center gap-1 transition-colors ${
                          hasLength ? "text-accent-primary" : "text-muted-foreground"
                        }`}
                      >
                        <Check className="h-3 w-3" strokeWidth={1.8} /> 8+ chars
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 transition-colors ${
                          hasMixed ? "text-accent-primary" : "text-muted-foreground"
                        }`}
                      >
                        <Check className="h-3 w-3" strokeWidth={1.8} /> Uppercase & symbol/num
                      </span>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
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
                disabled={loading}
              >
                {loading ? (
                  <span className="inline-flex items-center gap-2">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-background/20 border-t-background" />
                    Creating account...
                  </span>
                ) : (
                  <>
                    Create account
                    <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
                  </>
                )}
              </Button>

              <div className="flex items-center justify-center gap-1.5 pt-1 font-mono text-[11px] text-muted-foreground">
                <Shield className="h-3 w-3" strokeWidth={1.6} />
                <span>Private workspace for your learning data</span>
              </div>
            </CardContent>
          </form>

          <CardFooter className="justify-center border-t border-border pb-5 pt-4">
            <p className="text-caption text-muted-foreground">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-medium text-foreground underline-offset-4 hover:text-accent-primary hover:underline"
              >
                Sign in
              </Link>
            </p>
          </CardFooter>
        </Card>
      </PageContent>
    </main>
  );
}
