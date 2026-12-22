// FAMA-83 (D1322) AC 2: MA-38's field rules — cases n1–n4 and n2′, each field's bounds (the five
// percentages 0–100, the correlation −1–1), two places at most, the five unsigned percentages
// (`-0` invalid) against the signed correlation (`-0` reads as 0; `+0.5`, `--1` and `0.5%`
// invalid; `1.01` out of range), trimming before the 20-character limit, the order required →
// invalid → out_of_range, the normalised texts (a′: ρ `0.2` and `00.20` read as the sample, w
// `50.0` too), the stated ranges, which field is signed, no whole-set rule, and the strict
// six-key wire schema, which accepts exactly what the page does.
import {
  calculatePortfolioRisk,
  PORTFOLIO_RISK_MAX_TEXT,
  portfolioRiskFieldIssue,
  portfolioRiskFieldRange,
  portfolioRiskFieldSigned,
  portfolioRiskFieldText,
  portfolioRiskFields,
} from "@erp/core/contracts/portfolio-risk";
import { portfolioRiskInputSchema } from "@erp/core/contracts/portfolio-risk-schema";
import {
  ma38Contrasts as contrasts,
  ma38FieldErrors,
  ma38PortfolioRisk as ma38,
  withMa38,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { codesOf, fieldCodesOf, figuresOf } from "../support/portfolio-risk.ts";

const at = (field: string, text: string) => fieldCodesOf(withMa38({ [field]: text }));
const accepts = (input: unknown) => portfolioRiskInputSchema.safeParse(input).success;

/** Each field's lowest and highest legal text, the texts just outside and what they raise. */
const bounds = [
  ["returnA", "0", "100", "-0.01", "100.01", "invalid"],
  ["stdDevA", "0", "100", "-0.01", "100.01", "invalid"],
  ["returnB", "0", "100", "-0.01", "100.01", "invalid"],
  ["stdDevB", "0", "100", "-0.01", "100.01", "invalid"],
  ["weightA", "0", "100", "-0.01", "100.01", "invalid"],
  ["correlation", "-1", "1", "-1.01", "1.01", "out_of_range"],
] as const;

describe("MA-38 field rules (cases n1–n4, n2′)", () => {
  it.each(ma38FieldErrors.map((example) => [example.issues.join(", "), example] as const))(
    "%s: every issue in Tab order, no result",
    (_, { inputs, issues }) => {
      expect(codesOf(inputs)).toEqual(issues);
    },
  );

  it.each(portfolioRiskFields)("%s is required — blank is not zero", (field) => {
    expect([at(field, ""), at(field, "   ")]).toEqual([
      [`${field} required`],
      [`${field} required`],
    ]);
    expect(calculatePortfolioRisk(withMa38({ [field]: "" }))).toEqual({
      status: "fieldIssues",
      issues: [{ field, code: "required" }],
    });
  });

  it.each(bounds)("%s: %s and %s are legal, %s and %s are not", (field, ...texts) => {
    const [low, high, under, over, belowCode] = texts;
    expect([at(field, low), at(field, high)]).toEqual([[], []]);
    expect([at(field, under), at(field, over)]).toEqual([
      [`${field} ${belowCode}`],
      [`${field} out_of_range`],
    ]);
  });

  it("the stated ranges, and only the correlation is signed", () => {
    expect(portfolioRiskFields.map(portfolioRiskFieldRange)).toEqual([
      ["0.00", "100.00"],
      ["0.00", "100.00"],
      ["0.00", "100.00"],
      ["0.00", "100.00"],
      ["0.00", "100.00"],
      ["-1.00", "1.00"],
    ]);
    expect(portfolioRiskFields.filter(portfolioRiskFieldSigned)).toEqual(["correlation"]);
  });

  it("every field at once comes back in Tab order: RA, σA, RB, σB, w, ρ", () => {
    const all = {
      returnA: "x",
      stdDevA: "",
      returnB: "10.5.0",
      stdDevB: "20%",
      weightA: "100.01",
      correlation: "+1",
    };
    expect(codesOf(all)).toEqual([
      "returnA invalid",
      "stdDevA required",
      "returnB invalid",
      "stdDevB invalid",
      "weightA out_of_range",
      "correlation invalid",
    ]);
  });

  it("the order: required before invalid before out_of_range", () => {
    expect(portfolioRiskFieldIssue("correlation", "   ")).toBe("required");
    expect(portfolioRiskFieldIssue("correlation", undefined)).toBe("required");
    expect(portfolioRiskFieldIssue("correlation", "1.001")).toBe("invalid");
    expect(portfolioRiskFieldIssue("correlation", "-2")).toBe("out_of_range");
    expect(portfolioRiskFieldIssue("weightA", "100.001")).toBe("invalid");
    expect(portfolioRiskFieldIssue("weightA", "101")).toBe("out_of_range");
  });

  it("there is no whole-set rule: any six valid fields calculate", () => {
    const extremes = withMa38({ stdDevA: "0", stdDevB: "0", weightA: "0", correlation: "-1" });
    expect(calculatePortfolioRisk(extremes).status).toBe("calculated");
    expect(figuresOf(extremes).portfolioStdDev).toBe("0.00");
  });
});

describe("MA-38 field rules: text forms, length and normalising", () => {
  it.each(["50%", "50.001", "-0", "-1", "abc", "1e1", "1,0", "+2", "2.", ".5", "2 0", "-"])(
    "%s is invalid for the share in A: no sign, two places",
    (text) => {
      expect(at("weightA", text)).toEqual(["weightA invalid"]);
    },
  );

  it.each(["+0.5", "--1", "0.5%", "0.201", "-.5", ".5", "1e-1", "- 1", "−0.5", "-", "0,5"])(
    "%s is invalid for the correlation: one ASCII minus at most",
    (text) => {
      expect(at("correlation", text)).toEqual(["correlation invalid"]);
    },
  );

  it("ρ `-0`, `-0.00` and `0` are legal and read as zero, never with a minus", () => {
    for (const correlation of ["-0", "-0.00", "0", " -0 "]) {
      expect(at("correlation", correlation)).toEqual([]);
      expect(portfolioRiskFieldText(correlation)).toBe("0.00");
      expect(figuresOf(withMa38({ correlation }))).toEqual(contrasts.uncorrelated.expected);
    }
    expect(portfolioRiskFieldText("-1")).toBe("-1.00");
    expect(portfolioRiskFieldText("-0.5")).toBe("-0.50");
  });

  it("20 characters after trimming are legal; 21 are invalid even if within range", () => {
    const twenty = "00000000000000050.00";
    expect(twenty).toHaveLength(PORTFOLIO_RISK_MAX_TEXT);
    expect(at("weightA", `  ${twenty}\t`)).toEqual([]);
    expect(at("weightA", `0${twenty}`)).toEqual(["weightA invalid"]);
    const signed = `-${"0".repeat(15)}0.20`;
    expect(signed).toHaveLength(PORTFOLIO_RISK_MAX_TEXT);
    expect(at("correlation", ` ${signed} `)).toEqual([]);
    expect(at("correlation", `-0${signed.slice(1)}`)).toEqual(["correlation invalid"]);
  });

  it("a′: ρ `0.2`, `00.20` and ` 0.20 `, w `50.0` and `050` read as the sample; `0.201` is invalid", () => {
    for (const correlation of ["0.2", "00.20", " 0.20 ", "0.20"])
      expect(figuresOf(withMa38({ correlation }))).toEqual(ma38.expected);
    for (const weightA of ["50.0", "050", "50"])
      expect(figuresOf(withMa38({ weightA }))).toEqual(ma38.expected);
    expect(at("correlation", "0.201")).toEqual(["correlation invalid"]);
    expect(portfolioRiskFieldText("00.20")).toBe("0.20");
    expect(portfolioRiskFieldText(" 050 ")).toBe("50.00");
  });
});

describe("MA-38 page and schema accept each other (D1322 ②)", () => {
  const texts = [
    "",
    " ",
    "0",
    "-0",
    "1",
    "-1",
    "1.0",
    "1.01",
    "-1.01",
    "+1",
    "12%",
    "100",
    "100.01",
    "1".repeat(21),
  ];

  it("for every field and text, the schema fails exactly when the page names an issue", () => {
    for (const field of portfolioRiskFields) {
      for (const text of texts) {
        const page = portfolioRiskFieldIssue(field, text);
        const parsed = portfolioRiskInputSchema.safeParse(withMa38({ [field]: text }));
        expect(parsed.success, `${field} "${text}"`).toBe(page === undefined);
        if (page) expect(parsed.error?.issues.map(({ message }) => message)).toEqual([page]);
      }
    }
  });

  it("rejects an extra key, a missing key, a result and a number", () => {
    const { correlation: _, ...missing } = ma38.inputs;
    expect(accepts(ma38.inputs)).toBe(true);
    expect(accepts({ ...ma38.inputs, note: "" })).toBe(false);
    expect(accepts(missing)).toBe(false);
    expect(accepts({ ...ma38.inputs, result: ma38.expected })).toBe(false);
    expect(accepts({ ...ma38.inputs, correlation: 0.2 })).toBe(false);
  });

  it("names each field issue at its field", () => {
    const parsed = portfolioRiskInputSchema.safeParse(
      withMa38({ returnA: "", weightA: "50%", correlation: "1.01" }),
    );
    expect(parsed.error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`)).toEqual(
      ["returnA required", "weightA invalid", "correlation out_of_range"],
    );
  });
});
