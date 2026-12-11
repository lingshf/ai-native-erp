// FAMA-43 (D1129) AC 1–2: FA-22's hand-calculated figures and contrasts 2–9, every key and its
// order; the field rules (case 10) and the wire shape; and, over 500 seeded random inputs (amounts
// to 999,999,999.99, lives 1–50, any start month, a test in any year), the amortisation and the
// loss add up to the amount capitalised, the months to 12 a year, and the last carrying amount is 0.
import { describe, expect, it } from "vitest";
import {
  calculateIntangibleAsset,
  type IntangibleAssetInput,
  intangibleAssetClaims,
} from "@erp/core/contracts/intangible-asset";
import { intangibleAssetInputSchema } from "@erp/core/contracts/intangible-asset-schema";
import {
  fa22Contrasts,
  fa22FieldErrors,
  fa22IntangibleAsset as fa22,
  fa22Largest,
} from "@erp/core/textbook";
import { intangibleAssetClaimsInstruction } from "../../src/application/ai-interpret-scopes/intangible-asset.ts";

const issuesOf = (input: IntangibleAssetInput) => {
  const result = calculateIntangibleAsset(input);
  return result.status === "fieldIssues" ? result.issues : [];
};
const figuresOf = (input: IntangibleAssetInput) => {
  const result = calculateIntangibleAsset(input);
  if (result.status === "fieldIssues") throw new Error(JSON.stringify(result.issues));
  return result;
};

describe("FA-22 intangible assets and R&D spending", () => {
  it("matches every hand-calculated figure, keys in order", () => {
    expect(JSON.stringify(calculateIntangibleAsset(fa22.inputs))).toBe(
      JSON.stringify(fa22.expected),
    );
  });

  it.each(Object.entries(fa22Contrasts))("matches the %s contrast in every key", (_, contrast) => {
    expect(JSON.stringify(calculateIntangibleAsset(contrast.inputs))).toBe(
      JSON.stringify(contrast.expected),
    );
  });

  it("case 9: every amount at its limit gives 51 rows and the quoted rows", () => {
    const figures = figuresOf(fa22Largest.inputs);
    expect(figures.years).toHaveLength(fa22Largest.rowCount);
    expect(figures.firstYearExpense).toBe(fa22Largest.firstYearExpense);
    expect(figures.impairment?.loss).toBe(fa22Largest.loss);
    for (const row of fa22Largest.rows)
      expect(JSON.stringify(figures.years[row.seq - 1])).toBe(JSON.stringify(row));
  });
});

describe("FA-22 field rules", () => {
  it("case 10: life 0, month 13, year 11 of 10 and a test with nothing capitalised", () => {
    expect(issuesOf(fa22FieldErrors.lifeZero)).toEqual([
      { field: "lifeYears", code: "out_of_range" },
    ]);
    expect(issuesOf(fa22FieldErrors.monthThirteen)).toEqual([
      { field: "startMonth", code: "out_of_range" },
    ]);
    expect(issuesOf(fa22FieldErrors.yearPastLife)).toEqual([
      { field: "impairmentYear", code: "impairment_year_out_of_range" },
    ]);
    expect(issuesOf(fa22FieldErrors.testWithoutAsset)).toEqual([
      { field: "impairment", code: "impairment_without_asset" },
    ]);
  });

  it("amounts from 0.00 to 999,999,999.99, two places at most; an empty one is required", () => {
    const codes = (research: string) =>
      issuesOf({ ...fa22.inputs, research }).map(({ code }) => code);
    expect(codes("0.00")).toEqual([]);
    expect(codes("999999999.99")).toEqual([]);
    expect(codes("-0.01")).toEqual(["too_small"]);
    expect(codes("1.001")).toEqual(["invalid_decimal"]);
    expect(issuesOf(fa22FieldErrors.empty)).toEqual([{ field: "research", code: "required" }]);
    expect(issuesOf(fa22FieldErrors.tooLarge)).toEqual([
      { field: "developmentExpensed", code: "too_large" },
    ]);
  });

  it("life 1–50 and month 1–12 are whole numbers; an unticked test is not checked", () => {
    const codes = (lifeYears: string, startMonth: string) =>
      issuesOf({ ...fa22.inputs, lifeYears, startMonth, impairment: null }).map(({ code }) => code);
    expect(codes("1", "1")).toEqual([]);
    expect(codes("50", "12")).toEqual([]);
    expect(codes("51", "0")).toEqual(["out_of_range", "out_of_range"]);
    expect(codes("2.5", "x")).toEqual(["out_of_range", "out_of_range"]);
    expect(codes("", "")).toEqual(["required", "required"]);
  });

  it("an invalid life does not also flag the test's year; a year past 50 still is", () => {
    const test = (year: string) => ({ year, recoverable: "1.00" });
    expect(issuesOf({ ...fa22.inputs, lifeYears: "0", impairment: test("40") })).toEqual([
      { field: "lifeYears", code: "out_of_range" },
    ]);
    expect(issuesOf({ ...fa22.inputs, lifeYears: "0", impairment: test("51") })).toEqual([
      { field: "lifeYears", code: "out_of_range" },
      { field: "impairmentYear", code: "out_of_range" },
    ]);
  });

  it("the wire schema takes no name and no other key, checks the shape, and carries the codes", () => {
    const fails = (input: unknown) => intangibleAssetInputSchema.safeParse(input).success === false;
    expect(fails({ ...fa22.inputs, name: "新型电池管理软件" })).toBe(true);
    expect(fails({ ...fa22.inputs, impairment: { year: "3", recoverable: "1", note: "x" } })).toBe(
      true,
    );
    expect(fails({ ...fa22.inputs, lifeYears: 10 })).toBe(true);
    expect(fails({ ...fa22.inputs, research: "1".repeat(21) })).toBe(true);
    const parsed = intangibleAssetInputSchema.safeParse(fa22FieldErrors.yearPastLife);
    expect(parsed.error?.issues.map(({ path, message }) => [path, message])).toEqual([
      [["impairmentYear"], "impairment_year_out_of_range"],
    ]);
    expect(intangibleAssetInputSchema.parse(fa22.inputs)).toEqual(fa22.inputs);
  });
});

/** A seeded linear congruential generator: the same cases on every run. */
function generator(seed: number) {
  let state = BigInt(seed);
  return (bound: bigint) => {
    state = (state * 6364136223846793005n + 1442695040888963407n) % 2n ** 64n;
    return (state >> 11n) % bound;
  };
}

const decimal = (hundredths: bigint) =>
  `${hundredths / 100n}.${String(hundredths % 100n).padStart(2, "0")}`;
const cents = (amount: string) => BigInt(amount.replace(".", ""));

/** Any amounts, life and month; a test (in a year of the life) on about half the inputs. */
function randomInput(next: (bound: bigint) => bigint): IntangibleAssetInput {
  const amount = () => decimal(next(99_999_999_999n + 1n));
  const lifeYears = Number(next(50n)) + 1;
  const tested = next(2n) === 1n;
  const capitalised = decimal(next(99_999_999_999n) + 1n);
  return {
    research: amount(),
    developmentExpensed: amount(),
    developmentCapitalised: capitalised,
    lifeYears: String(lifeYears),
    startMonth: String(Number(next(12n)) + 1),
    impairment: tested
      ? { year: String(Number(next(BigInt(lifeYears))) + 1), recoverable: amount() }
      : null,
  };
}

describe("FA-22 identity", () => {
  it("over 500 random inputs: amortisation + loss = capitalised, 12 months a year, ends at 0", () => {
    const next = generator(43);
    for (let n = 0; n < 500; n += 1) {
      const input = randomInput(next);
      const { years, capitalised, lifeYears } = figuresOf(input);
      const spent = years.reduce((a, y) => a + cents(y.amortisation) + cents(y.impairment), 0n);
      expect(spent).toBe(cents(capitalised));
      expect(years.reduce((a, y) => a + y.months, 0)).toBe(12 * lifeYears);
      expect(years.at(-1)?.carryingEnd).toBe("0.00");
    }
  });
});

describe("FA-22 claims (AUDIT-03, D1145)", () => {
  const claimsOf = (input: IntangibleAssetInput) => intangibleAssetClaims(figuresOf(input));
  const untested: IntangibleAssetInput = { ...fa22.inputs, impairment: null };

  it("forms an asset only when something is capitalised", () => {
    expect(claimsOf(fa22.inputs).assetRecognised).toBe(true);
    expect(claimsOf(fa22Contrasts.nothingCapitalised.inputs).assetRecognised).toBe(false);
  });

  it("is impaired only when a test finds a loss that is not 0", () => {
    expect(claimsOf(fa22.inputs).impaired).toBe(true);
    // A recoverable amount equal to the carrying amount tests with a loss of 0.
    expect(claimsOf(fa22Contrasts.recoverableEqual.inputs).impaired).toBe(false);
    expect(claimsOf(fa22Contrasts.nothingCapitalised.inputs).impaired).toBe(false);
  });

  it("is tested only when the test is ticked", () => {
    expect(claimsOf(fa22.inputs).tested).toBe(true);
    expect(claimsOf(untested).tested).toBe(false);
  });

  it("says in the instruction whether an asset is formed and how the test came out", () => {
    const instructionFor = (input: IntangibleAssetInput) =>
      intangibleAssetClaimsInstruction(claimsOf(input));
    expect(instructionFor(fa22.inputs)).toContain(
      "An intangible asset of `capitalised` is formed. It is impaired by `impairment.loss`.",
    );
    expect(instructionFor(fa22Contrasts.recoverableEqual.inputs)).toContain(
      "The impairment test finds no impairment.",
    );
    // Untested, with or without an asset: no impairment conclusion either way.
    expect(instructionFor(untested)).toContain(
      "An intangible asset of `capitalised` is formed. No impairment test is made: make no claim about impairment.",
    );
    const nothing = instructionFor(fa22Contrasts.nothingCapitalised.inputs);
    expect(nothing).toContain("No intangible asset is formed. No impairment test is made");
    for (const input of [untested, fa22Contrasts.nothingCapitalised.inputs])
      expect(instructionFor(input)).not.toContain("not impaired");
  });
});
