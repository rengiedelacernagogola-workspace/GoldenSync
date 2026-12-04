"use client";

// WHAT: In-app command search — subjects, plan topics, notes, nav.
// SCREEN: Ctrl/Cmd+K or TopBar search; overlay above app chrome.
// HOW: Client index via useAppSearchIndex; filterSearchHits.
// RISK: Low.

/**
 * App command palette (client-side search).
 */

import { BookOpen, CalendarDays, FileText, Navigation, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";

import { Backdrop } from "@/components/core/backdrop";
import { Modal } from "@/components/core/modal";
import { FieldTooltip } from "@/components/ui/tooltip";
import { useAppSearchIndex } from "@/hooks/use-app-search-index";
import {
  filterSearchHits,
  type SearchHit,
  type SearchHitKind,
} from "@/lib/domain/app-search";
import {
  OPEN_COMMAND_PALETTE_EVENT,
} from "@/lib/events/app-events";
import { FIELD_PLACEHOLDERS } from "@/lib/ui/field-placeholders";
import { cn } from "@/lib/utils";

const KIND_ICON: Record<SearchHitKind, React.ReactNode> = {
  subject: <BookOpen className="size-3.5" aria-hidden />,
  plan: <CalendarDays className="size-3.5" aria-hidden />,
  note: <FileText className="size-3.5" aria-hidden />,
  nav: <Navigation className="size-3.5" aria-hidden />,
};

const KIND_LABEL: Record<SearchHitKind, string> = {
  subject: "Subjects",
  plan: "Study weeks",
  note: "Notes",
  nav: "Go to",
};

export type AppCommandPaletteProps = {
  activeSubjectId?: string | null;
};

/** Global search dialog — listens for open event + Ctrl/Cmd+K. */
export function AppCommandPalette({
  activeSubjectId = null,
}: AppCommandPaletteProps) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [activeIndex, setActiveIndex] = React.useState(0);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const { hits, loading, error, ensureLoaded } = useAppSearchIndex(activeSubjectId);

  const filtered = React.useMemo(
    () => filterSearchHits(hits, query, 48),
    [hits, query],
  );

  React.useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  React.useEffect(() => {
    function onOpen() {
      setOpen(true);
      setQuery("");
      ensureLoaded();
    }
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpen();
      }
    }
    window.addEventListener(OPEN_COMMAND_PALETTE_EVENT, onOpen);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(OPEN_COMMAND_PALETTE_EVENT, onOpen);
      window.removeEventListener("keydown", onKey);
    };
  }, [ensureLoaded]);

  React.useEffect(() => {
    if (!open) return;
    const handle = window.setTimeout(() => inputRef.current?.focus(), 0);
    return () => window.clearTimeout(handle);
  }, [open]);

  function close() {
    setOpen(false);
    setQuery("");
  }

  function go(hit: SearchHit) {
    close();
    router.push(hit.href);
  }

  const grouped = React.useMemo(() => {
    const order: SearchHitKind[] = ["nav", "subject", "plan", "note"];
    const map = new Map<SearchHitKind, SearchHit[]>();
    for (const h of filtered) {
      const list = map.get(h.kind) ?? [];
      list.push(h);
      map.set(h.kind, list);
    }
    return order
      .map((kind) => ({ kind, items: map.get(kind) ?? [] }))
      .filter((g) => g.items.length > 0);
  }, [filtered]);

  const flat = filtered;

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(flat.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const hit = flat[activeIndex];
      if (hit) go(hit);
    } else if (e.key === "Escape") {
      e.preventDefault();
      close();
    }
  }

  if (!open) return null;

  let running = 0;

  return (
    <>
      <Backdrop onDismiss={close} className="z-[70]" />
      <div className="fixed inset-0 z-[71] flex items-start justify-center px-space-2 pt-[8vh] sm:px-space-6 sm:pt-[12vh]">
        <Modal
          title="Search"
          description="Subjects, study weeks, notes, and pages"
          hasDescription
          hasFooter={false}
          onClose={close}
          className="w-full max-w-lg shadow-xl"
          data-slot="gs-command-palette"
        >
          <div className="flex w-full min-w-0 flex-col gap-space-3 py-space-3 sm:py-space-4">
            <FieldTooltip tip={FIELD_PLACEHOLDERS.commandSearch}>
              <div className="flex items-center gap-space-2 rounded-[14px] border border-[var(--glass-input-border)] bg-[var(--glass-input-bg)] px-space-3 text-white">
                <Search className="size-4 shrink-0 text-text-muted" aria-hidden />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={onKeyDown}
                  placeholder={FIELD_PLACEHOLDERS.commandSearch}
                  className="h-11 w-full min-w-0 bg-transparent text-body-sm text-text-primary outline-none placeholder:text-text-muted"
                  aria-label="Search"
                />
                <kbd className="hidden shrink-0 rounded border border-border-subtle px-1.5 py-0.5 text-ui-sm text-text-muted sm:inline">
                  Esc
                </kbd>
              </div>
            </FieldTooltip>

            {error ? (
              <p className="text-caption text-status-error" role="alert">
                {error}
              </p>
            ) : null}
            {loading ? (
              <p className="text-caption text-text-muted">Indexing…</p>
            ) : null}

            <div className="max-h-[min(55dvh,360px)] overflow-y-auto overscroll-contain">
              {flat.length === 0 ? (
                <p className="px-space-2 py-space-6 text-center text-body-sm text-text-muted">
                  No matches
                </p>
              ) : (
                grouped.map((group) => (
                  <div key={group.kind} className="mb-space-3">
                    <p className="px-space-2 pb-space-1 text-caption uppercase tracking-wide text-text-muted">
                      {KIND_LABEL[group.kind]}
                    </p>
                    <ul className="flex flex-col gap-0.5">
                      {group.items.map((hit) => {
                        const index = running++;
                        const active = index === activeIndex;
                        return (
                          <li key={hit.id}>
                            <button
                              type="button"
                              onMouseEnter={() => setActiveIndex(index)}
                              onClick={() => go(hit)}
                              className={cn(
                                "flex min-h-11 w-full items-start gap-space-2 rounded-md px-space-2 py-space-2.5 text-left sm:min-h-0 sm:py-space-2",
                                active
                                  ? "bg-bg-muted text-text-primary"
                                  : "text-text-secondary hover:bg-bg-muted/60",
                              )}
                            >
                              <span className="mt-0.5 text-text-muted">
                                {KIND_ICON[hit.kind]}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-body-sm font-medium text-text-primary">
                                  {hit.label}
                                </span>
                                <span className="block truncate text-caption text-text-muted">
                                  {hit.detail}
                                </span>
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))
              )}
            </div>
          </div>
        </Modal>
      </div>
    </>
  );
}
