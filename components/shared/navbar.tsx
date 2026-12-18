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
  { href: "/tutor", label: "Tutor", icon: Bot },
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
    <header className="sticky top-0 z-40 border-b border-border bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="group flex items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary/60"
        >
          <motion.div
            aria-hidden="true"
            tabIndex={-1}
            whileTap={{ scale: 0.94 }}
            transition={SNAPPY_SPRING}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-border-strong bg-surface-elevated"
          >
            <svg
              viewBox="0 0 20 20"
              className="h-4 w-4 text-accent-primary"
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
          </motion.div>
          <span className="text-[15px] font-semibold tracking-tight text-foreground">
            Learnova
          </span>
        </Link>

        {/* Desktop nav */}
        <nav
          aria-label="Primary navigation"
          className="hidden xl:flex items-center gap-1"
        >
          {AUTH_LINKS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative isolate inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-caption font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary/60",
                  active
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent-primary/[0.06]"
                )}
              >
                {active ? (
                  <motion.span
                    layoutId="navbar-active-pill"
                    transition={
                      prefersReducedMotion ? { duration: 0 } : SNAPPY_SPRING
                    }
                    className="absolute inset-0 -z-10 rounded-md border border-border-strong bg-surface-elevated"
                  />
                ) : null}
                <Icon
                  className={cn(
                    "h-3.5 w-3.5 shrink-0 transition-colors",
                    active ? "text-accent-primary" : "text-current"
                  )}
                  strokeWidth={1.6}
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
            className="ml-2 inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1 text-caption text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary/60"
          >
            <Search className="h-3.5 w-3.5" strokeWidth={1.6} />
            <kbd className="font-mono text-[11px] tracking-tight">⌘K</kbd>
          </button>
          {userEmail ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSignOut}
              className="ml-1"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.6} />
              Sign out
            </Button>
          ) : (
            <div className="ml-2 flex items-center gap-2">
              <Button variant="ghost" size="sm" asChild>
                <Link href="/login">Sign in</Link>
              </Button>
              <Button variant="primary" size="sm" asChild>
                <Link href="/signup">Get started</Link>
              </Button>
            </div>
          )}
        </nav>

        {/* Mobile menu toggle */}
        <div className="flex xl:hidden items-center gap-1.5">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Open command palette"
            onClick={() =>
              window.dispatchEvent(new CustomEvent("learnova:open-command-palette"))
            }
          >
            <Search className="h-4 w-4" strokeWidth={1.6} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Toggle navigation"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? (
              <X className="h-4 w-4" strokeWidth={1.6} />
            ) : (
              <Menu className="h-4 w-4" strokeWidth={1.6} />
            )}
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
            transition={{ duration: 0.2, ease: GENTLE_EASE }}
            className="overflow-hidden border-t border-border bg-background/95 backdrop-blur-md xl:hidden"
          >
            <div className="flex flex-col gap-1 px-4 py-3">
              {AUTH_LINKS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-md px-3 py-2 text-body transition-colors",
                      active
                        ? "border border-border-strong bg-surface-elevated text-foreground"
                        : "text-muted-foreground hover:bg-accent-primary/[0.06] hover:text-foreground"
                    )}
                  >
                    <Icon
                      className={cn("h-4 w-4", active && "text-accent-primary")}
                      strokeWidth={1.6}
                    />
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
                  <LogOut className="h-4 w-4" strokeWidth={1.6} />
                  Sign out
                </Button>
              ) : (
                <div className="mt-2 flex flex-col gap-2 border-t border-border pt-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    asChild
                    onClick={() => setMobileOpen(false)}
                  >
                    <Link href="/login">Sign in</Link>
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    asChild
                    onClick={() => setMobileOpen(false)}
                  >
                    <Link href="/signup">Get started</Link>
                  </Button>
                </div>
              )}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
