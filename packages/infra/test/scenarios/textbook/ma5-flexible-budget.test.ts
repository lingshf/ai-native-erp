// FAMA-12 (D903): MA-5 follows MA-2's standards and month, and the catalogue lists it as a
// calculator whose ✦ figures are the sample's own hand-calculated constants.
import { expect, it } from "vitest";
import {
  ma2StandardCost as ma2,
  ma5FlexibleBudget as sample,
  ma5Figures,
  textbookSample,
} from "@erp/core/textbook";

it("MA-5 takes MA-2's standards and actual costs for the same 1,000 boxes", () => {
  const { inputs } = sample;
  expect(inputs.actualUnits).toBe(ma2.inputs.units);
  expect(inputs.standardHoursPerUnit).toBe(ma2.inputs.standardHours);
  expect(inputs.actualHours).toBe(ma2.inputs.actualHours);
  // 2 kg × 15; 0.5 h × 40
  expect(inputs.standardMaterialPerUnit).toBe("30");
  expect(inputs.standardLaborPerUnit).toBe("20");
  expect(`${inputs.actualMaterial}.00`).toBe(ma2.expected.actual.materials);
  expect(`${inputs.actualLabor}.00`).toBe(ma2.expected.actual.labour);
});

it("MA-5 is a calculator on the flexible budget page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-5")).toEqual({
    id: "MA-5",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/flexible-budget",
    host: null,
    steps: [],
    figures: ma5Figures(sample),
  });
  expect(ma5Figures(sample)).toEqual([
    { key: "actualProfit", value: "19310.00" },
    { key: "staticProfit", value: "31200.00" },
    { key: "flexibleBudgetVariance", value: "-4690.00" },
    { key: "salesVolumeVariance", value: "-7200.00" },
    { key: "overheadVariance", value: "2920.00" },
    { key: "variableSpending", value: "260.00" },
    { key: "variableEfficiency", value: "160.00" },
    { key: "fixedSpending", value: "500.00" },
    { key: "fixedVolume", value: "2000.00" },
  ]);
});
