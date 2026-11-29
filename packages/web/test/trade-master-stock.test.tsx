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
beforeEach(() => window.history.replaceState(null, "", "/#/trade"));
afterEach(() => window.history.replaceState(null, "", "/"));
describe("INV-01b stock products on the trade master page", () => {
  it("INV-01b offers stock items with role-filtered account pickers and locks saved product types", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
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
    const accounts = [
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
    });
    fireEvent.change(screen.getByLabelText(label("zh", "shell.language")), {
      target: { value: "en" },
    });
    fireEvent.click(
      await screen.findByRole("button", { name: `${label("en", "trade.edit")} STOCK` }),
    );
    expect(optionValues("trade.type", "en")).toEqual(["stock"]);
    expect(screen.getByLabelText(label("en", "trade.cogsAccount"))).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: label("en", "master.cancel") }));
    fireEvent.click(
      await screen.findByRole("button", { name: `${label("en", "trade.edit")} EXP` }),
    );
    expect(optionValues("trade.type", "en")).toEqual(["expense", "service"]);
    expect(screen.queryByLabelText(label("en", "trade.inventoryAccount"))).toBeNull();
  });
});
