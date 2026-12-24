import { useState } from "react";

import { clearPreference, savePreference } from "./storage";
import { useMediaQuery } from "./useMediaQuery";

export type ColorMode = "light" | "dark";

const STORAGE_KEY = "color-mode";
const DARK_DEVICE = "(prefers-color-scheme: dark)";

/**
 * The reader's choice, if there is one. The script in index.html puts it on
 * <html> before the first paint, and App.css takes the colors from there.
 */
function getChosenMode(): ColorMode | null {
  const mode = globalThis.document?.documentElement.dataset.colorMode;
  return mode === "light" || mode === "dark" ? mode : null;
}

/** The mode in use, and a function that changes to the other one. */
export function useColorMode(): [mode: ColorMode, toggleMode: () => void] {
  const deviceMode = useMediaQuery(DARK_DEVICE) ? "dark" : "light";
  const [chosenMode, setChosenMode] = useState(getChosenMode);
  const mode = chosenMode ?? deviceMode;

  function toggleMode() {
    const otherMode = mode === "dark" ? "light" : "dark";
    if (otherMode === deviceMode) {
      // Follow the device again, also when it changes later.
      delete document.documentElement.dataset.colorMode;
      clearPreference(STORAGE_KEY);
      setChosenMode(null);
    } else {
      document.documentElement.dataset.colorMode = otherMode;
      savePreference(STORAGE_KEY, otherMode);
      setChosenMode(otherMode);
    }
  }

  return [mode, toggleMode];
}
