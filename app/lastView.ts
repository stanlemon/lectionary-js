import { useEffect } from "react";

import { readPreference, savePreference } from "./storage";

const STORAGE_KEY = "lectionary-view";

export const CALENDAR_VIEW = "calendar";
export const YEAR_VIEW = "year";

export type View = typeof CALENDAR_VIEW | typeof YEAR_VIEW;

/** The view the site opens on: the last one used, or at first the calendar. */
export function getLastView(): View {
  return readPreference(STORAGE_KEY) === YEAR_VIEW ? YEAR_VIEW : CALENDAR_VIEW;
}

export function useRememberView(view: View): void {
  useEffect(() => {
    savePreference(STORAGE_KEY, view);
  }, [view]);
}
