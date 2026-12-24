import { renderToStaticMarkup } from "react-dom/server";
import { Router } from "wouter";

import { createLocalDate } from "../lib/date";
import { App } from "./App";
import {
  addDays,
  formatDatePath,
  formatMonthPath,
  formatMonthYear,
} from "./dateFormatting";
import {
  getLoader,
  LECTIONARY_1YR,
  LectionaryProvider,
} from "./LectionaryContext";
import { getLiturgicalDay } from "./liturgicalDay";
import {
  CHURCH_YEAR_DESCRIPTION,
  getDayDescription,
  getDayPageTitle,
  getMonthDescription,
  getMonthPageTitle,
  SITE_NAME,
} from "./pageInfo";
import { SiteHeader } from "./SiteHeader";
import { StaticPageContext } from "./StaticPage";

const SITE_URL = "https://lectionary.stanlemon.com";
const ROOT = '<div id="root"></div>';
const TITLE = /<title>(.*?)<\/title>/;
const DESCRIPTION = /<meta name="description" content="(.*?)"\s*\/?>/;

type Page = { path: string; title: string; description: string };

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** The months of a year and their days, as pages. */
function getYearPages(year: number): Page[] {
  const loader = getLoader(LECTIONARY_1YR);
  const pages: Page[] = [];
  for (
    let date = createLocalDate(year, 1, 1);
    date.getFullYear() === year;
    date = addDays(date, 1)
  ) {
    if (date.getDate() === 1) {
      pages.push({
        path: `/${formatMonthPath(date)}/`,
        title: getMonthPageTitle(date),
        description: getMonthDescription(date),
      });
    }
    const day = getLiturgicalDay(loader, date);
    pages.push({
      path: `/${formatDatePath(date)}/`,
      title: getDayPageTitle(day),
      description: getDayDescription(day),
    });
  }
  return pages;
}

function getHeadTags({ path, title, description }: Page): string {
  const url = escapeHtml(SITE_URL + path);
  return [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}">`,
    `<link rel="canonical" href="${url}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:title" content="${escapeHtml(title)}">`,
    `<meta property="og:description" content="${escapeHtml(description)}">`,
  ].join("\n\t\t");
}

function fillTemplate(template: string, head: string, body: string): string {
  if (![TITLE, DESCRIPTION].every((tag) => tag.test(template))) {
    throw new Error("index.html needs a title and a description");
  }
  if (!template.includes(ROOT)) {
    throw new Error(`index.html needs ${ROOT}`);
  }
  // Replacement functions, because "$" is special in replacement strings.
  return template
    .replace(DESCRIPTION, "")
    .replace(TITLE, () => head)
    .replace(ROOT, () => body);
}

function renderPage(template: string, page: Page): string {
  const app = renderToStaticMarkup(
    <StaticPageContext value={true}>
      <App ssrPath={page.path} />
    </StaticPageContext>
  );
  return fillTemplate(
    template,
    getHeadTags(page),
    `<div id="root"><div class="static-page">${app}</div></div>`
  );
}

/**
 * The header alone, to show until the app has a page's content. Neither view is
 * current, because these addresses can open either, and the links leave out the
 * date, because it would be the date of the build.
 */
function renderHeader(): string {
  const header = renderToStaticMarkup(
    <LectionaryProvider>
      <Router ssrPath="/app/">
        <SiteHeader />
      </Router>
    </LectionaryProvider>
  );
  const undated = header
    .replace(' aria-current="page"', "")
    .replace(/(href="\/(?:church-year\/)?)\d[^"]*/g, "$1");
  return `<div id="root"><div class="static-page">${undated}</div></div>`;
}

/** The home page depends on the reader, so only its links are static. */
function renderHome(template: string, years: number[]): string {
  const [, title = ""] = TITLE.exec(template) ?? [];
  const [, description = ""] = DESCRIPTION.exec(template) ?? [];
  const months = years.flatMap((year) =>
    Array.from({ length: 12 }, (_, i) => createLocalDate(year, i + 1, 1))
  );
  const links = [
    '<li><a href="/church-year/">Church year</a></li>',
    ...months.map(
      (month) =>
        `<li><a href="/${formatMonthPath(month)}/">${formatMonthYear(month)}</a></li>`
    ),
  ];
  const website = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: `${SITE_URL}/`,
  });
  return fillTemplate(
    template,
    `${getHeadTags({ path: "/", title, description })}
		<script type="application/ld+json">${website}</script>`,
    `${renderHeader()}
		<noscript>
			<h1>${SITE_NAME}</h1>
			<p>${description}</p>
			<ul>${links.join("")}</ul>
		</noscript>`
  );
}

function renderSitemap(pages: Page[]): string {
  const urls = pages.map(
    ({ path }) => `<url><loc>${SITE_URL}${path}</loc></url>`
  );
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`;
}

/**
 * The static files of the site, by path, so that search engines and other
 * readers without JavaScript find each day's titles, colors and readings.
 */
export function* getStaticFiles(
  template: string,
  years: number[]
): Generator<[path: string, content: string]> {
  const churchYear = {
    path: "/church-year/",
    title: `Church year · ${SITE_NAME}`,
    description: CHURCH_YEAR_DESCRIPTION,
  };
  const pages = [churchYear, ...years.flatMap(getYearPages)];
  for (const page of pages) {
    yield [`${page.path}index.html`, renderPage(template, page)];
  }

  const home = { path: "/", title: SITE_NAME, description: "" };
  yield ["/index.html", renderHome(template, years)];
  yield ["/sitemap.xml", renderSitemap([home, ...pages])];

  // The app without a page of its own, for addresses that have none. Outside
  // the static years it still shows the day, but nothing should index it.
  const shell = template
    .replace("<title>", '<meta name="robots" content="noindex"><title>')
    .replace(ROOT, renderHeader);
  yield ["/app/index.html", shell];
  yield ["/404.html", shell];
}
