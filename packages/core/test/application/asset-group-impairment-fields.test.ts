// FAMA-55 (D1192) AC 3: FA-28's field rules — case 15 one example each, GNF and NF left empty
// being legal, blank equal to empty — and the strict wire schema, which accepts every input the
// page accepts (rule 35) and rejects extra or missing keys and an attached `result`.
import {
  type AssetGroupImpairmentForm,
  type AssetGroupImpairmentInput,
  assetGroupImpairmentForm,
  assetGroupImpairmentInputSchema,
  calculateAssetGroupImpairment,
} from "@erp/core/application";
import { assetGroupImpairmentInput } from "@erp/core/contracts/asset-group-impairment";
import {
  fa28Asset as asset,
  fa28Contrasts as contrasts,
  fa28FieldErrors as errors,
  fa28AssetGroupImpairment as fa28,
  fa28Inputs,
  withFa28,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { codesOf } from "../support/asset-group-impairment.ts";

const sampleForm = assetGroupImpairmentForm(fa28Inputs);
const formOf = (change: Partial<AssetGroupImpairmentForm> = {}): AssetGroupImpairmentForm => ({
  ...sampleForm,
  ...change,
});
/** The sample with asset 1 changed. */
const firstAsset = (carrying: string, netFairValue = ""): Partial<AssetGroupImpairmentForm> => ({
  assets: [{ carrying, netFairValue }, ...sampleForm.assets.slice(1)],
});
const parsed = (input: unknown) => assetGroupImpairmentInputSchema.safeParse(input);
const fails = (input: unknown) => !parsed(input).success;
const messages = (input: unknown) =>
  parsed(input).error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`);

describe("FA-28 field rules (case 15)", () => {
  it.each([
    ["k = 0", { count: "0" }, ["count out_of_range"]],
    ["k = 6", { count: "6" }, ["count out_of_range"]],
    ["k = 2.5", { count: "2.5" }, ["count invalid"]],
    ["CA_1 = 0", firstAsset("0"), ["assets.0.carrying out_of_range"]],
    ["CA_1 left empty", firstAsset(""), ["assets.0.carrying required"]],
    ["NF_1 = 1.234", firstAsset("1000000.00", "1.234"), ["assets.0.netFairValue invalid"]],
    ["PV left empty", { valueInUse: "" }, ["valueInUse required"]],
    ["G = −1", { goodwill: "-1" }, ["goodwill out_of_range"]],
  ] as const)("%s", (_, change, codes) => {
    expect(codesOf(formOf(change))).toEqual(codes);
  });

  it("each field by its own range, every asset cell on its own", () => {
    expect(codesOf(formOf({ goodwill: "" }))).toEqual(["goodwill required"]);
    expect(codesOf(formOf({ goodwill: "1000000000.00" }))).toEqual(["goodwill out_of_range"]);
    expect(codesOf(formOf({ groupNetFairValue: "10000000000.00" }))).toEqual([
      "groupNetFairValue out_of_range",
    ]);
    expect(codesOf(formOf({ valueInUse: "x" }))).toEqual(["valueInUse invalid"]);
    expect(codesOf(formOf({ count: "" }))).toEqual(["count required"]);
    expect(codesOf(formOf({ count: "3.0" }))).toEqual(["count invalid"]);
    expect(
      codesOf(
        formOf({
          assets: [
            { carrying: "  ", netFairValue: "-0.01" },
            { carrying: "1000000000.00", netFairValue: "1000000000.00" },
            { carrying: "0.01", netFairValue: "0" },
          ],
        }),
      ),
    ).toEqual([
      "assets.0.carrying required",
      "assets.0.netFairValue out_of_range",
      "assets.1.carrying out_of_range",
      "assets.1.netFairValue out_of_range",
    ]);
  });

  it("GNF and NF left empty or blank are legal and mean 'cannot be measured'", () => {
    const blank = formOf({
      groupNetFairValue: "  ",
      assets: sampleForm.assets.map(({ carrying }) => ({ carrying, netFairValue: " " })),
    });
    expect(codesOf(blank)).toEqual([]);
    const empty = formOf({ ...blank, groupNetFairValue: "" });
    expect(calculateAssetGroupImpairment(blank)).toEqual(calculateAssetGroupImpairment(empty));
    expect(calculateAssetGroupImpairment(blank)).toMatchObject({
      claims: { basis: "valueInUseOnly", floor: "none" },
    });
  });

  it("no cross-field error: NF above CA, GNF and PV of any size", () => {
    expect(codesOf(formOf(firstAsset("100.00", "999999999.99")))).toEqual([]);
    expect(codesOf(formOf({ groupNetFairValue: "9999999999.99", valueInUse: "0" }))).toEqual([]);
  });

  it("equivalent spellings are the same input: leading zeros, 1.5 and 1.50", () => {
    const same = (change: Partial<AssetGroupImpairmentForm>) =>
      expect(calculateAssetGroupImpairment(formOf(change))).toEqual(
        calculateAssetGroupImpairment(sampleForm),
      );
    same({ goodwill: "0600000", valueInUse: "4000000.0", count: "03" });
    same(firstAsset("1000000", ""));
    expect(codesOf(formOf(firstAsset("1.5", "1.50")))).toEqual([]);
  });
});

describe("FA-28 wire schema", () => {
  it("takes exactly the four keys and two per asset", () => {
    expect(fails({ ...fa28Inputs, result: fa28.expected })).toBe(true);
    expect(fails({ ...fa28Inputs, count: "3" })).toBe(true);
    const { valueInUse: _, ...missing } = fa28Inputs;
    expect(fails(missing)).toBe(true);
    expect(fails(withFa28({ assets: [{ carrying: "1.00" } as never] }))).toBe(true);
    expect(fails(withFa28({ assets: [{ ...asset("1.00"), name: "A" } as never] }))).toBe(true);
    expect(fails(withFa28({ assets: [] }))).toBe(true);
    expect(fails(withFa28({ assets: Array(6).fill(asset("1.00")) }))).toBe(true);
    expect(fails(withFa28({ goodwill: "1".repeat(21) }))).toBe(true);
    expect(fails({ ...fa28Inputs, goodwill: 600000 })).toBe(true);
    expect(fails(withFa28({ groupNetFairValue: undefined as never }))).toBe(true);
  });

  it("reads blank and whitespace as null; keeps leading zeros, 1.5 and 1.50", () => {
    const spelled = withFa28({
      goodwill: "0600000",
      groupNetFairValue: "   ",
      assets: [asset("1.5", ""), asset("01.50", " "), asset("2500000.00")],
    });
    expect(assetGroupImpairmentInputSchema.parse(spelled)).toEqual({
      ...spelled,
      groupNetFairValue: null,
      assets: [asset("1.5"), asset("01.50"), asset("2500000.00")],
    });
  });

  it("carries the page's codes", () => {
    expect(messages(errors.noCarrying)).toEqual(["assets.0.carrying out_of_range"]);
    expect(messages(errors.emptyCarrying)).toEqual(["assets.0.carrying required"]);
    expect(messages(errors.threePlaces)).toEqual(["assets.0.netFairValue invalid"]);
    expect(messages(errors.noValueInUse)).toEqual(["valueInUse required"]);
    expect(messages(errors.negativeGoodwill)).toEqual(["goodwill out_of_range"]);
  });

  it("accepts every input the page accepts (rule 35)", () => {
    const pageForms: AssetGroupImpairmentForm[] = [
      sampleForm,
      ...Object.values(contrasts).map(({ inputs }) => assetGroupImpairmentForm(inputs)),
      formOf({ goodwill: "0600000", valueInUse: "4000000.0", count: "03" }),
      formOf({ groupNetFairValue: " ", ...firstAsset("1.5", "1.50") }),
      formOf(firstAsset("0.01", "  ")),
    ];
    for (const form of pageForms) {
      expect(codesOf(form)).toEqual([]);
      const wire: AssetGroupImpairmentInput = assetGroupImpairmentInput(form);
      expect(parsed(wire).success).toBe(true);
    }
  });
});
