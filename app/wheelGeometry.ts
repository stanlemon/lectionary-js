export type WheelShape = {
  center: number;
  innerRadius: number;
  outerRadius: number;
  /** How far the selected week stands out from the ring. */
  raise: number;
  /** How far the selected week reaches in from the ring. */
  inset: number;
  /** The angle at which the selected week sits: 0 is right, 90 is down. */
  selectedAngle: number;
  /** 1 if later weeks run clockwise, -1 if they run counterclockwise. */
  direction: 1 | -1;
};

/** The share of a week's angle that its wedge fills, leaving a gap. */
const WEDGE_SHARE = 0.88;

export function getWeekAngle(
  { selectedAngle, direction }: WheelShape,
  offset: number,
  weekCount: number
): number {
  return (
    (selectedAngle * Math.PI) / 180 +
    (direction * offset * 2 * Math.PI) / weekCount
  );
}

export function getPoint(
  center: number,
  radius: number,
  angle: number
): { x: string; y: string } {
  return {
    x: (center + radius * Math.cos(angle)).toFixed(1),
    y: (center + radius * Math.sin(angle)).toFixed(1),
  };
}

function toDegrees(angle: number): number {
  const degrees = (angle * 180) / Math.PI;
  return ((degrees % 360) + 360) % 360;
}

function isUpsideDown(degrees: number): boolean {
  return degrees > 90.5 && degrees < 270;
}

/** Place text along the ring, turned over where it would be upside down. */
export function getTangentTransform(
  center: number,
  radius: number,
  angle: number
): string {
  const { x, y } = getPoint(center, radius, angle);
  const degrees = toDegrees(angle + Math.PI / 2);
  const turn = isUpsideDown(degrees) ? degrees + 180 : degrees;
  return `translate(${x} ${y}) rotate(${turn.toFixed(1)})`;
}

/** Place text along a spoke, ending at the given radius. */
export function getSpokeText(
  center: number,
  radius: number,
  angle: number
): { transform: string; anchor: "start" | "end" } {
  const { x, y } = getPoint(center, radius, angle);
  const degrees = toDegrees(angle);
  const flipped = isUpsideDown(degrees);
  const turn = flipped ? degrees + 180 : degrees;
  return {
    transform: `translate(${x} ${y}) rotate(${turn.toFixed(1)})`,
    anchor: flipped ? "start" : "end",
  };
}

export function getWedgePath(
  shape: WheelShape,
  offset: number,
  weekCount: number,
  isSelected: boolean
): string {
  const { center } = shape;
  const inner = shape.innerRadius - (isSelected ? shape.inset : 0);
  const outer = shape.outerRadius + (isSelected ? shape.raise : 0);
  const middle = getWeekAngle(shape, offset, weekCount);
  const half = (Math.PI / weekCount) * WEDGE_SHARE;
  const point = (radius: number, angle: number) => {
    const { x, y } = getPoint(center, radius, angle);
    return `${x} ${y}`;
  };
  const [start, end] = [middle - half, middle + half];
  return [
    `M${point(inner, start)}`,
    `L${point(outer, start)}`,
    `A${outer} ${outer} 0 0 1 ${point(outer, end)}`,
    `L${point(inner, end)}`,
    `A${inner} ${inner} 0 0 0 ${point(inner, start)}`,
    "Z",
  ].join(" ");
}

/** The offset to `to` from `from` that takes the shorter way round the ring. */
export function getShortestTurn(
  from: number,
  to: number,
  weekCount: number
): number {
  const turn = (((to - from) % weekCount) + weekCount) % weekCount;
  return turn > weekCount / 2 ? turn - weekCount : turn;
}

/** The index of the week nearest the selected place as the wheel turns. */
export function getPassingWeek(rotation: number, weekCount: number): number {
  return ((Math.round(rotation) % weekCount) + weekCount) % weekCount;
}
