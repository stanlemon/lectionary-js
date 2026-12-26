import {
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import type { ChurchYear } from "./churchWeeks";
import { formatDateRange, formatMonthName } from "./dateFormatting";
import { KonamiButtons } from "./KonamiButtons";
import { getColorName } from "./liturgicalDay";
import { useKonamiCode } from "./useKonamiCode";
import { prefersReducedMotion } from "./useMediaQuery";
import {
  getPassingWeek,
  getPoint,
  getShortestTurn,
  getSpokeText,
  getTangentTransform,
  getWedgePath,
  getWeekAngle,
  type WheelShape,
} from "./wheelGeometry";

type WheelLayout = WheelShape & {
  viewBox: string;
  dotGap: number;
  monthGap: number;
  seasonGap: number;
};

/** The whole ring, with the selected week at the right, beside the panel. */
const FULL_LAYOUT: WheelLayout = {
  viewBox: "16 16 768 768",
  center: 400,
  innerRadius: 232,
  outerRadius: 318,
  raise: 26,
  inset: 10,
  selectedAngle: 0,
  direction: 1,
  dotGap: 14,
  monthGap: 44,
  seasonGap: 18,
};

/** The foot of the ring, with the selected week lowest, above the panel. */
const COMPACT_LAYOUT: WheelLayout = {
  viewBox: "0 0 680 680",
  center: 340,
  innerRadius: 226,
  outerRadius: 292,
  raise: 18,
  inset: 10,
  selectedAngle: 90,
  direction: -1,
  dotGap: 14,
  monthGap: 33,
  seasonGap: 18,
};

const TURN_DURATION = 500;
const SPIN_DURATION = 6000;
/** How many times a spin goes all the way round before it slows to a week. */
const SPIN_ROUNDS = 4;
const WEEK_IN_MS = 7 * 24 * 60 * 60 * 1000;

const KEY_STEPS: Record<string, number> = {
  ArrowLeft: -1,
  ArrowUp: -1,
  ArrowRight: 1,
  ArrowDown: 1,
};

/** Draw what is left of a movement, from 1 to 0. Returns a way to stop it. */
function animate(
  duration: number,
  draw: (remaining: number) => void,
  onEnd?: () => void
): () => void {
  let startedAt: number | null = null;
  let frame = 0;
  const step = (now: number) => {
    startedAt ??= now;
    const progress = Math.min(1, (now - startedAt) / duration);
    draw((1 - progress) ** 3);
    if (progress < 1) {
      frame = requestAnimationFrame(step);
    } else {
      onEnd?.();
    }
  };
  draw(1);
  frame = requestAnimationFrame(step);
  return () => cancelAnimationFrame(frame);
}

/**
 * Follow the selected week, turning the wheel there instead of jumping. A spin
 * leaves the selection alone until the wheel stops at another week.
 */
function useRotation(year: ChurchYear, selected: number) {
  const weekCount = year.weeks.length;
  const { adventYear } = year;
  const sundayTime = year.weeks[selected].sunday.date.getTime();
  const [rotation, setRotation] = useState(selected);
  const [isSpinning, setIsSpinning] = useState(false);
  const current = useRef(selected);
  const previous = useRef({ adventYear, sundayTime });
  const stop = useRef(() => {});

  const turnTo = useCallback((value: number) => {
    current.current = value;
    setRotation(value);
  }, []);

  useLayoutEffect(() => {
    // A week that is selected during a spin ends the spin.
    stop.current();
    setIsSpinning(false);
    const before = previous.current;
    previous.current = { adventYear, sundayTime };

    const steps = Math.round((sundayTime - before.sundayTime) / WEEK_IN_MS);
    const isSameYear = before.adventYear === adventYear;
    const isNeighbor = Math.abs(steps) === 1;
    if (prefersReducedMotion() || (!isSameYear && !isNeighbor)) {
      turnTo(selected);
      return;
    }

    const turn = isSameYear
      ? getShortestTurn(current.current, selected, weekCount)
      : steps;
    stop.current = animate(TURN_DURATION, (remaining) =>
      turnTo(selected - turn * remaining)
    );
  }, [adventYear, selected, sundayTime, turnTo, weekCount]);

  useEffect(() => () => stop.current(), []);

  /** Spin to a week other than the selected one, which `onStop` selects. */
  function spin(target: number, onStop: () => void) {
    if (prefersReducedMotion()) {
      onStop();
      return;
    }
    stop.current();
    setIsSpinning(true);
    const from = current.current % weekCount;
    const turn = target + weekCount - from + SPIN_ROUNDS * weekCount;
    stop.current = animate(
      SPIN_DURATION,
      (remaining) => turnTo(target - turn * remaining),
      onStop
    );
  }

  return { rotation, isSpinning, spin };
}

/** Label each month where it starts, but only once if the year has it twice. */
function getMonthStarts({ weeks }: ChurchYear) {
  const starts = weeks.flatMap(({ days }, week) =>
    days.flatMap(({ date, key }, weekday) =>
      date.getDate() === 1
        ? [
            {
              key,
              name: formatMonthName(date),
              offset: week + (weekday - 3) / 7,
            },
          ]
        : []
    )
  );
  return starts.filter(
    ({ name }, i) => starts.findIndex((start) => start.name === name) === i
  );
}

/** Weekday observances whose color differs from the color of their week. */
function getObservanceDots({ weeks }: ChurchYear) {
  return weeks.flatMap(({ days, color: weekColor }, week) =>
    days.flatMap(({ key, isSunday, observances: [observance] }, weekday) =>
      !isSunday && observance && observance.color !== weekColor
        ? [
            {
              key,
              week,
              color: observance.color,
              offset: week + (weekday - 3.5) / 7,
            },
          ]
        : []
    )
  );
}

export function Wheel({
  year,
  selected,
  isCompact,
  onSelect,
  onFocusChange,
  children,
}: {
  year: ChurchYear;
  selected: number;
  isCompact: boolean;
  /** Receives an index into the year's weeks, or one step outside of it. */
  onSelect: (index: number) => void;
  /** Receives whether focus is on one of the weeks. */
  onFocusChange: (isFocused: boolean) => void;
  children: ReactNode;
}) {
  const { weeks, seasons } = year;
  const layout = isCompact ? COMPACT_LAYOUT : FULL_LAYOUT;
  const { center, innerRadius, outerRadius } = layout;
  const { rotation, isSpinning, spin } = useRotation(year, selected);
  // During a spin, the week that is passing stands out, not the selected one.
  const raised = isSpinning ? getPassingWeek(rotation, weeks.length) : selected;
  const wheel = useRef<HTMLDivElement>(null);
  const selectedWedge = useRef<SVGPathElement>(null);
  const isUsingKeyboard = useRef(false);
  const months = useMemo(() => getMonthStarts(year), [year]);
  const dots = useMemo(() => getObservanceDots(year), [year]);
  const angleOf = (offset: number) =>
    getWeekAngle(layout, offset - rotation, weeks.length);

  /** Move a month's label clear of the raised week as the week comes near. */
  const getLift = (offset: number) => {
    const distance = Math.abs(getShortestTurn(rotation, offset, weeks.length));
    return layout.raise * Math.min(1, Math.max(0, 1.5 - distance));
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: follow the selection from one wedge to the next.
  useEffect(() => {
    if (isUsingKeyboard.current) {
      isUsingKeyboard.current = false;
      selectedWedge.current?.focus();
    }
  }, [selected, year]);

  const [nextButton, pressButton] = useKonamiCode(() => {
    if (isSpinning) {
      return;
    }
    // Any week but the selected one.
    const steps = 1 + Math.floor(Math.random() * (weeks.length - 1));
    const target = (selected + steps) % weeks.length;
    // Swiping the code may have scrolled the wheel away.
    wheel.current?.scrollIntoView?.({ block: "nearest" });
    spin(target, () => {
      isUsingKeyboard.current =
        selectedWedge.current === document.activeElement;
      onSelect(target);
    });
  });

  function selectWithKeyboard(event: KeyboardEvent, index: number) {
    event.preventDefault();
    if (index !== selected) {
      isUsingKeyboard.current = true;
      onSelect(index);
    }
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    if (event.key in KEY_STEPS) {
      selectWithKeyboard(event, selected + KEY_STEPS[event.key]);
    } else if (event.key === "Home") {
      selectWithKeyboard(event, 0);
    } else if (event.key === "End") {
      selectWithKeyboard(event, weeks.length - 1);
    }
  }

  return (
    <>
      <div
        className={`wheel ${isCompact ? "wheel-compact" : "wheel-full"}`}
        ref={wheel}
      >
        <svg
          aria-label="The church year as a ring of weeks"
          role="group"
          viewBox={layout.viewBox}
        >
          <g
            aria-label="Weeks of the church year"
            onBlur={() => onFocusChange(false)}
            onFocus={() => onFocusChange(true)}
            onKeyDown={handleKeyDown}
            role="radiogroup"
          >
            {weeks.map(({ key, title, color, days, sunday }, i) => {
              const isSelected = i === selected;
              const range = formatDateRange(sunday.date, days[6].date);
              return (
                <path
                  aria-checked={isSelected}
                  aria-label={`${title}, ${range}, ${getColorName(color)}`}
                  className={`wheel-week fill-${color}${i === raised ? " wheel-week-raised" : ""}`}
                  d={getWedgePath(
                    layout,
                    i - rotation,
                    weeks.length,
                    i === raised
                  )}
                  key={key}
                  onClick={() => onSelect(i)}
                  ref={isSelected ? selectedWedge : undefined}
                  role="radio"
                  tabIndex={isSelected ? 0 : -1}
                >
                  <title>{title}</title>
                </path>
              );
            })}
          </g>
          {/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: nothing in this group takes focus. */}
          <g aria-hidden="true">
            {dots.map(({ key, week, color, offset }) => {
              const radius =
                outerRadius +
                layout.dotGap +
                (week === raised ? layout.raise : 0);
              const { x, y } = getPoint(center, radius, angleOf(offset));
              return (
                <circle
                  className={`wheel-dot fill-${color}`}
                  cx={x}
                  cy={y}
                  key={key}
                  r="4"
                />
              );
            })}
            {months.map(({ key, name, offset }) => (
              <text
                className="wheel-month"
                key={key}
                transform={getTangentTransform(
                  center,
                  outerRadius + layout.monthGap + getLift(offset),
                  angleOf(offset)
                )}
              >
                {name}
              </text>
            ))}
            {seasons.map(({ name, first, last }) => {
              const { transform, anchor } = getSpokeText(
                center,
                innerRadius - layout.seasonGap,
                angleOf((first + last) / 2)
              );
              return (
                <text
                  className="wheel-season"
                  key={`${name}-${first}`}
                  textAnchor={anchor}
                  transform={transform}
                >
                  {name}
                </text>
              );
            })}
          </g>
        </svg>
        <div className="wheel-center">{children}</div>
      </div>
      {nextButton && <KonamiButtons next={nextButton} onPress={pressButton} />}
    </>
  );
}
