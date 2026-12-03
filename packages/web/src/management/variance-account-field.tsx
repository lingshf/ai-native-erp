import {
  type FocusEvent,
  type KeyboardEvent,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import type { AccountDto } from "@erp/core/contracts/master-data";
import type { VarianceText } from "./variance-labels.ts";

/** At most this many accounts are shown under a field; typing narrows them. */
export const shownAccounts = 20;

/** The accounts read so far and what a field may ask for next (PG-05: read only on demand). */
export type AccountOptions = {
  readonly accounts: readonly AccountDto[];
  /** Reads the first page; called when any account field is first focused. */
  readonly open: () => void;
  /** Whether the cursor has a later page; while one is read `searching` is true. */
  readonly hasMore: boolean;
  /** Reads the next page, only on the user's "Load more"; ignored while a page is in flight. */
  readonly more: () => void;
  readonly searching: boolean;
};

/** The first `shownAccounts` accounts whose code starts with, or name contains, the text. */
export function matchingAccounts(accounts: readonly AccountDto[], text: string): AccountDto[] {
  const needle = text.trim().toLowerCase();
  const found: AccountDto[] = [];
  for (const account of accounts) {
    if (found.length === shownAccounts) break;
    if (!needle || account.code.startsWith(needle) || account.name.toLowerCase().includes(needle))
      found.push(account);
  }
  return found;
}

/**
 * The combobox state of one field. Typing only filters the accounts already read; a later page is
 * read only when the user asks for it, so requests stay bounded (PG-05).
 */
function useAccountSearch(value: string, choose: (code: string) => void, options: AccountOptions) {
  const [text, setText] = useState(value);
  const [expanded, setExpanded] = useState(false);
  const [active, setActive] = useState(0);
  const found = matchingAccounts(options.accounts, text);
  const current = expanded ? found[active] : undefined;
  const pick = (account: AccountDto) => {
    setText(account.code);
    choose(account.code);
    setExpanded(false);
  };
  const type = (next: string) => {
    setText(next);
    setExpanded(true);
    setActive(0);
    choose(options.accounts.find((account) => account.code === next.trim())?.code ?? "");
  };
  const keys = (event: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) {
      event.preventDefault();
      setExpanded(true);
      setActive((at) => Math.min(Math.max(at + step, 0), Math.max(found.length - 1, 0)));
    } else if (event.key === "Enter" && current) {
      event.preventDefault();
      pick(current);
    } else if (event.key === "Escape") setExpanded(false);
  };
  return { text, expanded, setExpanded, found, current, pick, type, keys };
}

/**
 * "Load more" stays mounted and only turns busy while its page is read, so keyboard focus is
 * kept (PG-04). When the last page arrives it hands focus back to the field before it goes.
 */
function LoadMore({
  options,
  input,
  leave,
  t,
}: {
  options: AccountOptions;
  input: RefObject<HTMLInputElement | null>;
  leave: (event: FocusEvent) => void;
  t: VarianceText;
}) {
  const button = useRef<HTMLButtonElement>(null);
  const [shown, setShown] = useState(options.hasMore);
  useEffect(() => {
    if (options.hasMore) return setShown(true);
    if (button.current && button.current === document.activeElement) input.current?.focus();
    setShown(false);
  }, [options.hasMore, input]);
  if (!shown) return null;
  return (
    <button
      ref={button}
      type="button"
      className="btn btn-secondary btn-sm"
      aria-disabled={options.searching || undefined}
      aria-busy={options.searching || undefined}
      onMouseDown={(event) => event.preventDefault()}
      onBlur={leave}
      onClick={options.more}
    >
      {t("variance.loadMore")}
    </button>
  );
}

const optionId = (id: string, account: AccountDto) => `${id}-option-${account.code}`;

function AccountList({
  id,
  label,
  found,
  current,
  pick,
}: {
  id: string;
  label: string;
  found: readonly AccountDto[];
  current: AccountDto | undefined;
  pick: (account: AccountDto) => void;
}) {
  return (
    <div id={`${id}-list`} role="listbox" aria-label={label}>
      {found.map((account) => (
        <div
          key={account.code}
          id={optionId(id, account)}
          role="option"
          tabIndex={-1}
          aria-selected={account === current}
          onMouseDown={(event) => {
            event.preventDefault();
            pick(account);
          }}
        >
          {account.code} · {account.name}
        </div>
      ))}
    </div>
  );
}

/**
 * FAMA-07 (D863, PG-05): one account of the entry as a searchable combobox showing at most
 * `shownAccounts` options. A typed code counts only when it is one of the offered accounts.
 */
export function AccountField({
  id,
  label,
  value,
  choose,
  options,
  issue,
  t,
}: {
  id: string;
  label: string;
  value: string;
  choose: (code: string) => void;
  options: AccountOptions;
  issue: string | undefined;
  t: VarianceText;
}) {
  const input = useRef<HTMLInputElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const search = useAccountSearch(value, choose, options);
  useEffect(() => input.current?.setCustomValidity(value ? "" : t("variance.choose")), [value, t]);
  const { expanded, found, current } = search;
  const leave = (event: FocusEvent) => {
    if (!field.current?.contains(event.relatedTarget as Node | null)) search.setExpanded(false);
  };
  return (
    <div ref={field} className="ui-field variance-account">
      <label htmlFor={id}>{label}</label>
      <input
        ref={input}
        id={id}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={expanded}
        aria-controls={`${id}-list`}
        aria-activedescendant={current && optionId(id, current)}
        aria-invalid={issue ? true : undefined}
        aria-describedby={issue ? `${id}-issue` : undefined}
        autoComplete="off"
        required
        placeholder={t("variance.search")}
        value={search.text}
        onFocus={() => {
          options.open();
          search.setExpanded(true);
        }}
        onBlur={leave}
        onChange={(event) => search.type(event.target.value)}
        onKeyDown={search.keys}
      />
      {expanded && (
        <div className="variance-options">
          <AccountList id={id} label={label} found={found} current={current} pick={search.pick} />
          {(options.searching || found.length === 0) && (
            <span role="status" className="variance-hint">
              {t(options.searching ? "variance.searching" : "variance.noMatch")}
            </span>
          )}
          <LoadMore options={options} input={input} leave={leave} t={t} />
        </div>
      )}
      {issue && (
        <span className="variance-issue" id={`${id}-issue`} role="alert">
          {issue}
        </span>
      )}
    </div>
  );
}
