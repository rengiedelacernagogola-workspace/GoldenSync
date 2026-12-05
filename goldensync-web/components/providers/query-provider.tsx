"use client";

// WHAT: App-wide TanStack Query client (cache + refetch + mutations).
// HOW: One QueryClient per browser tab; refetch on focus/reconnect for cross-device freshness.
// SCREEN: Invisible provider under (app) layout.
// KEEP: staleTime short enough that reconnect feels fresh; mutations own optimistic UI.
// RISK: Medium — shared cache for live data.

import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import * as React from "react";

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: true,
        refetchOnReconnect: true,
        retry: 1,
      },
      mutations: {
        retry: 0,
      },
    },
  });
}

/** Client QueryClientProvider for authenticated app routes. */
export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [client] = React.useState(makeQueryClient);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
