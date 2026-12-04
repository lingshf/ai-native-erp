// FAMA-13 (D904 ③, reviews 6197743205 / 6197825654): the IRR is shown to two places by the exact
// sign of the net present value at each half point, and an exact root ends the search at once.
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { calculateCapitalBudget } from "@erp/core/application";

const irr = (initialInvestment: string, flow: string) => {
  const value = calculateCapitalBudget({
    initialInvestment,
    discountRate: "10",
    cashFlows: [flow],
  });
  if (value.status !== "result") throw new Error(JSON.stringify(value.issues));
  return value.irr;
};

describe("internal rate of return: half points", () => {
  it.each([
    ["100000", "117225", "17.23"], // exactly 17.225%: half rounds away from zero
    ["1000000", "1172249.99", "17.22"], // 17.224999%
    ["1000000", "1172250.01", "17.23"], // 17.225001%
    ["100000", "100005", "0.01"], // exactly 0.005%
    ["1000000", "1000049.99", "0.00"], // 0.004999%
    ["100000", "99995", "-0.01"], // exactly −0.005%, never 0.00
    ["1000000", "999950.01", "0.00"], // −0.004999%, without a minus sign
  ])("%s → %s shows %s%", (investment, flow, rate) => {
    expect(irr(investment, flow)).toEqual({ status: "value", rate });
  });
});

/** Investment and one year's flow in cents, and the expected outcome. */
const endpointCases: readonly [string, string, string][] = [
  ["10000", "100", "-99.00"], // exactly −99%, the searched range's lower end
  ["10000", "110000", "1000.00"], // exactly +1,000%, its upper end
  ["10000", "101", "-98.99"], // exactly −98.99%, one step inside
  ["30000", "301", "-99.00"], // −98.99667%, not on a grid point
  ["30000", "329999", "1000.00"], // 999.99667%
  ["20000", "219999", "1000.00"], // exactly 999.995%, a half point just inside
  ["10000", "99", "outOfRange"], // −99.01%
  ["30000", "299", "outOfRange"], // −99.00333%
  ["10000", "110001", "outOfRange"], // 1,000.01%
];
const irrModule = new URL("../../src/contracts/capital-budgeting-irr.ts", import.meta.url).href;

describe("internal rate of return: the range's ends", () => {
  // A loop that never ends would block Vitest's own timer, so the cases run in a child process
  // that is killed after five seconds.
  it("ends the search on and next to −99% and +1,000%", () => {
    const script = `const { internalRateOfReturn } = await import(${JSON.stringify(irrModule)});
      const cases = ${JSON.stringify(endpointCases)};
      const shown = cases.map(([investment, flow]) => {
        const irr = internalRateOfReturn(BigInt(investment), [BigInt(flow)]);
        return irr.status === "value" ? irr.rate : irr.reason;
      });
      console.log(JSON.stringify(shown));`;
    const child = spawnSync(process.execPath, ["--input-type=module", "-e", script], {
      encoding: "utf8",
      timeout: 5_000,
    });
    expect(child.signal).toBeNull();
    expect(child.stderr).toBe("");
    expect(JSON.parse(child.stdout)).toEqual(endpointCases.map(([, , expected]) => expected));
  });
});
