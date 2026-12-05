/**
 * Authenticated app segment layout — shared live subject list for the switcher.
 */

// WHAT: Loads Query + live subject data across dashboard pages. RISK: Medium — data for whole app area.
import { ConsentGate } from "@/components/features/privacy/consent-gate";
import { AppChrome } from "@/components/providers/app-chrome";
import { AppLiveDataProvider } from "@/components/providers/live-data-provider";
import { QueryProvider } from "@/components/providers/query-provider";
import { SyncFreshness } from "@/components/providers/sync-freshness";
import { SyncStatusProvider } from "@/lib/offline/sync-status";

// WHAT: Layout for routes inside (app) folder (logged-in area). HOW: Query → LiveData → Sync → chrome. RISK: Medium
export default function AppSegmentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <QueryProvider>
      <AppLiveDataProvider>
        <SyncStatusProvider>
          <SyncFreshness />
          <ConsentGate>
            <AppChrome>{children}</AppChrome>
          </ConsentGate>
        </SyncStatusProvider>
      </AppLiveDataProvider>
    </QueryProvider>
  );
}
