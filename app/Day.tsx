import { type Ref, useEffect, useRef } from "react";
import { Link, useLocation } from "wouter";

import { createLocalDate, isSameDay } from "../lib/date";
import { ChevronIcon } from "./ChevronIcon";
import { ColorDot } from "./ColorDot";
import {
  getAdventYear,
  getChurchYearSundays,
  getSunday,
  getWeekDays,
} from "./churchWeeks";
import { DayPropers } from "./DayPropers";
import {
  addDays,
  formatDatePath,
  formatDateRange,
  formatFullDate,
  formatShortWeekdayName,
} from "./dateFormatting";
import { HeroArcs, type HeroArcsHandle } from "./HeroArcs";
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
import { getRandomWeek } from "./spin";

function getTitleSize(title: string): string {
  if (title.length > 34) {
    return "hero-title-small";
  }
  return title.length > 16 ? "hero-title-medium" : "hero-title-large";
}

function Hero({
  day,
  loader,
  arcs,
}: {
  day: LiturgicalDay;
  loader: AppLoader;
  arcs: Ref<HeroArcsHandle>;
}) {
  const [primary, ...others] = day.observances;
  const heading = getHeading(day);
  const headingDetail = getHeadingDetail(day);
  const commemoration = primary ? null : day.commemoration;
  const detail = headingDetail ?? commemoration;

  return (
    <div className="hero">
      <HeroArcs day={day} loader={loader} ref={arcs} />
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

function WeekStrip({
  day,
  loader,
  onSpin,
}: {
  day: LiturgicalDay;
  loader: AppLoader;
  onSpin: () => void;
}) {
  const days = getWeekDays(loader, getSunday(day.date));
  return (
    <div className="week-strip">
      <div className="week-strip-heading">
        <span>{formatDateRange(days[0].date, days[6].date)}</span>
        <span className="week-strip-controls">
          <button
            className="icon-button"
            onClick={onSpin}
            title="Spin to a random week"
            type="button"
          >
            <SpinIcon />
          </button>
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
  const [, navigate] = useLocation();
  const arcs = useRef<HeroArcsHandle>(null);

  useEffect(() => {
    document.title = title;
  }, [title]);

  function spin() {
    const sunday = getSunday(day.date);
    const sundays = getChurchYearSundays(getAdventYear(sunday));
    const selected = sundays.findIndex((date) => isSameDay(date, sunday));
    const target = getRandomWeek(selected, sundays.length);
    arcs.current?.spin(target - selected, () =>
      navigate(`/${formatDatePath(sundays[target])}/`)
    );
  }

  return (
    <main className="day" id="main" tabIndex={-1}>
      <Hero arcs={arcs} day={day} loader={loader} />
      <div className="day-content">
        <WeekStrip day={day} loader={loader} onSpin={spin} />
        <DayPropers day={day} level={2} />
      </div>
    </main>
  );
}
