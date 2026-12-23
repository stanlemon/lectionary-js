export function ChevronIcon({ direction }: { direction: "left" | "right" }) {
  return (
    <svg
      aria-hidden="true"
      className="chevron"
      fill="none"
      height="24"
      stroke="currentColor"
      strokeWidth="2.5"
      viewBox="0 0 24 24"
      width="24"
    >
      <path d={direction === "left" ? "M15 4 7 12l8 8" : "M9 4l8 8-8 8"} />
    </svg>
  );
}
