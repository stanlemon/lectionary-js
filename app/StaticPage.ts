import { createContext, useContext } from "react";

/** Whether the app is being rendered by the build, for a static page. */
export const StaticPageContext = createContext(false);

export function useIsStaticPage(): boolean {
  return useContext(StaticPageContext);
}
