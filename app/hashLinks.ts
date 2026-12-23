import { navigate } from "wouter/use-browser-location";

function openHashPath(): void {
  if (window.location.hash.startsWith("#/")) {
    navigate(window.location.hash.slice(1), { replace: true });
  }
}

/**
 * The site's addresses were once hashes, such as "/#/2026/12/20/". Open those
 * at their paths, both on loading and when one is followed later.
 */
export function followHashLinks(): void {
  openHashPath();
  window.addEventListener("hashchange", openHashPath);
}
