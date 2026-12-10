// MA-17 (FAMA-42, D1120): support department cost allocation by three methods. Maintenance
// (60,000.00) serves power 20 %, workshop 1 50 % and workshop 2 30 %; power (40,000.00) serves
// maintenance 10 %, workshop 1 40 % and workshop 2 50 %. Direct, step-down (maintenance first)
// and reciprocal give workshop 1 55,277.78, 53,111.11 and 53,877.55; each method's two workshops
// add up to the 100,000.00 of support costs. Own data in the style of textbook examples; every
// expected value is a hand-calculated constant, never computed by the system under test (D841).
import type {
  SupportAllocationSampleInputs,
  SupportAllocationSampleService,
  SupportAllocationScenario,
  SupportServiceExpectation,
} from "./support-allocation-types.ts";

/** One support department: its cost, percent to each support department (own slot ""), to production. */
export const service = (
  cost: string,
  toServices: readonly string[],
  toProduction: readonly string[],
): SupportAllocationSampleService => ({ cost, toServices, toProduction });

/** One expected department as numbered, its cost and its shares in basis points. */
export const echo = (
  seq: number,
  cost: string,
  shares: Record<string, number>,
): SupportServiceExpectation => ({ seq, cost, shares });

/** The sample's two support departments, also reused by the contrasts. */
export const ma17Maintenance = service("60000.00", ["", "20"], ["50", "30"]);
export const ma17Power = service("40000.00", ["10", ""], ["40", "50"]);

export const ma17Inputs: SupportAllocationSampleInputs = {
  services: [ma17Maintenance, ma17Power],
  productionCount: 2,
};

export const ma17SupportAllocation: SupportAllocationScenario = {
  id: "MA-17",
  title: "辅助生产费用分配 / Support department cost allocation",
  source: "自编，仿教材例题风格",
  references: [
    { book: "renda-guanli", chapters: ["产品成本计算"] },
    { book: "cpa-caiwu-chengben", chapters: ["产品成本计算"] },
  ],
  names: {
    zh: { services: ["机修", "供电"], production: ["一车间", "二车间"] },
    en: { services: ["Maintenance", "Power"], production: ["Workshop 1", "Workshop 2"] },
  },
  inputs: ma17Inputs,
  expected: {
    status: "ok",
    services: [
      echo(1, "60000.00", { S2: 2000, P1: 5000, P2: 3000 }),
      echo(2, "40000.00", { S1: 1000, P1: 4000, P2: 5000 }),
    ],
    productionCount: 2,
    // Maintenance 60,000 by 50 : 30 → 37,500 / 22,500; power 40,000 by 40 : 50 →
    // 17,777.777… / 22,222.222…, the cent left to the larger remainder (workshop 1).
    direct: ["55277.78", "44722.22"],
    stepDown: {
      // Maintenance 60,000 → power 12,000, 30,000, 18,000; power 52,000 by 40 : 50 (its 10 % to
      // maintenance ignored) → 23,111.11 / 28,888.89.
      pools: ["60000.00", "52000.00"],
      ignoredBp: [0, 1000],
      totals: ["53111.11", "46888.89"],
    },
    reciprocal: {
      // T₁ = 60,000 + 0.1 T₂, T₂ = 40,000 + 0.2 T₁ → T₁ = 3,200,000 / 49, T₂ = 2,600,000 / 49.
      totalCosts: ["65306.12", "53061.22"],
      // 2,640,000 / 49 = 53,877.551… and 2,260,000 / 49 = 46,122.448…, split by LR.
      totals: ["53877.55", "46122.45"],
    },
    costTotal: "100000.00",
    mutualServices: true,
    same: { directStep: false, stepReciprocal: false, directReciprocal: false },
    receivesService: [true, true],
  },
};
