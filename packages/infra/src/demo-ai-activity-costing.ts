import type { ActivityCostingContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Figures = Extract<ActivityCostingContext["result"], { status: "value" }>;
type Product = Figures["products"][number];
type Verdict = Extract<Product["traditional"], { status: "value" }>["verdict"];

const verdicts: Record<DemoLanguage, Record<Verdict, (name: string) => string>> = {
  zh: {
    undercosted: (name) => `传统法低估 ${name}`,
    overcosted: (name) => `传统法高估 ${name}`,
    even: (name) => `${name} 两种方法持平`,
  },
  en: {
    undercosted: (name) => `the labor-hour method undercosts ${name}`,
    overcosted: (name) => `the labor-hour method overcosts ${name}`,
    even: (name) => `both methods give ${name} the same cost`,
  },
};

function productSentence(language: DemoLanguage, product: Product): string {
  const abc = demoAmount(product.abcUnitCost);
  const { traditional } = product;
  if (traditional.status !== "value")
    return language === "zh"
      ? `${product.name} 作业成本法单位成本 ${abc} 元（无直接人工工时，传统法不适用）`
      : `${product.name} costs ${abc} yuan a unit by activities (no labor hours, so no traditional cost)`;
  const verdict = verdicts[language][traditional.verdict](product.name);
  const old = demoAmount(traditional.unitCost);
  return language === "zh"
    ? `${product.name} 作业成本法单位成本 ${abc} 元，传统法 ${old} 元，${verdict}`
    : `${product.name} costs ${abc} yuan a unit by activities and ${old} yuan by labor hours: ${verdict}`;
}

function figuresSentence(language: DemoLanguage, figures: Figures): string {
  const products = figures.products.map((product) => productSentence(language, product));
  return language === "zh" ? `${products.join("；")}。` : `${products.join("; ")}. `;
}

/**
 * FAMA-15 (D923): the demo interpretation of activity-based costing, quoting the context's own
 * unit costs; an invalid result has no figures, so only the general explanation is given.
 */
export function demoActivityCosting({ result }: Pick<ActivityCostingContext, "result">): Script {
  const filled = (language: DemoLanguage) =>
    result.status === "value" ? figuresSentence(language, result) : "";
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh")}作业成本法按各作业的动因分配制造费用，传统法只按直接人工工时一个分配率；准备、检验这类按批次发生的作业，小批量产品耗用得多而工时少，所以传统法会低估它的成本。`,
      principles:
        "管理会计原理：成本因果关系——制造费用应按引起它的作业动因分配给产品，分配基础与成本动因不一致时，产品成本会被扭曲，进而影响定价与产品组合决策。",
    },
    en: {
      text: `Demo interpretation: this is a demo template with only these numbers filled in, not a real analysis. ${filled("en")}Activity-based costing allocates overhead by each activity's driver, while the traditional method uses one labor-hour rate; batch activities such as setups and inspections are used heavily by small-batch products that need few labor hours, so the traditional method undercosts them.`,
      principles:
        "Management accounting principles: cause and effect — overhead should follow the activity drivers that cause it; when the allocation base does not match the cost driver, product costs are distorted and so are pricing and product-mix decisions.",
    },
  };
}
