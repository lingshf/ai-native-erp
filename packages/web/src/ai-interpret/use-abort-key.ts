import { useLayoutEffect, useRef } from "react";

/**
 * D1124: runs `abort` when `abortKey` changes after the first render, in the same commit, so a
 * page's change of inputs cancels a pending answer before it can arrive. An unset key never aborts.
 */
export function useAbortKey(abortKey: number | undefined, abort: () => void) {
  const last = useRef(abortKey);
  useLayoutEffect(() => {
    if (last.current === abortKey) return;
    last.current = abortKey;
    abort();
  });
}
