import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { RealizedKpi } from "../src/trade-fx/realized-kpi.tsx";
import { fxLabel } from "../src/ui/trade-fx-labels.ts";

// FX-14 (D896, AC5): the realized KPI sums gains and losses apart by the server's direction, never
// by the amount's sign, and never nets them. Rows follow the FX-14 hand-calculated examples.
type Effect = "gain" | "loss" | "none";
const row = (realizedAccMinor: number, realizedEffect: Effect) => ({
  realizedAccMinor,
  realizedEffect,
});
const money = (minor: number) => `${(minor / 100).toFixed(2)} CNY`;

function kpis(items: readonly ReturnType<typeof row>[], language: "zh" | "en" = "zh") {
  render(
    <dl className="kpis">
      <RealizedKpi language={language} money={money} items={items} />
    </dl>,
  );
  return [...document.querySelectorAll(".kpi")].map((kpi) => kpi.textContent);
}

afterEach(cleanup);

describe("RealizedKpi", () => {
  it("E3: an AP invoice paid at a higher rate shows only a realized loss, whatever its sign", () => {
    expect(kpis([row(5000, "loss")])).toEqual(["已实现损失50.00 CNY"]);
    expect(screen.queryByText("已实现收益")).toBeNull();
  });

  it("E5: a gain and a loss in one settlement show apart instead of netting to nothing", () => {
    expect(kpis([row(10000, "gain"), row(-10000, "loss")])).toEqual([
      "已实现收益100.00 CNY",
      "已实现损失100.00 CNY",
    ]);
  });

  it("E7: reversing a gain shows a realized loss, in both languages", () => {
    expect(kpis([row(-10000, "loss")])).toEqual(["已实现损失100.00 CNY"]);
    cleanup();
    expect(kpis([row(-10000, "loss")], "en")).toEqual([
      `${fxLabel("en", "tfx.realizedLoss")}100.00 CNY`,
    ]);
  });

  it("shows no KPI when every row is none", () => {
    expect(kpis([row(0, "none"), row(0, "none")])).toEqual([]);
  });

  it("labels gain and loss in words with the existing kpi class only", () => {
    kpis([row(10000, "gain"), row(-2500, "loss")], "en");
    const labels = [...document.querySelectorAll(".kpi dt")].map((dt) => dt.textContent);
    expect(labels).toEqual(["Realized gain", "Realized loss"]);
    for (const kpi of document.querySelectorAll(".kpi")) expect(kpi.className).toBe("kpi");
  });
});
