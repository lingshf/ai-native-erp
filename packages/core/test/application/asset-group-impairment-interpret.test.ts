// FAMA-55 (D1192 ③④) AC 6: the interpret scope's whitelist (eight result keys, six claims), each
// claim value's words against the 三端措辞 table — what it says and what it never says, cases 6
// and 17 quoting the shortfall and the impairment recognised — the fixed ASBE 8 "may not be
// reversed" note, and one calculation per request (S62 rule 30).
import {
  type AssetGroupImpairmentInput,
  assetGroupImpairmentClaimFigures,
  assetGroupImpairmentClaimText,
  assetGroupImpairmentContextResult,
  assetGroupImpairmentPrinciple,
} from "@erp/core/application";
import {
  fa28Contrasts as contrasts,
  fa28FieldErrors as errors,
  fa28AssetGroupImpairment as fa28,
} from "@erp/core/textbook";
import { beforeAll, describe, expect, it, vi } from "vitest";
import {
  assetGroupImpairmentInstructions,
  assetGroupImpairmentScope,
} from "../../src/application/ai-interpret-scopes/asset-group-impairment.ts";
import { type MarkedClaim as Claim, markers } from "../support/asset-group-claim-markers.ts";
import { figuresOf } from "../support/asset-group-impairment.ts";

type Language = "zh" | "en";
const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "assetGroupImpairment", input },
    teaching: false,
    language,
  }) as const;
/** The page's digit grouping, so the words read as the task book quotes them. */
const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");

function claimText(language: Language, input: AssetGroupImpairmentInput) {
  const result = assetGroupImpairmentContextResult(figuresOf(input));
  const figures = assetGroupImpairmentClaimFigures(result, input, grouped);
  return assetGroupImpairmentClaimText(language, result.claims, figures);
}
const fullText = (language: Language, input: AssetGroupImpairmentInput) =>
  Object.values(claimText(language, input)).join("");

/** The words of the result's own value appear; those of every other value do not. */
function expectOnlyOwnWords(language: Language, input: AssetGroupImpairmentInput) {
  const text = fullText(language, input);
  const { claims } = figuresOf(input);
  for (const claim of Object.keys(markers[language]) as Claim[]) {
    for (const [value, words] of Object.entries(markers[language][claim])) {
      if (words !== null) expect(text.includes(words)).toBe(value === claims[claim]);
    }
  }
  if (claims.goodwill === "absent") expect(text).not.toMatch(/商誉|goodwill/iu);
}

const cases: [string, AssetGroupImpairmentInput][] = [
  ["1", fa28.inputs],
  ...Object.entries(contrasts).map(([name, { inputs }]): [string, AssetGroupImpairmentInput] => [
    name,
    inputs,
  ]),
];
const never = [
  /转回|revers/iu,
  /IAS/u,
  /两者相加|取较低者|lower of/u,
  /计入商誉|营业外支出|一起分摊/u,
  /都已减到下限|都减到了下限|written down to (?:their|its) floor/u,
  /需要单独计提|已确认减值 |减值损失 \d/u,
];

describe("FA-28 claim words (三端措辞)", () => {
  it.each(cases)("case %s says only its own values' words, in Chinese and English", (_, input) => {
    for (const language of ["zh", "en"] as const) {
      expectOnlyOwnWords(language, input);
      for (const words of never) expect(fullText(language, input)).not.toMatch(words);
    }
  });

  it("quotes each value's figures as the table gives them", () => {
    expect(claimText("zh", contrasts.fairValue.inputs).basis).toBe(
      "可收回金额 4,200,000.00 取公允价值减处置费用后的净额，它高于未来现金流量的现值 4,000,000.00。",
    );
    expect(claimText("zh", fa28.inputs).goodwill).toBe(
      "先冲减商誉 600,000.00，冲完后余下 1,000,000.00 再按账面价值比例分摊到各项资产。",
    );
    expect(claimText("zh", contrasts.partialGoodwill.inputs).goodwill).toBe(
      "差额全部冲减商誉，商誉剩余 200,000.00，其他资产不减值。",
    );
    expect(claimText("zh", contrasts.valueInUseOnly.inputs).basis).not.toContain("3,800,000.00");
    expect(claimText("zh", contrasts.threeRounds.inputs).floor).toMatch(/^有 2 项资产/u);
    expect(claimText("zh", fa28.inputs).impairment).toContain("全部确认为减值损失");
  });

  it("case 6: a shortfall of 1,600,000.00, 1,000,000.00 actually recognised", () => {
    const zh = claimText("zh", contrasts.allCapped.inputs);
    expect(zh.impairment).toBe(
      "资产组账面价值 5,600,000.00 高于可收回金额 4,000,000.00，分摊前差额 1,600,000.00。",
    );
    expect(zh.unallocated).toContain(
      "仍有 600,000.00 无法分摊，不确认；实际确认的减值为 1,000,000.00",
    );
    const en = fullText("en", contrasts.allCapped.inputs);
    expect(en).toContain("shortfall before allocation of 1,600,000.00");
    expect(en).toContain("the impairment actually recognised is 1,000,000.00");
    expect(en).not.toMatch(/impairment loss (?:of )?1,600,000\.00|recognised as impairment/u);
  });

  it("case 17: a shortfall of 50.00, 0.00 recognised, never 'down to the floor'", () => {
    const zh = fullText("zh", contrasts.noRoom.inputs);
    expect(zh).toContain("分摊前差额 50.00");
    expect(zh).toContain("实际确认的减值为 0.00");
    expect(zh).toContain("下限不低于账面价值时为 0");
    expect(zh).not.toMatch(/减值损失 50\.00|减到了?下限/u);
  });

  it("case 17 keeps 100.00 under its 120.00 floor, so no text says every asset ends at its floor", () => {
    const notes = [
      assetGroupImpairmentPrinciple("zh"),
      assetGroupImpairmentPrinciple("en"),
      assetGroupImpairmentInstructions,
    ];
    for (const note of notes) expect(note).not.toMatch(/不低于其?下限|none below its floor/u);
    expect(notes[0]).toContain(
      "抵减额不超过其账面价值高出下限的部分，账面价值已不高于下限的资产不抵减、保持原值",
    );
    expect(notes[1]).toContain("each by at most max(0, carrying amount − floor)");
    expect(notes[2]).toContain("at most max(0, carrying amount − floor)");
  });

  it("the fixed note cites China's ASBE 8 for 'may not be reversed', never IAS 36", () => {
    const zh = assetGroupImpairmentPrinciple("zh");
    expect(zh).toContain("中国《企业会计准则第8号——资产减值》");
    expect(zh).toContain("资产减值损失一经确认，在以后会计期间不得转回");
    expect(assetGroupImpairmentPrinciple("en")).toMatch(
      /^Under China's ASBE 8,.*may not be reversed/u,
    );
    for (const language of ["zh", "en"] as const) {
      expect(assetGroupImpairmentPrinciple(language)).not.toMatch(/IAS/u);
    }
  });
});

describe("FA-28 interpret scope (D1192 ④)", () => {
  it("the context result is the whitelist: exactly eight keys and six claims", async () => {
    const context = await assetGroupImpairmentScope.read(undefined, request(fa28.inputs) as never);
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect(Object.keys(context.input)).toEqual([
      "goodwill",
      "groupNetFairValue",
      "valueInUse",
      "assets",
    ]);
    expect(Object.keys(context.result)).toEqual([
      "recoverable",
      "groupCarrying",
      "loss",
      "goodwillLoss",
      "assetLossTotal",
      "unallocated",
      "assetCount",
      "claims",
    ]);
    expect(Object.keys(context.result.claims)).toEqual([
      "basis",
      "impairment",
      "goodwill",
      "floor",
      "cappedCount",
      "unallocated",
    ]);
    expect(JSON.stringify(context)).not.toMatch(/"status"|"rows"|"rounds"/u);
  });

  it("the Copilot claims instruction reads result.claims: case 6's shortfall and recognised", async () => {
    const context = await assetGroupImpairmentScope.read(
      undefined,
      request(contrasts.allCapped.inputs, "en") as never,
    );
    const instruction = assetGroupImpairmentScope.claims(context);
    expect(instruction).toContain("shortfall before allocation of 1600000.00");
    expect(instruction).toContain("the impairment actually recognised is 1000000.00");
    expect(instruction).not.toContain("all recognised as impairment loss");
  });
});

/** Fresh modules whose claim gate counts its calls: one call is one calculation. */
async function countingModules() {
  const gate = "../../src/contracts/asset-group-impairment-claims.ts";
  const calls = { count: 0 };
  vi.resetModules();
  vi.doMock(gate, async (original) => {
    const actual =
      await original<typeof import("../../src/contracts/asset-group-impairment-claims.ts")>();
    return {
      ...actual,
      assetGroupImpairmentClaims: (
        ...args: Parameters<typeof actual.assetGroupImpairmentClaims>
      ) => {
        calls.count += 1;
        return actual.assetGroupImpairmentClaims(...args);
      },
    };
  });
  const application = await import("../../src/application/index.ts");
  const scope = await import("../../src/application/ai-interpret-scopes/asset-group-impairment.ts");
  vi.doUnmock(gate);
  return { calls, application, scope: scope.assetGroupImpairmentScope };
}

describe("FA-28 interpret calculates once (S62 rule 30)", () => {
  let modules: Awaited<ReturnType<typeof countingModules>>;
  beforeAll(async () => {
    modules = await countingModules();
  });

  it("accepts only validates and rejects field issues, an attached result or extra keys", () => {
    const { calls, scope } = modules;
    calls.count = 0;
    expect(scope.accepts(request(fa28.inputs) as never)).toBe(true);
    expect(scope.accepts(request(errors.threePlaces) as never)).toBe(false);
    expect(scope.accepts(request({ ...fa28.inputs, result: fa28.expected }) as never)).toBe(false);
    expect(scope.accepts(request({ ...fa28.inputs, count: "3" }) as never)).toBe(false);
    expect(calls.count).toBe(0);
  });

  it("a valid request is calculated exactly once on its way to the model", async () => {
    const { calls, application } = modules;
    const { AiInterpretService, readInterpretContext } = application;
    const port = { complete: async () => "answer" };
    const valid = request(fa28.inputs);
    const reads = { context: () => readInterpretContext(undefined as never, valid as never) };
    calls.count = 0;
    const answer = await new AiInterpretService(reads, port as never).interpret(valid as never);
    expect(answer).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(1);
  });
});
