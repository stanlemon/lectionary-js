import { readFileSync } from "node:fs";

import { getStaticFiles } from "./staticSite";

const template = readFileSync("index.html", "utf8");
const files = new Map(getStaticFiles(template, [2026]));

function getPage(path: string): Document {
  return new DOMParser().parseFromString(files.get(path) ?? "", "text/html");
}

function getAttribute(page: Document, selector: string, name: string) {
  return page.querySelector(selector)?.getAttribute(name);
}

describe("getStaticFiles", () => {
  it("writes each month and day of the year", () => {
    const pages = [...files.keys()].filter((path) => path.startsWith("/2026/"));
    expect(pages).toHaveLength(12 + 365);
  });

  it("gives a day its own title, description and address", () => {
    const page = getPage("/2026/12/27/index.html");
    expect(page.title).toBe("Sunday after Christmas · Lutheran Lectionary");
    expect(getAttribute(page, "meta[name=description]", "content")).toBe(
      "Sunday, December 27, 2026: Sunday after Christmas. One-year lectionary readings: Isaiah 11:1–5; Gal. 4:1–7; Luke 2:33–40. Color: White."
    );
    expect(getAttribute(page, "link[rel=canonical]", "href")).toBe(
      "https://lectionary.stanlemon.com/2026/12/27/"
    );
    expect(page.querySelectorAll("title, meta[name=description]")).toHaveLength(
      2
    );
    expect(page.querySelector("h1")?.textContent).toBe(
      "Sunday after Christmas"
    );
    expect(getAttribute(page, "time", "datetime")).toBe("2026-12-27");
  });

  it("gives the collects and introits, and leaves other texts to the app", () => {
    const getTexts = (path: string) =>
      [
        ...getPage(`${path}index.html`).querySelectorAll(".proper-section h2"),
      ].map((heading) => heading.textContent);
    expect(getTexts("/2026/12/20/")).toEqual([
      "Introit",
      "Collect",
      "Daily readings",
    ]);
    expect(getTexts("/2026/12/29/")).toEqual(["Collect"]);
    expect(files.get("/2026/12/20/index.html")).toContain("Stir up");
  });

  it("marks no day of a month as today", () => {
    for (const [path, html] of files) {
      if (/^\/2026\/\d+\/index/.test(path)) {
        expect(html).not.toContain("is-today");
      }
    }
  });

  it("lists every page in the sitemap", () => {
    const sitemap = files.get("/sitemap.xml") ?? "";
    expect(sitemap.match(/<loc>/g)).toHaveLength(12 + 365 + 2);
    for (const [, path] of sitemap.matchAll(/<loc>https:\/\/[^/]+(.*?)</g)) {
      expect(files.has(`${path}index.html`)).toBe(true);
    }
  });

  it("links to every month from the home page without JavaScript", () => {
    const home = files.get("/index.html") ?? "";
    expect(home.match(/<li>/g)).toHaveLength(13);
    expect(home).toContain('href="/2026/12/">December 2026<');
  });

  it("keeps the shell for other addresses out of search results", () => {
    const shell = getPage("/404.html");
    expect(getAttribute(shell, "meta[name=robots]", "content")).toBe("noindex");
  });

  it("shows only the header where the content depends on the app", () => {
    for (const path of ["/index.html", "/app/index.html", "/404.html"]) {
      const root = getPage(path).querySelector("#root");
      const tabs = [...(root?.querySelectorAll(".view-tabs a") ?? [])];
      expect(tabs.map((tab) => tab.getAttribute("href"))).toEqual([
        "/",
        "/church-year/",
      ]);
      expect(root?.querySelector("[aria-current]")).toBeNull();
      expect(root?.querySelector("main")).toBeNull();
    }
  });

  it("rejects a template that it cannot fill", () => {
    const build = (html: string) => [...getStaticFiles(html, [])];
    expect(() => build("<title></title>")).toThrow("a description");
    expect(() => build(template.replace('id="root"', ""))).toThrow("root");
  });
});
