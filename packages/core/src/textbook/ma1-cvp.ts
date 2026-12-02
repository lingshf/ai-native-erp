// MA-1 (FAMA §4): cost-volume-profit of one product. Own data in the style of textbook examples;
// every expected value is a hand-calculated constant, never computed by the system under test.
import type { CvpScenario } from "./types.ts";

export const ma1Cvp: CvpScenario = {
  id: "MA-1",
  title: "便携咖啡杯：本量利分析 / Portable coffee cup: cost-volume-profit",
  source: "自编，仿教材例题风格",
  references: [
    {
      book: "openstax-ma",
      chapters: ["2 Building Blocks of Managerial Accounting", "3 Cost-Volume-Profit Analysis"],
    },
    { book: "renda-guanli", chapters: ["第二章 成本性态分析", "第三章 本量利分析"] },
    { book: "cpa-caiwu-chengben", chapters: ["第十五章 本量利分析"] },
  ],
  inputs: {
    price: "60",
    unitVariableCost: "36",
    fixedCost: "12000",
    targetProfit: "6000",
    actualVolume: "800",
  },
  expected: {
    // 60 − 36; 24 / 60
    unitContribution: "24.00",
    contributionRatio: "40.00",
    // 12,000 / 24; 500 × 60
    breakEvenVolume: "500.00",
    breakEvenSales: "30000.00",
    // (12,000 + 6,000) / 24; 750 × 60
    targetVolume: "750.00",
    targetSales: "45000.00",
    // 800 × 60; 800 × 24; 19,200 − 12,000
    actualSales: "48000.00",
    actualContribution: "19200.00",
    actualProfit: "7200.00",
    // 800 − 500; 300 × 60; 300 / 800
    marginOfSafety: { volume: "300.00", sales: "18000.00", ratio: "37.50" },
    // 19,200 / 7,200
    operatingLeverage: "2.67",
    // Each factor +10%; coefficient = (profit − 7,200) / 7,200 / 10%.
    sensitivity: [
      // 800 × (66 − 36) − 12,000
      { factor: "price", profit: "12000.00", coefficient: "6.67" },
      // 800 × (60 − 39.6) − 12,000
      { factor: "unitVariableCost", profit: "4320.00", coefficient: "-4.00" },
      // 19,200 − 13,200
      { factor: "fixedCost", profit: "6000.00", coefficient: "-1.67" },
      // 880 × 24 − 12,000
      { factor: "actualVolume", profit: "9120.00", coefficient: "2.67" },
    ],
  },
};
