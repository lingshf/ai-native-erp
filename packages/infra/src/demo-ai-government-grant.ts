import {
  type GovernmentGrantColumns,
  type GovernmentGrantContext,
  governmentGrantClaimText,
  governmentGrantResidual,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<GovernmentGrantContext, "input" | "result">;
interface Words {
  readonly basis: (years: number) => string;
  readonly firstYear: (row: GovernmentGrantColumns) => string;
  readonly totals: (row: GovernmentGrantColumns) => string;
  readonly separator: string;
}

const words: Record<DemoLanguage, Words> = {
  zh: {
    basis: (years) =>
      `总额法按原价减残值计提折旧，补助作为递延收益在 ${years} 年内同进度摊销；净额法把补助从资产中扣除，只按余额计提折旧。`,
    firstYear: (row) =>
      `第 1 年总额法折旧 ${row.grossDepreciation} 元，递延收益摊销 ${row.release} 元，净影响 ${row.grossNet} 元；净额法折旧 ${row.netDepreciation} 元。`,
    totals: (row) =>
      `合计：总额法折旧 ${row.grossDepreciation} 元，摊销 ${row.release} 元，净影响 ${row.grossNet} 元；净额法折旧 ${row.netDepreciation} 元。`,
    separator: "",
  },
  en: {
    basis: (years) =>
      `Gross method: depreciate C − R and release the grant over ${years} years; net method: deduct the grant from the asset first.`,
    firstYear: (row) =>
      `Year 1: gross depreciation ${row.grossDepreciation}, release ${row.release}, net effect ${row.grossNet}; net-method depreciation ${row.netDepreciation}.`,
    totals: (row) =>
      `Totals: gross depreciation ${row.grossDepreciation}, release ${row.release}, net effect ${row.grossNet}; net-method depreciation ${row.netDepreciation}.`,
    separator: " ",
  },
};

// The task book's teaching paragraph: presentation differs; profit is the same, rounding aside.
const principles = {
  zh: "会计原理：与资产相关的政府补助可用总额法（确认递延收益，在资产使用期内分期计入其他收益）或净额法（冲减资产账面价值）。两种方法列报不同；按精确金额，每年对利润的影响相同，按分舍入后个别年度可差几分，合计相同。本页只计算，不记账。",
  en: "Accounting principles: an asset grant is shown gross (deferred income released to other income) or net (deducted from the asset). At exact amounts each year's profit effect is the same; cent rounding may move a few cents between years; the totals agree. Nothing is posted.",
};

/** The figures and claims in the task book's order: basis, year 1, totals, then the claims. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  const said = words[language];
  const claims = governmentGrantClaimText(language, result.claims, {
    netBase: result.totals.netDepreciation,
    residual: governmentGrantResidual(input),
  });
  return [
    said.basis(result.years),
    said.firstYear(result.firstYear),
    said.totals(result.totals),
    claims.effect,
    claims.grossNegative,
    claims.coverage,
  ]
    .filter(Boolean)
    .join(said.separator);
}

/**
 * FAMA-52 (D1173 ③): the demo interpretation of FA-26, quoting only the context's own figures.
 * Every claim is the sentence government-grant-claim-text.ts gives for `result.claims`, the same
 * words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoGovernmentGrant(context: Context): Script {
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${sentences("zh", context)}`,
      principles: principles.zh,
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${sentences("en", context)}`,
      principles: principles.en,
    },
  };
}
