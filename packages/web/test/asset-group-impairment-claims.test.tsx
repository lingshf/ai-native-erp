// FAMA-55 (D1192 AC 6, S63 rules 27, 31): every contrast typed into the page shows exactly the
// claim wording of its own `result.claims` — the shared text, never another value's — beside its
// own figures, and the fixed ASBE 8 note that a recognised loss is never reversed. The page calls
// L the shortfall before allocation, never the impairment loss; what is recognised is L − N.
import {
  assetGroupImpairmentClaimFigures,
  assetGroupImpairmentClaimText,
  assetGroupImpairmentPrinciple,
} from "@erp/core/contracts/asset-group-impairment";
import {
  type AssetGroupImpairmentContrast,
  fa28AssetGroupImpairment,
  fa28Contrasts,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { assetGroupImpairmentEn as en } from "../src/asset-group-impairment/asset-group-impairment-labels-en.ts";
import { assetGroupImpairmentZh as zh } from "../src/asset-group-impairment/asset-group-impairment-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import type { Language } from "../src/ui/labels.ts";
import {
  assetRow,
  fill,
  open,
  rowCount,
  shown,
  summaryOf,
  type Text,
} from "./asset-group-impairment-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, AssetGroupImpairmentContrast][] = [
  ["sample", fa28AssetGroupImpairment],
  ...Object.entries(fa28Contrasts),
];

/** The claim notes a contrast's expected claims choose, as the page words them. */
function notesOf({ inputs, expected }: AssetGroupImpairmentContrast, language: Language) {
  const format = (value: string) => decimalText(value, language);
  const figures = assetGroupImpairmentClaimFigures(expected, inputs, format);
  const text = assetGroupImpairmentClaimText(language, expected.claims, figures);
  return Object.values(text).filter((note) => note !== "");
}

const zhText = (value: string) => decimalText(value, "zh");
const isZero = (value: string) => value === "0.00";
/** The loss cells in the accent colour: every nonzero loss, never a zero one. */
const accentedLosses = () =>
  [...document.querySelectorAll(".agi-table td.agi-emphasis:not(.agi-limit)")].length;
/** Says the shortfall `amount` is an impairment loss, which the page must never do. */
const lossLabelled = (amount: string) =>
  new RegExp(`减值损失\\s*${amount.replaceAll(".", "\\.")}`, "u");

/** Fills case `name` in and checks the summary's L, N and recognised L − N. */
async function expectShortfall(name: keyof typeof fa28Contrasts, recognised: string) {
  await open();
  fill(fa28Contrasts[name].inputs);
  const { loss, unallocated } = fa28Contrasts[name].expected;
  expect(summaryOf(zh["agi.loss"])).toBe(zhText(loss));
  expect(summaryOf(zh["agi.unallocated"])).toBe(zhText(unallocated));
  expect(summaryOf(zh["agi.recognised"])).toBe(recognised);
  expect(shown()).toContain(`分摊前差额 ${zhText(loss)}`);
  expect(shown()).toContain(`实际确认的减值为 ${recognised}`);
  expect(shown()).not.toMatch(lossLabelled(zhText(loss)));
  const labels = [...document.querySelectorAll(".agi-summary dt")].map((dt) => dt.textContent);
  expect(labels).not.toContain("减值损失");
}

describe("FAMA-55 claim notes per contrast (rule 31)", () => {
  it.each(cases)("%s: only its own claims' wording, its own figures", async (_name, contrast) => {
    await open();
    fill(contrast.inputs);
    const own = notesOf(contrast, "zh");
    for (const note of own) expect(shown()).toContain(note);
    const others = cases.flatMap(([, other]) => notesOf(other, "zh"));
    for (const note of others.filter((note) => !own.includes(note)))
      expect(shown()).not.toContain(note);
    expect(shown()).toContain(assetGroupImpairmentPrinciple("zh"));
    const { expected, inputs } = contrast;
    expect(summaryOf(zh["agi.groupCarrying"])).toBe(zhText(expected.groupCarrying));
    expect(summaryOf(zh["agi.goodwillLoss"])).toBe(zhText(expected.goodwillLoss));
    expect(summaryOf(zh["agi.assetLossTotal"])).toBe(zhText(expected.assetLossTotal));
    expect(rowCount()).toBe(inputs.assets.length);
    const losses = expected.losses.map((_loss, at) => assetRow(at + 1)?.[2]);
    expect(losses).toEqual(expected.losses.map(zhText));
    expect(accentedLosses()).toBe(expected.losses.filter((loss) => !isZero(loss)).length);
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's claims and the ASBE 8 note in %s", async (language, t) => {
    await open("?sample=FA-28", [], t as Text);
    for (const note of notesOf(fa28AssetGroupImpairment, language)) expect(shown()).toContain(note);
    expect(shown()).toContain(assetGroupImpairmentPrinciple(language));
    expect(shown()).not.toContain("IAS 36");
  });

  it("the ASBE 8 note says a recognised loss is never reversed, and nothing says it may be", async () => {
    await open("?sample=FA-28");
    expect(assetGroupImpairmentPrinciple("zh")).toContain("企业会计准则第8号");
    expect(shown()).toContain("资产减值损失一经确认，在以后会计期间不得转回");
    expect(shown()).not.toMatch(/可以转回|以后期间转回/u);
  });

  it("6: 分摊前差额 1,600,000.00, recognised 1,000,000.00; L is never the impairment loss", async () => {
    await expectShortfall("allCapped", "1,000,000.00");
    expect([1, 2, 3].map((n) => assetRow(n)?.[4])).toEqual(Array(3).fill(zh["agi.capped"]));
  });

  it("17: 分摊前差额 50.00, recognised 0.00; the asset with no room bears nothing", async () => {
    await expectShortfall("noRoom", "0.00");
    expect(assetRow(1)).toEqual(["100.00", "120.00", "0.00", "100.00", zh["agi.noRoom"]]);
    expect(shown()).not.toContain("减到下限");
    expect(shown()).not.toMatch(/不低于其?下限/u);
    expect(shown()).toContain("账面价值已不高于下限的资产不抵减、保持原值");
  });
});
