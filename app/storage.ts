/**
 * Read and write preferences in localStorage. Browsers can block storage or
 * run out of it, and the app has to work without its preferences then.
 */
export function readPreference(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function clearPreference(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // There is nothing to clear.
  }
}

export function savePreference(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // The preference lasts until the page is closed.
  }
}
