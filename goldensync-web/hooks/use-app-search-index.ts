"use client";

// WHAT: Build client search hits from live subjects + lazy plan/notes.
// HOW: On first open, fetch subject details + all notes; cache until refresh.
// SCREEN: Command palette.
// RISK: Medium — N+1 detail fetches; only when palette opens.

/**
 * Client search index for command palette.
 */

import * as React from "react";

import { useLiveData } from "@/hooks/use-live-data";
import { fetchAllPlanNotes } from "@/lib/api/notes";
import { fetchSubjectDetail } from "@/lib/api/subjects";
import {
  buildNavHits,
  type SearchHit,
} from "@/lib/domain/app-search";

export type UseAppSearchIndexResult = {
  hits: SearchHit[];
  loading: boolean;
  error: string | null;
  ensureLoaded: () => void;
};

/** Lazy index — call ensureLoaded when the palette opens. */
export function useAppSearchIndex(
  activeSubjectId?: string | null,
): UseAppSearchIndexResult {
  const live = useLiveData();
  const [planHits, setPlanHits] = React.useState<SearchHit[]>([]);
  const [noteHits, setNoteHits] = React.useState<SearchHit[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const loadedFor = React.useRef<string | null>(null);

  const subjectHits = React.useMemo<SearchHit[]>(() => {
    return live.subjects.map((s) => ({
      id: `subject-${s.id}`,
      kind: "subject" as const,
      label: s.courseCode,
      detail: s.title,
      href: `/subjects/${s.id}/overview`,
      haystack: `${s.courseCode} ${s.title}`,
    }));
  }, [live.subjects]);

  const navHits = React.useMemo(
    () => buildNavHits(activeSubjectId ?? live.subjects[0]?.id ?? null),
    [activeSubjectId, live.subjects],
  );

  const ensureLoaded = React.useCallback(() => {
    if (!live.signedIn) return;
    const key = `${live.activeSemesterId ?? "none"}:${live.subjects.map((s) => s.id).join(",")}`;
    if (loadedFor.current === key) return;

    let cancelled = false;
    setLoading(true);
    setError(null);
    void (async () => {
      try {
        const [details, notes] = await Promise.all([
          Promise.all(
            live.subjects.map(async (s) => {
              try {
                return await fetchSubjectDetail(s.id);
              } catch {
                return null;
              }
            }),
          ),
          fetchAllPlanNotes().catch(() => []),
        ]);
        if (cancelled) return;

        const plans: SearchHit[] = [];
        for (const detail of details) {
          if (!detail) continue;
          for (const w of detail.planWeeks) {
            const topic = (w.topic ?? "").trim();
            if (!topic) continue;
            plans.push({
              id: `plan-${detail.id}-w${w.weekNumber}`,
              kind: "plan",
              label: `${detail.courseCode} · Week ${w.weekNumber}`,
              detail: topic,
              href: `/subjects/${detail.id}/checklist-plan`,
              haystack: `${detail.courseCode} ${detail.title} week ${w.weekNumber} ${topic}`,
            });
          }
        }

        const notesMapped: SearchHit[] = notes.map((n) => ({
          id: `note-${n.id}`,
          kind: "note" as const,
          label: n.title || "Untitled note",
          detail: [n.courseCode, n.topic].filter(Boolean).join(" · ") || "Note",
          href: n.subjectId
            ? `/notes?subject=${encodeURIComponent(n.subjectId)}`
            : "/notes",
          haystack: `${n.title} ${n.topic} ${n.body} ${n.courseCode ?? ""} ${n.subjectTitle ?? ""}`,
        }));

        setPlanHits(plans);
        setNoteHits(notesMapped);
        loadedFor.current = key;
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Search index failed.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [live.signedIn, live.activeSemesterId, live.subjects]);

  const hits = React.useMemo(
    () => [...navHits, ...subjectHits, ...planHits, ...noteHits],
    [navHits, subjectHits, planHits, noteHits],
  );

  return { hits, loading, error, ensureLoaded };
}
