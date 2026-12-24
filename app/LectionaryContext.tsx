import { createContext, type ReactNode, useContext, useState } from "react";
import lectionary1yr from "../data/lsb-1yr.json";
import lsb3yrA from "../data/lsb-3yr-a.json";
import lsb3yrB from "../data/lsb-3yr-b.json";
import lsb3yrC from "../data/lsb-3yr-c.json";
import commemorations from "../data/lsb-commemorations.json";
import daily from "../data/lsb-daily.json";
import festivals from "../data/lsb-festivals.json";
import { ThreeYearKeyLoader } from "../lib/3year/KeyLoader.js";
import { KeyLoader } from "../lib/KeyLoader";
import type { Proper, ProperDatasetMap } from "../lib/Loader.js";
import { readPreference, savePreference } from "./storage";

export const LECTIONARY_1YR = "1yr";
export const LECTIONARY_3YR = "3yr";

export type LectionaryType = typeof LECTIONARY_1YR | typeof LECTIONARY_3YR;

export type AppLoader = {
  load(date: Date, weekOfLectionary: number | null): ProperDatasetMap;
};

type LectionaryContextValue = {
  lectionaryType: LectionaryType;
  setLectionaryType: (type: LectionaryType) => void;
  loader: AppLoader;
};

type PickByDay = (date: Date) => Proper[];

/**
 * The loaders read through every proper to find those for one date. A proper's
 * `day` is either a weekday or a day of the month, so hand them only the
 * propers that have one of the date's two numbers.
 */
function indexByDay(propers: Proper[]): PickByDay {
  const byDay = new Map<Proper["day"], Proper[]>();
  for (const proper of propers) {
    const sameDay = byDay.get(proper.day);
    if (sameDay) {
      sameDay.push(proper);
    } else {
      byDay.set(proper.day, [proper]);
    }
  }
  return (date) => {
    const weekday = date.getDay();
    const monthday = date.getDate();
    const movable = byDay.get(weekday) ?? [];
    return weekday === monthday
      ? movable
      : [...movable, ...(byDay.get(monthday) ?? [])];
  };
}

const pickFestivals = indexByDay(festivals);
const pickDaily = indexByDay(daily);
const pickCommemorations = indexByDay(commemorations);

function createLoader(type: LectionaryType): AppLoader {
  const pickShared = (date: Date) => ({
    festivals: pickFestivals(date),
    daily: pickDaily(date),
    commemorations: pickCommemorations(date),
  });

  if (type === LECTIONARY_3YR) {
    const [pickA, pickB, pickC] = [lsb3yrA, lsb3yrB, lsb3yrC].map(indexByDay);
    return {
      load: (date) =>
        new ThreeYearKeyLoader({
          series: { A: pickA(date), B: pickB(date), C: pickC(date) },
          ...pickShared(date),
        }).load(date),
    };
  }

  const pick = indexByDay(lectionary1yr);
  return {
    load: (date, week) =>
      new KeyLoader({ lectionary: pick(date), ...pickShared(date) }).load(
        date,
        week
      ),
  };
}

const loaders = new Map<LectionaryType, AppLoader>();

/** Share each lectionary's loader, because the days it loads are cached. */
export function getLoader(type: LectionaryType): AppLoader {
  let loader = loaders.get(type);
  if (!loader) {
    loader = createLoader(type);
    loaders.set(type, loader);
  }
  return loader;
}

const STORAGE_KEY = "lectionary-type";

const LectionaryContext = createContext<LectionaryContextValue | null>(null);

export function LectionaryProvider({ children }: { children: ReactNode }) {
  const [lectionaryType, setType] = useState<LectionaryType>(() => {
    const stored = readPreference(STORAGE_KEY);
    return stored === LECTIONARY_3YR ? LECTIONARY_3YR : LECTIONARY_1YR;
  });

  const loader = getLoader(lectionaryType);

  function setLectionaryType(type: LectionaryType) {
    savePreference(STORAGE_KEY, type);
    setType(type);
  }

  return (
    <LectionaryContext.Provider
      value={{ lectionaryType, setLectionaryType, loader }}
    >
      {children}
    </LectionaryContext.Provider>
  );
}

export function useLectionary() {
  const ctx = useContext(LectionaryContext);
  if (!ctx) {
    throw new Error("useLectionary must be used within a LectionaryProvider");
  }
  return ctx;
}
