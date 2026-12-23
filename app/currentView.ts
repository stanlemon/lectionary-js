export type CurrentView = "calendar" | "year" | "day";

export function getCurrentView(location: string): CurrentView {
  if (location.startsWith("/church-year")) {
    return "year";
  }
  return /^\/(?:today|\d+\/\d+\/\d+)/.test(location) ? "day" : "calendar";
}
