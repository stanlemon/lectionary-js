import { Link, useLocation } from "wouter";

import { createLocalDate, isSameDay } from "../lib/date";
import { getSunday } from "./churchWeeks";
import { useColorMode } from "./colorMode";
import { getCurrentView } from "./currentView";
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

const SUN =
  "M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8M12 7.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 1 0 0-9z";
const MOON = "M20.5 14.2A8.7 8.7 0 1 1 9.8 3.5a7 7 0 0 0 10.7 10.7z";

function ColorModeButton() {
  const [mode, toggleMode] = useColorMode();
  const otherMode = mode === "dark" ? "light" : "dark";
  return (
    <button
      aria-label={`Switch to ${otherMode} mode`}
      className="icon-button color-mode-button"
      onClick={toggleMode}
      type="button"
    >
      <svg aria-hidden="true" height="22" viewBox="0 0 24 24" width="22">
        <path
          d={otherMode === "light" ? SUN : MOON}
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
      </svg>
    </button>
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

export function SiteHeader() {
  const [location] = useLocation();
  const date = getDateInView(location);
  const view = getCurrentView(location);

  return (
    <header
      className={`site-header${view === "year" ? " site-header-year" : ""}`}
    >
      <a className="skip-link" href="#main">
        Skip to content
      </a>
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
      <div className="header-controls">
        <LectionarySwitch />
        <ColorModeButton />
      </div>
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
