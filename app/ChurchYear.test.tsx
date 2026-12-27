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
    expect(days[3]).toHaveTextContent("Annunciation of our Lord");
    expect(within(days[3]).getByRole("link")).toHaveAttribute(
      "href",
      "/2027/03/25/"
    );
  });

  it("shows the selected Sunday's full propers", async () => {
    renderYear("/2026/12/20/");
    const getPropers = (title: string) =>
      within(screen.getByRole("region", { name: `Propers for ${title}` }));
    const propers = getPropers("Rorate coeli");
    for (const name of ["Gospel", "Collect", "Introit", "Daily readings"]) {
      expect(propers.getByRole("heading", { level: 3, name })).toBeVisible();
    }
    expect(propers.getAllByRole("link", { name: /^Read ESV/ })).toHaveLength(3);
    expect(screen.getByRole("link", { name: "Full propers" })).toHaveAttribute(
      "href",
      "#propers"
    );

    fireEvent.click(screen.getByRole("button", { name: "Next week" }));
    await expectWeek("2026/12/27", "Sunday after Christmas");
    const next = getPropers("Sunday after Christmas");
    // St. John's day falls on this Sunday.
    expect(
      next.getByRole("heading", { level: 3, name: /^St\. John/ })
    ).toBeVisible();
    expect(
      next.getAllByRole("heading", { level: 4, name: "Gospel" })
    ).toHaveLength(1);
  });

  it("shows the daily readings for a Sunday without propers", async () => {
    renderYear("/2027/01/03/");
    fireEvent.click(screen.getByRole("button", { name: "3 year" }));
    const propers = within(
      await screen.findByRole("region", {
        name: "Propers for Second Sunday after Christmas",
      })
    );
    expect(
      propers.getByRole("heading", { level: 3, name: "First reading" })
    ).toBeVisible();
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

  describe("the Konami code", () => {
    const SWIPES = "up up down down left right left right".split(" ");
    const KEYS = [
      ..."Up Up Down Down Left Right Left Right"
        .split(" ")
        .map((direction) => `Arrow${direction}`),
      "b",
      "a",
    ];
    const PATH = "/church-year/2026/12/20/";
    const ENDS: Record<string, [x: number, y: number]> = {
      up: [105, 20],
      down: [95, 180],
      left: [20, 105],
      right: [180, 95],
      tap: [102, 101],
    };

    function pressAll(keys: string[]) {
      for (const key of keys) {
        fireEvent.keyDown(document.body, { key });
      }
    }

    function swipe(names: string[]) {
      for (const name of names) {
        const [clientX, clientY] = ENDS[name];
        const start = { identifier: 0, clientX: 100, clientY: 100 };
        const end = { identifier: 0, clientX, clientY };
        fireEvent.touchStart(document.body, {
          touches: [{ ...start, target: document.body }],
        });
        fireEvent.touchEnd(document.body, {
          changedTouches: [{ ...end, target: document.body }],
        });
      }
    }

    function tap(...names: string[]) {
      for (const name of names) {
        fireEvent.click(screen.getByRole("button", { name }));
      }
    }

    beforeEach(() => {
      // Ten weeks on from the selected one.
      vi.spyOn(Math, "random").mockReturnValue(9.5 / 51);
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it.each([
      ["keys", () => pressAll(KEYS)],
      ["keys after a false start", () => pressAll(["ArrowUp", ...KEYS])],
      [
        "swipes and buttons",
        () => {
          swipe(SWIPES);
          tap("B", "A");
        },
      ],
      [
        "a tap between the swipes and A too early",
        () => {
          swipe(["up", "tap", ...SWIPES]);
          tap("A", "B", "A");
        },
      ],
    ])("opens another week with %s", async (_, enter) => {
      renderYear("/2026/12/20/");
      enter();
      await expectWeek("2027/02/28", "Oculi");
    });

    it("ignores other keys and swipes", () => {
      renderYear("/2026/12/20/");
      pressAll([...KEYS.slice(0, 5), "x", ...KEYS.slice(5)]);
      swipe([...SWIPES.slice(0, 5), "up", ...SWIPES.slice(5)]);
      expect(window.location.pathname).toBe(PATH);
    });

    it("shows the buttons only between the swipes and the spin", () => {
      renderYear("/2026/12/20/");
      const getButton = (name: string) =>
        screen.queryByRole("button", { name });
      swipe(SWIPES.slice(0, 7));
      expect(getButton("B")).toBeNull();
      swipe(["right"]);
      expect(getButton("A")).toBeVisible();
      tap("B");
      expect(getButton("B")).toHaveAttribute("aria-pressed", "true");
      expect(window.location.pathname).toBe(PATH);
      swipe(["down"]);
      expect(getButton("B")).toBeNull();

      swipe(SWIPES);
      tap("B", "A");
      expect(getButton("A")).toBeNull();
    });

    it("keeps the swipes from reloading the page only while needed", () => {
      renderYear("/2026/12/20/");
      const { style } = document.documentElement;
      swipe(SWIPES.slice(0, 2));
      expect(style.overscrollBehavior).toBe("contain");
      swipe(["left"]);
      expect(style.overscrollBehavior).toBe("");
    });

    describe("with motion", () => {
      beforeEach(() => {
        stubMedia(() => false);
        vi.useFakeTimers();
      });

      const advance = (time: number) =>
        act(() => vi.advanceTimersByTimeAsync(time));

      it("spins before it selects the week, and keeps focus", async () => {
        const { container } = renderYear("/2026/12/20/");
        await advance(1000);
        const place = getSelectedWeek().getAttribute("d");
        getSelectedWeek().focus();
        pressAll(KEYS);
        await advance(3000);
        expect(window.location.pathname).toBe(PATH);
        expect(getSelectedWeek()).not.toHaveAttribute("d", place);
        expect(container.querySelectorAll(".wheel-week-raised")).toHaveLength(
          1
        );

        await advance(4000);
        expect(window.location.pathname).toBe("/church-year/2027/02/28/");
        expect(getSelectedWeek()).toHaveAttribute("d", place);
        expect(getSelectedWeek()).toHaveClass("wheel-week-raised");
        expect(getSelectedWeek()).toHaveFocus();
      });

      it("stops for a week that is selected during the spin", async () => {
        renderYear("/2026/12/20/");
        await advance(1000);
        pressAll(KEYS);
        await advance(1000);
        fireEvent.click(screen.getByRole("button", { name: "Next week" }));
        await advance(8000);
        expect(window.location.pathname).toBe("/church-year/2026/12/27/");
        expect(getSelectedWeek()).toHaveClass("wheel-week-raised");
      });
    });
  });
});
