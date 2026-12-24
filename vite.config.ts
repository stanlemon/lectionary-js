import react from "@vitejs/plugin-react";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";

/** Put the stylesheet in the page, so that its first paint needs one request. */
function inlineStylesheet(): Plugin {
  return {
    name: "inline-stylesheet",
    apply: "build",
    enforce: "post",
    generateBundle(_, bundle) {
      const html = bundle["index.html"];
      if (html?.type !== "asset") return;
      html.source = String(html.source).replace(
        /<link rel="stylesheet"[^>]*href="\/([^"]+)"[^>]*>/g,
        (link, file) => {
          const css = bundle[file];
          if (css?.type !== "asset") return link;
          delete bundle[file];
          return `<style>${css.source}</style>`;
        }
      );
    },
  };
}

export default defineConfig({
  plugins: [react(), inlineStylesheet()],
  build: {
    outDir: "dist",
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    globals: true,
    coverage: {
      provider: "v8",
      // Whole-point floors from the production app and library baseline.
      thresholds: { statements: 92, branches: 87, functions: 88, lines: 92 },
      include: ["app/**/*.{ts,tsx}", "lib/**/*.ts"],
      exclude: ["**/*.test.{ts,tsx}"],
      reporter: ["text", "json-summary", "html"],
    },
    exclude: ["**/node_modules/**", "**/.claude/**"],
  },
});
