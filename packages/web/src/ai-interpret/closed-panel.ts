import type { PanelState } from "./use-interpret.ts";

/**
 * A page's interpret panel state before ✦ opens: closed, nothing sent or answered. Its own module
 * with no runtime imports, so a page holding it does not load the panel's hook (`vite.config.ts`).
 */
export const closedPanel: Readonly<PanelState> = Object.freeze({
  open: false,
  pending: false,
  answered: null,
  error: null,
});
