// FAMA-89 (D1337) AC 2: MA-41's field rules — the textbook's field errors n1–n8, each field's
// bounds (revenue, net operating assets and net debt 0.01–999,999,999.99; after-tax operating
// profit and interest 0–999,999,999.99), two places at most and no sign (`-0`, `25%`, `1e3`
// invalid), trimming before the 20-character limit, the order required → invalid → out_of_range,
// the normalised texts (`0100.5` → 100.50, `7560000.00` and `07560000` read as the sample), the
// stated ranges, and the strict ten-key wire schema, which accepts exactly what the page does —
// the broken whole-set rules included, as they are answered 200 with `invalid`.
import {
  calculateManagerialStatementAnalysis,
  MANAGERIAL_STATEMENT_ANALYSIS_MAX_TEXT,
  managerialStatementAnalysisField,
  managerialStatementAnalysisFieldIssue,
  managerialStatementAnalysisFieldRange,
  managerialStatementAnalysisFieldText,
  managerialStatementAnalysisFields,
  managerialStatementAnalysisItems,
  managerialStatementAnalysisYears,
} from "@erp/core/contracts/managerial-statement-analysis";
import { managerialStatementAnalysisInputSchema } from "@erp/core/contracts/managerial-statement-analysis-schema";
import {
  ma41FieldErrors,
  ma41ManagerialStatementAnalysis as ma41,
  ma41RuleBreaks,
  withMa41,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { codesOf, fieldCodesOf, shownOf } from "../support/managerial-statement-analysis.ts";

const at = (field: string, text: string) => fieldCodesOf(withMa41({ [field]: text }));
const accepts = (input: unknown) => managerialStatementAnalysisInputSchema.safeParse(input).success;

const divisor = ["0.01", "999999999.99", "0", "1000000000"] as const;
const fromZero = ["0", "999999999.99", "-0.01", "1000000000"] as const;
/** Each field's lowest and highest legal text and the texts just outside, in Tab order. */
const bounds = managerialStatementAnalysisFields.map(
  (field) => [field, ...(/OperatingProfit|Interest$/u.test(field) ? fromZero : divisor)] as const,
);

describe("MA-41 field rules", () => {
  it.each(ma41FieldErrors.map((example) => [example.issues.join(", "), example] as const))(
    "%s: every issue in Tab order, no result",
    (_, { inputs, issues }) => {
      expect(codesOf(inputs)).toEqual(issues);
    },
  );

  it.each(managerialStatementAnalysisFields)("%s is required — blank is not zero", (field) => {
    expect([at(field, ""), at(field, "   ")]).toEqual([
      [`${field} required`],
      [`${field} required`],
    ]);
    expect(calculateManagerialStatementAnalysis(withMa41({ [field]: "" }))).toEqual({
      status: "fieldIssues",
      issues: [{ field, code: "required" }],
    });
  });

  it.each(bounds)("%s: %s and %s are legal, %s and %s are not", (field, ...texts) => {
    const [low, high, under, over] = texts;
    expect([at(field, low), at(field, high)]).toEqual([[], []]);
    const signed = under.startsWith("-") ? "invalid" : "out_of_range";
    expect([at(field, under), at(field, over)]).toEqual([
      [`${field} ${signed}`],
      [`${field} out_of_range`],
    ]);
  });

  it("the ten fields in Tab order, the prior year's five first, and the stated ranges", () => {
    expect(managerialStatementAnalysisFields).toEqual([
      ...["priorRevenue", "priorOperatingProfit", "priorInterest", "priorNetOperatingAssets"],
      ...["priorNetDebt", "currentRevenue", "currentOperatingProfit", "currentInterest"],
      ...["currentNetOperatingAssets", "currentNetDebt"],
    ]);
    expect(
      managerialStatementAnalysisYears.flatMap((year) =>
        managerialStatementAnalysisItems.map((item) =>
          managerialStatementAnalysisField(year, item),
        ),
      ),
    ).toEqual(managerialStatementAnalysisFields);
    const divisorRange = ["0.01", "999999999.99"];
    const zeroRange = ["0.00", "999999999.99"];
    const year = [divisorRange, zeroRange, zeroRange, divisorRange, divisorRange];
    expect(managerialStatementAnalysisFields.map(managerialStatementAnalysisFieldRange)).toEqual([
      ...year,
      ...year,
    ]);
  });

  it("every field at once comes back in Tab order", () => {
    const texts = ["x", "", "-0", "10%", "0", "1e3", "1.234", "   ", "1000000000", "0.00"];
    const all = Object.fromEntries(
      managerialStatementAnalysisFields.map((field, i) => [field, texts[i]]),
    );
    expect(codesOf(all)).toEqual([
      ...["priorRevenue invalid", "priorOperatingProfit required", "priorInterest invalid"],
      ...["priorNetOperatingAssets invalid", "priorNetDebt out_of_range"],
      ...["currentRevenue invalid", "currentOperatingProfit invalid", "currentInterest required"],
      ...["currentNetOperatingAssets out_of_range", "currentNetDebt out_of_range"],
    ]);
  });

  it("the order: required before invalid before out_of_range", () => {
    expect(managerialStatementAnalysisFieldIssue("currentNetDebt", "   ")).toBe("required");
    expect(managerialStatementAnalysisFieldIssue("currentNetDebt", undefined)).toBe("required");
    expect(managerialStatementAnalysisFieldIssue("currentNetDebt", "1000000000.001")).toBe(
      "invalid",
    );
    expect(managerialStatementAnalysisFieldIssue("currentNetDebt", "1000000000")).toBe(
      "out_of_range",
    );
    expect(managerialStatementAnalysisFieldIssue("currentNetDebt", "0")).toBe("out_of_range");
  });
});

describe("MA-41 field rules: text forms, length and normalising", () => {
  it.each(["25%", "100.001", "-0", "-1", "abc", "1e3", "84,000", "+2", "2.", ".5", "2 0", "-"])(
    "%s is invalid for this year's interest",
    (text) => {
      expect(at("currentInterest", text)).toEqual(["currentInterest invalid"]);
    },
  );

  it("20 characters after trimming are legal; 21 are invalid even if within range", () => {
    const twenty = "00000000007560000.00";
    expect(twenty).toHaveLength(MANAGERIAL_STATEMENT_ANALYSIS_MAX_TEXT);
    expect(at("currentRevenue", `  ${twenty}\t`)).toEqual([]);
    expect(at("currentRevenue", `0${twenty}`)).toEqual(["currentRevenue invalid"]);
    expect(at("currentRevenue", "1".repeat(21))).toEqual(["currentRevenue invalid"]);
  });

  it("S1 `7560000.00`, `07560000` and ` 7560000 ` read as the sample; `0100.5` is 100.50", () => {
    for (const currentRevenue of ["7560000.00", "07560000", " 7560000 ", "7560000.0"])
      expect(shownOf(withMa41({ currentRevenue }))).toEqual(ma41.expected);
    expect(managerialStatementAnalysisFieldText("0100.5")).toBe("100.50");
    expect(managerialStatementAnalysisFieldText(" 84000 ")).toBe("84000.00");
    expect(at("priorInterest", "0100.5")).toEqual([]);
  });

  it("a field issue comes first, the whole-set rules are not judged", () => {
    expect(codesOf(withMa41({ priorNetDebt: "2400000", currentInterest: "" }))).toEqual([
      "currentInterest required",
    ]);
    expect(codesOf(withMa41({ priorNetDebt: "2400000", currentNetDebt: "1.234" }))).toEqual([
      "currentNetDebt invalid",
    ]);
  });
});

describe("MA-41 page and schema accept each other (D1337 ②)", () => {
  const texts = ["", " ", "0", "-0", "0.01", "1.0", "10%", "1.234", "999999999.99", "1000000000"];

  it("for every field and text, the schema fails exactly when the page names an issue", () => {
    for (const field of managerialStatementAnalysisFields) {
      for (const text of [...texts, "1".repeat(21)]) {
        const page = managerialStatementAnalysisFieldIssue(field, text);
        const parsed = managerialStatementAnalysisInputSchema.safeParse(
          withMa41({ [field]: text }),
        );
        expect(parsed.success, `${field} "${text}"`).toBe(page === undefined);
        if (page) expect(parsed.error?.issues.map(({ message }) => message)).toEqual([page]);
      }
    }
  });

  it("x1, x1′, x2, x2″, x3, x3″ and x1+x2 are not the schema's: a broken rule parses", () => {
    for (const { inputs } of ma41RuleBreaks) expect(accepts(inputs)).toBe(true);
  });

  it("rejects an extra key, a missing key, a result and a number", () => {
    const { currentNetDebt: _, ...missing } = ma41.inputs;
    expect(accepts(ma41.inputs)).toBe(true);
    expect(accepts({ ...ma41.inputs, note: "" })).toBe(false);
    expect(accepts(missing)).toBe(false);
    expect(accepts({ ...ma41.inputs, result: ma41.expected })).toBe(false);
    expect(accepts({ ...ma41.inputs, currentInterest: 84000 })).toBe(false);
  });

  it("names each field issue at its field", () => {
    const parsed = managerialStatementAnalysisInputSchema.safeParse(
      withMa41({ priorRevenue: "", currentInterest: "-1", currentNetDebt: "0" }),
    );
    expect(parsed.error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`)).toEqual(
      ["priorRevenue required", "currentInterest invalid", "currentNetDebt out_of_range"],
    );
  });
});
