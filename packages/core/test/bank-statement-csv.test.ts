import { createHash } from "node:crypto";
import { BANK_CSV_HEADER, BANK_MAX_MINOR } from "@erp/core/contracts/bank-statement";
import { describe, expect, it } from "vitest";
import {
  canonicalCsv,
  csvFields,
  minorText,
  parseStatementCsv,
} from "../src/application/bank-statement-csv.ts";
import { checkStatementForm } from "../src/application/bank-statement-form.ts";

// FG26-A AC1: canonical CSV v1 (§3) — one negative case per error code, the file limits judged
// independently, the amount extremes and the canonical text.

const period = { startDate: "2026-03-01", endDate: "2026-03-31" };
const csvOf = (...rows: string[]) => [BANK_CSV_HEADER, ...rows].join("\n");
const shortRows = (count: number) =>
  Array.from({ length: count }, (_, at) => `2026-03-02,1.00,,,R${at + 1}`);
const codes = (raw: string) => parseStatementCsv(raw, period).issues.map(({ code }) => code);
const MAX = `${minorText(BigInt(BANK_MAX_MINOR))}`;

describe("canonical CSV v1 (§3)", () => {
  it.each([
    ["line_columns", "2026-03-02,1,000.00,,,R1"],
    ["line_columns", '2026-03-02,"1.00,,,R1'],
    ["line_date", "2026-02-30,1.00,,,R1"],
    ["line_date_range", "2026-04-01,1.00,,,R1"],
    ["line_amount", "2026-03-02,0.00,,,R1"],
    ["line_amount", "2026-03-02,1.234,,,R1"],
    ["line_amount", "2026-03-02,(1.00),,,R1"],
    ["line_amount", `2026-03-02,${minorText(BigInt(BANK_MAX_MINOR) + 1n)},,,R1`],
    ["line_reference", `2026-03-02,1.00,${"r".repeat(101)},,R1`],
    ["line_reference", "2026-03-02,1.00,a\tb,,R1"],
    ["line_description", `2026-03-02,1.00,,${"d".repeat(201)},R1`],
    ["line_bank_ref", "2026-03-02,1.00,,, R1"],
    ["line_bank_ref", "2026-03-02,1.00,,,"],
  ])("rejects %s: %s", (code, row) => {
    expect(codes(csvOf(row))).toEqual([code]);
  });

  it("names the second use of a bank ref in the file, with its line", () => {
    const issues = parseStatementCsv(csvOf(...shortRows(1), ...shortRows(1)), period).issues;
    expect(issues).toEqual([{ code: "line_bank_ref_repeat", line: 2 }]);
  });

  it("rejects a header other than the canonical one", () => {
    expect(
      codes(["Date,amount,reference,description,bank_ref", ...shortRows(1)].join("\n")),
    ).toEqual(["csv_header"]);
  });

  it("parses quoted fields with commas and doubled quotes", () => {
    expect(csvFields('2026-03-02,"1,5","say ""hi""",,R1')).toEqual([
      "2026-03-02",
      "1,5",
      'say "hi"',
      "",
      "R1",
    ]);
    expect(csvFields('a,"b"c,d')).toBeNull();
  });
});

describe("file limits (§3), judged independently", () => {
  it("accepts 2,000 short lines", () => {
    const parsed = parseStatementCsv(csvOf(...shortRows(2000)), period);
    expect(parsed.issues).toEqual([]);
    expect(parsed.lineCount).toBe(2000);
  });
  it("returns only line_count for 2,001 short lines, and for none", () => {
    expect(codes(csvOf(...shortRows(2001)))).toEqual(["line_count"]);
    expect(codes(BANK_CSV_HEADER)).toEqual(["line_count"]);
  });
  it("returns only too_large for 400,001 bytes in at most 2,000 lines", () => {
    const head = csvOf("2026-03-02,1.00,,,R1");
    const raw = `${head}\n${"x".repeat(400_001 - head.length - 1)}`;
    expect(new TextEncoder().encode(raw).length).toBe(400_001);
    expect(codes(raw)).toEqual(["too_large"]);
  });
  it("returns both when both limits are exceeded", () => {
    const wide = `2026-03-02,1.00,,${"d".repeat(200)},R`;
    expect(codes(csvOf(...Array.from({ length: 2001 }, (_, at) => `${wide}${at}`)))).toEqual([
      "line_count",
      "too_large",
    ]);
  });
});

describe("amount total (§3)", () => {
  const form = (rows: string[], opening: string, closing: string) =>
    checkStatementForm({
      bankAccount: "00000000-0000-4000-8000-000000000000",
      number: "2026-03",
      ...period,
      opening,
      closing,
      csv: csvOf(...rows),
    });
  const alternating = (count: number) =>
    Array.from({ length: count }, (_, at) => `2026-03-02,${at % 2 ? "-" : ""}${MAX},,,R${at}`);

  it("rejects 2,000 lines alternating ±MAX", () => {
    expect(form(alternating(2000), "0", "0").issues).toEqual([{ code: "amount_total" }]);
  });
  it("accepts deposits and withdrawals of exactly MAX each", () => {
    expect(form(alternating(2), "0", "0").issues).toEqual([]);
  });
  it("returns balance_mismatch when opening plus the lines is not closing", () => {
    expect(form(shortRows(1), "0", "2.00").issues).toEqual([
      { code: "balance_mismatch", field: "closing" },
    ]);
  });
});

describe("canonical text (§3)", () => {
  const sha = (raw: string) => createHash("sha256").update(canonicalCsv(raw), "utf8").digest("hex");
  it("hashes BOM and CRLF the same as plain LF", () => {
    const lf = `${csvOf(...shortRows(2))}\n`;
    expect(sha(`\uFEFF${lf.replace(/\n/gu, "\r\n")}`)).toBe(sha(lf));
    expect(sha(lf.slice(0, -1))).toBe(sha(lf));
  });
});
