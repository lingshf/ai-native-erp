// FAMA-29 (D1031) AC 1: MA-15 is listed as a calculator on the job-costing page whose ✦ figures are
// the sample's own hand-calculated constants, and every case's costs hold together by hand (exact
// cents): each job's cost, the totals, where the costs sit and the adjusted cost of goods sold.
import { expect, it } from "vitest";
import {
  ma15Contrasts,
  ma15Figures,
  ma15JobCosting as sample,
  textbookSample,
} from "@erp/core/textbook";

const cents = (text: string) => BigInt(text.replace(".", ""));
const sum = (values: readonly string[]) => values.reduce((total, v) => total + cents(v), 0n);
const valued = [["MA-15", sample] as const, ...Object.entries(ma15Contrasts)];

it("MA-15 is a calculator on the job-costing page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-15")).toEqual({
    id: "MA-15",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/job-costing",
    host: null,
    steps: [],
    figures: ma15Figures(sample),
  });
  expect(ma15Figures(sample)).toEqual([
    { key: "predeterminedRate", value: "30.0000" },
    { key: "appliedOverhead", value: "61500.00" },
    { key: "overheadDifference", value: "2000.00" },
    { key: "adjustedCostOfGoodsSold", value: "102000.00" },
  ]);
});

it.each(valued)("%s's hand figures add up in cents", (_name, { inputs, expected }) => {
  const { jobs, totals } = expected;
  for (const job of jobs)
    expect(cents(job.directMaterials) + cents(job.directLabour) + cents(job.appliedOverhead)).toBe(
      cents(job.totalCost),
    );
  expect(sum(jobs.map((job) => job.appliedOverhead))).toBe(cents(totals.appliedOverhead));
  expect(sum(jobs.map((job) => job.totalCost))).toBe(cents(totals.totalCost));
  const costOf = (status: string) =>
    sum(jobs.filter((job) => job.status === status).map((job) => job.totalCost));
  expect(costOf("inProcess")).toBe(cents(expected.workInProcess));
  expect(costOf("finished")).toBe(cents(expected.finishedGoods));
  expect(costOf("sold")).toBe(cents(expected.costOfGoodsSold));
  expect(cents(inputs.actualOverhead) - cents(totals.appliedOverhead)).toBe(
    cents(expected.overheadDifference),
  );
  expect(cents(expected.costOfGoodsSold) + cents(expected.overheadDifference)).toBe(
    cents(expected.adjustedCostOfGoodsSold),
  );
  for (const job of jobs) if (job.status === "inProcess") expect(job.unitCost).toBeNull();
});

it("MA-15's references are the three textbooks; every unit cost is null when all are in process", () => {
  expect(sample.references.map((reference) => reference.book)).toEqual([
    "openstax-ma",
    "renda-guanli",
    "cpa-caiwu-chengben",
  ]);
  expect(ma15Contrasts.allInProcess.expected.jobs.map((job) => job.unitCost)).toEqual([
    null,
    null,
    null,
  ]);
});
