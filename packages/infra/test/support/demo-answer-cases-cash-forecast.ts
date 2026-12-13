import type { AnswerCase } from "./demo-answer-cases-calculators.ts";
import { forecastContext, widestForecastContext } from "./cash-forecast-contexts.ts";

// FG27-A (D1185 ④, D990): `cashForecast` demo contexts — no gap and nothing omitted, a gap with
// every outside row non-zero, and the widest context the reader can build.
const quiet = forecastContext({
  cash: [500_000],
  items: [
    { side: "AR", kind: "invoice", dueDate: "2026-03-10", amount: 120_000 },
    { side: "AP", kind: "invoice", dueDate: "2026-03-20", amount: 80_000 },
  ],
});
const short = forecastContext(
  {
    cash: [100_000],
    items: [
      { side: "AP", kind: "invoice", dueDate: "2026-03-05", amount: 300_000 },
      { side: "AR", kind: "invoice", dueDate: "2026-02-01", amount: 50_000 },
      { side: "AR", kind: "invoice", dueDate: "2026-09-01", amount: 70_000 },
      { side: "AP", kind: "advance", dueDate: null, amount: 20_000 },
    ],
  },
  { month: "2026-03", weeks: 4, arDelay: 7, apDelay: 0, overdue: "exclude" },
);

export const cashForecastAnswerCases: readonly AnswerCase[] = [
  { name: "cash forecast without a gap", context: quiet! },
  { name: "cash forecast with a gap and omitted amounts", context: short! },
  { name: "cash forecast at its widest", context: widestForecastContext() },
];
