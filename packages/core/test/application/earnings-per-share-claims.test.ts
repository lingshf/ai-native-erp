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
      dilutedBelowBasic: true,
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

  it("case 12: equal when shown, but the exact diluted EPS is below basic", () => {
    const claims = claimsFor(cases.afterTaxInterestExact.inputs);
    expect([claims.basic, claims.diluted]).toEqual(["0.00", "0.00"]);
    expect(claims.dilutedBelowBasic).toBe(true);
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
});
