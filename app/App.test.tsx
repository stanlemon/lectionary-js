import { fireEvent, render, screen, within } from "@testing-library/react";
import { vi } from "vitest";

import { App } from "./App";

function renderAt(path: string) {
  window.history.replaceState(null, "", path);
  return render(<App />);
}

function getTabs() {
  return within(screen.getByRole("navigation", { name: "View" }));
}

describe("App", () => {
  beforeEach(() => {
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    localStorage.clear();
    window.history.replaceState(null, "", "/");
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("renders the site header and footer", () => {
    render(<App />);
    expect(
      screen.getByRole("link", { name: "Lutheran Lectionary" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Stan Lemon" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Check out the source code" })
    ).toBeInTheDocument();
  });

  it("opens on this month's calendar the first time", () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("03/10/2027") });
    render(<App />);
    expect(
      screen.getByRole("heading", { level: 1, name: "March 2027" })
    ).toBeInTheDocument();
    expect(getTabs().getByRole("link", { name: "Calendar" })).toHaveAttribute(
      "aria-current",
      "page"
    );
  });

  it("routes to a specific month calendar via /:year/:month/", () => {
    renderAt("/2021/12/");
    expect(
      screen.getByRole("heading", { level: 1, name: "December 2021" })
    ).toBeInTheDocument();
  });

  it("routes to a specific day view via /:year/:month/:day/", () => {
    renderAt("/2021/12/05/");
    expect(screen.getByText("Sunday, December 5, 2021")).toBeInTheDocument();
  });

  it("routes to today's day view via /today", () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("12/22/2026") });
    renderAt("/today");
    expect(
      screen.getByRole("heading", { level: 1, name: "Tuesday of Rorate coeli" })
    ).toBeInTheDocument();
  });

  it("reopens the church year when it was the last view used", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("12/22/2026") });
    const { unmount } = renderAt("/2026/12/");
    fireEvent.click(getTabs().getByRole("link", { name: "Church year" }));
    expect(
      await screen.findByRole("radiogroup", {
        name: "Weeks of the church year",
      })
    ).toBeInTheDocument();
    unmount();

    renderAt("/");
    expect(
      await screen.findByRole("radiogroup", {
        name: "Weeks of the church year",
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Rorate coeli" })
    ).toBeInTheDocument();
  });

  it("reopens the calendar after a return to it", async () => {
    localStorage.setItem("lectionary-view", "year");
    const { unmount } = renderAt("/church-year/2026/12/20/");
    fireEvent.click(getTabs().getByRole("link", { name: "Calendar" }));
    await screen.findByRole("heading", { level: 1, name: "December 2026" });
    unmount();

    renderAt("/");
    expect(screen.getByRole("navigation", { name: "Month" })).toBeVisible();
  });

  it("does not count a day page as a view to reopen", () => {
    localStorage.setItem("lectionary-view", "year");
    renderAt("/2026/12/25/");
    expect(localStorage.getItem("lectionary-view")).toBe("year");
  });

  it("works when the browser blocks storage", () => {
    const deny = () => {
      throw new DOMException("denied", "SecurityError");
    };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(deny);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(deny);
    renderAt("/2026/12/");
    fireEvent.click(screen.getByRole("button", { name: "3 year" }));
    expect(screen.getByRole("button", { name: "3 year" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(
      screen.getByRole("heading", { level: 1, name: "December 2026" })
    ).toBeInTheDocument();
  });

  it.each([
    ["/2027/03/", "2027/03", "2027/03/07"],
    ["/2027/08/", "2027/08", "2027/08/01"],
    ["/2027/03/25/", "2027/03", "2027/03/21"],
    ["/church-year/2027/03/21/", "2027/03", "2027/03/21"],
  ])(
    "keeps the date in view when changing views from %s",
    (path, month, sunday) => {
      renderAt(path);
      expect(getTabs().getByRole("link", { name: "Calendar" })).toHaveAttribute(
        "href",
        `/${month}/`
      );
      expect(
        getTabs().getByRole("link", { name: "Church year" })
      ).toHaveAttribute("href", `/church-year/${sunday}/`);
    }
  );

  it("starts a day at the top, but not the first page", () => {
    renderAt("/2026/12/20/");
    expect(window.scrollTo).not.toHaveBeenCalled();
    fireEvent.click(getTabs().getByRole("link", { name: "Calendar" }));
    fireEvent.click(screen.getByRole("link", { name: /December 25, 2026/ }));
    expect(window.scrollTo).toHaveBeenCalledOnce();
  });

  it("drops the static page's address after moving to another page", () => {
    const canonical = document.createElement("link");
    canonical.rel = "canonical";
    canonical.href = "https://lectionary.stanlemon.com/2026/12/20/";
    document.head.append(canonical);

    renderAt("/2026/12/20/");
    expect(canonical).toBeInTheDocument();
    fireEvent.click(getTabs().getByRole("link", { name: "Calendar" }));
    expect(canonical).not.toBeInTheDocument();
  });

  it("moves focus to the new view when the followed link is gone", () => {
    renderAt("/2026/12/");
    expect(document.body).toHaveFocus();
    const day = screen.getByRole("link", { name: /December 21, 2026/ });
    expect(day).toHaveAccessibleName(/St\. Thomas.*Red/);
    day.focus();
    fireEvent.click(day);
    expect(
      screen.getByRole("heading", { level: 1, name: "St. Thomas the Apostle" })
    ).toHaveFocus();
  });

  it("leaves focus alone when the site opens on the church year", () => {
    localStorage.setItem("lectionary-view", "year");
    renderAt("/");
    expect(window.location.pathname).toBe("/church-year/");
    expect(document.body).toHaveFocus();
    // Going back to it later is not opening the site.
    expect(window.history.state).toBeNull();
  });

  it("starts with a link to the content", () => {
    renderAt("/2026/12/20/");
    const [skipLink] = screen.getAllByRole("link");
    expect(skipLink).toHaveAccessibleName("Skip to content");
    expect(skipLink).toHaveAttribute("href", "#main");
    expect(screen.getByRole("main")).toHaveAttribute("id", "main");
  });
});
