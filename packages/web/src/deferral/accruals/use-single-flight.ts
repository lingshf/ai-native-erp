import { useRef } from "react";

/**
 * AC11b (iii) / AC11c: a second click lands before the mutation's pending state re-renders the
 * button disabled, so the send itself is guarded: while one is in flight, the next is dropped.
 * The mutation keeps its own error state, so the rejection is not rethrown here.
 */
export function useSingleFlight() {
  const inFlight = useRef(false);
  return (send: () => Promise<unknown>) => {
    if (inFlight.current) return;
    inFlight.current = true;
    void send()
      .catch(() => undefined)
      .finally(() => {
        inFlight.current = false;
      });
  };
}
