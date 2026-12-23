import { useEffect, useRef } from "react";
import { useLocation } from "wouter";

import { getCurrentView } from "./currentView";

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

/** Tidy up the page around the views as the reader moves between them. */
export function RouteChange() {
  const [location] = useLocation();
  const view = getCurrentView(location);
  const lastView = useRef(view);

  useEffect(() => removeStaleTags(location), [location]);

  // Start a day at the top, not at the calendar's scroll position.
  useEffect(() => {
    if (view !== lastView.current && view === "day") {
      window.scrollTo(0, 0);
    }
    lastView.current = view;
  }, [view]);

  return null;
}
