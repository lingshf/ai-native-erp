// FAMA-46 (D1135 ⑤, S60 rule 23) AC 4: `earningsPerShareClaims` is the one place each claim of
// the claim list is decided, and the Copilot instruction carries exactly those claims through the
// registry's `claims` hook, after the fixed instruction. Each contrast is the counterexample named
// in the task book.
import { describe, expect, it } from "vitest";
import {
  AiInterpretService,
  calculateEarningsPerShare,
  type EarningsPerShareInput,
  earningsPerShareClaims,
  interpretInstruction,
} from "../../src/application/index.ts";
import { earningsPerShareScope } from "../../src/application/ai-interpret-scopes/earnings-per-share.ts";
import { fa23Contrasts as cases, fa23EarningsPerShare as fa23 } from "../../src/textbook/index.ts";

/** AUDIT-11 (D1160): a loss with no options or bonds; O1 alone at its exercise price. */
const lossNoPotential: EarningsPerShareInput = {
  ...cases.noPotentialShares.inputs,
  profit: "-1150000.00",
  preferredDividends: "0.00",
};
const optionAtPriceOnly: EarningsPerShareInput = {
  ...cases.optionAtPrice.inputs,
  convertibles: [],
};

/** The claims of the result the page and the scope calculate from `input`. */
function claimsFor(input: EarningsPerShareInput) {
  const calculated = calculateEarningsPerShare(input);
  if (calculated.status === "fieldIssues") throw new Error("FA-23 inputs are well-formed");
  return earningsPerShareClaims(calculated);
}

describe("FA-23 claim gate", () => {
  it("case 1: O1 and C1 included, diluted below basic, nothing antidilutive", () => {
    expect(claimsFor(fa23.inputs)).toEqual({
      basic: "1.00",
      weightedShares: "11500000.00",
      diluted: "0.88",
      entering: ["O1"],
      outOfMoney: [],
      included: [
        { id: "O1", epsAfter: "0.98" },
        { id: "C1", epsAfter: "0.88" },
      ],
      antidilutive: [],
      noEffect: [],
      dilutedBelowBasic: true,
      noPotentialOrdinaryShares: false,
      noneDilutive: false,
      lossAntidilutive: false,
    });
  });

  it("case 2: the expensive C1 is antidilutive, not included", () => {
    const claims = claimsFor(cases.bondAntidilutive.inputs);
    expect(claims.included.map(({ id }) => id)).toEqual(["O1"]);
    expect(claims.antidilutive).toEqual(["C1"]);
    expect(claims.noneDilutive).toBe(false);
  });

  it.each(["optionBelowPrice", "optionAtPrice"] as const)(
    "%s: O1 neither enters nor is included",
    (key) => {
      const claims = claimsFor(cases[key].inputs);
      expect(claims.entering).toEqual([]);
      expect(claims.outOfMoney).toEqual(["O1"]);
      expect(claims.included.map(({ id }) => id)).toEqual(["C1"]);
    },
  );

  it("case 5: with a loss O1 enters but nothing is dilutive", () => {
    const claims = claimsFor(cases.loss.inputs);
    expect(claims.entering).toEqual(["O1"]);
    expect(claims.included).toEqual([]);
    expect(claims.antidilutive).toEqual(["O1", "C1"]);
    expect(claims.outOfMoney).toEqual([]);
    expect(claims.dilutedBelowBasic).toBe(false);
    expect(claims.lossAntidilutive).toBe(true);
  });

  it.each(["noPotentialShares", "equalIsNotDecrease"] as const)(
    "%s: none dilutive, diluted not below basic",
    (key) => {
      const claims = claimsFor(cases[key].inputs);
      expect(claims.noneDilutive).toBe(true);
      expect(claims.dilutedBelowBasic).toBe(false);
      expect(claims.lossAntidilutive).toBe(false);
    },
  );

  // AUDIT-11 (D1160) FA23-2: "no potential shares" is decided here from the exact steps.
  it.each([
    ["noPotentialShares", cases.noPotentialShares.inputs, true],
    ["lossNoPotential", lossNoPotential, true],
    ["equalIsNotDecrease", cases.equalIsNotDecrease.inputs, false],
    ["optionAtPriceOnly", optionAtPriceOnly, false],
    ["sample", fa23.inputs, false],
  ] as const)("%s: noPotentialOrdinaryShares is %s", (_, input, none) => {
    const claims = claimsFor(input);
    expect(claims.noPotentialOrdinaryShares).toBe(none);
    if (none) expect([claims.noneDilutive, claims.lossAntidilutive]).toEqual([true, false]);
  });

  it("optionAtPriceOnly: O1 is there but out of the money, so none is dilutive", () => {
    const claims = claimsFor(optionAtPriceOnly);
    expect([claims.outOfMoney, claims.noneDilutive]).toEqual([["O1"], true]);
  });

  it("case 12: equal when shown, but the exact diluted EPS is below basic", () => {
    const claims = claimsFor(cases.afterTaxInterestExact.inputs);
    expect([claims.basic, claims.diluted]).toEqual(["0.00", "0.00"]);
    expect(claims.dilutedBelowBasic).toBe(true);
  });
});

/** AUDIT-07 (D1157): a rise, no change and a fall are three outcomes; only a rise is antidilutive. */
const epsOutcomeInputs = {
  // Interest 8,000,000.00 untaxed over 2,000,000 shares is 4.00 each; after O1 (0.98290…),
  // 19.5M ÷ 13.7M = 1.42335… rises.
  rises: {
    ...fa23.inputs,
    convertibles: [{ interest: "8000000.00", taxRate: "0", shares: "2000000" }],
  },
  // 1.1M ÷ 1.1M = 1.00, exactly basic.
  unchanged: cases.equalIsNotDecrease.inputs,
  // Profit 0.00: O1 adds 50,000 shares for nothing; 0 ÷ 1.05M = 0, exactly basic.
  zeroEarningsOption: {
    profit: "0.00",
    preferredDividends: "0.00",
    openingShares: "1000000",
    changes: [],
    options: [{ count: "100000", exercisePrice: "5.00", averagePrice: "10.00" }],
    convertibles: [],
  },
} satisfies Record<string, EarningsPerShareInput>;

describe("FA-23 trial outcomes (D1157)", () => {
  it("a rise is antidilutive, with no effect listed", () => {
    const claims = claimsFor(epsOutcomeInputs.rises);
    expect(claims.antidilutive).toEqual(["C1"]);
    expect(claims.noEffect).toEqual([]);
  });

  it.each(["unchanged", "zeroEarningsOption"] as const)(
    "%s: EPS stays exactly equal, so the item has no effect and is not antidilutive",
    (key) => {
      const claims = claimsFor(epsOutcomeInputs[key]);
      expect(claims.noEffect).toEqual([key === "unchanged" ? "C1" : "O1"]);
      expect(claims.antidilutive).toEqual([]);
      expect(claims.included).toEqual([]);
    },
  );

  it("a fall is included, neither antidilutive nor without effect", () => {
    const claims = claimsFor(fa23.inputs);
    expect(claims.included.map(({ id }) => id)).toEqual(["O1", "C1"]);
    expect([claims.antidilutive, claims.noEffect]).toEqual([[], []]);
  });

  it("with a loss every tried item raises EPS, so none is without effect", () => {
    const claims = claimsFor(cases.loss.inputs);
    expect(claims.noEffect).toEqual([]);
    expect(claims.antidilutive).toEqual(["O1", "C1"]);
  });
});

describe("the registry's claims hook", () => {
  /** The instruction the service sends to the Copilot port for this input. */
  const instructionFor = async (input: unknown) => {
    const sent: { instruction: string }[] = [];
    const port = {
      complete: async (payload: { instruction: string }) => {
        sent.push(payload);
        return "answer";
      },
    };
    const request = {
      company: "AI",
      month: "2026-01",
      scope: { kind: "earningsPerShare", input },
      teaching: true,
      language: "en",
    };
    const reads = { context: () => earningsPerShareScope.read(undefined, request as never) };
    await new AiInterpretService(reads, port as never).interpret(request as never);
    return sent[0]?.instruction ?? "";
  };

  it("adds the claims decided for this result after the fixed instruction", async () => {
    const fixed = interpretInstruction(true, "earningsPerShare");
    const instruction = await instructionFor(fa23.inputs);
    expect(instruction.startsWith(`${fixed} Claims for this result:`)).toBe(true);
    expect(instruction).toContain("Including C1 lowers EPS to 0.88; C1 is dilutive.");
  });

  it("case 2's instruction never says C1 is included; case 5's never calls O1 dilutive", async () => {
    const expensive = await instructionFor(cases.bondAntidilutive.inputs);
    expect(expensive).not.toContain("Including C1");
    expect(expensive).toContain("C1 is antidilutive");
    const loss = await instructionFor(cases.loss.inputs);
    expect(loss).not.toMatch(/Including O1|O1 is dilutive/);
    expect(loss).toContain("O1 is antidilutive");
  });

  it("says a rise is antidilutive and an equal EPS has no effect (D1157)", async () => {
    const rises = await instructionFor(epsOutcomeInputs.rises);
    expect(rises).toContain("C1 is antidilutive (EPS rises when it is added) and is excluded.");
    expect(rises).not.toContain("leaves EPS unchanged");
    for (const [key, id] of [
      ["unchanged", "C1"],
      ["zeroEarningsOption", "O1"],
    ] as const) {
      const same = await instructionFor(epsOutcomeInputs[key]);
      expect(same).toContain(
        `Adding ${id} leaves EPS unchanged; ${id} is not dilutive and is excluded.`,
      );
      expect(same).not.toContain("antidilutive (EPS");
    }
    const falls = await instructionFor(fa23.inputs);
    expect(falls).not.toMatch(/antidilutive \(EPS|leaves EPS unchanged/);
  });

  it("says there are no options or bonds only when there are none (D1160)", async () => {
    const NO_POTENTIAL =
      "There are no options or convertible bonds, so diluted EPS equals basic EPS.";
    const NONE = "No item is dilutive, so diluted EPS equals basic EPS.";
    for (const input of [cases.noPotentialShares.inputs, lossNoPotential]) {
      const instruction = await instructionFor(input);
      expect(instruction).toContain(NO_POTENTIAL);
      expect(instruction).not.toContain(NONE);
    }
    for (const input of [cases.equalIsNotDecrease.inputs, optionAtPriceOnly]) {
      const instruction = await instructionFor(input);
      expect(instruction).toContain(NONE);
      expect(instruction).not.toContain(NO_POTENTIAL);
    }
    const sample = await instructionFor(fa23.inputs);
    expect(sample).not.toContain(NO_POTENTIAL);
    expect(sample).not.toContain(NONE);
  });
});
