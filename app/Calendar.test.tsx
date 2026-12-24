import { fireEvent, render, screen, within } from "@testing-library/react";
import { vi } from "vitest";

import Calendar from "./Calendar";
import { LectionaryProvider } from "./LectionaryContext";
import { COMPACT_LAYOUT } from "./useMediaQuery";

function renderCalendar(year: number, month: number) {
  return render(
    <LectionaryProvider>
      <Calendar month={month} year={year} />
    </LectionaryProvider>
  );
}

function getCell(date: string) {
  return screen.getByRole("link", { name: new RegExp(date) });
}

describe("Calendar", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("names the month in the heading and the browser tab", () => {
    renderCalendar(2021, 12);
    expect(
      screen.getByRole("heading", { level: 1, name: "December 2021" })
    ).toBeInTheDocument();
    expect(document.title).toBe("December 2021 · Lutheran Lectionary");
  });

  it("shows each day's readings", () => {
    renderCalendar(2021, 12);
    expect(getCell("December 1, 2021")).toHaveTextContent(
      "Is. 7:10–8:81 Pt. 3:1–22"
    );
    expect(getCell("December 31, 2021")).toHaveTextContent("Luke 1:39–56");
  });

  it.each([
    [2021, 12, "November 2021", "January 2022"],
    [2021, 1, "December 2020", "February 2021"],
  ])("links %i/%i to the months beside it", (year, month, previous, next) => {
    renderCalendar(year, month);
    const navigation = within(
      screen.getByRole("navigation", { name: "Month" })
    );
    expect(navigation.getByRole("link", { name: previous })).toBeVisible();
    expect(navigation.getByRole("link", { name: next })).toBeVisible();
    expect(navigation.getByRole("link", { name: "Today" })).toBeVisible();
  });

  it.each([
    ["one that starts on Sunday", 2021, 8, 5],
    ["one with six rows", 2027, 5, 6],
    ["one with four rows", 2026, 2, 4],
  ])("fills out every week of a month: %s", (_, year, month, rows) => {
    const { container } = renderCalendar(year, month);
    const weeks = [...container.querySelectorAll(".month-week")];
    expect(weeks).toHaveLength(rows);
    for (const week of weeks) {
      expect(within(week as HTMLElement).getAllByRole("link")).toHaveLength(7);
    }
  });

  it("names the month on days outside of it", () => {
    renderCalendar(2027, 3);
    expect(getCell("February 28, 2027")).toHaveTextContent("Feb 28");
    expect(getCell("April 3, 2027")).toHaveTextContent("Apr 3");
  });

  it("gives Sundays and festivals full cloth, and weekdays a tint", () => {
    renderCalendar(2021, 12);
    expect(getCell("December 5, 2021")).toHaveClass(
      "cloth-violet",
      "cloth-full"
    );
    expect(getCell("December 1, 2021")).toHaveClass(
      "cloth-violet",
      "cloth-tint"
    );
    expect(getCell("December 27, 2021")).toHaveClass(
      "cloth-white",
      "cloth-full"
    );
  });

  it("marks today", () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("12/22/2026") });
    renderCalendar(2026, 12);
    const today = getCell("December 22, 2026");
    expect(today).toHaveAttribute("aria-current", "date");
    expect(today).toHaveTextContent("Today");
  });

  it("shows a festival even when its Old Testament reading is missing", () => {
    renderCalendar(2021, 1);
    const cell = getCell("January 24, 2021");
    expect(cell).toHaveTextContent("St. Timothy, Pastor");
    expect(cell).toHaveTextContent("1 Tim.6:11–16");
    expect(cell).toHaveTextContent("Matt. 24:42–47");
    expect(cell).toHaveClass("cloth-red");
  });

  it("shows both observances when two share a day", () => {
    renderCalendar(2027, 3);
    const cell = getCell("March 25, 2027");
    expect(cell).toHaveTextContent("Maundy Thursday");
    expect(cell).toHaveTextContent("Annunciation of our Lord");
  });

  it("shows every reading and commemoration of a day", () => {
    renderCalendar(2026, 12);
    const sunday = getCell("December 6, 2026");
    expect(sunday).toHaveTextContent("Luke 21:25–36");
    expect(sunday).toHaveTextContent("Nicholas of Myra, Pastor");
    expect(sunday).toHaveTextContent("Is. 14:1–12");
    const shared = getCell("December 27, 2026");
    expect(shared).toHaveTextContent("Luke 2:33–40");
    expect(shared).toHaveTextContent("John 21:19–24");
  });

  it("names the Sunday that the three-year datasets leave out", () => {
    localStorage.setItem("lectionary-type", "3yr");
    renderCalendar(2027, 1);
    const cell = getCell("January 3, 2027");
    expect(cell).toHaveTextContent("Second Sunday after Christmas");
    expect(cell).toHaveClass("cloth-white", "cloth-full");
  });

  it("shows Holy Cross Day with its Old Testament reading", () => {
    renderCalendar(2027, 9);
    const cell = getCell("September 14, 2027");
    expect(cell).toHaveTextContent("Holy Cross Day");
    expect(cell).toHaveTextContent("Num. 21:4–9");
    expect(cell).toHaveClass("cloth-red");
  });

  describe("on small screens", () => {
    beforeEach(() => {
      vi.stubGlobal("matchMedia", (query: string) => ({
        matches: query === COMPACT_LAYOUT,
        addEventListener: () => {},
        removeEventListener: () => {},
      }));
    });

    function select(date: string) {
      fireEvent.click(screen.getByRole("button", { name: new RegExp(date) }));
      return within(screen.getByRole("region", { name: "Selected day" }));
    }

    it("starts with today selected in the current month", () => {
      vi.useFakeTimers({ toFake: ["Date"], now: new Date("12/22/2026") });
      renderCalendar(2026, 12);
      expect(
        screen.getByRole("button", {
          name: "Today, Tuesday, December 22, Violet",
        })
      ).toHaveAttribute("aria-pressed", "true");
    });

    it("starts with the first Sunday selected in other months", () => {
      renderCalendar(2021, 12);
      expect(
        screen.getByRole("button", { name: /Sunday, December 5/ })
      ).toHaveAttribute("aria-pressed", "true");
    });

    it("fills the panel with the day that is tapped", () => {
      renderCalendar(2021, 12);
      const sunday = select("December 5");
      expect(
        sunday.getByRole("heading", { name: "Populus Zion" })
      ).toBeVisible();
      expect(sunday.getByText("Advent 2")).toBeVisible();
      expect(
        sunday.getByRole("link", { name: "Open the full propers" })
      ).toHaveAttribute("href", "/2021/12/05/");

      const weekday = select("December 2,");
      expect(
        weekday.getByRole("heading", { name: "Thursday of Ad Te Levavi" })
      ).toBeVisible();
      expect(weekday.getByText("Advent 1")).toBeVisible();
      expect(weekday.getByText("First reading")).toBeVisible();
    });

    it.each([
      [2027, 3, "March 25", "Maundy Thursday", "Annunciation of our Lord"],
      [2026, 11, "November 1", "All Saints Day", "Trinity 22"],
      [2021, 1, "January 24", "St. Timothy, Pastor", "Transfiguration"],
    ])(
      "orders two observances on %i/%i, %s",
      (year, month, date, first, second) => {
        renderCalendar(year, month);
        const panel = select(`${date}\\b`);
        expect(panel.getByRole("heading", { name: first })).toBeVisible();
        expect(panel.getByRole("heading", { name: second })).toBeVisible();
        expect(panel.getAllByText("Gospel")).toHaveLength(2);
      }
    );

    it("names the week of a day with a commemoration", () => {
      renderCalendar(2026, 12);
      const panel = select("December 4");
      expect(panel.getByRole("heading", { level: 2 })).toHaveTextContent(
        "John of Damascus"
      );
      expect(
        panel.getByText("Friday of Ad Te Levavi (Advent 1)")
      ).toBeVisible();
    });

    it("gives the daily readings of a Sunday", () => {
      renderCalendar(2026, 12);
      const panel = select("December 6");
      expect(panel.getByText("Nicholas of Myra, Pastor")).toBeVisible();
      expect(panel.getByText("First reading")).toBeVisible();
    });
  });
});
