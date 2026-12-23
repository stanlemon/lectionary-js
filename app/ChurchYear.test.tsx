import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { vi } from "vitest";

import { App } from "./App";

function renderYear(path: string) {
  window.history.replaceState(null, "", `/church-year${path}`);
  return render(<App />);
}

function getSelectedWeek() {
  return screen.getByRole("radio", { checked: true });
}

async function expectWeek(path: string, title: string) {
  await waitFor(() =>
    expect(window.location.pathname).toBe(`/church-year/${path}/`)
  );
  expect(
    await screen.findByRole("heading", { level: 1, name: title })
  ).toBeVisible();
  expect(getSelectedWeek()).toHaveAccessibleName(new RegExp(`^${title}`));
}

function press(key: string) {
  fireEvent.keyDown(getSelectedWeek(), { key });
}

function stubMedia(matches: (query: string) => boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: matches(query),
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

describe("ChurchYear", () => {
  beforeEach(() => {
    localStorage.clear();
    stubMedia((query) => query.includes("reduced-motion"));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    window.history.replaceState(null, "", "/");
  });

  it.each([
    ["/2026/12/20/", 52],
    ["/2023/05/28/", 53],
  ])("draws every week of the church year around %s", (path, count) => {
    renderYear(path);
    expect(screen.getAllByRole("radio")).toHaveLength(count);
  });

  it("opens on this week", () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("12/22/2026") });
    renderYear("");
    expect(getSelectedWeek()).toHaveAccessibleName(
      "Rorate coeli, December 20 to 26, Violet"
    );
    expect(document.title).toBe("Church year 2026–2027 · Lutheran Lectionary");
  });

  it("lists the selected week's days", () => {
    renderYear("/2027/03/21/");
    const panel = within(screen.getByRole("region", { name: "Selected week" }));
    const days = panel.getAllByRole("listitem");
    expect(days).toHaveLength(6);
    expect(days[3]).toHaveTextContent("Maundy Thursday");
    expect(days[3]).toHaveTextContent("Also Annunciation of our Lord");
    expect(within(days[3]).getByRole("link")).toHaveAttribute(
      "href",
      "/2027/03/25/"
    );
  });

  it("selects the week that is clicked", async () => {
    renderYear("/2026/12/20/");
    fireEvent.click(screen.getByRole("radio", { name: /^Palmarum/ }));
    await expectWeek("2027/03/21", "Palmarum");
  });

  it("turns with the week buttons, on into the next church year", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("12/22/2026") });
    renderYear("/2026/11/22/");
    fireEvent.click(screen.getByRole("button", { name: "Next week" }));
    await expectWeek("2026/11/29", "Ad Te Levavi");
    expect(document.title).toContain("2026–2027");

    fireEvent.click(screen.getByRole("button", { name: "Previous week" }));
    await waitFor(() => expect(document.title).toContain("2025–2026"));

    fireEvent.click(screen.getByRole("button", { name: "This week" }));
    await expectWeek("2026/12/20", "Rorate coeli");
  });

  it("turns with the keyboard and keeps focus on the selected week", async () => {
    renderYear("/2026/12/20/");
    press("ArrowLeft");
    await expectWeek("2026/12/13", "Gaudete");
    expect(getSelectedWeek()).toHaveFocus();
    expect(getSelectedWeek()).toHaveAttribute("tabindex", "0");

    press("ArrowDown");
    await expectWeek("2026/12/20", "Rorate coeli");
    press("Home");
    await expectWeek("2026/11/29", "Ad Te Levavi");
    press("End");
    await waitFor(() =>
      expect(window.location.pathname).toBe("/church-year/2027/11/21/")
    );
  });

  it("leaves other keys and browser shortcuts alone", () => {
    renderYear("/2026/12/20/");
    press("a");
    fireEvent.keyDown(getSelectedWeek(), { key: "ArrowLeft", altKey: true });
    expect(window.location.pathname).toBe("/church-year/2026/12/20/");
  });

  it("changes lectionary without losing the week", async () => {
    const { container } = renderYear("/2027/08/01/");
    const getSeasons = () =>
      [...container.querySelectorAll(".wheel-season")].map(
        ({ textContent }) => textContent
      );
    expect(getSeasons()).toEqual([
      "Advent",
      "Christmas",
      "Epiphany",
      "Gesimas",
      "Lent",
      "Holy Week",
      "Easter",
      "Pentecost",
      "Trinity",
    ]);

    fireEvent.click(screen.getByRole("button", { name: "3 year" }));
    expect(getSeasons()).toEqual([
      "Advent",
      "Christmas",
      "Epiphany",
      "Lent",
      "Holy Week",
      "Easter",
      "Pentecost",
      "Propers",
    ]);
    await expectWeek("2027/08/01", "Proper 13");
  });

  it("includes a Christmas that falls on a Sunday", () => {
    renderYear("/2022/12/25/");
    expect(getSelectedWeek()).toHaveAccessibleName(
      "The Nativity of Our Lord, December 25 to 31, White"
    );
  });

  it("animates the turn, ending with the week in place", async () => {
    stubMedia((query) => query.includes("900px"));
    renderYear("/2026/12/20/");
    const place = getSelectedWeek().getAttribute("d");
    fireEvent.click(screen.getByRole("button", { name: "Next week" }));
    await expectWeek("2026/12/27", "Sunday after Christmas");
    await act(() => new Promise((resolve) => setTimeout(resolve, 700)));
    expect(getSelectedWeek()).toHaveAttribute("d", place);
  });
});
