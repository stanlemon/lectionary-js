import {
  type Ref,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";

import { getSunday } from "./churchWeeks";
import { addDays } from "./dateFormatting";
import type { AppLoader } from "./LectionaryContext";
import {
  getLiturgicalDay,
  type LiturgicalColor,
  type LiturgicalDay,
} from "./liturgicalDay";
import { animate, SPIN_DURATION, SPIN_ROUNDS } from "./spin";
import { prefersReducedMotion } from "./useMediaQuery";
import { getWedgePath, type WheelShape } from "./wheelGeometry";

type Arc = {
  className: string;
  viewBox: string;
  transform: string;
  shape: WheelShape;
  /** How many weeks to show on each side of the selected one. */
  reach: number;
};

/** What the page around the arcs can make them do. */
export type HeroArcsHandle = {
  /** Spin to the week this many weeks on, unless a spin is under way. */
  spin: (weeks: number, onStop: () => void) => void;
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
  position,
  getColor,
}: {
  arc: Arc;
  /** The place at the selected angle, in weeks from the day's own. */
  position: number;
  getColor: (week: number) => LiturgicalColor;
}) {
  const nearest = Math.round(position);
  const weeks = Array.from(
    { length: reach * 2 + 3 },
    (_, i) => nearest + i - reach - 1
  );
  return (
    <svg aria-hidden="true" className={className} viewBox={viewBox}>
      <g transform={transform}>
        {weeks.map((week) => {
          // Weeks fade in and out at the ends of the arc as it turns.
          const opacity = reach + 1 - Math.abs(week - position);
          return (
            opacity > 0 && (
              <path
                className={`fill-${getColor(week)}${week === nearest ? " hero-arc-selected" : ""}`}
                d={getWedgePath(
                  shape,
                  week - position,
                  WEEKS_IN_RING,
                  week === nearest
                )}
                key={week}
                opacity={opacity < 1 ? opacity : undefined}
              />
            )
          );
        })}
      </g>
    </svg>
  );
}

export function HeroArcs({
  day: { date, key },
  loader,
  ref,
}: {
  day: LiturgicalDay;
  loader: AppLoader;
  ref: Ref<HeroArcsHandle>;
}) {
  const [turn, setTurn] = useState({ key, position: 0 });
  const isSpinning = useRef(false);
  const stop = useRef(() => {});
  // Where a spin came to rest is the next day's own place.
  const position = turn.key === key ? turn.position : 0;

  // Another day ends the spin.
  // biome-ignore lint/correctness/useExhaustiveDependencies: clean up after each day.
  useEffect(
    () => () => {
      stop.current();
      isSpinning.current = false;
    },
    [key]
  );

  const getColor = useMemo(() => {
    const sunday = getSunday(date);
    const colors = new Map<number, LiturgicalColor>();
    return (week: number) => {
      const color =
        colors.get(week) ??
        getLiturgicalDay(loader, addDays(sunday, week * 7)).color;
      colors.set(week, color);
      return color;
    };
  }, [date, loader]);

  useImperativeHandle(ref, () => ({
    spin(weeks, onStop) {
      if (isSpinning.current) {
        return;
      }
      if (prefersReducedMotion()) {
        onStop();
        return;
      }
      isSpinning.current = true;
      // Come in from years before, so that the arc stops among the week's own
      // neighbors. The spin starts too fast for the jump to show.
      const distance = SPIN_ROUNDS * WEEKS_IN_RING;
      stop.current = animate(
        SPIN_DURATION,
        (remaining) => setTurn({ key, position: weeks - distance * remaining }),
        onStop
      );
    },
  }));

  return ARCS.map((arc) => (
    <HeroArc
      arc={arc}
      getColor={getColor}
      key={arc.className}
      position={position}
    />
  ));
}
