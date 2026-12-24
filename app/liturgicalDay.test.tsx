import { render, renderHook } from "@testing-library/react";
import lectionary1yr from "../data/lsb-1yr.json";
import seriesA from "../data/lsb-3yr-a.json";
import seriesB from "../data/lsb-3yr-b.json";
import seriesC from "../data/lsb-3yr-c.json";
import festivals from "../data/lsb-festivals.json";
import types from "../data/types.json";
import { createLocalDate } from "../lib/date";
import { getChurchYear } from "./churchWeeks";
import { addDays } from "./dateFormatting";
import {
  LECTIONARY_1YR,
  LECTIONARY_3YR,
  LectionaryProvider,
  type LectionaryType,
  useLectionary,
} from "./LectionaryContext";
import {
  getAccordanceUrl,
  getBriefTitle,
  getHeading,
  getHeadingDetail,
  getLiturgicalDay,
  getPassages,
  splitTitle,
} from "./liturgicalDay";
import { ProperText } from "./ProperText";

const LECTIONARIES: LectionaryType[] = [LECTIONARY_1YR, LECTIONARY_3YR];

function getLoader(type: LectionaryType) {
  localStorage.setItem("lectionary-type", type);
  return renderHook(() => useLectionary(), { wrapper: LectionaryProvider })
    .result.current.loader;
}

describe("liturgicalDay", () => {
  afterEach(() => {
    localStorage.clear();
  });

  // One test for each year, so that slower machines stay within the time limit.
  it.each(
    LECTIONARIES.flatMap((type) =>
      Array.from({ length: 10 }, (_, i) => ({ type, year: 2024 + i }))
    )
  )("describes every day of $year ($type)", ({ type, year }) => {
    const loader = getLoader(type);
    const end = createLocalDate(year + 1, 1, 1);
    const problems: string[] = [];
    for (
      let date = createLocalDate(year, 1, 1);
      date < end;
      date = addDays(date, 1)
    ) {
      const day = getLiturgicalDay(loader, date);
      const hasReadings =
        (day.observances[0]?.readings ?? day.dailyReadings).length > 0;
      const isNamed =
        !/of $|null|undefined/.test(getHeading(day)) &&
        day.observances.every(({ title }) => title !== "");
      if (!hasReadings || !isNamed || day.observances.length > 2) {
        problems.push(`${day.key} ${getHeading(day)}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it.each(LECTIONARIES)("names every week for ten years (%s)", (type) => {
    const loader = getLoader(type);
    for (let year = 2024; year < 2034; year++) {
      const { weeks, seasons } = getChurchYear(loader, type, year);
      expect([52, 53]).toContain(weeks.length);
      expect(
        weeks.filter(({ title }) => title === "").map(({ key }) => key)
      ).toEqual([]);
      expect(new Set(seasons.map(({ name }) => name)).size).toBe(
        seasons.length
      );
    }
  });

  it.each(LECTIONARIES)(
    "keeps other dates' propers out of a Christmas on Sunday (%s)",
    (type) => {
      const loader = getLoader(type);
      const thursday = getLiturgicalDay(loader, createLocalDate(2022, 12, 29));
      expect(thursday.observances).toEqual([]);
      expect(getHeading(thursday)).toBe("Thursday of Christmas week");
      expect(getHeadingDetail(thursday)).toBeNull();
    }
  );

  it("counts the days after New Year's Day from their own year", () => {
    // 2028 ends on a Sunday, whose week number differs in the new year.
    const names = (days: number[]) =>
      days.map((day) => {
        const date = addDays(createLocalDate(2028, 12, 31), day);
        return getLiturgicalDay(loader, date).sundayTitle;
      });
    const loader = getLoader(LECTIONARY_1YR);
    const inOrder = names([0, 2]);
    expect(inOrder[0]).toContain("after Christmas");
    expect(inOrder[1]).toContain("after New Year");
  });

  it("names the Sunday that the three-year datasets leave out", () => {
    const loader = getLoader(LECTIONARY_3YR);
    const sunday = getLiturgicalDay(loader, createLocalDate(2027, 1, 3));
    expect(getHeading(sunday)).toBe("Second Sunday after Christmas");
    expect(sunday.color).toBe("white");
    expect(
      getHeading(getLiturgicalDay(loader, createLocalDate(2027, 1, 5)))
    ).toBe("Tuesday of the Second Sunday after Christmas");
  });

  it.each<[LectionaryType, string, string | null]>([
    [LECTIONARY_1YR, "Wednesday of Rogate", "Easter 6"],
    [LECTIONARY_3YR, "Wednesday of Easter 6", null],
  ])("names a weekday for its Sunday (%s)", (type, heading, detail) => {
    const day = getLiturgicalDay(getLoader(type), createLocalDate(2027, 5, 5));
    expect(getHeading(day)).toBe(heading);
    expect(getHeadingDetail(day)).toBe(detail);
  });

  it("splits a title from its parenthetical", () => {
    expect(splitTitle("Rorate coeli (Advent 4)")).toEqual({
      title: "Rorate coeli",
      detail: "Advent 4",
    });
    expect(splitTitle("Trinity 5")).toEqual({
      title: "Trinity 5",
      detail: null,
    });
  });

  it("shortens festival names for small spaces", () => {
    const [thomas] = getLiturgicalDay(
      getLoader(LECTIONARY_1YR),
      createLocalDate(2026, 12, 21)
    ).observances;
    expect(getBriefTitle(thomas)).toBe("St. Thomas");
  });

  it("splits a reading into passages", () => {
    const readings = [
      { type: 1, label: "Epistle", text: "Acts 6:8-15; Acts 7:54--60" },
    ];
    expect(getPassages(readings)).toEqual(["Acts 6:8–15", "Acts 7:54–60"]);
  });

  it("links Accordance to the start of a reading", () => {
    expect(getAccordanceUrl("Matt. 23:34—39")).toBe(
      "accord://read/?#Matt._23:34"
    );
  });
});

describe("ProperText", () => {
  const textTypes = new Set(
    types.filter(({ is_reading }) => !is_reading).map(({ type }) => type)
  );
  const texts = [lectionary1yr, seriesA, seriesB, seriesC, festivals]
    .flat()
    .filter(({ type }) => textTypes.has(type))
    .map(({ text }) => String(text));

  it("renders the markup of every proper", () => {
    const leftovers = [...new Set(texts)].filter((text) => {
      const { container, unmount } = render(<ProperText text={text} />);
      const hasMarkup = /<|&\w+;/.test(container.textContent ?? "");
      unmount();
      return hasMarkup;
    });
    expect(texts.length).toBeGreaterThan(500);
    expect(leftovers).toEqual([]);
  });

  it("keeps italics, headings and line breaks", () => {
    const { container } = render(
      <ProperText
        text={
          "<b>Verse:</b><br />Praise the <i>Lord</i>;<br />&nbsp;&nbsp;praise Him."
        }
      />
    );
    expect(container.querySelector(".proper-heading")).toHaveTextContent(
      /^Verse$/
    );
    expect(container.querySelector("i")).toHaveTextContent("Lord");
    expect(container.querySelector(".proper-line-second")).toHaveTextContent(
      "praise Him."
    );
  });

  it("keeps a verse that follows its label out of the heading", () => {
    const { container } = render(
      <ProperText
        text={
          "<i><b>Psalm:</b></i>Give ear, O Shepherd of | Israel,*<br />&nbsp;&nbsp;You who lead."
        }
      />
    );
    expect(container.querySelector(".proper-heading")).toHaveTextContent(
      /^Psalm$/
    );
    const [verse] = container.querySelectorAll(".proper-line");
    expect(verse).toHaveTextContent("Give ear, O Shepherd of | Israel,*");
    expect(verse.querySelector(".pointing-bar")).toBeInTheDocument();
  });

  it("uses bold headings only for short labels", () => {
    const labels = new Set<string>();
    for (const text of texts) {
      const { container, unmount } = render(<ProperText text={text} />);
      for (const { textContent } of container.querySelectorAll(
        ".proper-heading"
      )) {
        labels.add(textContent ?? "");
      }
      unmount();
    }
    expect([...labels].filter((label) => label.length > 20)).toEqual([]);
  });
});
