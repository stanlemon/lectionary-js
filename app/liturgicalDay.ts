import { createLocalDate } from "../lib/date";
import type { Proper, ProperDatasetMap } from "../lib/Loader.js";
import Sundays from "../lib/Sundays";
import {
  findColor,
  findProperByType,
  findPropersByType,
  getDisplayPropers,
  hasReadings,
} from "../lib/utils";
import { Week } from "../lib/Week";
import { addDays, formatDateKey, formatWeekdayName } from "./dateFormatting";
import type { AppLoader } from "./LectionaryContext";

const COLORS = [
  "violet",
  "blue",
  "rose",
  "green",
  "white",
  "red",
  "black",
] as const;

export type LiturgicalColor = (typeof COLORS)[number];

export type Reading = {
  type: number;
  label: string;
  text: string;
};

/** A titled set of propers, such as a Sunday or a festival. */
export type Observance = {
  /** The title as the lectionary gives it: "Rorate coeli (Advent 4)". */
  fullTitle: string;
  /** The title without its parenthetical: "Rorate coeli". */
  title: string;
  /** The parenthetical, if there is one: "Advent 4". */
  detail: string | null;
  color: LiturgicalColor;
  propers: Proper[];
  readings: Reading[];
};

export type LiturgicalDay = {
  date: Date;
  key: string;
  isSunday: boolean;
  color: LiturgicalColor;
  /** The day's observances, in order of precedence. Empty on plain weekdays. */
  observances: Observance[];
  commemoration: string | null;
  dailyReadings: Reading[];
  /** The full title of the Sunday that begins this week. */
  sundayTitle: string;
  /** This week's name, after its Sunday: "Rorate coeli". */
  weekName: string;
  /** What the week is also called: "Advent 4", or null. */
  weekDetail: string | null;
  /** The Sunday's collect, which is prayed through the following week. */
  sundayCollect: string | null;
};

const OBSERVANCE_READINGS: [number, string][] = [
  [19, "Old Testament"],
  [1, "Epistle"],
  [2, "Gospel"],
];

const DAILY_READINGS: [number, string][] = [
  [38, "First reading"],
  [39, "Second reading"],
];

function getText(propers: Proper[], type: number): string | null {
  const text = findProperByType(propers, type)?.text;
  return typeof text === "string" && text !== "" ? text : null;
}

function toColor(name: string | undefined): LiturgicalColor {
  return COLORS.find((color) => color === name?.toLowerCase()) ?? "green";
}

function getReadings(propers: Proper[], types: [number, string][]): Reading[] {
  const found = findPropersByType(
    propers,
    types.map(([type]) => type)
  );
  return types.flatMap(([type, label]) => {
    const text = found[type]?.text;
    return typeof text === "string" && text !== ""
      ? [{ type, label, text }]
      : [];
  });
}

export function splitTitle(fullTitle: string): {
  title: string;
  detail: string | null;
} {
  const match = /^(.+?)\s+\(([^()]+)\)$/.exec(fullTitle);
  // Let "Easter Evening/Monday" break onto a second line in narrow spaces.
  const title = (match ? match[1] : fullTitle).replace("/", " / ");
  return { title, detail: match ? match[2] : null };
}

function createObservance(
  propers: Proper[],
  fallbackColor: LiturgicalColor
): Observance {
  const fullTitle = getText(propers, 0) ?? "";
  const colorName = findColor(propers);
  return {
    fullTitle,
    ...splitTitle(fullTitle),
    color: colorName ? toColor(colorName) : fallbackColor,
    propers,
    readings: getReadings(propers, OBSERVANCE_READINGS),
  };
}

/**
 * A lectionary can hold both a movable Sunday and a fixed date for one day,
 * such as Advent 4 and Christmas Eve in 2023. Treat them as two observances.
 */
function splitMovableAndFixed(propers: Proper[]): Proper[][] {
  const movable = propers.filter((proper) => proper.week);
  const fixed = propers.filter((proper) => !proper.week);
  return hasReadings(movable) && hasReadings(fixed)
    ? [movable, fixed]
    : [propers];
}

function loadPropers(
  loader: AppLoader,
  date: Date,
  week: number | null
): ProperDatasetMap {
  const loaded = loader.load(date, week);
  if (week !== null) {
    return loaded;
  }

  // The week of a Christmas that falls on a Sunday has no number, and fixed
  // propers have none either, so the loaders match them to each other. Keep
  // only the fixed propers that belong to this date.
  return Object.fromEntries(
    Object.entries(loaded).map(([name, propers]) => [
      name,
      propers.filter(
        (proper) =>
          proper.month === date.getMonth() + 1 && proper.day === date.getDate()
      ),
    ])
  );
}

type LiturgicalSunday = { week: number | null; propers: Proper[] };

const sundaysByLoader = new WeakMap<AppLoader, Map<string, LiturgicalSunday>>();

/**
 * The days of a week share its number and its Sunday's propers. Week counts
 * from the date's own year, so a week that spans New Year's Day is kept twice.
 */
function getLiturgicalSunday(loader: AppLoader, date: Date): LiturgicalSunday {
  let sundays = sundaysByLoader.get(loader);
  if (!sundays) {
    sundays = new Map();
    sundaysByLoader.set(loader, sundays);
  }

  const sundayDate = addDays(date, -date.getDay());
  const key = `${date.getFullYear()} ${formatDateKey(sundayDate)}`;
  let sunday = sundays.get(key);
  if (!sunday) {
    const week = new Week(date).getWeek();
    const propers = loadPropers(loader, sundayDate, week).lectionary;
    sunday = { week, propers };
    sundays.set(key, sunday);
  }
  return sunday;
}

function createDay(loader: AppLoader, date: Date): LiturgicalDay {
  const { week, propers: sunday } = getLiturgicalSunday(loader, date);
  const { lectionary, festivals, daily, commemorations } = loadPropers(
    loader,
    date,
    week
  );
  const display = getDisplayPropers({ week, lectionary, festivals });
  // The three-year datasets have no entry for this one Sunday.
  const isUntitledSunday =
    week === Sundays.SUNDAY_AFTER_NEW_YEARS && sunday.length === 0;
  const color = toColor(
    findColor(...display, lectionary, festivals, sunday) ??
      (isUntitledSunday ? "white" : undefined)
  );
  const sundayTitle = isUntitledSunday
    ? "Second Sunday after Christmas"
    : (getText(sunday, 0) ?? "");
  const { title, detail } = splitTitle(sundayTitle);

  return {
    date,
    key: formatDateKey(date),
    isSunday: date.getDay() === 0,
    color,
    observances: display
      .flatMap(splitMovableAndFixed)
      .map((propers) => createObservance(propers, color)),
    // One entry has a stray backslash between two names.
    commemoration:
      getText(commemorations, 37)?.replace(/\s*\\\s*/, " ") ?? null,
    dailyReadings: getReadings(daily, DAILY_READINGS),
    sundayTitle,
    weekName: week === null ? "Christmas week" : title,
    weekDetail: week === null ? null : detail,
    sundayCollect: getText(sunday, 20),
  };
}

const daysByLoader = new WeakMap<AppLoader, Map<string, LiturgicalDay>>();

/**
 * Describe one date in the active lectionary. All of the views read days
 * through this function so that they agree on titles, colors and precedence.
 */
export function getLiturgicalDay(loader: AppLoader, date: Date): LiturgicalDay {
  let days = daysByLoader.get(loader);
  if (!days) {
    days = new Map();
    daysByLoader.set(loader, days);
  }

  const key = formatDateKey(date);
  let day = days.get(key);
  if (!day) {
    day = createDay(
      loader,
      createLocalDate(date.getFullYear(), date.getMonth() + 1, date.getDate())
    );
    days.set(key, day);
  }
  return day;
}

/** The title used in the browser tab. */
export function getFullTitle(day: LiturgicalDay): string {
  return (
    day.observances[0]?.fullTitle ||
    (day.isSunday
      ? day.sundayTitle
      : `${formatWeekdayName(day.date)} of ${day.sundayTitle}`)
  );
}

/** A week's name within a phrase: "Rogate" or "the Sunday after Christmas". */
function getWeekPhrase({ weekName }: LiturgicalDay): string {
  return weekName
    .replace(/^The /, "the ")
    .replace(/^(?:Second )?Sunday after /, "the $&");
}

/** The title used in headings: "Rorate coeli" or "Tuesday of Rorate coeli". */
export function getHeading(day: LiturgicalDay): string {
  return (
    day.observances[0]?.title ||
    (day.isSunday && day.sundayTitle) ||
    `${formatWeekdayName(day.date)} of ${getWeekPhrase(day)}`
  );
}

/** What the heading's title is also called: "Advent 4", or null. */
export function getHeadingDetail(day: LiturgicalDay): string | null {
  const [primary] = day.observances;
  return primary ? primary.detail : day.weekDetail;
}

/** An observance's name for lists and other small spaces. */
export function getListTitle(observance: Observance): string {
  // "Eve of the Nativity (Christmas Eve)" is better known by its detail.
  return observance.detail?.startsWith("Christmas")
    ? observance.detail
    : observance.title;
}

/** The name without its description: "St. Thomas the Apostle" → "St. Thomas". */
export function getBriefTitle(observance: Observance): string {
  return getListTitle(observance)
    .split(/,| and the | the (?:Apostle|Martyr|Evangelist|Elder)/)[0]
    .trim();
}

export function getColorName(color: LiturgicalColor): string {
  return color.charAt(0).toUpperCase() + color.slice(1);
}

/** Use en dashes for verse ranges, whichever dash the dataset uses. */
export function formatReference(text: string): string {
  return text.replace(/--?|—/g, "–");
}

/** One reference per passage, for a reading that skips verses. */
export function getPassages(readings: Reading[]): string[] {
  return readings.flatMap(({ text }) =>
    formatReference(text)
      .split(";")
      .map((passage) => passage.trim())
      .filter(Boolean)
  );
}

function withHyphens(text: string): string {
  return text.replace(/--|[–—]/g, "-");
}

export function getEsvUrl(text: string): string {
  return `https://www.biblegateway.com/passage/?search=${encodeURIComponent(withHyphens(text))}&version=ESV`;
}

export function getAccordanceUrl(text: string): string {
  const [passage] = withHyphens(text).split("-");
  return `accord://read/?#${passage.replace(" ", "_")}`;
}
