import { formatFullDate, formatMonthYear } from "./dateFormatting";
import {
  formatReference,
  getColorName,
  getFullTitle,
  type LiturgicalDay,
} from "./liturgicalDay";

export const SITE_NAME = "Lutheran Lectionary";

export function getDayPageTitle(day: LiturgicalDay): string {
  return `${getFullTitle(day)} · ${SITE_NAME}`;
}

export function getMonthPageTitle(month: Date): string {
  return `${formatMonthYear(month)} · ${SITE_NAME}`;
}

export function getChurchYearPageTitle(adventYear: number): string {
  return `Church year ${adventYear}–${adventYear + 1} · ${SITE_NAME}`;
}

/** Describe a day for search results. The static pages use the 1-year. */
export function getDayDescription(day: LiturgicalDay): string {
  const readings = day.observances[0]?.readings ?? day.dailyReadings;
  return [
    `${formatFullDate(day.date)}: ${getFullTitle(day)}.`,
    readings.length > 0 &&
      `One-year lectionary readings: ${readings.map(({ text }) => formatReference(text)).join("; ")}.`,
    `Color: ${getColorName(day.color)}.`,
  ]
    .filter(Boolean)
    .join(" ");
}

export function getMonthDescription(month: Date): string {
  return `Lutheran church calendar for ${formatMonthYear(month)}: Sundays, festivals and daily readings in the one-year lectionary.`;
}

export const CHURCH_YEAR_DESCRIPTION =
  "The Lutheran church year from Advent to the Last Sunday, week by week, with the season, liturgical color and appointed readings.";
