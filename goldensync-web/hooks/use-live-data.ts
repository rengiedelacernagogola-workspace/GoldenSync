"use client";

// WHAT: Shared live account data — profile, semesters, subjects — for signed-in pages.
// HOW: Clerk session → TanStack Query (/api/me + /api/semesters + subjects) → React context.
// SCREEN: Invisible; powers subject switcher, semester picker, and Proto badge counts.
// EDIT: Semester preference order (override, previous, localStorage, first) in the pick effect.
// KEEP: Same LiveDataState API for consumers. RISK: High — data layer for whole app shell.

/**
 * Sync Proto UI flags from live APIs when Clerk session is active.
 * Shared via LiveDataProvider so switcher + pages share one subject list.
 */

import { useAuth } from "@clerk/nextjs";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as React from "react";

import { ApiClientError } from "@/lib/api/client";
import {
  fetchMe,
  fetchSemesters,
  fetchSubjects,
  type SubjectDto,
} from "@/lib/api/semesters";
import {
  activeSemesterStorageKey,
  isSemesterPast,
} from "@/lib/domain/semester-year";
import {
  clearOfflineOnSignOut,
  getOfflineCache,
  putOfflineCache,
} from "@/lib/offline/cache";
import { queryKeys } from "@/lib/query/keys";
import { useProtoActions } from "@/state";

const ACCOUNT_CACHE_KEY = "gs:account";
function subjectsCacheKey(semesterId: string) {
  return `gs:subjects:${semesterId}`;
}

// WHAT: One semester row as the UI needs it (dates + label + year level).
export type LiveSemester = {
  id: string;
  label: string;
  yearLevel: number;
  startDate: string;
  endDate: string;
  skippedWeeks: number[];
};

// WHAT: Everything consumers read from LiveDataProvider (ready flag, lists, refresh helpers).
export type LiveDataState = {
  ready: boolean;
  signedIn: boolean;
  me: {
    id: string;
    email: string;
    name: string | null;
    timezone: string;
    currentStreak: number;
    longestStreak: number;
    lastActiveDate: string | null;
  } | null;
  semesters: LiveSemester[];
  /** Active semester used for subject list / create. */
  activeSemesterId: string | null;
  /** True when the active semester’s endDate is before today (Asia/Manila). */
  isActiveSemesterPast: boolean;
  subjects: SubjectDto[];
  error: string | null;
  /** Reload me/semesters/subjects. Optional preferId selects that semester after refresh. */
  refresh: (preferSemesterId?: string) => void;
  /** Switch active semester and reload its subjects (persists per user). */
  selectSemester: (semesterId: string) => Promise<void>;
};

// WHAT: React context slot; null means hook used outside provider.
export const LiveDataContext = React.createContext<LiveDataState | null>(null);

function readStoredSemesterId(userId: string): string | null {
  try {
    return window.localStorage.getItem(activeSemesterStorageKey(userId));
  } catch {
    return null;
  }
}

function writeStoredSemesterId(userId: string, semesterId: string) {
  try {
    window.localStorage.setItem(activeSemesterStorageKey(userId), semesterId);
  } catch {
    /* ignore quota / private mode */
  }
}

function mapSemesters(
  list: Awaited<ReturnType<typeof fetchSemesters>>,
): LiveSemester[] {
  return list.map((s) => ({
    id: s.id,
    label: s.label,
    yearLevel: typeof s.yearLevel === "number" ? s.yearLevel : 1,
    startDate: s.startDate,
    endDate: s.endDate,
    skippedWeeks: Array.isArray(s.skippedWeeks) ? s.skippedWeeks : [],
  }));
}

/** Internal state hook used by LiveDataProvider. */
export function useLiveDataState(): LiveDataState {
  const { isLoaded, isSignedIn } = useAuth();
  const queryClient = useQueryClient();
  const { setSessionActive, setHasSemester, setSubjectCount } =
    useProtoActions();

  const [activeSemesterId, setActiveSemesterId] = React.useState<string | null>(
    null,
  );
  const activeSemesterIdRef = React.useRef<string | null>(null);
  const preferSemesterIdRef = React.useRef<string | null>(null);
  const lastLocalUserIdRef = React.useRef<string | null>(null);
  const [selecting, setSelecting] = React.useState(false);

  React.useEffect(() => {
    activeSemesterIdRef.current = activeSemesterId;
  }, [activeSemesterId]);

  const signedIn = Boolean(isLoaded && isSignedIn);

  const accountQuery = useQuery({
    queryKey: queryKeys.account,
    enabled: signedIn,
    queryFn: async () => {
      try {
        const [profile, list] = await Promise.all([
          fetchMe(),
          fetchSemesters(),
        ]);
        const payload = { profile, list };
        lastLocalUserIdRef.current = profile.id;
        await putOfflineCache(profile.id, ACCOUNT_CACHE_KEY, payload);
        return payload;
      } catch (err) {
        // Offline fallback only for the last known local user (never cross-account).
        const uid = lastLocalUserIdRef.current;
        if (uid) {
          const cached = await getOfflineCache<{
            profile: Awaited<ReturnType<typeof fetchMe>>;
            list: Awaited<ReturnType<typeof fetchSemesters>>;
          }>(uid, ACCOUNT_CACHE_KEY);
          if (cached) return cached;
        }
        throw err;
      }
    },
  });

  const subjectsQuery = useQuery({
    queryKey: queryKeys.subjects(activeSemesterId ?? "none"),
    enabled: signedIn && Boolean(activeSemesterId),
    queryFn: async () => {
      const semesterId = activeSemesterId!;
      try {
        const list = await fetchSubjects(semesterId);
        const uid = accountQuery.data?.profile.id;
        if (uid) {
          await putOfflineCache(uid, subjectsCacheKey(semesterId), list);
        }
        return list;
      } catch (err) {
        const uid = accountQuery.data?.profile.id;
        if (uid) {
          const cached = await getOfflineCache<SubjectDto[]>(
            uid,
            subjectsCacheKey(semesterId),
          );
          if (cached) return cached;
        }
        throw err;
      }
    },
  });

  // Clear React Query + read cache on sign-out; keep pending queue for reconnect flush.
  React.useEffect(() => {
    if (!isLoaded || isSignedIn) return;
    const lastUserId = lastLocalUserIdRef.current;
    setActiveSemesterId(null);
    preferSemesterIdRef.current = null;
    queryClient.removeQueries({ queryKey: queryKeys.root });
    void clearOfflineOnSignOut(lastUserId);
    setSessionActive(false);
    setHasSemester(false);
    setSubjectCount(0);
  }, [
    isLoaded,
    isSignedIn,
    queryClient,
    setHasSemester,
    setSessionActive,
    setSubjectCount,
  ]);

  // Remember local user id whenever account data is present.
  React.useEffect(() => {
    if (accountQuery.data?.profile.id) {
      lastLocalUserIdRef.current = accountQuery.data.profile.id;
    }
  }, [accountQuery.data]);

  // Pick active semester once account data arrives / refreshes.
  React.useEffect(() => {
    if (!accountQuery.data) return;
    const { profile, list } = accountQuery.data;
    const mapped = mapSemesters(list);
    const override = preferSemesterIdRef.current;
    preferSemesterIdRef.current = null;
    const stored = readStoredSemesterId(profile.id);
    const previousId = activeSemesterIdRef.current;
    const preferred =
      (override && mapped.some((s) => s.id === override) ? override : null) ??
      (previousId && mapped.some((s) => s.id === previousId)
        ? previousId
        : null) ??
      (stored && mapped.some((s) => s.id === stored) ? stored : null) ??
      mapped[0]?.id ??
      null;

    setActiveSemesterId(preferred);
    if (preferred) {
      writeStoredSemesterId(profile.id, preferred);
    } else {
      try {
        window.localStorage.removeItem(activeSemesterStorageKey(profile.id));
      } catch {
        /* ignore */
      }
    }
  }, [accountQuery.data]);

  // Proto badge counts.
  React.useEffect(() => {
    if (!signedIn) return;
    if (accountQuery.data) {
      setSessionActive(true);
      setHasSemester(accountQuery.data.list.length > 0);
    }
    if (subjectsQuery.data) {
      setSubjectCount(subjectsQuery.data.length);
    } else if (!activeSemesterId && accountQuery.isSuccess) {
      setSubjectCount(0);
    }
  }, [
    signedIn,
    accountQuery.data,
    accountQuery.isSuccess,
    subjectsQuery.data,
    activeSemesterId,
    setHasSemester,
    setSessionActive,
    setSubjectCount,
  ]);

  const refresh = React.useCallback(
    (preferSemesterId?: string) => {
      if (preferSemesterId) preferSemesterIdRef.current = preferSemesterId;
      void queryClient.invalidateQueries({ queryKey: queryKeys.account });
      void queryClient.invalidateQueries({ queryKey: ["gs", "subjects"] });
    },
    [queryClient],
  );

  const selectSemester = React.useCallback(
    async (semesterId: string) => {
      const list = accountQuery.data?.list;
      if (!list?.some((s) => s.id === semesterId)) return;
      if (activeSemesterIdRef.current === semesterId) return;

      setSelecting(true);
      setActiveSemesterId(semesterId);
      const profileId = accountQuery.data?.profile.id;
      if (profileId) writeStoredSemesterId(profileId, semesterId);
      try {
        await queryClient.fetchQuery({
          queryKey: queryKeys.subjects(semesterId),
          queryFn: () => fetchSubjects(semesterId),
        });
      } finally {
        setSelecting(false);
      }
    },
    [accountQuery.data, queryClient],
  );

  const me = accountQuery.data
    ? {
        id: accountQuery.data.profile.id,
        email: accountQuery.data.profile.email,
        name: accountQuery.data.profile.name,
        timezone: accountQuery.data.profile.timezone ?? "Asia/Manila",
        currentStreak: accountQuery.data.profile.currentStreak ?? 0,
        longestStreak: accountQuery.data.profile.longestStreak ?? 0,
        lastActiveDate: accountQuery.data.profile.lastActiveDate ?? null,
      }
    : null;
  const semesters = accountQuery.data
    ? mapSemesters(accountQuery.data.list)
    : [];
  const subjects = subjectsQuery.data ?? [];

  const error =
    accountQuery.error instanceof ApiClientError
      ? accountQuery.error.message
      : accountQuery.error
        ? "Could not load account data."
        : subjectsQuery.error instanceof ApiClientError
          ? subjectsQuery.error.message
          : subjectsQuery.error
            ? "Could not load subjects for that semester."
            : null;

  const accountSettled =
    !signedIn || accountQuery.isFetched || accountQuery.isError;
  const subjectsSettled =
    !signedIn ||
    !activeSemesterId ||
    subjectsQuery.isFetched ||
    subjectsQuery.isError;

  const active = semesters.find((s) => s.id === activeSemesterId) ?? null;
  const isActiveSemesterPast = active
    ? isSemesterPast(active.endDate)
    : false;

  return {
    ready: isLoaded && accountSettled && subjectsSettled && !selecting,
    signedIn: Boolean(isSignedIn),
    me,
    semesters,
    activeSemesterId,
    isActiveSemesterPast,
    subjects,
    error,
    refresh,
    selectSemester,
  };
}

/**
 * Hook — bridges Clerk auth to dashboard Proto counts / subject switcher.
 * Must be used under LiveDataProvider (app/(app) layout).
 */
export function useLiveData(): LiveDataState {
  const ctx = React.useContext(LiveDataContext);
  if (!ctx) {
    throw new Error("useLiveData must be used within LiveDataProvider");
  }
  return ctx;
}

/** Resolve the active semester row from live data. */
export function getActiveSemester(
  live: Pick<LiveDataState, "semesters" | "activeSemesterId">,
): LiveSemester | null {
  if (!live.activeSemesterId) return null;
  return live.semesters.find((s) => s.id === live.activeSemesterId) ?? null;
}
