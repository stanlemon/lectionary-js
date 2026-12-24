import { readFileSync } from "node:fs";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { vi } from "vitest";

import { App } from "./App";

const openingScript =
  new DOMParser()
    .parseFromString(readFileSync("index.html", "utf8"), "text/html")
    .querySelector("head script")?.textContent ?? "";

let isDeviceDark = false;
const listeners = new Set<() => void>();

function setDeviceDark(isDark: boolean) {
  isDeviceDark = isDark;
  for (const onChange of listeners) {
    onChange();
  }
}

/** Open the site as a browser does: first the script in index.html. */
function openSite() {
  new Function(openingScript)();
  return render(<App />);
}

function getButton() {
  return screen.getByRole("button", { name: /^Switch to/ });
}

function getChosenMode() {
  return document.documentElement.dataset.colorMode;
}

describe("color mode", () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.colorMode;
    isDeviceDark = false;
    vi.stubGlobal("matchMedia", (query: string) => ({
      get matches() {
        return query.includes("prefers-color-scheme: dark") && isDeviceDark;
      },
      addEventListener: (_: string, onChange: () => void) =>
        listeners.add(onChange),
      removeEventListener: (_: string, onChange: () => void) =>
        listeners.delete(onChange),
    }));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("follows the device, also when it changes", () => {
    openSite();
    expect(getButton()).toHaveAccessibleName("Switch to dark mode");
    act(() => setDeviceDark(true));
    expect(getButton()).toHaveAccessibleName("Switch to light mode");
    expect(getChosenMode()).toBeUndefined();
  });

  it.each([
    { device: "light", chosen: "dark" },
    { device: "dark", chosen: "light" },
  ])("remembers $chosen on a $device device", ({ device, chosen }) => {
    isDeviceDark = device === "dark";
    const { unmount } = openSite();
    fireEvent.click(getButton());
    expect(getChosenMode()).toBe(chosen);
    expect(getButton()).toHaveAccessibleName(`Switch to ${device} mode`);

    unmount();
    delete document.documentElement.dataset.colorMode;
    openSite();
    expect(getChosenMode()).toBe(chosen);
    expect(getButton()).toHaveAccessibleName(`Switch to ${device} mode`);
  });

  it("follows the device again after a return to its mode", () => {
    openSite();
    fireEvent.click(getButton());
    fireEvent.click(getButton());
    expect(getChosenMode()).toBeUndefined();
    expect(localStorage.getItem("color-mode")).toBeNull();
    act(() => setDeviceDark(true));
    expect(getButton()).toHaveAccessibleName("Switch to light mode");
  });

  it("keeps the choice when the device changes", () => {
    openSite();
    fireEvent.click(getButton());
    act(() => setDeviceDark(true));
    act(() => setDeviceDark(false));
    expect(getChosenMode()).toBe("dark");
  });

  it("ignores a saved value that it doesn't know", () => {
    localStorage.setItem("color-mode", "sepia");
    openSite();
    expect(getChosenMode()).toBeUndefined();
  });

  it("works without storage", () => {
    const block = () => {
      throw new Error("Storage is blocked");
    };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(block);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(block);
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(block);
    openSite();
    fireEvent.click(getButton());
    expect(getChosenMode()).toBe("dark");
    fireEvent.click(getButton());
    expect(getChosenMode()).toBeUndefined();
  });
});
