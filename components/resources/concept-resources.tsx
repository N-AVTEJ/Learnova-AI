"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Youtube } from "lucide-react";

import { Card, Skeleton } from "@/components/ui";
import { apiFetch } from "@/lib/api";

interface ConceptResource {
  video_id: string;
  title: string;
  thumbnail_url: string | null;
  channel_title: string;
  url: string;
}

interface ConceptResourcesProps {
  conceptId: string;
  compact?: boolean;
}

export function ConceptResources({
  conceptId,
  compact = false,
}: ConceptResourcesProps) {
  const [resources, setResources] = useState<ConceptResource[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setResources([]);
    setState("loading");

    apiFetch<ConceptResource[]>(
      `/api/resources/${encodeURIComponent(conceptId)}`,
      { signal: controller.signal }
    )
      .then((data) => {
        if (active) {
          setResources(data);
          setState("ready");
        }
      })
      .catch((error: unknown) => {
        if (active && !(error instanceof Error && error.name === "AbortError")) {
          setState("error");
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [conceptId]);

  const visibleResources = resources.slice(0, compact ? 3 : 4);

  return (
    <section className="space-y-2.5" aria-labelledby={`resources-${conceptId}`}>
      <h4
        id={`resources-${conceptId}`}
        className="flex items-center gap-1.5 text-caption font-semibold text-muted-foreground"
      >
        <Youtube className="h-3.5 w-3.5 text-red-300" aria-hidden="true" />
        Learn more
      </h4>

      {state === "loading" ? (
        <div className="space-y-2" role="status" aria-label="Loading learning resources">
          {Array.from({ length: compact ? 2 : 3 }, (_, index) => (
            <Card
              key={index}
              variant="elevated"
              className="flex items-center gap-3 p-2.5"
            >
              <Skeleton className="h-14 w-24 shrink-0 rounded-md" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3 w-2/3" />
              </div>
            </Card>
          ))}
        </div>
      ) : state === "error" ? (
        <p role="status" className="rounded-md border border-border bg-surface/40 p-3 text-caption text-muted-foreground">
          Learning resources are unavailable right now.
        </p>
      ) : visibleResources.length === 0 ? (
        <p role="status" className="rounded-md border border-border bg-surface/40 p-3 text-caption text-muted-foreground">
          No resources found yet.
        </p>
      ) : (
        <div className="space-y-2">
          {visibleResources.map((resource) => (
            <a
              key={resource.video_id}
              href={resource.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${resource.title} on YouTube by ${resource.channel_title}`}
              className="block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-violet focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              <Card
                variant="elevated"
                interactive
                className="flex items-center gap-3 p-2.5"
              >
                <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-md bg-surface">
                  {resource.thumbnail_url ? (
                    <Image
                      src={resource.thumbnail_url}
                      alt=""
                      fill
                      sizes="96px"
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <Youtube className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 space-y-1">
                  <p className="line-clamp-2 text-caption font-medium text-foreground">
                    {resource.title}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {resource.channel_title}
                  </p>
                </div>
              </Card>
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
