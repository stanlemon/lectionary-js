import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react";
import type { ReactNode } from "react";
import { vi } from "vitest";

import { App } from "./App";
import {
  LECTIONARY_1YR,
  LECTIONARY_3YR,
  LectionaryProvider,
  useLectionary,
} from "./LectionaryContext";

function wrapper({ children }: { children: ReactNode }) {
  return <LectionaryProvider>{children}</LectionaryProvider>;
}

describe("LectionaryContext", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("defaults to the 1-year lectionary", () => {
    const { result } = renderHook(() => useLectionary(), { wrapper });
    expect(result.current.lectionaryType).toBe(LECTIONARY_1YR);
  });

  it("provides a loader on initial render", () => {
    const { result } = renderHook(() => useLectionary(), { wrapper });
    expect(result.current.loader).toBeDefined();
    expect(typeof result.current.loader.load).toBe("function");
  });

  it("changes from 1-year to 3-year", () => {
    const { result } = renderHook(() => useLectionary(), { wrapper });
    act(() => result.current.setLectionaryType(LECTIONARY_3YR));
    expect(result.current.lectionaryType).toBe(LECTIONARY_3YR);
  });

  it("changes back to 1-year", () => {
    const { result } = renderHook(() => useLectionary(), { wrapper });
    act(() => result.current.setLectionaryType(LECTIONARY_3YR));
    act(() => result.current.setLectionaryType(LECTIONARY_1YR));
    expect(result.current.lectionaryType).toBe(LECTIONARY_1YR);
  });

  it("swaps the loader instance when the lectionary type changes", () => {
    const { result } = renderHook(() => useLectionary(), { wrapper });
    const initialLoader = result.current.loader;
    act(() => result.current.setLectionaryType(LECTIONARY_3YR));
    expect(result.current.loader).not.toBe(initialLoader);
  });

  it("throws when used outside a LectionaryProvider", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => renderHook(() => useLectionary())).toThrow(
      "useLectionary must be used within a LectionaryProvider"
    );
    spy.mockRestore();
  });

  it("persists the selection to localStorage when changed", () => {
    const { result } = renderHook(() => useLectionary(), { wrapper });
    act(() => result.current.setLectionaryType(LECTIONARY_3YR));
    expect(localStorage.getItem("lectionary-type")).toBe(LECTIONARY_3YR);
    act(() => result.current.setLectionaryType(LECTIONARY_1YR));
    expect(localStorage.getItem("lectionary-type")).toBe(LECTIONARY_1YR);
  });

  it("restores the 3-year selection from localStorage on mount", () => {
    localStorage.setItem("lectionary-type", LECTIONARY_3YR);
    const { result } = renderHook(() => useLectionary(), { wrapper });
    expect(result.current.lectionaryType).toBe(LECTIONARY_3YR);
  });

  it("defaults to 1-year when localStorage has an unrecognised value", () => {
    localStorage.setItem("lectionary-type", "bogus");
    const { result } = renderHook(() => useLectionary(), { wrapper });
    expect(result.current.lectionaryType).toBe(LECTIONARY_1YR);
  });
});

describe("LectionarySwitch", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/2027/07/");
    localStorage.clear();
  });

  afterEach(() => {
    window.history.replaceState(null, "", "/");
    localStorage.clear();
  });

  function getButton(name: string) {
    return screen.getByRole("button", { name });
  }

  it("starts on the 1-year lectionary", () => {
    render(<App />);
    expect(getButton("1 year")).toHaveAttribute("aria-pressed", "true");
    expect(getButton("3 year")).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByText("Trinity 6")).toBeInTheDocument();
  });

  it("switches the calendar to the 3-year lectionary and back", () => {
    render(<App />);
    fireEvent.click(getButton("3 year"));
    expect(getButton("3 year")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Proper 10")).toBeInTheDocument();
    expect(screen.queryByText("Trinity 6")).not.toBeInTheDocument();

    fireEvent.click(getButton("1 year"));
    expect(screen.getByText("Trinity 6")).toBeInTheDocument();
  });
});
