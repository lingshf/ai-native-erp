import { useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import type { TaxStatementPreviewDto } from "@erp/core/contracts/tax-settlement";
import { lastDay, periodFrom, periodPattern } from "./tax-address.ts";
import { useAction } from "./tax-actions.ts";
import { confirmStatement, previewStatement, type StatementInput } from "./tax-writes.ts";

/** The tax period lives in the address (`?period=`); the text field only commits valid months. */
function usePeriod() {
  const [params, setParams] = useSearchParams();
  const { period, ignored } = periodFrom(params);
  const [typed, setTyped] = useState({ period, text: period });
  const text = typed.period === period ? typed.text : period;
  const type = (value: string) => {
    const valid = periodPattern.test(value);
    setTyped({ period: valid ? value : period, text: value });
    if (valid)
      setParams((current) => {
        current.set("period", value);
        return current;
      });
  };
  return { period, text, ignored, type };
}

/**
 * Counts the edits of the statement inputs, navigation included. Going back to earlier values is
 * an edit too, so a preview is never taken for values it was not asked for (AC 4).
 */
function useEdits(key: string) {
  const [edit, setEdit] = useState({ key, count: 0 });
  const count = edit.key === key ? edit.count : edit.count + 1;
  if (edit.key !== key) setEdit({ key, count });
  const latest = useRef(count);
  latest.current = count;
  return { count, isLatest: (asked: number) => asked === latest.current };
}

type Held = { edit: number; input: StatementInput; result: TaxStatementPreviewDto };

/**
 * The statement form's values and its preview. A preview belongs to the edit it was asked at: any
 * later edit voids it, and an answer arriving after an edit is dropped. Confirm needs the current
 * preview of a complete month.
 */
export function useStatement(company: string) {
  const { period, text, ignored, type } = usePeriod();
  const [dated, setDated] = useState({ period, date: lastDay(period) });
  const date = dated.period === period ? dated.date : lastDay(period);
  const input = { company, taxPeriod: period, accountingDate: date };
  const edits = useEdits(JSON.stringify([input, text]));
  const [held, setHeld] = useState<Held>();
  const [recorded, setRecorded] = useState("");
  const ask = useAction(
    () => previewStatement(input).then((result) => ({ edit: edits.count, input, result })),
    (answer) => edits.isLatest(answer.edit) && setHeld(answer),
  );
  const fresh = held?.edit === edits.count ? held : undefined;
  const settle = useAction(
    // Confirm is enabled only with a current preview: it confirms exactly what was previewed.
    () => {
      const { input: previewed, result } = fresh as Held;
      return confirmStatement({ ...previewed, fingerprint: result.fingerprint });
    },
    (answer) => {
      setHeld(undefined);
      setRecorded(answer.event?.eventId ?? "");
    },
    company,
  );
  const complete = text === period;
  return {
    period,
    text,
    ignored,
    type,
    date,
    setDate: (value: string) => setDated({ period, date: value }),
    ask,
    settle,
    preview: fresh?.result ?? null,
    stale: held !== undefined && !fresh,
    complete,
    confirmable: complete && fresh?.result.status === "ready" && !settle.pending,
    recorded,
    start: () => {
      setRecorded("");
      settle.clear();
      ask.run();
    },
  };
}
