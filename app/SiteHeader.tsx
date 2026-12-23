import { Link, useLocation } from "wouter";

import { createLocalDate, isSameDay } from "../lib/date";
import { getSunday } from "./churchYear";
import { addDays, formatDatePath, formatMonthPath } from "./dateFormatting";
import {
  LECTIONARY_1YR,
  LECTIONARY_3YR,
  type LectionaryType,
  useLectionary,
} from "./LectionaryContext";
import type { LiturgicalColor } from "./liturgicalDay";
import { getPoint } from "./wheelGeometry";

const LOGO_COLORS: LiturgicalColor[] = [
  "violet",
  "white",
  "green",
  "violet",
  "rose",
  "white",
  "white",
  "red",
  "green",
  "green",
  "green",
  "green",
];

const LOGO_CENTER = 16;
const LOGO_RADIUS = 12.5;
const LOGO_GAP = 0.047;

const LECTIONARIES: { type: LectionaryType; label: string }[] = [
  { type: LECTIONARY_1YR, label: "1 year" },
  { type: LECTIONARY_3YR, label: "3 year" },
];

function getLogoArc(index: number): string {
  const angle = (position: number) => (position * Math.PI) / 6 - Math.PI / 2;
  const start = getPoint(LOGO_CENTER, LOGO_RADIUS, angle(index) + LOGO_GAP);
  const end = getPoint(LOGO_CENTER, LOGO_RADIUS, angle(index + 1) - LOGO_GAP);
  return `M${start.x} ${start.y} A${LOGO_RADIUS} ${LOGO_RADIUS} 0 0 1 ${end.x} ${end.y}`;
}

function Logo() {
  return (
    <svg aria-hidden="true" className="logo" viewBox="0 0 32 32">
      {LOGO_COLORS.map((color, i) => (
        <path
          className={`stroke-${color}`}
          d={getLogoArc(i)}
          fill="none"
          // biome-ignore lint/suspicious/noArrayIndexKey: the ring never changes.
          key={i}
          strokeWidth="6"
        />
      ))}
    </svg>
  );
}

function LectionarySwitch() {
  const { lectionaryType, setLectionaryType } = useLectionary();
  return (
    <div aria-label="Lectionary" className="lectionary-switch" role="group">
      {LECTIONARIES.map(({ type, label }) => (
        <button
          aria-pressed={type === lectionaryType}
          key={type}
          onClick={() => setLectionaryType(type)}
          type="button"
        >
          {label}
        </button>
      ))}
    </div>
  );
}

/** Find the date in view, so that changing views keeps your place. */
function getDateInView(location: string): Date {
  const today = new Date();
  const [, year, month, day] =
    /^\/(?:church-year\/)?(\d+)\/(\d+)(?:\/(\d+))?/.exec(location) ?? [];
  if (!year) {
    return today;
  }
  if (day) {
    return createLocalDate(year, month, day);
  }

  const first = createLocalDate(year, month, 1);
  if (formatMonthPath(first) === formatMonthPath(today)) {
    return today;
  }
  const sunday = getSunday(first);
  return isSameDay(sunday, first) ? first : addDays(sunday, 7);
}

function getCurrentView(location: string): "calendar" | "year" | null {
  if (location.startsWith("/church-year")) {
    return "year";
  }
  const isDay = /^\/(?:today|\d+\/\d+\/\d+)/.test(location);
  return isDay ? null : "calendar";
}

export function SiteHeader() {
  const [location] = useLocation();
  const date = getDateInView(location);
  const view = getCurrentView(location);

  return (
    <header className="site-header">
      <Link className="site-name" to="/">
        <Logo />
        <span>Lutheran Lectionary</span>
      </Link>
      <nav aria-label="View" className="view-tabs">
        <Link
          aria-current={view === "calendar" ? "page" : undefined}
          to={`/${formatMonthPath(date)}/`}
        >
          Calendar
        </Link>
        <Link
          aria-current={view === "year" ? "page" : undefined}
          to={`/church-year/${formatDatePath(getSunday(date))}/`}
        >
          Church year
        </Link>
      </nav>
      <LectionarySwitch />
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      Copyright &copy;{" "}
      <a target="_blank" rel="noopener noreferrer" href="https://stanlemon.com">
        Stan Lemon
      </a>
      .{" "}
      <a href="https://github.com/stanlemon/lectionary-js">
        Check out the source code
      </a>
      .
    </footer>
  );
}
