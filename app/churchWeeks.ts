import { ThreeYearWeek } from "../lib/3year/Week.js";
import Sundays from "../lib/Sundays";
import { Week } from "../lib/Week";
import { Year } from "../lib/Year";
import { YearFactory } from "../lib/YearFactory";
import { addDays } from "./dateFormatting";
import {
  type AppLoader,
  LECTIONARY_3YR,
  type LectionaryType,
} from "./LectionaryContext";
import {
  getLiturgicalDay,
  type LiturgicalColor,
  type LiturgicalDay,
} from "./liturgicalDay";

export type ChurchWeek = {
  key: string;
  days: LiturgicalDay[];
  sunday: LiturgicalDay;
  title: string;
  color: LiturgicalColor;
  season: string;
};

/** A run of weeks in one season, by index into the year's weeks. */
export type Season = {
  name: string;
  first: number;
  last: number;
};

export type ChurchYear = {
  /** The calendar year in which this church year's Advent begins. */
  adventYear: number;
  weeks: ChurchWeek[];
  seasons: Season[];
};

export function getSunday(date: Date): Date {
  return new Week(date).getSunday();
}

function getAdvent(year: number): Date {
  return YearFactory.get(year, Year).getAdvent();
}

/** The calendar year in which the date's church year began. */
export function getAdventYear(date: Date): number {
  const year = date.getFullYear();
  return date.getTime() >= getAdvent(year).getTime() ? year : year - 1;
}

export function getWeekDays(loader: AppLoader, sunday: Date): LiturgicalDay[] {
  return Array.from({ length: 7 }, (_, i) =>
    getLiturgicalDay(loader, addDays(sunday, i))
  );
}

function getSeason(sunday: Date, type: LectionaryType): string {
  const isThreeYear = type === LECTIONARY_3YR;
  const week = new (isThreeYear ? ThreeYearWeek : Week)(sunday).getWeek();

  // Only a Christmas that falls on a Sunday has no week number.
  if (week === null) {
    return "Christmas";
  }
  if (week <= Sundays.ADVENT_4) {
    return "Advent";
  }
  if (week <= Sundays.SUNDAY_AFTER_NEW_YEARS) {
    const isEpiphany = sunday.getMonth() === 0 && sunday.getDate() === 6;
    return isEpiphany ? "Epiphany" : "Christmas";
  }
  if (week <= Sundays.TRANSFIGURATION) {
    return "Epiphany";
  }
  if (week <= Sundays.QUINQUAGESIMA) {
    // The three-year lectionary uses these slots for Epiphany 6 to 8.
    return isThreeYear ? "Epiphany" : "Gesimas";
  }
  if (week <= Sundays.LENT_5) {
    return "Lent";
  }
  if (week === Sundays.PALM_SUNDAY) {
    return "Holy Week";
  }
  if (week <= Sundays.SUNDAY_AFTER_THE_ASCENSION) {
    return "Easter";
  }
  if (week === Sundays.PENTECOST) {
    return "Pentecost";
  }
  if (isThreeYear) {
    return week === Sundays.TRINITY_SUNDAY ? "Pentecost" : "Propers";
  }
  return "Trinity";
}

function getWeek(
  loader: AppLoader,
  type: LectionaryType,
  date: Date
): ChurchWeek {
  const days = getWeekDays(loader, date);
  const [sunday] = days;
  return {
    key: sunday.key,
    days,
    sunday,
    title: sunday.observances[0]?.title ?? sunday.sundayTitle,
    color: sunday.color,
    season: getSeason(date, type),
  };
}

function getSeasons(weeks: ChurchWeek[]): Season[] {
  const seasons: Season[] = [];
  weeks.forEach(({ season: name }, i) => {
    const current = seasons.at(-1);
    if (current?.name === name) {
      current.last = i;
    } else {
      seasons.push({ name, first: i, last: i });
    }
  });
  return seasons;
}

/** The Sundays from one Advent 1 up to the next. */
export function getChurchYearSundays(adventYear: number): Date[] {
  const nextAdvent = getAdvent(adventYear + 1).getTime();
  const sundays: Date[] = [];
  let sunday = getAdvent(adventYear);
  while (sunday.getTime() < nextAdvent) {
    sundays.push(sunday);
    sunday = addDays(sunday, 7);
  }
  return sundays;
}

/** Every week from one Advent 1 up to the next, which is 52 or 53 weeks. */
export function getChurchYear(
  loader: AppLoader,
  type: LectionaryType,
  adventYear: number
): ChurchYear {
  const weeks = getChurchYearSundays(adventYear).map((sunday) =>
    getWeek(loader, type, sunday)
  );
  return { adventYear, weeks, seasons: getSeasons(weeks) };
}
