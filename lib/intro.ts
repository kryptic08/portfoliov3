// Single source of truth for home intro animation state across document lifecycle
let shouldPlayIntroForDocument: boolean | null = null;

/**
 * Determines whether the intro animation should play.
 * - Plays ONLY when reloading the homepage ("/") or on the user's very first visit to "/".
 * - Never plays on client-side page transitions back to "/".
 */
export function shouldPlayHomeIntro(): boolean {
  if (typeof window === "undefined") return true;

  if (shouldPlayIntroForDocument !== null) {
    return shouldPlayIntroForDocument;
  }

  try {
    const pathname = window.location.pathname;
    const isHome = pathname === "/" || pathname === "";
    if (!isHome) {
      shouldPlayIntroForDocument = false;
      return false;
    }

    const nav = performance.getEntriesByType?.("navigation")?.[0] as
      | PerformanceNavigationTiming
      | undefined;
    const isReload =
      nav?.type === "reload" || (performance as any).navigation?.type === 1;

    const hasSeenIntro = sessionStorage.getItem("hasSeenIntro") === "true";

    // Play intro animation only when:
    // 1. Reloading the home page (nav.type === "reload" on "/")
    // 2. OR on the very first initial site visit to the home page
    if (isReload || !hasSeenIntro) {
      shouldPlayIntroForDocument = true;
      return true;
    }

    shouldPlayIntroForDocument = false;
    return false;
  } catch {
    shouldPlayIntroForDocument = false;
    return false;
  }
}

/**
 * Marks the intro animation as consumed for the current document session,
 * preventing any subsequent in-app page transitions back to "/" from triggering it.
 */
export function markHomeIntroConsumed(): void {
  shouldPlayIntroForDocument = false;
  if (typeof window !== "undefined") {
    try {
      sessionStorage.setItem("hasSeenIntro", "true");
    } catch {}
  }
}
