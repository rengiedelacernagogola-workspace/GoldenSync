// WHAT: Offline fallback document when the network is unavailable.
// HOW: Precached by Serwist; shown for navigation requests offline.
// SCREEN: Simple branded message + retry hint.
// RISK: Low.

export default function OfflinePage() {
  return (
    <main className="bg-ambient flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-display-sm font-semibold text-brand-gold">GoldenSync</p>
      <h1 className="text-heading-md text-text-primary">You are offline</h1>
      <p className="text-body-sm text-text-muted max-w-sm">
        The app shell is still here. Reconnect to sync your latest semester data
        from the server.
      </p>
    </main>
  );
}
