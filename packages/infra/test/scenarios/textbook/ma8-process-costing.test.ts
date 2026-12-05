// FAMA-17 (D937): MA-8 is listed as a calculator on the process costing page whose ✦ figures are
// the sample's own hand-calculated constants, and its rows hold together by hand (exact cents).
import { expect, it } from "vitest";
import { ma8Figures, ma8ProcessCosting as sample, textbookSample } from "@erp/core/textbook";

const cents = (text: string) => BigInt(text.replace(".", ""));

it("MA-8 is a calculator on the process costing page quoting its hand-calculated figures", () => {
  expect(textbookSample("MA-8")).toEqual({
    id: "MA-8",
    title: sample.title,
    references: sample.references,
    month: "2026-01",
    kind: "calculator",
    route: "/management/process-costing",
    host: null,
    steps: [],
    figures: ma8Figures(sample),
  });
  expect(ma8Figures(sample)).toEqual([
    { key: "totalCost", value: "54480.00" },
    { key: "averageUnitCost", value: "49.00" },
    { key: "averageCompleted", value: "44100.00" },
    { key: "averageCompletedUnitCost", value: "49.00" },
    { key: "averageEndingWip", value: "10380.00" },
    { key: "fifoUnitCost", value: "51.00" },
    { key: "fifoCompleted", value: "43680.00" },
    { key: "fifoCompletedUnitCost", value: "48.53" },
    { key: "fifoEndingWip", value: "10800.00" },
    { key: "completedDifference", value: "420.00" },
    { key: "endingWipDifference", value: "-420.00" },
  ]);
});

it("MA-8's hand figures account for 54,480.00 by both methods, differing by ±420.00", () => {
  const { inputs, expected } = sample;
  const { weightedAverage: average, fifo, difference } = expected;
  const costs = [
    inputs.openingMaterials,
    inputs.openingConversion,
    inputs.currentMaterials,
    inputs.currentConversion,
  ];
  expect(costs.reduce((sum, cost) => sum + cents(cost), 0n)).toBe(cents(expected.totalCost));
  for (const { completed, endingWip } of [average, fifo]) {
    expect(cents(completed.total) + cents(endingWip.total)).toBe(cents(expected.totalCost));
    expect(cents(endingWip.materials) + cents(endingWip.conversion)).toBe(cents(endingWip.total));
  }
  const { openingCost, toFinishOpening, startedAndCompleted, total } = fifo.completed;
  expect(cents(openingCost) + cents(toFinishOpening) + cents(startedAndCompleted)).toBe(
    cents(total),
  );
  expect(cents(average.completed.total) - cents(fifo.completed.total)).toBe(
    cents(difference.completed),
  );
  expect(cents(difference.completed)).toBe(-cents(difference.endingWip));
});

it("MA-8's two unit costs are different bases: per equivalent unit and per unit completed", () => {
  const { weightedAverage: average, fifo } = sample.expected;
  expect([average.unitCost.total, fifo.unitCost.total]).toEqual(["49.00", "51.00"]);
  expect([average.completed.averageUnitCost, fifo.completed.averageUnitCost]).toEqual([
    { status: "value", value: "49.00" },
    { status: "value", value: "48.53" },
  ]);
});
