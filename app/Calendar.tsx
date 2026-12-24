import { type ReactNode, useEffect, useMemo, useState } from "react";
import { Link } from "wouter";

import { CalendarBuilder } from "../lib/CalendarBuilder";
import { createLocalDate, isSameDay } from "../lib/date";
import { ChevronIcon } from "./ChevronIcon";
import {
  addDays,
  formatDatePath,
  formatFullDate,
  formatMonthName,
  formatMonthPath,
  formatMonthYear,
  formatShortDate,
  formatWeekdayAndDate,
} from "./dateFormatting";
import { type AppLoader, useLectionary } from "./LectionaryContext";
import { CALENDAR_VIEW, useRememberView } from "./lastView";
import {
  getColorName,
  getHeading,
  getHeadingDetail,
  getLiturgicalDay,
  getPassages,
  type LiturgicalDay,
  type Reading,
} from "./liturgicalDay";
import { getMonthPageTitle } from "./pageInfo";
import { Reference } from "./Reference";
import { useIsStaticPage } from "./StaticPage";
import { COMPACT_LAYOUT, useMediaQuery } from "./useMediaQuery";

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

/** Build the month's weeks, filled out with days from the months around it. */
function getWeeks(
  loader: AppLoader,
  year: number,
  month: number
): LiturgicalDay[][] {
  const grid = new CalendarBuilder(year, month).build({
    load: (date) => getLiturgicalDay(loader, date),
  });
  return grid.map((row) => {
    const firstColumn = row.findIndex((cell) => cell !== null);
    const first = row[firstColumn]?.date ?? createLocalDate(year, month, 1);
    return row.map(
      (cell, column) =>
        cell?.propers ??
        getLiturgicalDay(loader, addDays(first, column - firstColumn))
    );
  });
}

/** The title of a Sunday or festival. Plain weekdays have none. */
function getOwnTitle(day: LiturgicalDay): string | undefined {
  return (
    day.observances[0]?.title ?? (day.isSunday ? getHeading(day) : undefined)
  );
}

function getClothClassName(day: LiturgicalDay, isToday: boolean): string {
  const isFeast = day.isSunday || day.observances.length > 0;
  return [
    "cloth",
    `cloth-${day.color}`,
    isFeast ? "cloth-full" : "cloth-tint",
    isToday ? "is-today" : null,
  ]
    .filter(Boolean)
    .join(" ");
}

function CellPassages({ readings }: { readings: Reading[] }) {
  return (
    <span className="cell-passages">
      {getPassages(readings).map((passage) => (
        <span key={passage}>
          <Reference text={passage} />
        </span>
      ))}
    </span>
  );
}

function CalendarCell({
  day,
  month,
  isToday,
}: {
  day: LiturgicalDay;
  month: number;
  isToday: boolean;
}) {
  const { date, observances, commemoration } = day;
  const [primary, ...others] = observances;
  const title = getOwnTitle(day);

  return (
    <Link
      aria-current={isToday ? "date" : undefined}
      className={getClothClassName(day, isToday)}
      to={`/${formatDatePath(date)}/`}
    >
      <span className="cell-date">
        <span className="visually-hidden">{formatFullDate(date)}</span>
        <span aria-hidden="true">
          {date.getMonth() + 1 === month
            ? date.getDate()
            : formatShortDate(date)}
        </span>
        {isToday && <span className="cell-today">Today</span>}
      </span>
      {title && <span className="cell-title">{title}</span>}
      {primary?.detail && <span className="cell-detail">{primary.detail}</span>}
      {!primary && commemoration && (
        <span className="cell-detail">{commemoration}</span>
      )}
      <span className="visually-hidden">{getColorName(day.color)}</span>
      <CellPassages readings={primary?.readings ?? day.dailyReadings} />
      {others.map(({ title, readings }) => (
        <span className="cell-group" key={title}>
          <span className="cell-also">{title}</span>
          <CellPassages readings={readings} />
        </span>
      ))}
      {primary && (commemoration || day.dailyReadings.length > 0) && (
        <span className="cell-group">
          <span className="visually-hidden">Daily readings</span>
          {commemoration && (
            <span className="cell-detail">{commemoration}</span>
          )}
          <CellPassages readings={day.dailyReadings} />
        </span>
      )}
    </Link>
  );
}

function CalendarButton({
  day,
  isToday,
  isSelected,
  onSelect,
}: {
  day: LiturgicalDay;
  isToday: boolean;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const title = getOwnTitle(day);
  const label = `${isToday ? "Today, " : ""}${formatWeekdayAndDate(day.date)}${title ? `, ${title}` : ""}, ${getColorName(day.color)}`;
  return (
    <button
      aria-label={label}
      aria-pressed={isSelected}
      className={getClothClassName(day, isToday)}
      onClick={onSelect}
      type="button"
    >
      {day.date.getDate()}
    </button>
  );
}

function PanelReadings({ readings }: { readings: Reading[] }) {
  return (
    <dl>
      {readings.map(({ type, label, text }) => (
        <div key={type}>
          <dt>{label}</dt>
          <dd>
            <Reference text={text} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

function DayPanel({ day }: { day: LiturgicalDay }) {
  const [primary, ...others] = day.observances;
  const heading = getHeading(day);
  const headingDetail = getHeadingDetail(day);
  const title = getOwnTitle(day) ?? day.commemoration ?? heading;
  // A commemoration can take the place of the heading, which then follows it.
  const detail =
    title === heading
      ? headingDetail
      : [heading, headingDetail && `(${headingDetail})`]
          .filter(Boolean)
          .join(" ");

  return (
    <section
      aria-label="Selected day"
      className={`day-panel cloth cloth-${day.color} cloth-full`}
    >
      <div aria-atomic="true" aria-live="polite" className="day-panel-heading">
        <div className="day-panel-date">
          <time dateTime={day.key}>{formatWeekdayAndDate(day.date)}</time>
          <span>{getColorName(day.color)}</span>
        </div>
        <h2>{title}</h2>
        {detail && <strong>{detail}</strong>}
        {others.map((observance) => (
          // The panel shows this name with its readings; here it is announced.
          <div className="visually-hidden" key={observance.title}>
            {observance.title}
          </div>
        ))}
        {!primary && day.commemoration && day.commemoration !== title && (
          <strong>{day.commemoration}</strong>
        )}
      </div>
      <PanelReadings readings={primary?.readings ?? day.dailyReadings} />
      {others.map((observance) => (
        <div className="day-panel-group" key={observance.title}>
          <h3>{observance.title}</h3>
          <PanelReadings readings={observance.readings} />
        </div>
      ))}
      {primary && (day.commemoration || day.dailyReadings.length > 0) && (
        <div className="day-panel-group">
          <h3 className="visually-hidden">Daily readings</h3>
          {day.commemoration && <strong>{day.commemoration}</strong>}
          <PanelReadings readings={day.dailyReadings} />
        </div>
      )}
      <Link className="day-panel-link" to={`/${formatDatePath(day.date)}/`}>
        Open the full propers
      </Link>
    </section>
  );
}

function MonthLink({
  date,
  className,
  children,
}: {
  date: Date;
  className: string;
  children: ReactNode;
}) {
  return (
    <Link
      aria-label={formatMonthYear(date)}
      className={className}
      to={`/${formatMonthPath(date)}/`}
    >
      {children}
    </Link>
  );
}

function MonthNavigation({
  first,
  isCompact,
}: {
  first: Date;
  isCompact: boolean;
}) {
  const previous = addDays(first, -1);
  const next = createLocalDate(first.getFullYear(), first.getMonth() + 2, 1);
  const className = isCompact ? "icon-button" : "pill";

  return (
    <nav aria-label="Month" className="month-navigation">
      <MonthLink className={className} date={previous}>
        {isCompact ? (
          <ChevronIcon direction="left" />
        ) : (
          formatMonthName(previous)
        )}
      </MonthLink>
      {!isCompact && (
        <Link className="pill" to={`/${formatMonthPath(new Date())}/`}>
          Today
        </Link>
      )}
      <MonthLink className={className} date={next}>
        {isCompact ? <ChevronIcon direction="right" /> : formatMonthName(next)}
      </MonthLink>
    </nav>
  );
}

function CompactMonth({ weeks }: { weeks: LiturgicalDay[][] }) {
  const today = new Date();
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const days = weeks.flat();
  const middle = days[Math.floor(days.length / 2)].date;
  const inMonth = days.filter(
    ({ date }) => date.getMonth() === middle.getMonth()
  );
  const selectedDay =
    days.find(({ key }) => key === selectedKey) ??
    inMonth.find(({ date }) => isSameDay(date, today)) ??
    inMonth.find(({ isSunday }) => isSunday) ??
    days[0];

  return (
    <div className="compact-month">
      <div className="compact-grid">
        <div aria-hidden="true" className="compact-weekdays">
          {WEEKDAYS.map((weekday) => (
            <span key={weekday}>{weekday.charAt(0)}</span>
          ))}
        </div>
        {weeks.map((week) => (
          <div
            aria-label={`Week of ${formatWeekdayAndDate(week[0].date)}`}
            className="compact-week"
            key={week[0].key}
            role="group"
          >
            {week.map((day) => (
              <CalendarButton
                day={day}
                isSelected={day === selectedDay}
                isToday={isSameDay(day.date, today)}
                key={day.key}
                onSelect={() => setSelectedKey(day.key)}
              />
            ))}
          </div>
        ))}
      </div>
      <DayPanel day={selectedDay} />
    </div>
  );
}

function FullMonth({
  weeks,
  month,
}: {
  weeks: LiturgicalDay[][];
  month: number;
}) {
  const today = new Date();
  const isStaticPage = useIsStaticPage();
  return (
    <div className="month-grid">
      <div aria-hidden="true" className="month-weekdays">
        {WEEKDAYS.map((weekday) => (
          <span key={weekday}>{weekday}</span>
        ))}
      </div>
      {weeks.map((week) => (
        <div
          aria-label={`Week of ${formatWeekdayAndDate(week[0].date)}`}
          className="month-week"
          key={week[0].key}
          role="group"
        >
          {week.map((day) => (
            <CalendarCell
              day={day}
              isToday={!isStaticPage && isSameDay(day.date, today)}
              key={day.key}
              month={month}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export default function Calendar({
  year: yearProp,
  month: monthProp,
}: {
  year: number | string;
  month: number | string;
}) {
  const year = parseInt(String(yearProp), 10);
  const month = parseInt(String(monthProp), 10);
  const { loader } = useLectionary();
  const isCompact = useMediaQuery(COMPACT_LAYOUT);
  const first = createLocalDate(year, month, 1);
  const title = formatMonthYear(first);
  const weeks = useMemo(
    () => getWeeks(loader, year, month),
    [loader, year, month]
  );
  useRememberView(CALENDAR_VIEW);

  useEffect(() => {
    document.title = getMonthPageTitle(createLocalDate(year, month, 1));
  }, [year, month]);

  return (
    <main className="calendar" id="main" tabIndex={-1}>
      <div className="calendar-heading">
        <h1 aria-live="polite">{title}</h1>
        <MonthNavigation first={first} isCompact={isCompact} />
      </div>
      {isCompact ? (
        <CompactMonth key={title} weeks={weeks} />
      ) : (
        <FullMonth month={month} weeks={weeks} />
      )}
    </main>
  );
}
