import { getColorName, type LiturgicalColor } from "./liturgicalDay";

/** A dot in a liturgical color. Name the color if no text beside it does. */
export function ColorDot({
  color,
  isNamed = false,
}: {
  color: LiturgicalColor;
  isNamed?: boolean;
}) {
  return (
    <>
      <span aria-hidden="true" className={`color-dot dot-${color}`} />
      {isNamed && (
        <span className="visually-hidden">{getColorName(color)}</span>
      )}
    </>
  );
}
