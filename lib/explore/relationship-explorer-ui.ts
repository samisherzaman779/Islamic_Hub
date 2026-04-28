/**
 * Relationship Explorer — results card is a fixed height (see RE_RESULTS_CARD_CLASS);
 * list scrolls inside, not full column height.
 */

/** Root: natural height (no flex-fill); main column scrolls when needed */
export const RE_EXPLORER_ROOT_CLASS = "flex w-full min-w-0 flex-col";

/** Inner column: max width */
export const RE_EXPLORER_SHELL_CLASS =
  "mx-auto flex w-full max-w-4xl flex-col px-4 pb-4 pt-0";

/**
 * Results card: fixed height (not flex-fill, not full viewport).
 * Toolbar + actions row stays on top; list area scrolls inside the fixed box.
 */
export const RE_RESULTS_CARD_CLASS =
  "flex h-80 min-h-0 w-full flex-col overflow-hidden sm:h-96";

/** Scrollable list body inside the results card */
export const RE_RESULTS_LIST_BODY_CLASS =
  "min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-4 py-3 [scrollbar-gutter:stable]";

/** Scrollable region for relation-type chip grid */
export const RE_FILTER_SCROLL_CLASS =
  "max-h-[10rem] sm:max-h-[11rem] overflow-y-auto overscroll-y-contain min-h-0 [scrollbar-gutter:stable]";

export const RE_FILTER_CONTAINER_CLASS =
  "rounded-md border border-border/60 bg-muted/20 p-2";
