import { render, screen, within } from "@testing-library/react";
import { vi } from "vitest";

import Day from "./Day";
import { LectionaryProvider } from "./LectionaryContext";

function renderDay(year: number, month: number, day: number) {
  return render(
    <LectionaryProvider>
      <Day day={day} month={month} year={year} />
    </LectionaryProvider>
  );
}

function getTitle() {
  return screen.getByRole("heading", { level: 1 });
}

describe("Day", () => {
  beforeEach(() => {
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("names a Sunday, its date and its color", () => {
    const { container } = renderDay(2021, 12, 5);
    const hero = container.querySelector(".hero");
    expect(getTitle()).toHaveTextContent("Populus Zion");
    expect(hero).toHaveTextContent("Sunday, December 5, 2021");
    expect(hero).toHaveTextContent("Advent 2");
    expect(hero).toHaveTextContent("Violet");
    expect(document.title).toBe(
      "Populus Zion (Advent 2) · Lutheran Lectionary"
    );
  });

  it("names a weekday after its Sunday and shows the daily readings", () => {
    renderDay(2021, 12, 8);
    expect(getTitle()).toHaveTextContent("Wednesday of Advent 2");
    expect(document.title).toBe(
      "Wednesday of Populus Zion (Advent 2) · Lutheran Lectionary"
    );
    expect(
      screen.getByRole("heading", { name: "First reading" })
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Second reading" })
    ).toBeVisible();
    expect(screen.getByRole("heading", { name: "Collect" })).toBeVisible();
  });

  it("links the week strip to every day and to the weeks beside it", () => {
    renderDay(2026, 12, 30);
    const strip = within(
      screen.getByRole("navigation", { name: "Days of this week" })
    );
    const days = strip.getAllByRole("link");
    expect(days.map((day) => day.getAttribute("href"))).toEqual([
      "/2026/12/27/",
      "/2026/12/28/",
      "/2026/12/29/",
      "/2026/12/30/",
      "/2026/12/31/",
      "/2027/01/01/",
      "/2027/01/02/",
    ]);
    expect(days[3]).toHaveAttribute("aria-current", "date");
    expect(screen.getByRole("link", { name: "Previous week" })).toHaveAttribute(
      "href",
      "/2026/12/23/"
    );
    expect(screen.getByRole("link", { name: "Next week" })).toHaveAttribute(
      "href",
      "/2027/01/06/"
    );
  });

  it("links readings to the ESV and to Accordance", () => {
    renderDay(2026, 12, 20);
    const gospel = screen
      .getByRole("heading", { name: "Gospel" })
      .closest("section") as HTMLElement;
    expect(
      within(gospel).getByRole("link", { name: /Read ESV/ })
    ).toHaveAttribute(
      "href",
      expect.stringMatching(
        /^https:\/\/www\.biblegateway\.com\/passage\/\?search=.+&version=ESV$/
      )
    );
    expect(
      within(gospel).getByRole("link", { name: /in Accordance/ })
    ).toHaveAttribute("href", expect.stringMatching(/^accord:\/\/read\/\?#/));
  });

  it("shows every section of a Sunday's propers", () => {
    renderDay(2026, 12, 20);
    for (const name of [
      "Old Testament",
      "Epistle",
      "Gospel",
      "Collect",
      "Introit",
      "Gradual",
      "Daily readings",
    ]) {
      expect(screen.getByRole("heading", { name })).toBeVisible();
    }
  });

  it.each([
    [26, "St. Stephen the Martyr"],
    [28, "Holy Innocents, Martyrs"],
  ])("shows the martyr's red on December %i", (day, title) => {
    const { container } = renderDay(2026, 12, day);
    expect(getTitle()).toHaveTextContent(title);
    expect(container.querySelector(".hero")).toHaveTextContent("Red");
  });

  it("keeps Advent 4 and Christmas Eve apart when they share a day", () => {
    renderDay(2023, 12, 24);
    expect(getTitle()).toHaveTextContent("Rorate coeli");
    expect(
      screen.getByRole("heading", { level: 2, name: /^Also Eve of/ })
    ).toBeVisible();
  });

  it.each([
    [2027, 3, 25, "Maundy Thursday", "Annunciation of our Lord"],
    [2026, 11, 1, "All Saints Day", "Trinity 22"],
    [2023, 1, 1, "Sunday after New Years", "Circumcision and Name of Jesus"],
  ])(
    "orders two observances on %i/%i/%i",
    (year, month, day, first, second) => {
      renderDay(year, month, day);
      expect(getTitle()).toHaveTextContent(first);
      expect(
        screen.getByRole("heading", {
          level: 2,
          name: new RegExp(`^Also ${second}`),
        })
      ).toBeVisible();
    }
  );
});
