import "@fontsource-variable/ysabeau-office/wght.css";
import "@fontsource-variable/ysabeau-office/wght-italic.css";
import "./App.css";

import { createRoot } from "react-dom/client";

import { App } from "./App";
import { followHashLinks } from "./hashLinks";

followHashLinks();

const container = document.getElementById("root");
if (container) {
  // Render from scratch rather than hydrate. Today's date, the reader's
  // lectionary and the layout can all differ from the static page.
  createRoot(container).render(<App />);
}
