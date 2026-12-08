// GL-COST-03 §5 (D1060) AC6: the response schemas still take every job and process costing sample
// main 22752c9 sent (`costing-posting-main.json`, captured over HTTP before this change) exactly as
// it is, take the activity costing shapes, and refuse mixed ones; the request rows keep MA-7's raw
// lengths, so case 10's inputs pass or fail the posting schema as they pass or fail MA-7's own.
import { describe, expect, it } from "vitest";
import { activityCostingInputSchema } from "@erp/core/contracts/activity-costing";
import {
  costingPostingRequestSchema,
  costingPreviewResultSchema,
  costingReversalPreviewSchema,
  costingRunDetailSchema,
} from "@erp/core/contracts/costing-posting-schema";
import { ma7ActivityCosting } from "@erp/core/textbook";
import main from "./costing-posting-main.json" with { type: "json" };

const activity = {
  sourceType: "activityCosting",
  figures: {
    totalCost: "100000.00",
    products: [
      { name: "A", abcOverhead: "58000.00" },
      { name: "B", abcOverhead: "42000.00" },
    ],
    allocatedShown: "100000.00",
    roundingAdjustment: "0.00",
  },
};
const asActivity = (lines: readonly Record<string, unknown>[]) =>
  lines.map((line, index) => ({
    ...line,
    role: index === 0 ? "workInProcess" : "activityPool",
    activity: index === 0 ? null : index,
  }));
const { method: _p, ...processPreview } = main.processPreview;
const { method: _d, ...processDetail } = main.processDetail;
const activityPreview = { ...processPreview, ...activity, lines: asActivity(processPreview.lines) };
const activityReversal = {
  ...main.processReversalPreview,
  sourceType: "activityCosting",
  lines: asActivity(main.processReversalPreview.lines),
};
const activityDetail = {
  ...processDetail,
  ...activity,
  inputs: ma7ActivityCosting.inputs,
  accounts: { workInProcess: "1410", pools: ["5101", "5101", "5101"] },
  lines: asActivity(processDetail.lines),
};

describe("GL-COST-03 response schemas (AC6)", () => {
  it("parses every main sample unchanged", () => {
    const previews = [main.jobPreview, main.invalidPreview, main.processPreview];
    for (const sample of previews) expect(costingPreviewResultSchema.parse(sample)).toEqual(sample);
    const reversals = [main.jobReversalPreview, main.reversedPreview, main.processReversalPreview];
    for (const sample of reversals)
      expect(costingReversalPreviewSchema.parse(sample)).toEqual(sample);
    for (const sample of [main.jobDetail, main.processDetail])
      expect(costingRunDetailSchema.parse(sample)).toEqual(sample);
  });

  it("parses the activity preview, reversal and detail, refusing other roles or mixed shapes", () => {
    expect(costingPreviewResultSchema.parse(activityPreview)).toEqual(activityPreview);
    expect(costingReversalPreviewSchema.parse(activityReversal)).toEqual(activityReversal);
    expect(costingRunDetailSchema.parse(activityDetail)).toEqual(activityDetail);
    const conversion = activityPreview.lines.map((line) => ({ ...line, role: "conversion" }));
    const refused = [
      { ...activityPreview, lines: conversion },
      { ...activityPreview, method: "fifo" },
      { ...main.jobPreview, sourceType: "jobCosting" },
      { ...main.jobPreview, sourceType: "activityCosting" },
    ];
    for (const sample of refused)
      expect(costingPreviewResultSchema.safeParse(sample).success).toBe(false);
    const noActivity = activityReversal.lines.map(({ activity: _, ...line }) => line);
    const reversal = { ...activityReversal, lines: noActivity };
    expect(costingReversalPreviewSchema.safeParse(reversal).success).toBe(false);
  });
});

describe("GL-COST-03 request lengths (AC6, case 10)", () => {
  const s = ma7ActivityCosting.inputs;
  const withActivity = (patch: object) => ({
    ...s,
    activities: s.activities.map((each, index) => (index === 0 ? { ...each, ...patch } : each)),
  });
  const request = (inputs: object) => ({
    sourceType: "activityCosting",
    sourceRef: "ABC-2026-11",
    accountingDate: "2026-11-30",
    inputs,
    accounts: { workInProcess: "1410", pools: ["5101", "5101", "5101"] },
  });
  const emoji = { ...s, products: [{ ...s.products[0]!, name: "😀".repeat(20) }, s.products[1]!] };
  const accepted = [
    withActivity({ name: `${"准".repeat(40)} ` }),
    emoji,
    withActivity({ driver: `${"准".repeat(40)}${" ".repeat(40)}` }),
  ];

  it("takes a 41-unit name, 20 emoji and an 80-unit driver exactly where MA-7 takes them", () => {
    for (const inputs of accepted) {
      expect(activityCostingInputSchema.safeParse(inputs).success).toBe(true);
      expect(costingPostingRequestSchema.parse(request(inputs))).toEqual(request(inputs));
    }
  });

  it("refuses an 81-unit driver exactly where MA-7 refuses it", () => {
    const inputs = withActivity({ driver: `${"准".repeat(40)}${" ".repeat(41)}` });
    expect(activityCostingInputSchema.safeParse(inputs).success).toBe(false);
    expect(costingPostingRequestSchema.safeParse(request(inputs)).success).toBe(false);
  });
});
