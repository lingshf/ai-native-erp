import { type RefObject, useEffect } from "react";

const opener = ".ai-interpret-open";

/** True for a click on the ✦ opener while it is disabled; the page then drops the click. */
export const isDisabledOpener = (target: EventTarget) =>
  target instanceof Element && target.closest<HTMLButtonElement>(opener)?.disabled === true;

/**
 * FAMA-39 state table, "解读中": while the shared panel inside `wrapper` is waiting for an answer
 * (it marks itself `aria-busy="true"`), the ✦ opener beside it is disabled, so it cannot close the
 * panel mid-request. The shared button and panel stay unchanged; the page follows the DOM it owns.
 */
export function useOpenerFollowsBusy(wrapper: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = wrapper.current;
    if (!root) return;
    const sync = () => {
      const button = root.querySelector<HTMLButtonElement>(opener);
      if (button) button.disabled = root.querySelector('[aria-busy="true"]') !== null;
    };
    const observer = new MutationObserver(sync);
    observer.observe(root, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["aria-busy"],
    });
    return () => observer.disconnect();
  }, [wrapper]);
}
