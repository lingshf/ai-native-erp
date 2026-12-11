import type { InvestmentCenterContext } from "@erp/core/application";
import { investmentCenterClaims } from "@erp/core/contracts/investment-center";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Result = InvestmentCenterContext["result"];
type Figures = Exclude<Result, { status: "invalid" }>;
type WithProject = Figures & {
  project: NonNullable<Figures["project"]>;
  after: NonNullable<Figures["after"]>;
  decision: NonNullable<Figures["decision"]>;
};

const word = (language: DemoLanguage, accept: string) =>
  language === "zh" ? (accept === "accept" ? "接受" : "拒绝") : accept;

/** The centre now: ROI as margin × turnover, and its residual income ("20.00", "50000.00"). */
function currentSentence(language: DemoLanguage, { current }: Figures) {
  const { margin, turnover, roi, residualIncome } = current;
  return language === "zh"
    ? `本中心现在的投资报酬率为 ${roi}%（销售利润率 ${margin}% × 资产周转率 ${turnover} 次），剩余收益 ${residualIncome} 元。`
    : `The centre's ROI now is ${roi}% (a margin of ${margin}% × a turnover of ${turnover} times), and its residual income is ${residualIncome}. `;
}

/** The project and the centre after it ("19.54", "9000.00"), then each measure's decision. */
function projectSentence(language: DemoLanguage, { project, after, decision }: WithProject) {
  const byRoi = word(language, decision.byRoi);
  const byRi = word(language, decision.byResidualIncome);
  return language === "zh"
    ? `项目投资报酬率 ${project.roi}%，项目剩余收益 ${project.residualIncome} 元；接受后投资报酬率为 ${after.roi}%。按投资报酬率：${byRoi}；按剩余收益：${byRi}。`
    : `The project's ROI is ${project.roi}% and its residual income ${project.residualIncome}; after it the ROI is ${after.roi}%. By ROI: ${byRoi}; by residual income: ${byRi}. `;
}

/**
 * Only when the two measures disagree, in the direction they disagree. Rejecting a project that
 * breaks even exactly costs the company no residual income, so it is no goal incongruence
 * (D1158 ⑥, from `investmentCenterClaims` alone).
 */
function conflictSentence(
  language: DemoLanguage,
  { decision }: WithProject,
  { rate, breaksEven }: { rate: string; breaksEven: boolean },
) {
  if (!decision.goalConflict) return "";
  if (decision.byRoi === "accept")
    return language === "zh"
      ? `两种指标给出相反的决定：项目报酬率低于公司要求的 ${rate}%，但不低于本中心现在的报酬率，按投资报酬率考核的经理会接受一个对公司不利的项目。`
      : `The two measures disagree: the project earns less than the company's required ${rate}% but not less than the centre's ROI now, so a manager judged by ROI would accept a project that is bad for the company.`;
  if (breaksEven)
    return language === "zh"
      ? `两种指标给出相反的决定：项目报酬率恰好等于公司要求的 ${rate}%，扣除资本的要求报酬后剩余收益为 0，接受它不改变剩余收益；按投资报酬率考核的经理会拒绝它，这不减少公司的剩余收益，不是目标不一致。`
      : `The two measures disagree: the project earns exactly the company's required ${rate}%, so after the required return on its capital its residual income is 0 and accepting it leaves residual income unchanged; a manager judged by ROI would turn it down, which costs the company no residual income, so it is not goal incongruence.`;
  return language === "zh"
    ? `两种指标给出相反的决定：项目报酬率不低于公司要求的 ${rate}%，但低于本中心现在的报酬率，按投资报酬率考核的经理会拒绝它，这就是目标不一致。`
    : `The two measures disagree: the project earns at least the company's required ${rate}% but less than the centre's ROI now, so a manager judged by ROI would turn it down: goal incongruence.`;
}

function filled(language: DemoLanguage, result: Result, inputs: InvestmentCenterContext["inputs"]) {
  if ("status" in result) return "";
  const now = currentSentence(language, result);
  if (!result.project || !result.after || !result.decision) return now;
  const withProject = result as WithProject;
  const conflict = {
    rate: inputs.requiredRate,
    breaksEven: investmentCenterClaims(inputs).projectBreaksEven,
  };
  return (
    now + projectSentence(language, withProject) + conflictSentence(language, withProject, conflict)
  );
}

/**
 * FAMA-26 (D1007): the demo interpretation of an investment centre, quoting the context's own
 * figures and stating only what they show. A half-filled project has no figures: only the general
 * text is given.
 */
export function demoInvestmentCenter({
  inputs,
  result,
}: Pick<InvestmentCenterContext, "inputs" | "result">): Script {
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh", result, inputs)}`,
      principles:
        "会计原理：投资中心对利润和占用的资产都负责。投资报酬率 = 销售利润率 × 资产周转率，与 FA-5 的杜邦分解同一思路。剩余收益 = 营业利润 − 平均经营资产 × 要求的最低报酬率，项目报酬率高于公司要求时增加、恰好等于时不变，因此能避免目标不一致；但它是金额，受中心规模影响，不宜跨规模比较。",
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${filled("en", result, inputs)}`.trimEnd(),
      principles:
        "Accounting principles: an investment centre answers for both its profit and the assets it uses. ROI = margin × turnover, the same idea as FA-5's DuPont analysis. Residual income = operating income − average operating assets × the required rate; it rises with any project earning more than the required rate and is unchanged by one earning exactly that rate, so it avoids goal incongruence, but as an amount it grows with the centre's size and does not compare centres of different sizes.",
    },
  };
}
