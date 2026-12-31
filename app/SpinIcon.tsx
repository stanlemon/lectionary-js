import { getWedgePath, type WheelShape } from "./wheelGeometry";

const SHAPE: WheelShape = {
  center: 150,
  innerRadius: 78,
  outerRadius: 118,
  raise: 18,
  inset: 12,
  selectedAngle: -90,
  direction: 1,
};

const WEDGES = Array.from({ length: 10 }, (_, i) => i);

/** A small wheel, for the controls that spin the large one. */
export function SpinIcon() {
  return (
    <svg aria-hidden="true" className="spin-icon" viewBox="0 0 300 300">
      {WEDGES.map((i) => (
        <path
          d={getWedgePath(SHAPE, i, WEDGES.length, i === 0)}
          fill={i === 0 ? "var(--gold)" : "currentColor"}
          key={i}
        />
      ))}
    </svg>
  );
}
