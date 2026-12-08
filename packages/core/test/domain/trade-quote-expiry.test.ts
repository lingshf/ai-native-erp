import { describe, expect, it } from "vitest";
import { daysToExpiry, quoteStatus } from "../../src/domain/trade-quotes.ts";

const open = (validUntil: string, day: string) =>
  daysToExpiry(validUntil, day, quoteStatus({ orderId: null, validUntil }, day));

describe("daysToExpiry (AI-17, D1012)", () => {
  it("is 0 when the quote expires on the business day", () => {
    expect(open("2026-08-31", "2026-08-31")).toBe(0);
  });

  it("counts across a month end, a year end and a leap day", () => {
    expect(open("2026-09-02", "2026-08-30")).toBe(3);
    expect(open("2027-01-01", "2026-12-31")).toBe(1);
    expect(open("2028-03-01", "2028-02-28")).toBe(2);
    expect(open("2027-03-01", "2027-02-28")).toBe(1);
  });

  it("is null for an expired or a converted quote", () => {
    expect(open("2026-08-30", "2026-08-31")).toBeNull();
    const converted = { orderId: "SO-1", validUntil: "2026-09-30" };
    expect(daysToExpiry("2026-09-30", "2026-08-31", quoteStatus(converted, "2026-08-31"))).toBe(
      null,
    );
  });
});
