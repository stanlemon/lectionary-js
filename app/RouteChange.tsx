import { useEffect, useRef } from "react";
import { useLocation } from "wouter";

import { getCurrentView } from "./currentView";

/** History state for a view that the site opens by itself. */
export const OPENING_VIEW = "opening-view";

const PAGE_TAGS =
  "link[rel=canonical], meta[name=description], meta[property='og:url'], meta[property='og:title'], meta[property='og:description']";

/** Drop the static page's tags once they describe another page than this. */
function removeStaleTags(path: string): void {
  const canonical = document.querySelector<HTMLLinkElement>(
    "link[rel=canonical]"
  );
  if (canonical && new URL(canonical.href).pathname !== path) {
    for (const tag of document.head.querySelectorAll(PAGE_TAGS)) {
      tag.remove();
    }
  }
}

/**
 * Move focus to the new view's heading if the link that had it is gone, so
 * that the view is announced and the Tab key continues from there.
 */
function restoreFocus(): void {
  if (document.activeElement === document.body) {
    const heading = document.querySelector<HTMLElement>("main h1");
    heading?.setAttribute("tabindex", "-1");
    heading?.focus({ preventScroll: true });
  }
}

/** Tidy up the page around the views as the reader moves between them. */
export function RouteChange() {
  const [location] = useLocation();
  const view = getCurrentView(location);
  const lastView = useRef(view);

  useEffect(() => removeStaleTags(location), [location]);

  useEffect(() => {
    if (view !== getCurrentView(window.location.pathname)) {
      return; // The site is already on its way to another view.
    }
    if (window.history.state === OPENING_VIEW) {
      // Coming back to this view later is a change like any other.
      window.history.replaceState(null, "");
    } else if (view !== lastView.current) {
      // Start a day at the top, not at the calendar's scroll position.
      if (view === "day") {
        window.scrollTo(0, 0);
      }
      restoreFocus();
    }
    lastView.current = view;
  }, [view]);

  return null;
}
