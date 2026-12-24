import { useCallback, useSyncExternalStore } from "react";

/**
 * The width at which the calendar becomes a tappable grid with a panel.
 * Paper is narrower than this, but a printed month needs its readings.
 */
export const COMPACT_LAYOUT = "screen and (max-width: 900px)";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

export function prefersReducedMotion(): boolean {
  return window.matchMedia?.(REDUCED_MOTION).matches ?? false;
}

export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia?.(query);
      list?.addEventListener("change", onChange);
      return () => list?.removeEventListener("change", onChange);
    },
    [query]
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia?.(query).matches ?? false,
    () => false
  );
}
