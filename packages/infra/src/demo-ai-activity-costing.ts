import type { ActivityCostingContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Figures = Extract<ActivityCostingContext["result"], { status: "value" }>;
type Product = Figures["products"][number];
type Verdict = Extract<Product["traditional"], { status: "value" }>["verdict"];

const verdicts: Record<DemoLanguage, Record<Verdict, string>> = {
  zh: { undercosted: "传统法低估", overcosted: "传统法高估", even: "两种方法持平" },
  en: {
    undercosted: "the labor-hour method undercosts",
    overcosted: "the labor-hour method overcosts",
    even: "both methods agree on",
  },
};

/** One product's two unit costs, its name quoted once so ten 40-character names stay short. */
function productSentence(language: DemoLanguage, product: Product): string {
  const abc = demoAmount(product.abcUnitCost);
  const { traditional } = product;
  if (traditional.status !== "value")
    return language === "zh"
      ? `${product.name} 作业成本法单位成本 ${abc} 元（无直接人工工时，传统法不适用）`
      : `${product.name} costs ${abc} yuan a unit by activities (no labor hours, so no traditional cost)`;
  const verdict = `${verdicts[language][traditional.verdict]} ${product.name}`;
  const old = demoAmount(traditional.unitCost);
  return language === "zh"
    ? `${verdict}：作业成本法单位成本 ${abc} 元，传统法 ${old} 元`
    : `${verdict}: ${abc} yuan a unit by activities, ${old} by labor hours`;
}

/** Cents as a BigInt, for ordering the two-place differences without Number (D911 ①). */
const cents = (amount: string) => BigInt(amount.replace(".", ""));
const difference = ({ traditional }: Product) =>
  traditional.status === "value" ? cents(traditional.difference) : 0n;

/**
 * The products the answer names (D933 ⑦): every one when there are two at most, else the most
 * undercosted and the most overcosted (or the first when no product has a traditional cost).
 */
export function keyProducts(products: readonly Product[]): readonly Product[] {
  if (products.length <= 2) return products;
  const [first] = products;
  if (!first) return [];
  const pick = (better: (a: bigint, b: bigint) => boolean) =>
    products.reduce((kept, product) =>
      better(difference(product), difference(kept)) ? product : kept,
    );
  const under = pick((a, b) => a > b);
  const over = pick((a, b) => a < b);
  const keys = [under, over].filter((product) => difference(product) !== 0n);
  return keys.length ? [...new Set(keys)] : [first];
}

function figuresSentence(language: DemoLanguage, { products }: Figures): string {
  const named = keyProducts(products);
  const sentences = named.map((product) => productSentence(language, product));
  const others = products.length - named.length;
  if (others)
    sentences.push(
      language === "zh" ? `其余 ${others} 种见页面表格` : `${others} more in the table`,
    );
  return language === "zh" ? `${sentences.join("；")}。` : `${sentences.join("; ")}. `;
}

/**
 * FAMA-15 (D923, D933 ⑦): the demo interpretation of activity-based costing, quoting the context's
 * own unit costs; within 1,200 characters for any valid input. An invalid result has no figures,
 * so only the general explanation is given.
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
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${filled("en")}Activity-based costing allocates overhead by each activity's driver; the traditional method uses one labor-hour rate, so small-batch products with many setups and inspections but few labor hours are undercosted.`,
      principles:
        "Management accounting principles: cause and effect — overhead should follow the activity drivers that cause it; when the allocation base does not match the cost driver, product costs are distorted and so are pricing and product-mix decisions.",
    },
  };
}
