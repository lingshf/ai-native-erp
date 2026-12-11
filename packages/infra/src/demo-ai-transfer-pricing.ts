import type { TransferPricingContext } from "@erp/core/application";
import {
  type ProfitTone,
  type TransferSideTones,
  transferPricingClaims,
} from "@erp/core/contracts/transfer-pricing";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Result = TransferPricingContext["result"];
type Method = NonNullable<Result["negotiated"]>;

/**
 * A profit change worded by its tone from `transferPricingClaims` (D1144), never by the shown
 * sign: a change shown as 0.00 that is not zero is "slightly" up or down before rounding (D1017). A division's zero change is
 * "flat"; "unchanged" is kept for the company total, so case 7b's answer never says it.
 */
function change(language: DemoLanguage, value: string, tone: ProfitTone, company = false) {
  const zh = language === "zh";
  if (tone === "zero" && company) return zh ? "不变" : "unchanged";
  if (tone === "zero") return zh ? "持平" : "flat";
  if (tone === "slightGain") return zh ? "按未舍入值略增" : "slightly up before rounding";
  if (tone === "slightLoss") return zh ? "按未舍入值略减" : "slightly down before rounding";
  const up = tone === "gain";
  const size = up ? value : value.slice(1);
  if (zh) return `${up ? "增加" : "减少"} ${size} 元`;
  return `${up ? "up" : "down"} ${size}`;
}

const refusals = {
  zh: { both: "双方都拒绝", buyer: "买方拒绝", seller: "卖方拒绝" },
  en: { both: "both refuse", buyer: "the buyer refuses", seller: "the seller refuses" },
} as const;

/** Who refuses, if anyone; goal incongruence only when the method's flag says so. */
function decision(language: DemoLanguage, method: Method) {
  const zh = language === "zh";
  const { sellerAccepts, buyerAccepts, goalConflict } = method;
  if (sellerAccepts && buyerAccepts) return zh ? "双方接受，转移。" : "both accept. ";
  let refuser: keyof typeof refusals.zh = "both";
  if (sellerAccepts) refuser = "buyer";
  else if (buyerAccepts) refuser = "seller";
  const who = refusals[language][refuser];
  if (zh) return `${who}，不转移${goalConflict ? "：目标不一致" : ""}。`;
  return `${who}${goalConflict ? ": goal incongruence" : ""}. `;
}

const names = {
  zh: { market: "市价", costPlus: "成本加成价", negotiated: "协商价" },
  en: { market: "Market", costPlus: "Cost-plus", negotiated: "Negotiated" },
} as const;

/** One price ("52.50"): each division's change and the decision. */
function methodSentence(
  language: DemoLanguage,
  name: keyof typeof names.zh,
  method: Method,
  tones: TransferSideTones,
) {
  const seller = change(language, method.sellerGain, tones.seller);
  const buyer = change(language, method.buyerGain, tones.buyer);
  const label = names[language][name];
  return language === "zh"
    ? `${label} ${method.price} 元：卖方利润${seller}，买方利润${buyer}；${decision(language, method)}`
    : `${label} ${method.price}: seller ${seller}, buyer ${buyer}; ${decision(language, method)}`;
}

/** The range ("38.00" to "50.00") and the company's gain ("120000.00"), or that there is none. */
function rangeSentence(language: DemoLanguage, { range }: Result, companyTone: ProfitTone) {
  const { minimumPrice: min, maximumPrice: max, opportunityCostPerUnit: cost } = range;
  const zh = language === "zh";
  if (!range.exists) {
    // The lowest price is exactly above the highest; shown equal only by rounding (D1017).
    const rounded = min === max;
    return zh
      ? `最低价 ${min} 元${rounded ? "按未舍入值高于" : "高于"}最高价 ${max} 元，没有双方都能接受的价格，不转移对公司有利。`
      : `The lowest price ${min} is above the highest ${max}${rounded ? " before rounding" : ""}: no price suits both divisions, and not transferring is better for the company. `;
  }
  const company = change(language, range.companyGain, companyTone, true);
  return zh
    ? `卖方可接受的最低价 ${min} 元（单位变动成本加单位机会成本 ${cost} 元），买方可接受的最高价 ${max} 元（外购价）；内部转移使公司整体利润${company}。`
    : `Lowest price ${min} (variable cost plus ${cost} opportunity cost), highest ${max} (the buyer's outside price); the company's profit from the transfer is ${company}. `;
}

function filled(language: DemoLanguage, result: Result) {
  const claims = transferPricingClaims(result);
  const methods = [
    methodSentence(language, "market", result.market, claims.market),
    methodSentence(language, "costPlus", result.costPlus, claims.costPlus),
    result.negotiated && claims.negotiated
      ? methodSentence(language, "negotiated", result.negotiated, claims.negotiated)
      : "",
  ];
  const closing =
    language === "zh"
      ? "转移价不改变转移本身给公司带来的收益，只决定两个部门各自的利润变化，以及各部门是否接受转移。"
      : "The transfer price does not change what the transfer itself brings the company; it only sets each division's profit change and whether each division accepts.";
  return rangeSentence(language, result, claims.company) + methods.join("") + closing;
}

/**
 * FAMA-27 (D1017): the demo interpretation of a transfer between two profit centres, quoting the
 * context's own figures and stating only what they show.
 */
export function demoTransferPricing({ result }: Pick<TransferPricingContext, "result">): Script {
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh", result)}`,
      principles:
        "会计原理：转移价在利润中心之间分配利润。卖方可接受的最低价 = 单位变动成本 + 单位机会成本（让出外销的边际贡献）；买方可接受的最高价 = 外购价。价格在两者之间时双方都接受，公司整体利润与转移价无关；按全部成本加成定价可能高于外购价，使买方拒绝对公司有利的转移，形成目标不一致。",
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${filled("en", result)}`,
      principles:
        "Accounting principles: a transfer price divides profit between profit centres. The seller's lowest price is variable cost plus the outside contribution given up; the buyer's highest is its outside price. Between them both accept and the company's profit does not depend on the price; a full-cost-plus price above the outside price can make the buyer refuse a transfer good for the company.",
    },
  };
}
