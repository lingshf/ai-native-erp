// FAMA-26 (D1007) review: when both sides of a comparison round to the same figure, the decision
// lines and the conflict sentence name the tie and compare unrounded, never "20.00 % < 20.00 %".
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { investmentCenterEn as en } from "../src/management/investment-center-labels-en.ts";
import { investmentCenterZh as zh } from "../src/management/investment-center-labels.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { serve } from "./cvp-stub.ts";
import { at, decisions, figures, fill, type Text } from "./investment-center-support.ts";

beforeEach(() => at("?sample=MA-13"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const centre = { sales: "1000", averageAssets: "1000" };
const fill6 = (t: Text, inputs: Record<string, string>) => fill(t, { ...centre, ...inputs });
const put = (template: string, values: Record<string, string>) =>
  template.replace(/\{(\w+)\}/gu, (_, key: string) => values[key] ?? "");
const line = (t: Text, measure: "byRoi" | "byResidualIncome", verdict: string, basis: string) =>
  `${t[`center.${measure}`]}${verdict}${basis}`;

async function shown(t: Text, language: "zh" | "en", inputs: Record<string, string>) {
  serve();
  prefer(language, false, "red");
  render(<App />);
  await figures(t);
  fill6(t, inputs);
  await figures(t);
  return decisions();
}

describe("investment-centre page: rounding ties (FAMA-26)", () => {
  it.each([
    [zh, "zh", "✗ 拒绝", "20.00 %"],
    [en, "en", "✗ reject", "20.00%"],
  ] as const)(
    "rejects twice at the threshold without a false inequality (%#)",
    async (t, language, reject, now) => {
      const lines = await shown(t, language, {
        operatingIncome: "200",
        requiredRate: "20",
        projectInvestment: "1000.01",
        projectIncome: "200",
      });
      expect(lines).toEqual([
        line(t, "byRoi", reject, put(t["center.byRoiBasisTied"], { now })),
        line(
          t,
          "byResidualIncome",
          reject,
          put(t["center.byResidualIncomeBasisTied"], { income: "0.00" }),
        ),
      ]);
      expect(lines.join("")).not.toMatch(/20\.00 ?% < 20\.00|0\.00 < 0/u);
    },
  );

  it("marks a forward conflict whose project and centre returns both show 20.00 %", async () => {
    const lines = await shown(zh, "zh", {
      operatingIncome: "200.04",
      requiredRate: "15",
      projectInvestment: "1000",
      projectIncome: "200",
    });
    const values = { project: "20.00 %", required: "15.00 %", now: "20.00 %" };
    expect(lines).toEqual([
      line(zh, "byRoi", "✗ 拒绝", put(zh["center.byRoiBasisTied"], values)),
      line(
        zh,
        "byResidualIncome",
        "✓ 接受",
        put(zh["center.byResidualIncomeBasis"], { income: "50.00", sign: "≥" }),
      ),
      `⚠ ${zh["center.conflict"]} ${put(zh["center.conflictGain"], values)}${zh["center.conflictTied"]}`,
    ]);
  });

  it("marks a reverse conflict whose project return and the requirement both show 15.00 %", async () => {
    const lines = await shown(zh, "zh", {
      operatingIncome: "100",
      requiredRate: "15",
      projectInvestment: "1000.01",
      projectIncome: "150",
    });
    const values = { project: "15.00 %", required: "15.00 %", now: "10.00 %" };
    expect(lines).toEqual([
      line(
        zh,
        "byRoi",
        "✓ 接受",
        put(zh["center.byRoiBasis"], { after: "12.50 %", sign: "≥", now: "10.00 %" }),
      ),
      line(
        zh,
        "byResidualIncome",
        "✗ 拒绝",
        put(zh["center.byResidualIncomeBasisTied"], { income: "0.00" }),
      ),
      `⚠ ${zh["center.conflict"]} ${put(zh["center.conflictReverse"], values)}${zh["center.conflictTied"]}`,
    ]);
  });
});
