/** Write the static pages into dist/, after `vite build` has filled it. */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

import { getStaticFiles } from "./staticSite";

const template = readFileSync("dist/index.html", "utf8");
const year = new Date().getFullYear();

for (const [path, content] of getStaticFiles(template, [
  year - 1,
  year,
  year + 1,
])) {
  mkdirSync(dirname(`dist${path}`), { recursive: true });
  writeFileSync(`dist${path}`, content);
}
