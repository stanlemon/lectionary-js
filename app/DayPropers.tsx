import type { ReactNode } from "react";

import types from "../data/types.json";
import { ColorDot } from "./ColorDot";
import {
  formatReference,
  getAccordanceUrl,
  getColorName,
  getEsvUrl,
  type LiturgicalDay,
  type Observance,
  type Reading,
} from "./liturgicalDay";
import { ProperText } from "./ProperText";
import { Reference } from "./Reference";

/** The level of the headings directly within a day's propers. */
type SectionLevel = 2 | 3;
type HeadingLevel = SectionLevel | 4;

type DayPropersProps = { day: LiturgicalDay; level: SectionLevel };

const properNames = new Map(types.map(({ type, name }) => [type, name]));
const textTypes = new Set(
  types
    .filter(
      ({ is_reading, is_viewable }) => !is_reading && is_viewable !== false
    )
    .map(({ type }) => type)
);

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
  const texts = observance.propers.filter(({ type }) => textTypes.has(type));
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

function OtherObservance({
  observance,
  level,
}: {
  observance: Observance;
  level: SectionLevel;
}) {
  const { title, detail, color } = observance;
  const Heading = `h${level}` as const;
  return (
    <section className="other-observance">
      <Heading className="other-observance-title">
        <span>{title}</span>
        <span className="color-label">
          <ColorDot color={color} />
          {getColorName(color)}
        </span>
      </Heading>
      {detail && <div className="other-observance-detail">{detail}</div>}
      <ObservancePropers level={level === 2 ? 3 : 4} observance={observance} />
    </section>
  );
}

function DailyReadings({ day, level }: DayPropersProps) {
  return (
    <ProperSection level={level} title="Daily readings">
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

function PlainWeekday({ day, level }: DayPropersProps) {
  return (
    <>
      <ReadingCards level={level} readings={day.dailyReadings} />
      {day.sundayCollect && (
        <ProperSection level={level} title="Collect">
          <ProperText text={day.sundayCollect} />
        </ProperSection>
      )}
    </>
  );
}

/** All of a day's readings and propers, in order of precedence. */
export function DayPropers({ day, level }: DayPropersProps) {
  const [primary, ...others] = day.observances;
  if (!primary) {
    return <PlainWeekday day={day} level={level} />;
  }
  return (
    <>
      <ObservancePropers level={level} observance={primary} />
      {others.map((observance) => (
        <OtherObservance
          key={observance.fullTitle}
          level={level}
          observance={observance}
        />
      ))}
      <DailyReadings day={day} level={level} />
    </>
  );
}
