import type { LiturgicalColor } from "./liturgicalDay";

export function ColorDot({ color }: { color: LiturgicalColor }) {
  return <span aria-hidden="true" className={`color-dot dot-${color}`} />;
}
