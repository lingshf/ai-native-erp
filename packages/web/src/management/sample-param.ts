import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";

/**
 * FAMA-09 (D880): a teaching-sample deep link `?sample=<id>` loads the sample once, the same as the
 * page's "Load textbook example" button, then leaves the address (replace) so a refresh does not
 * load it again. Other parameters, such as `company`, stay.
 */
export function useSampleParam(sample: string, load: () => void) {
  const [params, setParams] = useSearchParams();
  const asked = params.get("sample") === sample;
  const latest = useRef(load);
  latest.current = load;
  const done = useRef(false);
  useEffect(() => {
    if (!asked || done.current) return;
    done.current = true;
    latest.current();
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete("sample");
        return next;
      },
      { replace: true },
    );
  }, [asked, setParams]);
}
