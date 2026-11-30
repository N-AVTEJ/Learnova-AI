"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  LogOut,
  Menu,
  Search,
  X,
  LayoutDashboard,
  Bot,
  ClipboardCheck,
  Network,
  BarChart3,
  BookOpenCheck,
} from "lucide-react";
import { Button } from "@/components/ui";
import { GENTLE_EASE, SNAPPY_SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface NavbarProps {
  userEmail?: string | null;
}

const AUTH_LINKS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/knowledge-graph", label: "Learning Twin", icon: Network },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/tutor", label: "AI Tutor", icon: Bot },
  { href: "/assessments", label: "Assessments", icon: ClipboardCheck },
];

export function Navbar({ userEmail }: NavbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    setMobileOpen(false);
    router.push("/login");
    router.refresh();
  }

  return (
    <motion.header
      initial={prefersReducedMotion ? false : { opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
      className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-2xl"
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 group rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-violet/60"
        >
          <motion.div
            whileHover={
              prefersReducedMotion ? undefined : { rotate: 8, scale: 1.06 }
            }
            whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
            transition={SNAPPY_SPRING}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-gradient shadow-glow shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]"
          >
            <BookOpenCheck className="h-[18px] w-[18px] text-[#172016]" />
          </motion.div>
          <span className="text-h3 tracking-tight text-foreground">
            Learnova<span className="ml-1 text-muted-foreground">/</span>
            <span className="ml-1 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-accent-violet">
              Learn
            </span>
          </span>
        </Link>

        {/* Desktop nav */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-1 lg:gap-1.5"
        >
          {AUTH_LINKS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative isolate inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-caption lg:px-3 lg:text-body transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-violet/60",
                  active
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-white/[0.04]"
                )}
              >
                {active ? (
                  <motion.span
                    layoutId="navbar-active-pill"
                    transition={
                      prefersReducedMotion ? { duration: 0 } : SNAPPY_SPRING
                    }
                    className="absolute inset-0 -z-10 rounded-md border border-border-strong bg-surface-elevated shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                  />
                ) : null}
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0 transition-colors",
                    active ? "text-purple-300" : "text-current"
                  )}
                />
                {item.label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() =>
              window.dispatchEvent(new CustomEvent("learnova:open-command-palette"))
            }
            aria-label="Open command palette"
            className="ml-1 inline-flex items-center gap-1.5 rounded-md border border-border bg-surface-elevated/70 px-2.5 py-1 text-caption text-muted-foreground transition-all hover:border-border-strong hover:text-foreground hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-violet/60"
          >
            <Search className="h-3.5 w-3.5" />
            <kbd className="font-mono text-[11px] tracking-tight">⌘K</kbd>
          </button>
          {userEmail ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSignOut}
              className="ml-1 lg:ml-2"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          ) : (
            <div className="ml-2 flex items-center gap-2">
              <Button variant="ghost" size="sm" asChild>
                <Link href="/login">Sign in</Link>
              </Button>
              <Button variant="primary" size="sm" asChild className="shadow-glow">
                <Link href="/signup">Get Started</Link>
              </Button>
            </div>
          )}
        </nav>

        {/* Mobile menu toggle */}
        <div className="flex lg:hidden items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Open command palette"
            onClick={() =>
              window.dispatchEvent(new CustomEvent("learnova:open-command-palette"))
            }
          >
            <Search className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Toggle navigation"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {/* Mobile drawer */}
      <AnimatePresence initial={false}>
        {mobileOpen ? (
          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 0, height: 0 }
            }
            animate={{ opacity: 1, height: "auto" }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, height: 0 }
            }
            transition={{ duration: 0.22, ease: GENTLE_EASE }}
            className="overflow-hidden border-t border-border bg-background/95 backdrop-blur-xl lg:hidden"
          >
            <div className="flex flex-col gap-1.5 px-4 py-3">
              {AUTH_LINKS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-2 rounded-md px-3 py-2 text-body transition-colors",
                      active
                        ? "bg-surface-elevated text-foreground border border-border-strong"
                        : "text-muted-foreground hover:text-foreground hover:bg-white/[0.04]"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
              {userEmail ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleSignOut}
                  className="mt-1 justify-start"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </Button>
              ) : (
                <div className="mt-2 flex flex-col gap-2 pt-2 border-t border-border">
                  <Button variant="ghost" size="sm" asChild onClick={() => setMobileOpen(false)}>
                    <Link href="/login">Sign in</Link>
                  </Button>
                  <Button variant="primary" size="sm" asChild onClick={() => setMobileOpen(false)}>
                    <Link href="/signup">Get Started</Link>
                  </Button>
                </div>
              )}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.header>
  );
}
