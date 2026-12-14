import type { DeferralPeriodState } from "@erp/core/contracts/deferral-schedule";
import { useRef } from "react";
import { MessageBar } from "../ui/components/message-bar.tsx";
import { type SignedConfirm, reasonOfError, refusalOf } from "./deferral-api.ts";
import type { DeferralText } from "./deferral-labels.ts";

// FG32-A §11: what the list, the form, the detail and the entry layer show the same way.

const stateIcons: Record<DeferralPeriodState, string> = {
  notDue: "◷ ",
  toPost: "○ ",
  posted: "✓ ",
  reversedToPost: "↺ ",
  zero: "– ",
  periodNotOpen: "⊘ ",
};

/** A period's state in text and an icon, never colour alone. */
export function PeriodState({ state, t }: { state: DeferralPeriodState; t: DeferralText }) {
  return (
    <span className={`deferral-state-${state}`}>
      <span aria-hidden="true">{stateIcons[state]}</span>
      {t(`deferral.state.${state}`)}
    </span>
  );
}

/** Any failed read or write the service did not refuse: `loadFailed` with [Retry]. */
export function LoadFailed({ t, retry }: { t: DeferralText; retry: () => void }) {
  return (
    <MessageBar tone="danger" role="alert">
      <p>{t("deferral.loadFailed")}</p>
      <button type="button" className="btn btn-secondary" onClick={retry}>
        {t("master.retry")}
      </button>
    </MessageBar>
  );
}

/** The service's refusal as one sentence, with the period it named. */
export function RefusalBar({
  reason,
  period,
  t,
}: {
  reason: string;
  period?: string | undefined;
  t: DeferralText;
}) {
  const { key, params } = refusalOf(reason, period);
  return (
    <MessageBar tone="danger" role="alert">
      <p>{t(key, params)}</p>
    </MessageBar>
  );
}

/** A refused command's sentence, else `loadFailed` with [Retry]. */
export function ActionError({
  error,
  retry,
  t,
}: {
  error: unknown;
  retry: () => void;
  t: DeferralText;
}) {
  if (!error) return null;
  const refused = reasonOfError(error);
  return refused ? <RefusalBar {...refused} t={t} /> : <LoadFailed t={t} retry={retry} />;
}

/**
 * §9 idempotency: one command key per previewed fingerprint for as long as the form or layer is
 * open, so confirming the same preview again (a retry after a lost response) replays the first
 * write instead of making a second one; a different preview gets a new key.
 */
export function useSignedConfirm(): (fingerprint: string) => SignedConfirm {
  const keys = useRef(new Map<string, string>());
  return (fingerprint) => {
    const commandKey = keys.current.get(fingerprint) ?? crypto.randomUUID();
    keys.current.set(fingerprint, commandKey);
    return { fingerprint, commandKey };
  };
}

/** [Load more] under the list, while the service has a next page. */
export function LoadMore({
  pages,
  t,
}: {
  pages: { hasNextPage: boolean; isFetchingNextPage: boolean; fetchNextPage: () => unknown };
  t: DeferralText;
}) {
  if (!pages.hasNextPage) return null;
  return (
    <button
      type="button"
      className="btn btn-secondary"
      disabled={pages.isFetchingNextPage}
      onClick={() => void pages.fetchNextPage()}
    >
      {t("deferral.loadMore")}
    </button>
  );
}

export const listLink = (company: string) =>
  `/deferral-schedules?${new URLSearchParams({ company })}`;
export const scheduleLink = (company: string, id: string) =>
  `/deferral-schedules/${id}?${new URLSearchParams({ company })}`;
