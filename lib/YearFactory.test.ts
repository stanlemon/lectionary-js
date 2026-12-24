import dayjs from "dayjs";
import { describe, expect, it } from "vitest";

import { ThreeYear } from "./3year/Year.js";
import { BaseYear } from "./BaseYear.js";
import { formatDateKey } from "./date.js";
import { Year } from "./Year.js";
import { YearFactory } from "./YearFactory.js";

describe("YearFactory", () => {
  it("constructs a fresh instance for repeated requests", () => {
    const year1 = YearFactory.get(2025, Year);
    const year2 = YearFactory.get("2025", Year);

    expect(year1).not.toBe(year2);
    expect(year1.getEaster()).toEqual(year2.getEaster());
  });

  it("creates the requested Year type", () => {
    const year = YearFactory.get(2025, Year);
    const threeYear = YearFactory.get(2025, ThreeYear);

    expect(year).toBeInstanceOf(BaseYear);
    expect(year).toBeInstanceOf(Year);
    expect(threeYear).toBeInstanceOf(BaseYear);
    expect(threeYear).toBeInstanceOf(ThreeYear);
    expect(year).not.toBe(threeYear);
  });

  it("normalizes Date input by year", () => {
    const byDate = YearFactory.get(new Date(2025, 9, 31), Year);
    const expectedEaster = new Year(2025).getEaster();

    expect(formatDateKey(byDate.getEaster())).toBe(
      formatDateKey(expectedEaster)
    );
  });

  it("rejects Day.js input", () => {
    // The cast stands in for a caller without type checks.
    const input = dayjs(new Date(2025, 9, 31)) as unknown as Date;
    expect(() => YearFactory.get(input, Year)).toThrow(TypeError);
  });

  it("keeps the normalized year private", () => {
    const year = YearFactory.get(2025, Year);

    expect(year).not.toHaveProperty("year");
    expect(Object.hasOwn(year, "year")).toBe(false);
    expect(year.constructor).toBe(Year);
    expect(year.constructor.name).toBe("Year");
  });

  it("throws for invalid input", () => {
    expect(() => YearFactory.get("not-a-year", Year)).toThrow(TypeError);
  });
});
