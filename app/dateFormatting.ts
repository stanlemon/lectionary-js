function padNumber(value: number): string {
  return String(value).padStart(2, "0");
}

export function formatMonthYear(date: Date): string {
  return new Intl.DateTimeFormat(undefined, {
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatFullDate(date: Date): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function formatWeekdayAndDate(date: Date): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(date);
}

export function formatShortDate(date: Date): string {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
  }).format(date);
}

export function formatMonthName(date: Date): string {
  return new Intl.DateTimeFormat(undefined, {
    month: "long",
  }).format(date);
}

export function formatWeekdayName(date: Date): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "long",
  }).format(date);
}

export function formatShortWeekdayName(date: Date): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
  }).format(date);
}

/** "December 20 to 26" or "December 27 to January 2" */
export function formatDateRange(first: Date, last: Date): string {
  const lastMonth =
    first.getMonth() === last.getMonth() ? "" : `${formatMonthName(last)} `;
  return `${formatMonthName(first)} ${first.getDate()} to ${lastMonth}${last.getDate()}`;
}

export function formatMonthPath(date: Date): string {
  return `${date.getFullYear()}/${padNumber(date.getMonth() + 1)}`;
}

export function formatDatePath(date: Date): string {
  return `${formatMonthPath(date)}/${padNumber(date.getDate())}`;
}

export function formatDateKey(date: Date): string {
  return `${date.getFullYear()}-${padNumber(date.getMonth() + 1)}-${padNumber(date.getDate())}`;
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date.getTime());
  next.setDate(next.getDate() + days);
  return next;
}
