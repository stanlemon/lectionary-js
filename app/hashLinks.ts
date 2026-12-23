import { navigate } from "wouter/use-browser-location";

function openHashPath(): void {
  const { hash } = window.location;
  if (hash.startsWith("#/")) {
    // Two leading slashes would name another site.
    navigate(hash.replace(/^#[/\\]+/, "/"), { replace: true });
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
