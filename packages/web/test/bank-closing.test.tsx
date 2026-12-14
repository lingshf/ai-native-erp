// FG26-C §7, §10, §11: [Complete reconciliation] and [Reopen], the sentences the figures warrant,
// the invalidated-match status, the settled group, teaching mode and ✦ (rules 29, 30, AC12).
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { BankText } from "../src/bank-statement/bank-labels.ts";
import { json } from "./support/ai-origin.ts";
import {
  button,
  figures,
  matched,
  openDetail,
  outstandingLine,
  statementPath,
} from "./support/bank-matching.tsx";
import { detail, refused, stubModalDialogs } from "./support/bank-statements.tsx";

stubModalDialogs();

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
});

const snapshot = { bEnd: "1100.00", tOut: "0.00", tAhead: "0.00" };
const interpret = (t: BankText) => `✦ ${t("bankStatement.interpret")}`;
const completedWith = (invalidatedLines: number[]) => ({
  ...detail("completed", [matched(1)]),
  invalidatedLines,
});

describe("completing and reopening (§7, §11)", () => {
  it("names the lines a completion refusal lists, then completes", async () => {
    const { t, sent } = openDetail({
      detail: [json(detail("open", [matched(1)])), json(detail("completed", [matched(1)]))],
      reconciliation: [json(figures("0.00"))],
      command: [
        refused(409, "CONFLICT", { reason: "unmatched_lines", lines: "1,4", reverseRequired: "4" }),
        json(snapshot),
      ],
    });
    expect(await screen.findByText(t("bankStatement.reconcile.completable"))).toBeTruthy();
    fireEvent.click(button(t("bankStatement.complete")));
    expect(
      await screen.findByText(
        `${t("bankStatement.error.unmatched_lines", { lines: "1,4" })} ${t("bankStatement.error.reverseRequiredLines", { lines: "4" })}`,
      ),
    ).toBeTruthy();
    fireEvent.click(button(t("bankStatement.complete")));
    expect(await screen.findByRole("button", { name: t("bankStatement.reopen") })).toBeTruthy();
    expect(screen.queryByRole("button", { name: t("bankStatement.complete") })).toBeNull();
    expect(sent(`${statementPath}/complete`)).toEqual([{}, {}]);
  });

  it("reopens only with a reason, and shows the service's refusal", async () => {
    const { t, sent } = openDetail({
      detail: [json(detail("completed", [matched(1)])), json(detail("open", [matched(1)]))],
      reconciliation: [json(figures("0.00"))],
      command: [
        refused(409, "CONFLICT", { reason: "reopen_not_latest" }),
        json({ reopened: true }),
      ],
    });
    fireEvent.click(await screen.findByRole("button", { name: t("bankStatement.reopen") }));
    const reason = screen.getByLabelText(t("bankStatement.reopenReason")) as HTMLTextAreaElement;
    const confirm = () => button(t("bankStatement.reopenConfirm"));
    expect(reason.maxLength).toBe(200);
    expect(confirm().disabled).toBe(true);
    fireEvent.change(reason, { target: { value: "   " } });
    expect(confirm().disabled).toBe(true);
    fireEvent.change(reason, { target: { value: "  Bank fee booked late " } });
    fireEvent.click(confirm());
    expect(await screen.findByText(t("bankStatement.error.reopen_not_latest"))).toBeTruthy();
    fireEvent.click(confirm());
    expect(await screen.findByRole("button", { name: t("bankStatement.complete") })).toBeTruthy();
    expect(sent(`${statementPath}/reopen`)).toEqual([
      { reason: "Bank fee booked late" },
      { reason: "Bank fee booked late" },
    ]);
  });
});

describe("what the figures say (§7, rule 30)", () => {
  it("does not call a statement completable while a difference remains", async () => {
    const { t } = openDetail({
      detail: [json(detail())],
      reconciliation: [json(figures("1.00"))],
    });
    expect(
      await screen.findByText(t("bankStatement.reconcile.differs", { amount: "1.00" })),
    ).toBeTruthy();
    expect(screen.queryByText(t("bankStatement.reconcile.completable"))).toBeNull();
    expect(screen.getByText(t("bankStatement.reconcile.noneToBook"))).toBeTruthy();
  });

  it("keeps a completed statement completed when the ledger moves, with no invalid matches", async () => {
    const { t } = openDetail({
      detail: [json(completedWith([]))],
      reconciliation: [json(figures("-5.00"))],
    });
    expect(
      await screen.findByText(t("bankStatement.reconcile.ledgerChanged", { amount: "−5.00" })),
    ).toBeTruthy();
    expect(screen.getByText(t("bankStatement.status.completed"))).toBeTruthy();
    expect(screen.queryByText(t("bankStatement.status.completedInvalid"))).toBeNull();
    expect(
      screen.queryByText(t("bankStatement.reconcile.differs", { amount: "−5.00" })),
    ).toBeNull();
  });

  it("marks a completed statement whose matches became invalid, even at a zero difference", async () => {
    const { t } = openDetail({
      detail: [json(completedWith([1, 3]))],
      reconciliation: [json(figures("0.00"))],
    });
    expect(await screen.findByText(t("bankStatement.status.completedInvalid"))).toBeTruthy();
    expect(
      screen.getByText(t("bankStatement.reconcile.invalidated", { count: 2, lines: "1, 3" })),
    ).toBeTruthy();
    expect(await screen.findByText(t("bankStatement.reconcile.balanced"))).toBeTruthy();
  });

  it("lists reversed or corrected items apart from those awaiting the bank", async () => {
    const { t } = openDetail({
      detail: [json(detail())],
      reconciliation: [
        json(
          figures("0.00", { outstanding: [outstandingLine("B5"), outstandingLine("B7", true)] }),
        ),
      ],
    });
    const awaiting = await screen.findByRole("table", {
      name: t("bankStatement.reconcile.outstanding"),
    });
    const settled = screen.getByRole("table", { name: t("bankStatement.reconcile.settled") });
    expect(within(awaiting).getByText("B5")).toBeTruthy();
    expect(within(awaiting).queryByText("B7")).toBeNull();
    expect(within(settled).getByText("B7")).toBeTruthy();
  });
});

describe("teaching mode and ✦ (§10, §11, AC12)", () => {
  it("explains the identity only in teaching mode", async () => {
    const replies = () => ({
      detail: [json(detail())],
      reconciliation: [json(figures("0.00"))],
    });
    const { t } = openDetail(replies(), true);
    expect(await screen.findByText(t("bankStatement.reconcile.identity"))).toBeTruthy();
    cleanup();
    openDetail(replies());
    expect(await screen.findByText(t("bankStatement.reconcile.completable"))).toBeTruthy();
    expect(screen.queryByText(t("bankStatement.reconcile.identity"))).toBeNull();
  });

  it("offers ✦ on an open or completed statement, never on a voided one", async () => {
    const { t } = openDetail({
      detail: [json(detail())],
      reconciliation: [json(figures("0.00"))],
    });
    expect(await screen.findByRole("button", { name: interpret(t) })).toBeTruthy();
    cleanup();
    openDetail({ detail: [json(detail("voided"))] });
    expect(await screen.findByText(t("bankStatement.status.voided"))).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole("button", { name: interpret(t) })).toBeNull());
    expect(screen.queryByRole("button", { name: t("bankStatement.complete") })).toBeNull();
    expect(screen.queryByRole("button", { name: t("bankStatement.reopen") })).toBeNull();
  });
});
