import { useEffect } from "react";
import { Link } from "wouter";

import { createLocalDate, isSameDay } from "../lib/date";
import { ChevronIcon } from "./ChevronIcon";
import { SPIN_ON_OPEN } from "./ChurchYear";
import { ColorDot } from "./ColorDot";
import { getSunday, getWeekDays } from "./churchWeeks";
import { DayPropers } from "./DayPropers";
import {
  addDays,
  formatDatePath,
  formatDateRange,
  formatFullDate,
  formatShortWeekdayName,
} from "./dateFormatting";
import { type AppLoader, useLectionary } from "./LectionaryContext";
import {
  getBriefTitle,
  getColorName,
  getHeading,
  getHeadingDetail,
  getLiturgicalDay,
  type LiturgicalDay,
} from "./liturgicalDay";
import { getDayPageTitle } from "./pageInfo";
import { SpinIcon } from "./SpinIcon";
import { getWedgePath, type WheelShape } from "./wheelGeometry";

type Arc = {
  className: string;
  viewBox: string;
  transform: string;
  shape: WheelShape;
  /** How many weeks to show on each side of the selected one. */
  reach: number;
};

/** Pieces of the church year wheel, beside or above the day's title. */
const ARCS: Arc[] = [
  {
    className: "hero-arc hero-arc-side",
    viewBox: "0 0 330 340",
    transform: "translate(-140 170)",
    shape: {
      center: 0,
      innerRadius: 320,
      outerRadius: 400,
      raise: 26,
      inset: 8,
      selectedAngle: 0,
      direction: 1,
    },
    reach: 3,
  },
  {
    className: "hero-arc hero-arc-top",
    viewBox: "0 0 740 110",
    transform: "translate(370 -240)",
    shape: {
      center: 0,
      innerRadius: 272,
      outerRadius: 322,
      raise: 16,
      inset: 8,
      selectedAngle: 90,
      direction: -1,
    },
    reach: 9,
  },
];

const WEEKS_IN_RING = 52;

function HeroArc({
  arc: { className, viewBox, transform, shape, reach },
  loader,
  sunday,
}: {
  arc: Arc;
  loader: AppLoader;
  sunday: Date;
}) {
  const offsets = Array.from({ length: reach * 2 + 1 }, (_, i) => i - reach);
  return (
    <svg aria-hidden="true" className={className} viewBox={viewBox}>
      <g transform={transform}>
        {offsets.map((offset) => {
          const { color } = getLiturgicalDay(
            loader,
            addDays(sunday, offset * 7)
          );
          return (
            <path
              className={`fill-${color}${offset === 0 ? " hero-arc-selected" : ""}`}
              d={getWedgePath(shape, offset, WEEKS_IN_RING, offset === 0)}
              key={offset}
            />
          );
        })}
      </g>
    </svg>
  );
}

function getTitleSize(title: string): string {
  if (title.length > 34) {
    return "hero-title-small";
  }
  return title.length > 16 ? "hero-title-medium" : "hero-title-large";
}

function Hero({ day, loader }: { day: LiturgicalDay; loader: AppLoader }) {
  const [primary, ...others] = day.observances;
  const heading = getHeading(day);
  const headingDetail = getHeadingDetail(day);
  const commemoration = primary ? null : day.commemoration;
  const detail = headingDetail ?? commemoration;
  const sunday = getSunday(day.date);

  return (
    <div className="hero">
      {ARCS.map((arc) => (
        <HeroArc
          arc={arc}
          key={arc.className}
          loader={loader}
          sunday={sunday}
        />
      ))}
      <div aria-atomic="true" aria-live="polite">
        <time className="hero-date" dateTime={day.key}>
          {formatFullDate(day.date)}
        </time>
        <h1 className={getTitleSize(heading)}>{heading}</h1>
      </div>
      <div className="hero-details">
        {detail && <span className="detail">{detail}</span>}
        <span className="color-label">
          <ColorDot color={day.color} />
          {getColorName(day.color)}
        </span>
      </div>
      {headingDetail && commemoration && (
        <div className="hero-also">{commemoration}</div>
      )}
      {others.map(({ title }) => (
        <div className="hero-also" key={title}>
          {title}
        </div>
      ))}
    </div>
  );
}

function WeekStrip({ day, loader }: { day: LiturgicalDay; loader: AppLoader }) {
  const days = getWeekDays(loader, getSunday(day.date));
  return (
    <div className="week-strip">
      <div className="week-strip-heading">
        <span>{formatDateRange(days[0].date, days[6].date)}</span>
        <span className="week-strip-controls">
          <Link
            className="icon-button"
            state={SPIN_ON_OPEN}
            title="Spin to a random week"
            to={`/church-year/${formatDatePath(days[0].date)}/`}
          >
            <SpinIcon />
          </Link>
          <Link
            aria-label="Previous week"
            className="icon-button"
            to={`/${formatDatePath(addDays(day.date, -7))}/`}
          >
            <ChevronIcon direction="left" />
          </Link>
          <Link
            aria-label="Next week"
            className="icon-button"
            to={`/${formatDatePath(addDays(day.date, 7))}/`}
          >
            <ChevronIcon direction="right" />
          </Link>
        </span>
      </div>
      <nav aria-label="Days of this week">
        {days.map(({ key, date, observances: [observance] }) => (
          <Link
            aria-current={isSameDay(date, day.date) ? "date" : undefined}
            key={key}
            to={`/${formatDatePath(date)}/`}
          >
            <span className="week-strip-weekday">
              {formatShortWeekdayName(date)}
            </span>{" "}
            <span className="week-strip-number">{date.getDate()}</span>{" "}
            {observance && (
              <>
                <ColorDot color={observance.color} isNamed />{" "}
                <span className="week-strip-title">
                  {getBriefTitle(observance)}
                </span>
              </>
            )}
          </Link>
        ))}
      </nav>
    </div>
  );
}

export default function Day({
  year,
  month,
  day: dayProp,
}: {
  year: number | string;
  month: number | string;
  day: number | string;
}) {
  const { loader } = useLectionary();
  const day = getLiturgicalDay(loader, createLocalDate(year, month, dayProp));
  const title = getDayPageTitle(day);

  useEffect(() => {
    document.title = title;
  }, [title]);

  return (
    <main className="day" id="main" tabIndex={-1}>
      <Hero day={day} loader={loader} />
      <div className="day-content">
        <WeekStrip day={day} loader={loader} />
        <DayPropers day={day} level={2} />
      </div>
    </main>
  );
}
