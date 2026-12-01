import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { label, type LabelKey } from "../src/ui/index.ts";

const company = {
  code: "DEFAULT",
  name: "Company",
  currency: "CNY",
  scale: 2,
  year: 2026,
  closeMode: "annual",
  revision: 1,
};
const response = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const account = (code: string, fields: object) => ({
  code,
  name: `Account ${code}`,
  category: "ASSET",
  reportGroup: "inventory",
  normalSide: "DEBIT",
  purpose: "control",
  controlModule: "INVENTORY",
  contraOf: null,
  manualAllowed: false,
  active: true,
  revision: 1,
  builtin: false,
  ...fields,
});
const chart = () => [
  account("1310", {}),
  account("1320", { active: false }),
  account("1200", { controlModule: "AR", reportGroup: "receivables" }),
  account("5100", {
    category: "EXPENSE",
    reportGroup: "costOfSales",
    purpose: "general",
    controlModule: null,
  }),
  account("4000", {
    category: "REVENUE",
    reportGroup: "sales",
    purpose: "general",
    controlModule: null,
    normalSide: "CREDIT",
  }),
];
const failure = {
  code: "INTERNAL",
  messageKey: "api.error.internal",
  params: {},
  fieldErrors: [],
  requestId: "4bf203b5-e54f-434c-9100-969da1cd7e73",
  retryable: true,
};
const pickerOptions = (field: LabelKey) =>
  [...screen.getByLabelText<HTMLSelectElement>(label("zh", field)).options].map((option) => [
    option.value,
    option.textContent,
  ]);
async function openStockEditor() {
  fireEvent.change(await screen.findByLabelText(label("zh", "trade.kind")), {
    target: { value: "tradeProduct" },
  });
  fireEvent.click(await screen.findByRole("button", { name: label("zh", "trade.new") }));
  fireEvent.change(screen.getByLabelText(label("zh", "trade.type")), {
    target: { value: "stock" },
  });
}
beforeEach(() => window.history.replaceState(null, "", "/#/trade"));
afterEach(() => window.history.replaceState(null, "", "/"));
describe("INV-01b stock products on the trade master page", () => {
  it("INV-01b offers stock items with role-filtered account pickers and locks saved product types", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const accounts = chart();
    const writes: { kind: string; data: Record<string, unknown> }[] = [];
    let rows: unknown[] = [
      {
        kind: "tradeProduct",
        code: "EXP",
        active: true,
        revision: 1,
        data: {
          name: "Expense",
          from: "2026-01-01",
          to: "2026-12-31",
          type: "expense",
          expenseAccount: "5000",
          revenueAccount: null,
          inventoryAccount: null,
          cogsAccount: null,
          allowedTaxCodes: [],
          defaultDimensions: {},
        },
      },
    ];
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockImplementation(async (path, options) => {
        const url = new URL(String(path), "http://localhost");
        if (url.pathname === "/api/v1/companies")
          return response({ items: [company], nextCursor: null });
        if (url.pathname === "/api/v1/accounts")
          return response({ items: accounts, nextCursor: null });
        if (options?.method) {
          const { expectedRevision, company: _, ...command } = JSON.parse(String(options.body));
          writes.push(command);
          const saved = { ...command, revision: expectedRevision + 1 };
          rows = [...rows, saved];
          return response(saved, 201);
        }
        return response({ items: rows, nextCursor: null });
      }),
    );
    render(<App />);
    fireEvent.change(await screen.findByLabelText(label("zh", "trade.kind")), {
      target: { value: "tradeProduct" },
    });
    fireEvent.click(await screen.findByRole("button", { name: label("zh", "trade.new") }));
    const optionValues = (field: LabelKey, language: "zh" | "en" = "zh") =>
      [...screen.getByLabelText<HTMLSelectElement>(label(language, field)).options].map(
        (option) => option.value,
      );
    expect(optionValues("trade.type")).toEqual(["expense", "service", "stock"]);
    fireEvent.change(screen.getByLabelText(label("zh", "trade.type")), {
      target: { value: "stock" },
    });
    expect(screen.queryByLabelText(label("zh", "trade.expenseAccount"))).toBeNull();
    await waitFor(() => expect(optionValues("trade.inventoryAccount")).toEqual(["", "1310"]));
    expect(optionValues("trade.cogsAccount")).toEqual(["", "5100"]);
    expect(optionValues("trade.shrinkageAccount")).toEqual(["", "5100"]);
    expect(optionValues("trade.overageAccount")).toEqual(["", "5100", "4000"]);
    const inventory = screen.getByLabelText<HTMLSelectElement>(
      label("zh", "trade.inventoryAccount"),
    );
    inventory.focus();
    expect(document.activeElement).toBe(inventory);
    for (const [field, value] of [
      ["trade.code", "STOCK"],
      ["trade.name", "Widget"],
      ["trade.revenueAccount", "4000"],
      ["trade.inventoryAccount", "1310"],
      ["trade.cogsAccount", "5100"],
      ["trade.shrinkageAccount", "5100"],
      ["trade.overageAccount", "4000"],
    ] as const)
      fireEvent.change(screen.getByLabelText(label("zh", field)), { target: { value } });
    fireEvent.click(screen.getByRole("button", { name: label("zh", "dim.save") }));
    await waitFor(() => expect(writes).toHaveLength(1));
    expect(writes[0].data).toMatchObject({
      type: "stock",
      expenseAccount: null,
      revenueAccount: "4000",
      inventoryAccount: "1310",
      cogsAccount: "5100",
      shrinkageAccount: "5100",
      overageAccount: "4000",
    });
    fireEvent.change(screen.getByLabelText(label("zh", "shell.language")), {
      target: { value: "en" },
    });
    fireEvent.click(
      await screen.findByRole("button", { name: `${label("en", "trade.edit")} STOCK` }),
    );
    expect(optionValues("trade.type", "en")).toEqual(["stock"]);
    expect(screen.getByLabelText(label("en", "trade.cogsAccount"))).toBeTruthy();
    expect(screen.getByLabelText(label("en", "trade.overageAccount"))).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: label("en", "master.cancel") }));
    fireEvent.click(
      await screen.findByRole("button", { name: `${label("en", "trade.edit")} EXP` }),
    );
    expect(optionValues("trade.type", "en")).toEqual(["expense", "service"]);
    expect(screen.queryByLabelText(label("en", "trade.inventoryAccount"))).toBeNull();
    expect(screen.queryByLabelText(label("en", "trade.shrinkageAccount"))).toBeNull();
    expect(screen.queryByLabelText(label("en", "trade.overageAccount"))).toBeNull();
  });
  it("INV-16 holds back a stock product without stocktake accounts and marks a rejected one", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const writes: unknown[] = [];
    const rejected = { path: "data.overageAccount", messageKey: "api.error.trade.account" };
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockImplementation(async (path, options) => {
        const url = new URL(String(path), "http://localhost");
        if (url.pathname === "/api/v1/companies")
          return response({ items: [company], nextCursor: null });
        if (url.pathname === "/api/v1/accounts")
          return response({ items: chart(), nextCursor: null });
        if (options?.method) {
          writes.push(JSON.parse(String(options.body)));
          return response(
            {
              ...failure,
              code: "INVALID_REQUEST",
              messageKey: "api.error.invalidRequest",
              fieldErrors: [rejected],
              retryable: false,
            },
            400,
          );
        }
        return response({ items: [], nextCursor: null });
      }),
    );
    render(<App />);
    await openStockEditor();
    await waitFor(() => expect(pickerOptions("trade.overageAccount")).toHaveLength(3));
    for (const [field, value] of [
      ["trade.code", "STOCK"],
      ["trade.name", "Widget"],
      ["trade.revenueAccount", "4000"],
      ["trade.inventoryAccount", "1310"],
      ["trade.cogsAccount", "5100"],
      ["trade.shrinkageAccount", "5100"],
    ] as const)
      fireEvent.change(screen.getByLabelText(label("zh", field)), { target: { value } });
    const overage = screen.getByLabelText<HTMLSelectElement>(label("zh", "trade.overageAccount"));
    expect(overage.validity.valueMissing).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: label("zh", "dim.save") }));
    expect(writes).toHaveLength(0);
    fireEvent.change(overage, { target: { value: "5100" } });
    fireEvent.click(screen.getByRole("button", { name: label("zh", "dim.save") }));
    await waitFor(() => expect(overage.getAttribute("aria-invalid")).toBe("true"));
    expect(writes).toHaveLength(1);
    expect(
      screen.getByLabelText(label("zh", "trade.shrinkageAccount")).getAttribute("aria-invalid"),
    ).toBeNull();
  });
  it("INV-01b refreshes the account pickers after the accounts page saves a change", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const accounts = chart();
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockImplementation(async (path, options) => {
        const url = new URL(String(path), "http://localhost");
        if (url.pathname === "/api/v1/companies")
          return response({ items: [company], nextCursor: null });
        if (url.pathname.startsWith("/api/v1/accounts") && options?.method) {
          const { company: _, ...command } = JSON.parse(String(options.body));
          const saved = { ...command, builtin: false, revision: command.revision + 1 };
          accounts.splice(
            accounts.findIndex((item) => item.code === saved.code),
            1,
            saved,
          );
          return response(saved);
        }
        if (url.pathname === "/api/v1/accounts")
          return response({ items: accounts, nextCursor: null });
        return response({ items: [], nextCursor: null });
      }),
    );
    render(<App />);
    await openStockEditor();
    await waitFor(() =>
      expect(pickerOptions("trade.inventoryAccount")).toEqual([
        ["", label("zh", "trade.chooseAccount")],
        ["1310", "1310 · Account 1310"],
      ]),
    );
    fireEvent.click(screen.getByRole("button", { name: label("zh", "master.cancel") }));
    fireEvent.click(screen.getByRole("link", { name: label("zh", "master.title") }));
    fireEvent.click(await screen.findByRole("button", { name: "编辑 1310" }));
    fireEvent.click(screen.getByLabelText(label("zh", "master.active")));
    fireEvent.click(screen.getByRole("button", { name: label("zh", "master.save") }));
    await waitFor(() => expect(screen.queryByLabelText(label("zh", "master.name"))).toBeNull());
    fireEvent.click(screen.getByRole("link", { name: label("zh", "trade.title") }));
    await openStockEditor();
    await waitFor(() =>
      expect(pickerOptions("trade.inventoryAccount")).toEqual([
        ["", label("zh", "trade.noEligibleAccount")],
      ]),
    );
  });
  it("INV-01b reports a failed account read with a retry instead of an empty picker", async () => {
    let failures = 1;
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockImplementation(async (path) => {
        const url = new URL(String(path), "http://localhost");
        if (url.pathname === "/api/v1/companies")
          return response({ items: [company], nextCursor: null });
        if (url.pathname === "/api/v1/accounts")
          return failures-- > 0
            ? response(failure, 500)
            : response({ items: chart(), nextCursor: null });
        return response({ items: [], nextCursor: null });
      }),
    );
    render(<App />);
    await openStockEditor();
    const alerts = await screen.findAllByText(label("zh", "trade.accountsUnavailable"));
    expect(alerts).toHaveLength(4);
    const inventory = screen.getByLabelText(label("zh", "trade.inventoryAccount"));
    expect(inventory.getAttribute("aria-describedby")).toContain(
      "trade-inventoryAccount-accounts-error",
    );
    fireEvent.click(screen.getAllByRole("button", { name: label("zh", "master.retry") })[0]);
    await waitFor(() =>
      expect(pickerOptions("trade.inventoryAccount").map(([value]) => value)).toEqual(["", "1310"]),
    );
    expect(screen.queryByText(label("zh", "trade.accountsUnavailable"))).toBeNull();
  });
});
