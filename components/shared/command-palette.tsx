"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { SNAPPY_SPRING } from "@/lib/motion";
import {
  BarChart3,
  Bot,
  ClipboardCheck,
  Home,
  LayoutDashboard,
  Network,
  Play,
  Search,
  Sparkles,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/utils";

interface CourseSummary {
  id: string;
  title: string;
  slug?: string;
}

interface CommandItem {
  id: string;
  label: string;
  hint: string;
  group: "Navigate" | "Quick Actions";
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  keywords?: string;
}

const DEFAULT_COURSES: CourseSummary[] = [
  { id: "python-dsa", title: "Python & Data Structures" },
  { id: "algorithms", title: "Algorithms & Graphs" },
];

const NAV_COMMANDS: CommandItem[] = [
  {
    id: "nav-dashboard",
    label: "Dashboard",
    hint: "Overview & active courses",
    group: "Navigate",
    href: "/dashboard",
    icon: LayoutDashboard,
    keywords: "home overview courses mastery",
  },
  {
    id: "nav-twin",
    label: "Learning Twin",
    hint: "Interactive knowledge graph",
    group: "Navigate",
    href: "/knowledge-graph",
    icon: Network,
    keywords: "graph concepts prerequisites",
  },
  {
    id: "nav-analytics",
    label: "Analytics",
    hint: "Trends & topic scores",
    group: "Navigate",
    href: "/analytics",
    icon: BarChart3,
    keywords: "charts metrics progress",
  },
  {
    id: "nav-tutor",
    label: "AI Tutor",
    hint: "Streamed explanations & drills",
    group: "Navigate",
    href: "/tutor",
    icon: Bot,
    keywords: "chat gemini practice",
  },
  {
    id: "nav-assessments",
    label: "Assessments",
    hint: "Adaptive diagnostic quizzes",
    group: "Navigate",
    href: "/assessments",
    icon: ClipboardCheck,
    keywords: "quiz test challenge",
  },
  {
    id: "nav-home",
    label: "Landing Page",
    hint: "Platform overview",
    group: "Navigate",
    href: "/",
    icon: Home,
    keywords: "landing hero",
  },
];

export function CommandPalette() {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [courses, setCourses] = useState<CourseSummary[]>(DEFAULT_COURSES);
  const loadedCoursesRef = useRef(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    const onCustomOpen = () => setOpen(true);

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("learnova:open-command-palette", onCustomOpen);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("learnova:open-command-palette", onCustomOpen);
    };
  }, []);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setActiveIndex(0);
      return;
    }

    const focusTimer = setTimeout(() => {
      inputRef.current?.focus();
    }, 20);

    if (!loadedCoursesRef.current) {
      apiFetch<CourseSummary[]>("/api/courses")
        .then((res) => {
          if (Array.isArray(res) && res.length > 0) {
            loadedCoursesRef.current = true;
            setCourses(res);
          }
        })
        .catch(() => {
          // Keep default course quick actions if unauthenticated or offline
        });
    }

    return () => clearTimeout(focusTimer);
  }, [open]);

  const allItems = useMemo<CommandItem[]>(() => {
    const courseActions: CommandItem[] = courses.map((course) => ({
      id: `action-assess-${course.id}`,
      label: `Start assessment: ${course.title}`,
      hint: "Adaptive diagnostic",
      group: "Quick Actions",
      href: `/assessments?course=${encodeURIComponent(course.slug || course.id)}`,
      icon: Play,
      keywords: `assessment quiz start ${course.title}`,
    }));

    const tutorActions: CommandItem[] = [
      {
        id: "action-tutor-trees",
        label: "Study with AI Tutor: Binary Trees",
        hint: "Open guided session",
        group: "Quick Actions",
        href: "/tutor?topic=Binary%20Trees",
        icon: Sparkles,
        keywords: "tutor binary trees study",
      },
      {
        id: "action-tutor-dp",
        label: "Study with AI Tutor: Dynamic Programming",
        hint: "Open guided session",
        group: "Quick Actions",
        href: "/tutor?topic=Dynamic%20Programming",
        icon: Sparkles,
        keywords: "tutor dynamic programming dp study",
      },
    ];

    return [...NAV_COMMANDS, ...courseActions, ...tutorActions];
  }, [courses]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems;
    return allItems.filter((item) => {
      const haystack = `${item.label} ${item.hint} ${item.keywords ?? ""}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [allItems, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, filteredItems.length]);

  const runItem = useCallback(
    (item: CommandItem) => {
      setOpen(false);
      router.push(item.href);
    },
    [router]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (filteredItems.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filteredItems.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev - 1 < 0 ? filteredItems.length - 1 : prev - 1
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = filteredItems[activeIndex];
      if (target) runItem(target);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        onKeyDown={handleKeyDown}
        className="max-w-xl p-0 overflow-hidden gap-0"
      >
        <DialogHeader className="sr-only">
          <DialogTitle>Command Palette</DialogTitle>
          <DialogDescription>
            Quickly navigate pages or launch assessments and tutor sessions.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-3 border-b border-border px-4 py-3">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <Input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a page or start an assessment..."
            aria-label="Command palette search"
            className="border-0 bg-transparent px-0 h-8 focus-visible:ring-0 focus-visible:shadow-none focus-visible:border-transparent"
          />
          <kbd className="hidden sm:inline-flex items-center rounded border border-border-strong bg-surface-elevated px-1.5 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
            Esc
          </kbd>
        </div>

        <div
          role="listbox"
          aria-label="Command results"
          className="max-h-80 overflow-y-auto p-2 space-y-1"
        >
          {filteredItems.length === 0 ? (
            <p className="py-8 text-center text-body text-muted-foreground">
              No matching commands found.
            </p>
          ) : (
            filteredItems.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = idx === activeIndex;
              const showGroupHeader =
                idx === 0 || filteredItems[idx - 1].group !== item.group;

              return (
                <div key={item.id}>
                  {showGroupHeader ? (
                    <div className="px-2.5 pt-2 pb-1 text-caption font-medium text-muted-foreground">
                      {item.group}
                    </div>
                  ) : null}
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => runItem(item)}
                    className={cn(
                      "relative isolate flex w-full items-center justify-between gap-3 rounded-md px-3 py-2.5 text-left transition-colors",
                      isSelected
                        ? "text-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {isSelected ? (
                      <motion.span
                        layoutId="cmd-active-pill"
                        transition={
                          prefersReducedMotion ? { duration: 0 } : SNAPPY_SPRING
                        }
                        className="absolute inset-0 -z-10 rounded-md border border-accent-violet/40 bg-accent-violet/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                      />
                    ) : null}
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0 transition-colors",
                          isSelected ? "text-purple-300" : "text-muted-foreground"
                        )}
                      />
                      <span className="truncate text-body font-medium text-foreground">
                        {item.label}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-muted-foreground shrink-0">
                      {item.hint}
                    </span>
                  </button>
                </div>
              );
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
