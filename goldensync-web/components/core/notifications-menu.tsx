"use client";

// WHAT: Bell in top bar listing recent activity (subjects, semesters, notes).
// HOW: loadActivities on open; refreshKey from parent bumps list after actions.
// RISK: Low — delete is per-item only, not bulk clear.

/**
 * NotificationsMenu — bell + dropdown of system activities.
 */

import {
  ArrowDownUp,
  AlarmClock,
  Bell,
  BookOpen,
  CalendarDays,
  NotebookPen,
  Trash2,
  User,
} from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";

import { Button } from "@/components/core/button";
import { Menu } from "@/components/core/menu";
import {
  deleteActivity,
  formatActivityTime,
  loadActivities,
  markActivitiesRead,
  type ActivityItem,
  type ActivityKind,
  unreadActivityCount,
} from "@/lib/activity/activity-log";
import {
  fetchReminders,
  type ReminderItem,
} from "@/lib/api/reminders";
import { cn } from "@/lib/utils";

export interface NotificationsMenuProps {
  className?: string;
  /** Bump to refresh list after an action. */
  refreshKey?: number;
}

type SortOrder = "newest" | "oldest";

function kindIcon(kind: ActivityKind) {
  switch (kind) {
    case "subject":
      return <BookOpen className="size-3.5" aria-hidden />;
    case "notes":
      return <NotebookPen className="size-3.5" aria-hidden />;
    case "semester":
      return <CalendarDays className="size-3.5" aria-hidden />;
    case "account":
      return <User className="size-3.5" aria-hidden />;
    default:
      return <Bell className="size-3.5" aria-hidden />;
  }
}

/** TopBar notifications: click bell → activity dropdown. */
export function NotificationsMenu({
  className,
  refreshKey = 0,
}: NotificationsMenuProps) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [items, setItems] = React.useState<ActivityItem[]>([]);
  const [reminders, setReminders] = React.useState<ReminderItem[]>([]);
  const [sortOrder, setSortOrder] = React.useState<SortOrder>("newest");
  const [busy, setBusy] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    let cancelled = false;
    const handle = window.setTimeout(() => {
      void loadActivities().then((next) => {
        if (!cancelled) setItems(next);
      });
      void fetchReminders()
        .then((next) => {
          if (!cancelled) setReminders(next);
        })
        .catch(() => {
          if (!cancelled) setReminders([]);
        });
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [refreshKey, open]);

  React.useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const unread = unreadActivityCount(items);
  const reminderBadge = reminders.length;

  const sortedItems = React.useMemo(() => {
    const list = [...items];
    list.sort((a, b) =>
      sortOrder === "newest"
        ? b.createdAt - a.createdAt
        : a.createdAt - b.createdAt,
    );
    return list;
  }, [items, sortOrder]);

  function handleOpen() {
    setOpen((o) => {
      const next = !o;
      if (next) {
        void markActivitiesRead().then(setItems);
      }
      return next;
    });
  }

  function toggleSort(e: React.MouseEvent) {
    e.stopPropagation();
    setSortOrder((s) => (s === "newest" ? "oldest" : "newest"));
  }

  async function handleDeleteOne(e: React.MouseEvent, id: string) {
    e.stopPropagation();
    if (busy) return;
    setBusy(true);
    try {
      const next = await deleteActivity(id);
      setItems(next);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      ref={rootRef}
      data-slot="gs-notifications"
      className={cn("relative", className)}
    >
      <Button
        variant="IconOnly"
        size="md"
        aria-label={
          unread > 0 || reminderBadge > 0
            ? `Notifications, ${unread} unread, ${reminderBadge} upcoming`
            : "Notifications"
        }
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={handleOpen}
        className="relative"
      >
        <Bell className="size-6" strokeWidth={2} aria-hidden />
        {unread > 0 || reminderBadge > 0 ? (
          <span
            className="absolute right-1 top-1 size-1.5 rounded-full bg-status-error"
            aria-hidden
          />
        ) : null}
      </Button>
      {open ? (
        <>
          <button
            type="button"
            aria-label="Dismiss activity"
            className="fixed inset-0 z-40 bg-black/40 md:hidden"
            onClick={() => setOpen(false)}
          />
          <Menu
            className={cn(
              "z-50 flex max-h-[min(70dvh,28rem)] w-auto flex-col overflow-hidden",
              "fixed inset-x-space-3 top-14",
              "md:absolute md:inset-x-auto md:right-0 md:top-full md:mt-space-2 md:max-h-[28rem] md:w-80",
            )}
            role="menu"
            aria-label="Notifications"
          >
            {reminders.length > 0 ? (
              <div className="shrink-0 border-b border-border-subtle">
                <p className="px-space-3 pt-space-2 text-ui font-semibold text-text-primary">
                  Upcoming
                </p>
                <ul className="max-h-40 overflow-y-auto py-space-1">
                  {reminders.map((r) => (
                    <li key={r.id}>
                      <button
                        type="button"
                        role="menuitem"
                        className="flex w-full gap-space-2 px-space-3 py-space-2.5 text-left hover:bg-bg-muted/50 sm:py-space-2"
                        onClick={() => {
                          setOpen(false);
                          if (r.href) router.push(r.href);
                        }}
                      >
                        <span className="mt-0.5 text-text-muted">
                          <AlarmClock className="size-3.5" aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-ui font-medium text-text-primary">
                            {r.title}
                          </span>
                          <span className="block break-words text-ui-sm text-text-muted">
                            {r.detail}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <div className="flex shrink-0 items-center gap-space-2 border-b border-border-subtle px-space-3 py-space-2">
              <p className="min-w-0 flex-1 text-ui font-semibold text-text-primary">
                Activity
              </p>
              <Button
                variant="IconOnly"
                size="sm"
                aria-label={
                  sortOrder === "newest"
                    ? "Sort oldest first"
                    : "Sort newest first"
                }
                title={sortOrder === "newest" ? "Newest" : "Oldest"}
                onClick={toggleSort}
                className="size-11 shrink-0 text-text-muted hover:text-text-primary sm:size-8"
              >
                <ArrowDownUp className="size-5" aria-hidden />
              </Button>
            </div>
            <ul className="min-h-0 flex-1 overflow-y-auto py-space-1 md:max-h-72">
              {sortedItems.length === 0 ? (
                <li className="px-space-3 py-space-4 text-ui text-text-muted">
                  No activity yet.
                </li>
              ) : (
                sortedItems.map((item) => (
                  <li
                    key={item.id}
                    role="menuitem"
                    className="group flex gap-space-2 px-space-3 py-space-2.5 sm:py-space-2"
                  >
                    <span className="mt-0.5 text-text-muted">
                      {kindIcon(item.kind)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-ui font-medium text-text-primary">
                        {item.title}
                      </p>
                      <p className="break-words text-ui-sm text-text-muted md:truncate">
                        {item.detail}
                      </p>
                      <p className="mt-0.5 text-ui-sm text-text-disabled">
                        {formatActivityTime(item.createdAt)}
                      </p>
                    </div>
                    <Button
                      variant="IconOnly"
                      size="sm"
                      aria-label={`Delete ${item.title}`}
                      disabled={busy}
                      onClick={(e) => handleDeleteOne(e, item.id)}
                      className="size-11 shrink-0 self-start text-text-muted opacity-100 hover:text-status-error sm:size-8 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 sm:focus-visible:opacity-100 disabled:opacity-40"
                    >
                      <Trash2 className="size-5" aria-hidden />
                    </Button>
                  </li>
                ))
              )}
            </ul>
          </Menu>
        </>
      ) : null}
    </div>
  );
}
