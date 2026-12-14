// FG26-A (D1177, D1178) §11: the `/bank-statements` page — choosing or registering an account,
// importing with preview before confirm, the detail's entry states and voiding (rule 29).
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { bankStatementConfirmSchema } from "@erp/core/contracts/bank-statement";
import { afterEach, describe, expect, it } from "vitest";
import { json } from "./support/ai-origin.ts";
import {
  account,
  accountId,
  base,
  detail,
  fingerprint,
  line,
  openPage,
  pathOf,
  refused,
  statementId,
  summary,
} from "./support/bank-statements.tsx";

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
});

const statements = { items: [summary()], nextCursor: null };
const button = (name: string) => screen.getByRole("button", { name }) as HTMLButtonElement;
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe("bank accounts (§2)", () => {
  it("chooses the only account and lists its statements", async () => {
    const { t } = openPage(
      "",
      (url) => {
        if (pathOf(url) === `${base}/bank-accounts`) return json({ items: [account] });
        if (pathOf(url) === `${base}/bank-statements`) return json(statements);
        return undefined;
      },
      "zh",
    );
    expect(await screen.findByRole("link", { name: "2026-03" })).toBeTruthy();
    expect((screen.getByLabelText(t("bankStatement.account")) as HTMLSelectElement).value).toBe(
      accountId,
    );
    // NAV-01a a2b: the list is the menu parent of the import page and of each statement.
    expect(screen.getByRole("link", { name: "2026-03" }).getAttribute("href")).toMatch(
      new RegExp(`^#/bank-statements/${statementId}\\?`),
    );
    expect(
      screen.getByRole("link", { name: t("bankStatement.import") }).getAttribute("href"),
    ).toMatch(/^#\/bank-statements\/import\?/);
    fireEvent.change(screen.getByLabelText(t("bankStatement.account")), { target: { value: "" } });
    expect(await screen.findByRole("heading", { name: t("bankStatement.register") })).toBeTruthy();
  });

  it("registers an account after a refusal, then chooses it", async () => {
    const accounts: (typeof account)[] = [];
    const registers = [refused(400, "INVALID_REQUEST", { reason: "account_not_cash" })];
    const { t } = openPage("", (url, init) => {
      if (pathOf(url) === `${base}/bank-accounts` && init?.method === "POST") {
        const reply = registers.shift();
        if (reply) return reply;
        accounts.push(account);
        return json(account);
      }
      if (pathOf(url) === `${base}/bank-accounts`) return json({ items: accounts });
      if (pathOf(url) === `${base}/bank-statements`) return json({ items: [], nextCursor: null });
      return undefined;
    });
    await screen.findByLabelText(t("bankStatement.accountCode"));
    type(t("bankStatement.accountCode"), "1001");
    type(t("bankStatement.accountName"), "Main bank");
    fireEvent.click(button(t("bankStatement.registerSubmit")));
    expect(await screen.findByText(t("bankStatement.error.account_not_cash"))).toBeTruthy();
    fireEvent.click(button(t("bankStatement.registerSubmit")));
    expect(await screen.findByText(t("bankStatement.none"))).toBeTruthy();
  });
});

describe("import (§3, §4)", () => {
  const invalid = {
    status: "invalid",
    lineCount: 2,
    lines: [line(1), line(2, "1,00")],
    issues: [
      { code: "amount_format", field: "opening" },
      { code: "line_amount", line: 2 },
    ],
  };
  const ok = {
    status: "ok",
    lineCount: 1,
    deposits: "100.00",
    withdrawals: "0.00",
    lines: [line(1)],
    fingerprint,
  };

  async function openImport(previews: Response[], confirms: Response[] = []) {
    const opened = openPage(`/import?bankAccount=${accountId}`, (url, init) => {
      if (pathOf(url) === `${base}/bank-statements/preview`) return previews.shift();
      if (pathOf(url) === `${base}/bank-statements` && init?.method === "POST")
        return confirms.shift() ?? json({ id: statementId });
      if (pathOf(url) === `${base}/bank-statements/${statementId}`) return json(detail());
      return undefined;
    });
    const { t } = opened;
    await screen.findByLabelText(t("bankStatement.field.number"));
    for (const field of ["number", "startDate", "endDate", "opening", "closing"] as const)
      type(t(`bankStatement.field.${field}`), "x");
    type(t("bankStatement.field.csv"), "csv");
    return opened;
  }

  it("keeps [Confirm import] disabled until the form on screen previews clean", async () => {
    const { t, fetchMock } = await openImport([json(invalid), json(ok), json(ok)]);
    const confirm = () => button(t("bankStatement.confirm"));
    expect(confirm().disabled).toBe(true);
    expect(screen.getByText(t("bankStatement.previewFirst"))).toBeTruthy();
    fireEvent.click(button(t("bankStatement.preview")));
    const opening = await screen.findByLabelText(t("bankStatement.field.opening"));
    await waitFor(() => expect(opening.getAttribute("aria-invalid")).toBe("true"));
    expect(screen.getByText(t("bankStatement.error.amount_format"))).toBeTruthy();
    const message = t("bankStatement.error.line_amount");
    expect(screen.getByText(t("bankStatement.lineIssue", { line: 2, message }))).toBeTruthy();
    expect(confirm().disabled).toBe(true);
    fireEvent.click(button(t("bankStatement.preview")));
    await waitFor(() => expect(confirm().disabled).toBe(false));
    type(t("bankStatement.field.number"), "2026-03");
    expect(confirm().disabled).toBe(true);
    fireEvent.click(button(t("bankStatement.preview")));
    await waitFor(() => expect(confirm().disabled).toBe(false));
    fireEvent.click(confirm());
    expect(
      await screen.findByRole("heading", {
        name: t("bankStatement.detail", { number: "2026-03" }),
      }),
    ).toBeTruthy();
    const [, init] =
      fetchMock.mock.calls.find(
        ([url, call]) =>
          pathOf(String(url)) === `${base}/bank-statements` && call?.method === "POST",
      ) ?? [];
    const sent = JSON.parse(String(init?.body));
    expect(sent).toMatchObject({ number: "2026-03", fingerprint, bankAccount: accountId });
    expect(bankStatementConfirmSchema.safeParse(sent).success).toBe(true);
  });

  it("retries a failed preview, and replays a failed confirm only while the form is unchanged", async () => {
    const failed = () => refused(500, "INTERNAL_ERROR");
    const { t, fetchMock } = await openImport([failed(), json(ok), json(ok)], [failed(), failed()]);
    const bodiesTo = (path: string) =>
      fetchMock.mock.calls
        .filter(([url, call]) => pathOf(String(url)) === path && call?.method === "POST")
        .map(([, call]) => JSON.parse(String(call?.body)));
    const confirms = () => bodiesTo(`${base}/bank-statements`);
    const previews = () => bodiesTo(`${base}/bank-statements/preview`);
    const retry = () => screen.findByRole("button", { name: t("master.retry") });
    fireEvent.click(button(t("bankStatement.preview")));
    fireEvent.click(await retry());
    await waitFor(() => expect(button(t("bankStatement.confirm")).disabled).toBe(false));
    fireEvent.click(button(t("bankStatement.confirm")));
    fireEvent.click(await retry());
    await waitFor(() => expect(confirms()).toHaveLength(2));
    expect(confirms()[1]).toEqual(confirms()[0]);
    type(t("bankStatement.field.number"), "2026-04");
    fireEvent.click(await retry());
    await waitFor(() => expect(previews()).toHaveLength(3));
    expect(previews()[2]).toMatchObject({ number: "2026-04" });
    await waitFor(() => expect(button(t("bankStatement.confirm")).disabled).toBe(false));
    expect(confirms()).toHaveLength(2);
  });
});

describe("statement detail (§11 entry)", () => {
  const openDetail = (id: string, replies: Response[]) =>
    openPage(`/${id}`, (url, init) => {
      if (pathOf(url) === `${base}/bank-statements/${statementId}/void` && init?.method === "POST")
        return replies.shift();
      if (pathOf(url) === `${base}/bank-statements/${statementId}`) return replies.shift();
      if (pathOf(url) === `${base}/bank-statements`) return json(statements);
      return undefined;
    });

  it("refuses a malformed id before any request", async () => {
    const { t, fetchMock } = openDetail("not-an-id", []);
    expect(await screen.findByText(t("bankStatement.invalidId"))).toBeTruthy();
    expect(screen.getByRole("link", { name: t("bankStatement.back") })).toBeTruthy();
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes("/bank-statements"))).toBe(
      false,
    );
  });

  it("says a missing statement does not exist", async () => {
    const { t } = openDetail(statementId, [refused(404, "NOT_FOUND")]);
    expect(await screen.findByText(t("bankStatement.notFound"))).toBeTruthy();
  });

  it("retries a failed load", async () => {
    const { t } = openDetail(statementId, [refused(500, "INTERNAL_ERROR"), json(detail())]);
    fireEvent.click(await screen.findByRole("button", { name: t("master.retry") }));
    expect(await screen.findByRole("table", { name: t("bankStatement.lines") })).toBeTruthy();
  });

  it("voids after the inline question, showing the service's refusal first", async () => {
    const { t } = openDetail(statementId, [
      json(detail()),
      refused(409, "CONFLICT", { reason: "void_blocked" }),
      json(summary("voided")),
      json(detail("voided")),
    ]);
    fireEvent.click(await screen.findByRole("button", { name: t("bankStatement.void") }));
    expect(screen.getByText(t("bankStatement.voidQuestion"))).toBeTruthy();
    fireEvent.click(button(t("bankStatement.voidConfirm")));
    expect(await screen.findByText(t("bankStatement.error.void_blocked"))).toBeTruthy();
    fireEvent.click(button(t("bankStatement.voidConfirm")));
    const facts = await screen.findByText(t("bankStatement.status.voided"));
    expect(
      within(facts.closest("dl") as HTMLElement).queryByText(t("bankStatement.status.open")),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: t("bankStatement.void") })).toBeNull();
  });
});
