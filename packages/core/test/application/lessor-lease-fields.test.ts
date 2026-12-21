// FAMA-75 (D1309) AC 2: FA-38's field rules — cases n1–n3, each field's bounds (the rent 0.01 to
// 999,999,999.99, the term 1 to 60 whole periods, the rate 0 to 20.00, the residual 0 to
// 999,999,999.99, the useful life 1 to 100 whole periods), two places at most, `6%`, `5.0` for a
// period count, trimming before the 20-character limit and the order required → invalid →
// out_of_range; then the whole-set rule n4–n4″, judged only when every field is valid, and the
// page's own rules accepting exactly what the wire schema does.
import { calculateLessorLease, lessorLeaseInputSchema } from "@erp/core/application";
import {
  LESSOR_LEASE_MAX_TEXT,
  lessorLeaseFieldIssue,
  lessorLeaseFields,
} from "@erp/core/contracts/lessor-lease";
import {
  fa38Contrasts as contrasts,
  fa38FieldErrors,
  fa38LessorLease as fa38,
  fa38RuleBreaks,
  withFa38,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { codesOf, headlineOf } from "../support/lessor-lease.ts";

const at = (field: string, text: string) => codesOf(withFa38({ [field]: text }));

/** Each field's lowest and highest legal text and the texts just outside; n stays within L. */
const bounds = [
  ["rent", "0.01", "999999999.99", "0", "1000000000"],
  ["periods", "1", "6", "0", "-1"],
  ["ratePercent", "0", "20", "-0.01", "20.01"],
  ["unguaranteedResidual", "0", "999999999.99", "-0.01", "1000000000.00"],
  ["usefulLife", "5", "100", "0", "101"],
] as const;

describe("FA-38 field rules (cases n1–n3)", () => {
  it.each(fa38FieldErrors.map((example) => [example.issues.join(", "), example] as const))(
    "%s: every issue in Tab order, no result",
    (_, { inputs, issues }) => {
      expect(codesOf(inputs)).toEqual(issues);
    },
  );

  it("every field at once comes back in Tab order: P, n, r, U, L", () => {
    const all = {
      rent: "x",
      periods: "",
      ratePercent: "20.01",
      unguaranteedResidual: " ",
      usefulLife: "6.5",
    };
    expect(codesOf(all)).toEqual([
      "rent invalid",
      "periods required",
      "ratePercent out_of_range",
      "unguaranteedResidual required",
      "usefulLife invalid",
    ]);
  });

  it.each(bounds)("%s: %s and %s are legal, %s and %s are out of range", (field, ...texts) => {
    const [low, high, under, over] = texts;
    expect([at(field, low), at(field, high)]).toEqual([[], []]);
    expect([at(field, under), at(field, over)]).toEqual([
      [`${field} out_of_range`],
      [`${field} out_of_range`],
    ]);
  });

  it("n = 60 with L = 100 is legal; 61 is out of range", () => {
    expect(codesOf(withFa38({ periods: "60", usefulLife: "100" }))).toEqual([]);
    expect(codesOf(withFa38({ periods: "61", usefulLife: "100" }))).toEqual([
      "periods out_of_range",
    ]);
  });

  it("the order: required before invalid before out_of_range", () => {
    expect(lessorLeaseFieldIssue("rent", "   ")).toBe("required");
    expect(lessorLeaseFieldIssue("rent", undefined)).toBe("required");
    expect(lessorLeaseFieldIssue("rent", "-1000000000.001")).toBe("invalid");
    expect(lessorLeaseFieldIssue("rent", "-1")).toBe("out_of_range");
  });
});

describe("FA-38 field rules: text forms and length", () => {
  it.each(["100000.001", "abc", "1e3", "1,000.00", "+2", "2.", ".5", "2 000", "6%", "--1", "-"])(
    "%s is invalid for the rent",
    (text) => {
      expect(at("rent", text)).toEqual(["rent invalid"]);
    },
  );

  it.each(["5.0", "5.", "5.5", "5e0", "+5"])(
    "periods %s is invalid: whole periods only",
    (text) => {
      expect(at("periods", text)).toEqual(["periods invalid"]);
      expect(at("usefulLife", text)).toEqual(["usefulLife invalid"]);
    },
  );

  it("`6%` is invalid for the rate; 100000.001 for the rent", () => {
    expect(at("ratePercent", "6%")).toEqual(["ratePercent invalid"]);
    expect(at("rent", "100000.001")).toEqual(["rent invalid"]);
  });

  it("one place, leading zeros and whole numbers are legal and change nothing (a′)", () => {
    const input = withFa38({
      rent: "100000",
      periods: "05",
      ratePercent: "6.0",
      unguaranteedResidual: "020000.0",
      usefulLife: "006",
    });
    expect(headlineOf(input)).toEqual(fa38.expected);
    expect(headlineOf(withFa38({ ratePercent: "06" }))).toEqual(fa38.expected);
  });

  it("the text is trimmed first: blanks around a value change nothing", () => {
    expect(headlineOf(withFa38({ ratePercent: "  6\t", periods: " 5 " }))).toEqual(fa38.expected);
  });

  it("20 characters after trimming are legal; 21 are invalid even if within range", () => {
    const twenty = "00000000000100000.00";
    expect(twenty).toHaveLength(LESSOR_LEASE_MAX_TEXT);
    expect(at("rent", `  ${twenty}  `)).toEqual([]);
    expect(at("rent", `0${twenty}`)).toEqual(["rent invalid"]);
    expect(at("periods", `${"0".repeat(20)}5`)).toEqual(["periods invalid"]);
  });

  it("a field issue gives no figures", () => {
    expect(calculateLessorLease(withFa38({ rent: "" }))).toEqual({
      status: "fieldIssues",
      issues: [{ field: "rent", code: "required" }],
    });
  });
});

describe("FA-38 whole-set rule (cases n4–n4″)", () => {
  it.each(fa38RuleBreaks.map((example) => [example.inputs.periods, example] as const))(
    "n = %s with L = 6: term_exceeds_life, no figures",
    (_, { inputs, issues }) => {
      expect(codesOf(inputs)).toEqual(issues);
      expect(calculateLessorLease(inputs)).toEqual({
        status: "invalid",
        issues: [{ path: [], code: "term_exceeds_life" }],
      });
    },
  );

  it("n4′: a term equal to the useful life is legal", () => {
    expect(codesOf(withFa38({ periods: "6" }))).toEqual([]);
    expect(headlineOf(withFa38({ periods: "6" }))).toEqual(contrasts.termEqualsLife.expected);
    expect(codesOf(withFa38({ periods: "60", usefulLife: "60" }))).toEqual([]);
  });

  it("n4″: a field issue comes first: the whole-set rule is not judged", () => {
    expect(codesOf(withFa38({ periods: "7", unguaranteedResidual: "" }))).toEqual([
      "unguaranteedResidual required",
    ]);
    expect(codesOf(withFa38({ periods: "7", usefulLife: "0" }))).toEqual([
      "usefulLife out_of_range",
    ]);
  });
});

describe("FA-38 page and schema accept each other (D1309)", () => {
  const texts = [
    "",
    " ",
    "0",
    "-0",
    "5",
    "5.0",
    "6%",
    "20.01",
    "101",
    "100000.001",
    "1".repeat(21),
  ];

  it("for every field and text, the schema fails exactly when the page names an issue", () => {
    for (const field of lessorLeaseFields) {
      for (const text of texts) {
        const input = withFa38({ [field]: text });
        const page = lessorLeaseFieldIssue(field, text);
        const parsed = lessorLeaseInputSchema.safeParse(input);
        expect(parsed.success, `${field} "${text}"`).toBe(page === undefined);
        if (page) expect(parsed.error?.issues.map(({ message }) => message)).toEqual([page]);
      }
    }
  });
});
