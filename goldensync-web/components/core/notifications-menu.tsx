"use client";

// WHAT: Bell in top bar listing recent activity (subjects, semesters, notes).
// HOW: loadActivities on open; menu portaled to body so TopBar blur cannot trap it.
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
import { createPortal } from "react-dom";

import { Button } from "@/components/core/button";
import { Menu } from "@/components/core/menu";
import { DeleteConfirmDialog } from "@/components/ui/alert-dialog";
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

type MenuPos = { top: number; left: number; width: number };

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

/** TopBar notifications: click bell → activity dropdown (body portal). */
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
  const [mounted, setMounted] = React.useState(false);
  const [menuPos, setMenuPos] = React.useState<MenuPos | null>(null);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    setMounted(true);
  }, []);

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

  const updateMenuPos = React.useCallback(() => {
    const el = rootRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const narrow = window.innerWidth < 768;
    const width = narrow
      ? Math.max(16, window.innerWidth - 24)
      : Math.min(320, window.innerWidth - 16);
    let left = narrow ? 12 : rect.right - width;
    left = Math.max(8, Math.min(left, window.innerWidth - width - 8));
    const top = Math.min(rect.bottom + 8, window.innerHeight - 24);
    setMenuPos({ top, left, width });
  }, []);

  React.useEffect(() => {
    if (!open) {
      setMenuPos(null);
      return;
    }
    updateMenuPos();
    window.addEventListener("resize", updateMenuPos);
    window.addEventListener("scroll", updateMenuPos, true);
    return () => {
      window.removeEventListener("resize", updateMenuPos);
      window.removeEventListener("scroll", updateMenuPos, true);
    };
  }, [open, updateMenuPos]);

  React.useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      const target = e.target as Node;
      if (rootRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setOpen(false);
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

  // WHAT: Holds the notification ID waiting for delete confirmation. RISK: Low.
  const [pendingDeleteId, setPendingDeleteId] = React.useState<string | null>(
    null,
  );

  async function handleDeleteOne(id: string) {
    if (busy) return;
    setBusy(true);
    try {
      const next = await deleteActivity(id);
      setItems(next);
    } finally {
      setBusy(false);
    }
  }

  const panel =
    open && mounted && menuPos
      ? createPortal(
          <>
            <button
              type="button"
              aria-label="Dismiss activity"
              className="fixed inset-0 z-[79] bg-black/40 md:bg-transparent"
              onClick={() => setOpen(false)}
            />
            <div
              ref={menuRef}
              data-slot="gs-notifications-panel"
              style={{
                position: "fixed",
                top: menuPos.top,
                left: menuPos.left,
                width: menuPos.width,
                zIndex: 80,
              }}
            >
              <Menu
                variant="surface"
                className={cn(
                  "flex max-h-[min(70dvh,28rem)] w-full flex-col overflow-hidden !max-h-[min(70dvh,28rem)]",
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
                    size="md"
                    aria-label={
                      sortOrder === "newest"
                        ? "Sort oldest first"
                        : "Sort newest first"
                    }
                    title={sortOrder === "newest" ? "Newest" : "Oldest"}
                    onClick={toggleSort}
                    className="shrink-0 text-text-muted hover:text-text-primary"
                  >
                    <ArrowDownUp className="size-6" aria-hidden />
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
                          size="md"
                          aria-label={`Delete ${item.title}`}
                          disabled={busy}
                          onClick={(e) => {
                            e.stopPropagation();
                            setPendingDeleteId(item.id);
                          }}
                          className="shrink-0 self-start text-text-muted opacity-100 hover:text-status-error sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 sm:focus-visible:opacity-100 disabled:opacity-40"
                        >
                          <Trash2 className="size-6 text-status-error" aria-hidden />
                        </Button>
                      </li>
                    ))
                  )}
                </ul>
              </Menu>
            </div>
          </>,
          document.body,
        )
      : null;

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
        className="gs-float-btn relative"
      >
        <Bell className="size-6" strokeWidth={2} aria-hidden />
        {unread > 0 || reminderBadge > 0 ? (
          <span
            className="absolute right-1 top-1 size-1.5 rounded-full bg-status-error"
            aria-hidden
          />
        ) : null}
      </Button>
      {panel}
      {/* WHAT: Floating glass popup asking the user to confirm before deleting a notification item. RISK: Low. */}
      <DeleteConfirmDialog
        open={pendingDeleteId !== null}
        onOpenChange={(next) => {
          if (!next) setPendingDeleteId(null);
        }}
        title="Delete notification?"
        description="This activity item will be removed from your notifications list."
        confirmLabel="Delete"
        busy={busy}
        onConfirm={async () => {
          if (!pendingDeleteId) return;
          await handleDeleteOne(pendingDeleteId);
        }}
      />
    </div>
  );
}
