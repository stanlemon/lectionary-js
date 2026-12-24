import { type ReactNode, useEffect } from "react";
import { Link } from "wouter";

import types from "../data/types.json";
import { createLocalDate, isSameDay } from "../lib/date";
import { ChevronIcon } from "./ChevronIcon";
import { ColorDot } from "./ColorDot";
import { getSunday, getWeekDays } from "./churchYear";
import {
  addDays,
  formatDatePath,
  formatDateRange,
  formatFullDate,
  formatShortWeekdayName,
} from "./dateFormatting";
import { type AppLoader, useLectionary } from "./LectionaryContext";
import {
  formatReference,
  getAccordanceUrl,
  getBriefTitle,
  getColorName,
  getEsvUrl,
  getHeading,
  getLiturgicalDay,
  type LiturgicalDay,
  type Observance,
  type Reading,
} from "./liturgicalDay";
import { ProperText } from "./ProperText";
import { getDayPageTitle } from "./pageInfo";
import { Reference } from "./Reference";
import { useIsStaticPage } from "./StaticPage";
import { getWedgePath, type WheelShape } from "./wheelGeometry";

type HeadingLevel = 2 | 3;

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

const properNames = new Map(types.map(({ type, name }) => [type, name]));
const textTypes = new Set(
  types
    .filter(
      ({ is_reading, is_viewable }) => !is_reading && is_viewable !== false
    )
    .map(({ type }) => type)
);
// Static pages leave out the gradual and the verse: only the collects and
// introits are known to be in the public domain.
const staticTextTypes = new Set([20, 23]);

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
  const detail = primary ? primary.detail : day.commemoration;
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
      {others.map(({ title }) => (
        <div className="hero-also" key={title}>
          Also {title}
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
        <span>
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

function EsvLink({ text, children }: { text: string; children: ReactNode }) {
  return (
    <a href={getEsvUrl(text)} rel="noreferrer" target="_blank">
      {children}
    </a>
  );
}

function AccordanceLink({ text }: { text: string }) {
  return (
    <a
      aria-label={`Open ${formatReference(text)} in Accordance`}
      href={getAccordanceUrl(text)}
      title="Open this reading using Accordance, if you don't have it check it out at http://accordancebible.com"
    >
      Accordance
    </a>
  );
}

function ReadingCards({
  readings,
  level,
}: {
  readings: Reading[];
  level: HeadingLevel;
}) {
  const Heading = `h${level}` as const;
  return (
    <div className="reading-cards">
      {readings.map(({ type, label, text }) => (
        <section className="reading-card" key={type}>
          <Heading>{label}</Heading>
          <div className="reading-reference">
            <Reference text={text} />
          </div>
          <div className="reading-links">
            <EsvLink text={text}>
              Read ESV
              <span className="visually-hidden">: {formatReference(text)}</span>
            </EsvLink>
            <AccordanceLink text={text} />
          </div>
        </section>
      ))}
    </div>
  );
}

function ProperSection({
  title,
  level,
  children,
}: {
  title: string;
  level: HeadingLevel;
  children: ReactNode;
}) {
  const Heading = `h${level}` as const;
  return (
    <section className="proper-section">
      <Heading>{title}</Heading>
      <div>{children}</div>
    </section>
  );
}

function ObservancePropers({
  observance,
  level,
}: {
  observance: Observance;
  level: HeadingLevel;
}) {
  const shownTypes = useIsStaticPage() ? staticTextTypes : textTypes;
  const texts = observance.propers.filter(({ type }) => shownTypes.has(type));
  return (
    <>
      <ReadingCards level={level} readings={observance.readings} />
      {texts.map(({ type, text }) => (
        <ProperSection
          key={type}
          level={level}
          title={properNames.get(type) ?? ""}
        >
          <ProperText text={String(text)} />
        </ProperSection>
      ))}
    </>
  );
}

function OtherObservance({ observance }: { observance: Observance }) {
  const { title, detail, color } = observance;
  return (
    <section className="other-observance">
      <h2>
        <span>Also {title}</span>
        <span className="color-label">
          <ColorDot color={color} />
          {getColorName(color)}
        </span>
      </h2>
      {detail && <div className="other-observance-detail">{detail}</div>}
      <ObservancePropers level={3} observance={observance} />
    </section>
  );
}

function DailyReadings({ day }: { day: LiturgicalDay }) {
  return (
    <ProperSection level={2} title="Daily readings">
      {day.commemoration && (
        <div className="daily-commemoration">{day.commemoration}</div>
      )}
      {day.dailyReadings.map(({ type, label, text }) => (
        <div className="daily-reading" key={type}>
          {label}: <EsvLink text={text}>{formatReference(text)}</EsvLink>{" "}
          <AccordanceLink text={text} />
        </div>
      ))}
    </ProperSection>
  );
}

function PlainWeekday({ day }: { day: LiturgicalDay }) {
  return (
    <>
      <ReadingCards level={2} readings={day.dailyReadings} />
      {day.sundayCollect && (
        <ProperSection level={2} title="Collect">
          <ProperText text={day.sundayCollect} />
        </ProperSection>
      )}
    </>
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
  const [primary, ...others] = day.observances;
  const title = getDayPageTitle(day);

  useEffect(() => {
    document.title = title;
  }, [title]);

  return (
    <main className="day" id="main" tabIndex={-1}>
      <Hero day={day} loader={loader} />
      <div className="day-content">
        <WeekStrip day={day} loader={loader} />
        {primary ? (
          <>
            <ObservancePropers level={2} observance={primary} />
            {others.map((observance) => (
              <OtherObservance
                key={observance.fullTitle}
                observance={observance}
              />
            ))}
            <DailyReadings day={day} />
          </>
        ) : (
          <PlainWeekday day={day} />
        )}
      </div>
    </main>
  );
}
