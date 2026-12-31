import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "wouter";

import { ColorDot } from "./ColorDot";
import {
  type ChurchWeek,
  getAdventYear,
  getChurchYear,
  getSunday,
} from "./churchWeeks";
import { DayPropers } from "./DayPropers";
import {
  addDays,
  formatDateKey,
  formatDatePath,
  formatDateRange,
  formatFullDate,
  formatShortWeekdayName,
} from "./dateFormatting";
import { useLectionary } from "./LectionaryContext";
import { useRememberView, YEAR_VIEW } from "./lastView";
import {
  getColorName,
  getListTitle,
  getPassages,
  type LiturgicalDay,
} from "./liturgicalDay";
import { getChurchYearPageTitle } from "./pageInfo";
import { Reference } from "./Reference";
import { SpinIcon } from "./SpinIcon";
import { COMPACT_LAYOUT, useMediaQuery } from "./useMediaQuery";
import { Wheel, type WheelHandle } from "./Wheel";

/** History state for a link that opens the church year with a spin. */
export const SPIN_ON_OPEN = "spin-on-open";

function WeekdayRow({ day }: { day: LiturgicalDay }) {
  const [primary, ...others] = day.observances;
  const title = primary ? getListTitle(primary) : day.commemoration;
  const passages = getPassages(primary?.readings ?? day.dailyReadings);

  return (
    <li>
      <Link className="week-day" to={`/${formatDatePath(day.date)}/`}>
        <span className="week-day-date">
          <span>{formatShortWeekdayName(day.date)}</span>{" "}
          <span>{day.date.getDate()}</span>
        </span>
        <span>
          {title && (
            <span className="week-day-title">
              <span>{title}</span>
              {primary && (
                <>
                  {" "}
                  <ColorDot color={primary.color} isNamed />
                </>
              )}
            </span>
          )}
          <span className="week-day-passages">
            {passages.map((passage, i) => (
              <span key={passage}>
                {passage}
                {i < passages.length - 1 && ","}
              </span>
            ))}
          </span>
          {others.map((observance) => (
            <span className="week-day-also" key={observance.fullTitle}>
              {observance.title}
            </span>
          ))}
        </span>
      </Link>
    </li>
  );
}

function WeekSummary({
  week,
  isAnnounced,
}: {
  week: ChurchWeek;
  isAnnounced: boolean;
}) {
  const { sunday, title } = week;
  const [primary, ...others] = sunday.observances;

  return (
    <>
      <div aria-atomic="true" aria-live={isAnnounced ? "polite" : "off"}>
        <div className="week-date">
          <time dateTime={sunday.key}>{formatFullDate(sunday.date)}</time>
          <span className="color-label">
            <ColorDot color={sunday.color} />
            {getColorName(sunday.color)}
          </span>
        </div>
        <h1>
          <Link to={`/${formatDatePath(sunday.date)}/`}>{title}</Link>
        </h1>
        {primary?.detail && <div className="detail">{primary.detail}</div>}
        {others.map((observance) => (
          <div className="week-also" key={observance.fullTitle}>
            {observance.title}
          </div>
        ))}
      </div>
      <dl className="week-readings">
        {(primary?.readings ?? sunday.dailyReadings).map(
          ({ type, label, text }) => (
            <div key={type}>
              <dt>{label}</dt>
              <dd>
                <Reference text={text} />
              </dd>
            </div>
          )
        )}
      </dl>
      <a className="propers-link" href="#propers">
        Full propers
      </a>
      <ol className="week-days">
        {week.days.slice(1).map((day) => (
          <WeekdayRow day={day} key={day.key} />
        ))}
      </ol>
    </>
  );
}

/** Everything that the Sunday's own page has, below the wheel. */
function WeekPropers({ week: { sunday, title } }: { week: ChurchWeek }) {
  return (
    <section
      aria-labelledby="propers-heading"
      className="week-propers"
      id="propers"
      tabIndex={-1}
    >
      <div className="day-content">
        <h2 id="propers-heading">Propers for {title}</h2>
        <DayPropers day={sunday} level={3} />
      </div>
    </section>
  );
}

function WeekButtons({
  isCompact,
  onTurn,
  onToday,
  onSpin,
}: {
  isCompact: boolean;
  onTurn: (weeks: number) => void;
  onToday: () => void;
  onSpin: () => void;
}) {
  const buttons = [
    { name: "Previous", onClick: () => onTurn(-1) },
    { name: "Next", onClick: () => onTurn(1) },
    { name: "This", onClick: onToday },
  ];
  const [previous, next, thisWeek] = buttons.map(({ name, onClick }) => (
    <button
      aria-label={`${name} week`}
      className="pill"
      key={name}
      onClick={onClick}
      type="button"
    >
      {isCompact && name !== "This" ? name : `${name} week`}
    </button>
  ));
  const spin = (
    <button
      className="icon-button"
      key="Spin"
      onClick={onSpin}
      title="Spin to a random week"
      type="button"
    >
      <SpinIcon />
    </button>
  );
  return (
    <div className="week-buttons">
      {isCompact
        ? [previous, thisWeek, spin, next]
        : [previous, next, thisWeek, spin]}
    </div>
  );
}

export default function ChurchYear({ date }: { date: Date }) {
  const { loader, lectionaryType } = useLectionary();
  const [, navigate] = useLocation();
  const isCompact = useMediaQuery(COMPACT_LAYOUT);
  const [isOnWheel, setIsOnWheel] = useState(false);
  const wheel = useRef<WheelHandle>(null);
  useRememberView(YEAR_VIEW);

  const sunday = getSunday(date);
  const adventYear = getAdventYear(sunday);
  const year = useMemo(
    () => getChurchYear(loader, lectionaryType, adventYear),
    [loader, lectionaryType, adventYear]
  );
  const selected = year.weeks.findIndex(
    ({ key }) => key === formatDateKey(sunday)
  );
  const week = year.weeks[selected];

  useEffect(() => {
    document.title = getChurchYearPageTitle(adventYear);
  }, [adventYear]);

  useEffect(() => {
    if (window.history.state === SPIN_ON_OPEN) {
      // Coming back to this page later should not spin again.
      window.history.replaceState(null, "");
      wheel.current?.spin();
    }
  }, []);

  function select(next: Date) {
    navigate(`/church-year/${formatDatePath(next)}/`, { replace: true });
  }

  const buttons = (
    <WeekButtons
      isCompact={isCompact}
      onSpin={() => wheel.current?.spin()}
      onToday={() => select(getSunday(new Date()))}
      onTurn={(weeks) => select(addDays(sunday, weeks * 7))}
    />
  );

  return (
    <main className="church-year" id="main" tabIndex={-1}>
      <div className="church-year-week">
        <Wheel
          isCompact={isCompact}
          onFocusChange={setIsOnWheel}
          onSelect={(index) => select(addDays(sunday, (index - selected) * 7))}
          ref={wheel}
          selected={selected}
          year={year}
        >
          <div
            className={`wheel-center-season${week.season.length > 7 ? " wheel-center-long" : ""}`}
          >
            {week.season}
          </div>
          <div className="wheel-center-range">
            {formatDateRange(week.sunday.date, week.days[6].date)}
          </div>
        </Wheel>
        <section aria-label="Selected week" className="week-panel">
          {isCompact && buttons}
          {/* On the wheel, the focused week already gives its name. */}
          <WeekSummary isAnnounced={!isOnWheel} week={week} />
          {!isCompact && buttons}
        </section>
      </div>
      <WeekPropers week={week} />
    </main>
  );
}
