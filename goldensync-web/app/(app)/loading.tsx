// WHAT: Next.js route loading boundary for authenticated app pages using the GoldenSync PegTopLoader.
// SCREEN: Shown during route transitions under (app)/*. RISK: Low.

import { PageLoader } from "@/components/ui/peg-top-loader";

export default function AppLoading() {
  return <PageLoader fullScreen label="Loading…" />;
}
