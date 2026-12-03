import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { journalId, mockApi, reply, report, selected, t } from "./support/trade-reports-api.ts";
beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  window.history.replaceState(null, "", "/#/trade-reports?company=DEFAULT&month=2026-01");
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.sessionStorage.clear();
  window.history.replaceState(null, "", "/");
});
describe("trade historical reports", () => {
  it("drills an open item into its saved document and original voucher without AI sharing", async () => {
    const { reads } = mockApi();
    render(<App />);
    fireEvent.click(await screen.findByRole("button", { name: "INV-HISTORY" }));
    const detail = await screen.findByRole("region", { name: t("trpt.detail") });
    expect(within(detail).getByRole("table", { name: t("trpt.document") }).textContent).toContain(
      "SERVICE",
    );
    expect(detail.textContent).toContain("81.97");
    expect(detail.textContent).toContain("40.98");
    fireEvent.click(within(detail).getByRole("link", { name: t("journal.title") }));
    await screen.findByText("Original fictional voucher");
    expect(window.location.hash).toContain(`id=${journalId}`);
    expect(reads.some((url) => url.startsWith("/api/v1/ai"))).toBe(false);
  });
  it("preserves filter input and preferences, and exposes other-source differences on the explicit company-wide reconciliation scope", async () => {
    const { reads } = mockApi();
    render(<App />);
    await screen.findByRole("button", { name: "INV-HISTORY" });
    fireEvent.change(screen.getByLabelText(t("trpt.party")), { target: { value: "V2" } });
    expect((screen.getByLabelText(t("master.company")) as HTMLSelectElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText(t("shell.language")), { target: { value: "en" } });
    fireEvent.change(screen.getByLabelText("Theme"), { target: { value: "green" } });
    expect((screen.getByLabelText("Party filter") as HTMLInputElement).value).toBe("V2");
    const before = reads.length;
    fireEvent.click(screen.getByLabelText("Show teaching explanations"));
    expect(reads).toHaveLength(before);
    fireEvent.click(screen.getByRole("button", { name: "Apply filters" }));
    await waitFor(() => expect(reads.some((url) => url.includes("party=V2"))).toBe(true));
    fireEvent.click(screen.getByRole("button", { name: "GL reconciliation" }));
    const table = await screen.findByRole("table", { name: "GL reconciliation" });
    expect(table.textContent).toContain("-7.00");
    expect(within(table).getByRole("columnheader", { name: "Opening" })).toBeTruthy();
    expect(table.textContent).toContain("-11.97");
    expect(screen.getByText(/AP\/AR and inventory control accounts/u)).toBeTruthy();
    expect(reads.find((url) => url.includes("/reconciliation"))).not.toContain("party=");
  });
  it("does not paint an abandoned month's delayed response over the current month", async () => {
    const api = mockApi(true);
    render(<App />);
    await screen.findByRole("button", { name: "INV-HISTORY" });
    fireEvent.change(screen.getByLabelText(t("trpt.month")), { target: { value: "2026-02" } });
    fireEvent.click(screen.getByRole("button", { name: t("trpt.apply") }));
    await waitFor(() => expect(api.reads.some((url) => url.includes("month=2026-02"))).toBe(true));
    fireEvent.change(screen.getByLabelText(t("trpt.month")), { target: { value: "2026-01" } });
    fireEvent.click(screen.getByRole("button", { name: t("trpt.apply") }));
    await screen.findByRole("button", { name: "INV-HISTORY" });
    await act(async () =>
      api.release(
        reply({
          ...report,
          asOf: "2026-02-28",
          items: [{ ...selected, externalNo: "LATE-FEBRUARY" }],
        }),
      ),
    );
    expect(screen.queryByText("LATE-FEBRUARY")).toBeNull();
    expect(screen.getByRole("button", { name: "INV-HISTORY" })).toBeTruthy();
  });
  it("marks the current view as pressed and renders the teaching tip only when teaching is on", async () => {
    mockApi();
    render(<App />);
    await screen.findByRole("button", { name: "INV-HISTORY" });
    const views = within(screen.getByRole("navigation", { name: t("trpt.title") }));
    const pressed = () =>
      (["openItems", "ageing", "reconciliation"] as const).map((key) =>
        views.getByRole("button", { name: t(`trpt.${key}`) }).getAttribute("aria-pressed"),
      );
    expect(pressed()).toEqual(["true", "false", "false"]);
    expect(screen.queryByRole("complementary", { name: "教学说明" })).toBeNull();
    expect(screen.getByText(t("trpt.boundary"))).toBeTruthy();
    fireEvent.click(views.getByRole("button", { name: t("trpt.reconciliation") }));
    await screen.findByRole("table", { name: t("trpt.reconciliation") });
    expect(pressed()).toEqual(["false", "false", "true"]);
    expect(screen.getByText(t("trpt.reconcileNote"))).toBeTruthy();
    fireEvent.click(screen.getByLabelText(t("shell.showTeachingExplanations")));
    expect(screen.getByRole("complementary", { name: "教学说明" }).textContent).toContain(
      t("trpt.teaching"),
    );
  });
  it("asks before leaving unapplied filter input instead of blocking navigation", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    mockApi();
    render(<App />);
    await screen.findByRole("button", { name: "INV-HISTORY" });
    const address = window.location.hash;
    fireEvent.change(screen.getByLabelText(t("trpt.party")), { target: { value: "V2" } });
    fireEvent.click(screen.getByRole("link", { name: t("journal.title") }));
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(confirm).toHaveBeenCalledWith(t("trade.leaveConfirm"));
    expect(window.location.hash).toBe(address);
    expect((screen.getByLabelText(t("trpt.party")) as HTMLInputElement).value).toBe("V2");
    confirm.mockReturnValue(true);
    fireEvent.click(screen.getByRole("link", { name: t("journal.title") }));
    await waitFor(() => expect(window.location.hash).toBe("#/journals?company=DEFAULT"));
    expect(confirm).toHaveBeenCalledTimes(2);
  });
});
