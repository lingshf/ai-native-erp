// FAMA-26 (D1007): MA-13 is listed as a calculator on the investment centre page whose ✦ figures are
// the sample's own hand-calculated constants, and every case's money holds together by hand (exact
// cents): required return plus residual income, the centre after the project, and the RI change.
import { expect, it } from "vitest";
import {
  ma13Contrasts,
  ma13Figures,
  ma13InvestmentCenter as sample,
  textbookSample,
} from "@erp/core/textbook";

const cents = (text: string) => BigInt(text.replace(".", ""));
const valued = [
  ["MA-13", sample] as const,
  ...Object.entries(ma13Contrasts).filter(([, c]) => !("status" in c.expected)),
];

it("MA-13 is a calculator on the investment centre page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-13")).toEqual({
    id: "MA-13",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/investment-center",
    host: null,
    steps: [],
    figures: ma13Figures(sample),
  });
  expect(ma13Figures(sample)).toEqual([
    { key: "roi", value: "20.00" },
    { key: "residualIncome", value: "50000.00" },
    { key: "afterRoi", value: "19.54" },
    { key: "projectResidualIncome", value: "9000.00" },
  ]);
});

it.each(valued)("%s's hand figures add up in cents", (name, { inputs, expected }) => {
  if ("status" in expected) throw new Error("expected figures");
  const { current, project, after, decision } = expected;
  // Each shown value is rounded on its own, so 7b's shown pair is a cent above the shown income.
  expect(cents(current.requiredReturn) + cents(current.residualIncome)).toBe(
    cents(inputs.operatingIncome) + (name === "shownCentApart" ? 1n : 0n),
  );
  if (!project || !after || !decision) {
    expect([project, after, decision]).toEqual([null, null, null]);
    return;
  }
  expect(cents(project.requiredReturn) + cents(project.residualIncome)).toBe(
    cents(inputs.projectIncome),
  );
  expect(cents(after.operatingIncome)).toBe(
    cents(inputs.operatingIncome) + cents(inputs.projectIncome),
  );
  expect(cents(after.averageAssets)).toBe(
    cents(inputs.averageAssets) + cents(inputs.projectInvestment),
  );
  expect(cents(after.requiredReturn) + cents(after.residualIncome)).toBe(
    cents(after.operatingIncome),
  );
  expect(cents(after.residualIncome) - cents(current.residualIncome)).toBe(
    cents(after.residualIncomeChange),
  );
  expect(after.residualIncomeChange).toBe(project.residualIncome);
  expect(decision.goalConflict).toBe(decision.byRoi !== decision.byResidualIncome);
});

it("MA-13's sample and contrasts hold the task book's decisions (cases 1–8)", () => {
  const { bothAccept, bothReject, roiEqual, residualIncomeZero, reverseConflict } = ma13Contrasts;
  const decisions = [
    sample,
    bothAccept,
    bothReject,
    roiEqual,
    residualIncomeZero,
    reverseConflict,
  ].map(({ expected }) => expected.decision);
  expect(decisions).toEqual([
    { byRoi: "reject", byResidualIncome: "accept", goalConflict: true },
    { byRoi: "accept", byResidualIncome: "accept", goalConflict: false },
    { byRoi: "reject", byResidualIncome: "reject", goalConflict: false },
    { byRoi: "accept", byResidualIncome: "accept", goalConflict: false },
    { byRoi: "reject", byResidualIncome: "accept", goalConflict: true },
    { byRoi: "accept", byResidualIncome: "reject", goalConflict: true },
  ]);
  for (const name of [
    "lossNoProject",
    "precision",
    "oneThird",
    "shownCentApart",
    "negativeHalf",
  ] as const)
    expect(ma13Contrasts[name].expected).toMatchObject({
      project: null,
      after: null,
      decision: null,
    });
  expect(ma13Contrasts.projectIncomplete.expected).toEqual({
    status: "invalid",
    issues: [{ code: "project_incomplete" }],
  });
  expect(sample.references.map((reference) => reference.book)).toEqual([
    "openstax-ma",
    "renda-guanli",
    "cpa-caiwu-chengben",
  ]);
});
