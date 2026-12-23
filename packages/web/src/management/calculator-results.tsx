// Backlog 45: the results section the ✦ calculator pages share; new ✦ calculator pages use it
// instead of copying FA-43. The build copies this module into each page's chunk (CHUNK-01).
import type { ReactNode } from "react";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { InterpretTarget, PanelState } from "../ai-interpret/use-interpret.ts";
import { closedPanel } from "../ai-interpret/closed-panel.ts";
import type { Preferences } from "../ui/index.ts";
import { useResetOnCompanyChange } from "../ui/use-reset-on-company-change.ts";
import { thisMonth } from "../ui/this-month.ts";
import { firstFieldReason } from "./calculator-page.ts";
import type { PageText } from "./page-text.ts";

type Scope = InterpretTarget["scope"];
type FieldKey<P extends string, F extends string> =
  | `${P}.${F}`
  | `${P}.fixField`
  | `${P}.missingField`;
type BlockedKey<P extends string, F extends string> =
  | FieldKey<P, F>
  | `${P}.pending`
  | `${P}.outOfScope`;
type ResultsKey<P extends string, F extends string> =
  | BlockedKey<P, F>
  | `${P}.results`
  | `${P}.explain`
  | `${P}.privacy`
  | `${P}.stale`;

type FieldState<F extends string> = {
  codes: ReadonlyMap<F, unknown>;
  issues: ReadonlyMap<F, unknown>;
  result?: unknown;
  rules?: unknown;
};

/**
 * Why ✦ cannot open now, or undefined (FAMA-42's rule): field problems block ✦, and the button
 * closes an open panel (D1273 ②); a pending answer comes first, so a waiting panel stays open.
 * A broken whole-set rule is out of scope; then the first field problem (D1280 ②).
 */
export function calculatorBlockedReason<P extends string, F extends string>(
  state: FieldState<F>,
  pending: boolean,
  t: PageText<NoInfer<BlockedKey<P, F>>>,
  prefix: P,
): string | undefined {
  if (pending) return t(`${prefix}.pending`);
  if (state.result) return undefined;
  if (state.rules) return t(`${prefix}.outOfScope`);
  return firstFieldReason(state, t, prefix);
}

type BusinessKey<I, C> = (company: string, input: I, codes: C) => string;
type FieldCodes<I, C> = (input: I) => C;

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey<I, C>(
  panel: PanelState,
  kind: Scope["kind"],
  businessKey: BusinessKey<I, C>,
  fieldCodes: FieldCodes<I, C>,
) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== kind) return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  const { input } = scope as unknown as { input: I };
  return businessKey(panel.answered.company, input, fieldCodes(input));
}

type CalculatorResultsProps<P extends string, F extends string, I, C> = {
  /** The page's prefix, e.g. "slb": its class names, heading id and text keys. */
  prefix: P;
  company: string;
  preferences: Preferences;
  t: PageText<NoInfer<ResultsKey<P, F>>>;
  /** What ✦ sends: the page's own kind and its form, as written by the page. */
  scope: Scope;
  state: FieldState<F> & { form: I; codes: C & ReadonlyMap<F, unknown> };
  businessKey: BusinessKey<I, C>;
  fieldCodes: FieldCodes<I, C>;
  /** The page's whole-set rules and its result. */
  children: ReactNode;
};

/**
 * The results' section: its title with one ✦ keyed by the company, why ✦ is blocked, the privacy
 * note and the stale note, then the page's rules and result. A valid change keeps the panel and
 * marks its answer stale; an invalid or whole-set change closes it (D1273 ②); another company
 * starts with no panel. The current key keeps the form's codes (D1280 ③).
 */
export function CalculatorResults<P extends string, F extends string, I, C>({
  prefix,
  company,
  preferences,
  t,
  scope,
  state,
  businessKey,
  fieldCodes,
  children,
}: CalculatorResultsProps<P, F, I, C>) {
  const { language, teaching } = preferences;
  const [panel, setPanel] = useResetOnCompanyChange<PanelState>(company, closedPanel);
  const answered = answeredKey(panel, scope.kind, businessKey, fieldCodes);
  const stale =
    answered !== undefined && answered !== businessKey(company, state.form, state.codes);
  const blocked = calculatorBlockedReason(state, panel.pending, t, prefix);
  const heading = `${prefix}-results`;
  const explain = t(`${prefix}.explain`);
  const note = `${prefix}-note`;
  return (
    <section className={heading} aria-labelledby={heading}>
      <div className={`${prefix}-head`}>
        <h3 id={heading}>{t(`${prefix}.results`)}</h3>
        <InterpretButton
          key={company}
          target={{ company, month: thisMonth(), scope }}
          teaching={teaching}
          language={language}
          label={explain}
          ariaLabel={explain}
          onPanel={setPanel}
          blocked={blocked}
        />
      </div>
      {blocked && !panel.pending && <p className={note}>{blocked}</p>}
      <p className={note}>{t(`${prefix}.privacy`)}</p>
      <div role="status" className={`${prefix}-stale`}>
        {stale ? t(`${prefix}.stale`) : ""}
      </div>
      {children}
    </section>
  );
}
