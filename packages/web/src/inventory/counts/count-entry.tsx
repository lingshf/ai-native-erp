import { useEffect, useRef, useState } from "react";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { Language } from "../../ui/index.ts";
import type { InventoryText } from "../../ui/inventory-labels.ts";
import { MessageBar } from "../../ui/components/index.tsx";
import { useBookReads } from "./count-book.ts";
import { CountGrid, GRID_PAGE } from "./count-grid.tsx";
import { CountRejection } from "./count-rejection.tsx";
import {
  type Draft,
  type DraftLine,
  clearDraft,
  lineIssue,
  saveDraft,
  toSubmit,
} from "./count-draft.ts";
import { useCountWrite } from "./use-counts.ts";

type EntryProps = {
  company: CompanyDto;
  language: Language;
  t: InventoryText;
  initial: Draft;
  /** AI-11: read the names and books of the initial lines once on open. */
  rebookOnOpen?: boolean;
  onDone: (count: string | null) => void;
};
type Problem = { text: string } | { error: unknown } | null;

/** The draft, saved to sessionStorage on every change, and the grid page with a field to focus. */
function useDraftState(company: string, initial: Draft) {
  const [draft, setDraft] = useState(initial);
  const [page, setPage] = useState(0);
  const [focus, setFocus] = useState<string | null>(null);
  useEffect(() => saveDraft(company, draft), [company, draft]);
  useEffect(() => {
    if (focus) document.getElementById(focus)?.focus();
    setFocus(null);
  }, [focus]);
  const setLines = (lines: DraftLine[]) => setDraft((old) => ({ ...old, lines }));
  const updateLine = (index: number, patch: Partial<DraftLine>) =>
    setDraft((old) => ({
      ...old,
      lines: old.lines.map((line, at) => (at === index ? { ...line, ...patch } : line)),
    }));
  const show = (index: number, field: string) => {
    setPage(Math.floor(index / GRID_PAGE));
    setFocus(field);
  };
  return { draft, setDraft, setLines, updateLine, page, setPage, show };
}

function AddProduct({ t, onAdd }: { t: InventoryText; onAdd: (product: string) => void }) {
  const [code, setCode] = useState("");
  return (
    <form
      className="field"
      onSubmit={(event) => {
        event.preventDefault();
        if (code) onAdd(code);
        setCode("");
      }}
    >
      <label htmlFor="count-add">{t("inv.product")}</label>
      <input
        id="count-add"
        value={code}
        onChange={(event) => setCode(event.target.value.trim().toUpperCase())}
      />
      <button type="submit" className="btn btn-secondary">
        {t("inv.count.add")}
      </button>
    </form>
  );
}

/** Submit with the first bad line focused, or discard; the book reads come from `useBookReads`. */
function useEntryActions(
  company: string,
  t: InventoryText,
  state: ReturnType<typeof useDraftState>,
  onDone: (count: string | null) => void,
) {
  const { draft } = state;
  const [problem, setProblem] = useState<Problem>(null);
  const write = useCountWrite(company);
  const fail = (error: unknown) => setProblem({ error });
  const book = useBookReads(company, t, state, setProblem);
  const submit = () => {
    if (!draft.lines.length) return setProblem({ text: t("inv.count.noLines") });
    const bad = draft.lines.findIndex((line, index) => lineIssue(line, index));
    if (bad >= 0) {
      if ((draft.lines[bad] as DraftLine).book === null) book.refresh();
      setProblem({ text: t("inv.count.fix", { line: bad + 1 }) });
      return state.show(bad, lineIssue(draft.lines[bad] as DraftLine, bad) as string);
    }
    setProblem(null);
    write.mutate(
      { kind: "submit", body: toSubmit(company, draft) },
      {
        onSuccess: (count) => {
          clearDraft(company);
          onDone(count.countId);
        },
        onError: fail,
      },
    );
  };
  const discard = () => {
    clearDraft(company);
    onDone(null);
  };
  return { problem, pending: write.isPending, ...book, submit, discard };
}

type HeaderProps = {
  t: InventoryText;
  draft: Draft;
  onChange: (patch: Partial<Draft>) => void;
  onLoad: () => void;
  onAdd: (product: string) => void;
};

function EntryHeader({ t, draft, onChange, onLoad, onAdd }: HeaderProps) {
  return (
    <div className="filter-bar">
      <div className="field">
        <label htmlFor="count-date">{t("inv.count.countDate")}</label>
        <input
          id="count-date"
          type="date"
          value={draft.countDate}
          onChange={(event) => onChange({ countDate: event.target.value })}
        />
      </div>
      <div className="field">
        <label htmlFor="count-note">{t("inv.count.note")}</label>
        <input
          id="count-note"
          maxLength={200}
          value={draft.note}
          onChange={(event) => onChange({ note: event.target.value })}
        />
      </div>
      <button type="button" className="btn btn-secondary" onClick={onLoad}>
        {t("inv.count.loadOnHand")}
      </button>
      <AddProduct t={t} onAdd={onAdd} />
    </div>
  );
}

/** §16.12 entry: count date, note, the lines from stock on hand or one by one, then submit. */
export function CountEntry({ company, language, t, initial, rebookOnOpen, onDone }: EntryProps) {
  const state = useDraftState(company.code, initial);
  const { draft, setDraft, setLines } = state;
  const actions = useEntryActions(company.code, t, state, onDone);
  const opening = useRef(rebookOnOpen);
  useEffect(() => {
    if (opening.current) actions.refresh();
    opening.current = false;
  });
  const { problem } = actions;
  return (
    <section aria-labelledby="count-entry-title">
      <h3 id="count-entry-title">{t("inv.count.new")}</h3>
      <EntryHeader
        t={t}
        draft={draft}
        onChange={({ countDate, ...patch }) => {
          if (countDate !== undefined) actions.changeDate(countDate);
          else setDraft((old) => ({ ...old, ...patch }));
        }}
        onLoad={() => void actions.loadOnHand()}
        onAdd={actions.add}
      />
      {problem &&
        ("text" in problem ? (
          <MessageBar tone="danger" role="alert">
            <p>{problem.text}</p>
          </MessageBar>
        ) : (
          <CountRejection t={t} company={company.code} error={problem.error} />
        ))}
      <CountGrid
        language={language}
        t={t}
        lines={draft.lines}
        page={state.page}
        onPage={state.setPage}
        onChange={state.updateLine}
        onRemove={(index) => setLines(draft.lines.filter((_, at) => at !== index))}
      />
      <div className="actions">
        <button
          type="button"
          className="btn btn-primary"
          disabled={actions.pending || actions.reading}
          onClick={actions.submit}
        >
          {t("inv.count.submit")}
        </button>
        <button type="button" className="btn btn-secondary" onClick={() => onDone(null)}>
          {t("inv.count.back")}
        </button>
        <button type="button" className="btn btn-secondary" onClick={actions.discard}>
          {t("inv.count.discard")}
        </button>
      </div>
    </section>
  );
}
