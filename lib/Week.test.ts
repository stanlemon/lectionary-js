import dayjs from "dayjs";
// This data was generated from the previous PHP version of this library
import { TEST_DAYS, TEST_SUNDAYS } from "../data/tests.json";
import { formatDateKey } from "./date.js";
import Sundays from "./Sundays";
import { Week } from "./Week.js";

describe("Week edge cases", () => {
  it("returns null when Christmas falls on a Sunday", () => {
    // Dec 25, 2022 is a Sunday — the library explicitly cannot calculate this week.
    // Use MM/DD/YYYY format so the Date is parsed in local time, not UTC.
    expect(new Week(new Date("12/25/2022")).getWeek()).toBeNull();
  });

  it("normalizes Date inputs to the start of the local day", () => {
    const sunday = new Week(new Date(2021, 11, 5, 15, 45)).getSunday();

    expect(sunday).toBeInstanceOf(Date);
    expect(formatDateKey(sunday)).toBe("2021-12-05");
    expect(sunday.getHours()).toBe(0);
    expect(sunday.getMinutes()).toBe(0);
  });

  it("rejects Day.js input", () => {
    // The cast stands in for a caller without type checks.
    const input = dayjs(new Date(2021, 11, 5, 15, 45)) as unknown as Date;
    expect(() => new Week(input)).toThrow(TypeError);
  });

  it("returns a fresh Sunday Date each time", () => {
    const week = new Week(new Date("12/08/2021"));
    const sunday = week.getSunday();

    sunday.setDate(1);

    expect(formatDateKey(week.getSunday())).toBe("2021-12-05");
  });

  it("uses the final three Sundays before Advent instead of continuing Trinity numbering", () => {
    expect(new Week(new Date("11/09/2025")).getWeek()).toBe(
      Sundays.THIRD_LAST_SUNDAY
    );
    expect(new Week(new Date("11/16/2025")).getWeek()).toBe(
      Sundays.SECOND_LAST_SUNDAY
    );
    expect(new Week(new Date("11/23/2025")).getWeek()).toBe(
      Sundays.LAST_SUNDAY
    );
  });
});

// The names in tests.json are plain strings, so look them up by string.
const SUNDAYS_BY_NAME: Record<string, number> = Sundays;
const SUNDAYS_BY_VALUE: Record<number, string> = {};
Object.entries(Sundays).forEach(([key, value]) => {
  SUNDAYS_BY_VALUE[value] = key;
});

describe("Sundays", () => {
  // Create a test for every week and date combination
  Object.entries(TEST_SUNDAYS).forEach(([key, dates]) => {
    const expected = SUNDAYS_BY_NAME[key];

    // Every Sunday is defined, but if we haven't specified dates to verify we'll skip over them
    if (!Array.isArray(dates)) {
      return;
    }

    dates.forEach((date) => {
      it(`${SUNDAYS_BY_VALUE[expected]} for ${date}`, () => {
        const week = new Week(new Date(date));
        expect(week.getWeek()).toEqual(expected);
      });
    });
  });
});

describe("Days", () => {
  // Create a test for every week and date combination
  Object.entries(TEST_DAYS).forEach(([date, name]) => {
    const expected = SUNDAYS_BY_NAME[name];

    test(`${SUNDAYS_BY_VALUE[expected]} for ${date}`, () => {
      const week = new Week(new Date(date));
      expect(week.getWeek()).toEqual(expected);
    });
  });
});
