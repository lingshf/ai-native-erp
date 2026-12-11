# AI-LEN-02：MA-5 英文演示回答的长度上限（D990）

- 来源：AUDIT-12 设计评审（#918）中 PO 发现的现存缺口：MA-5 两个理由都为 null 时，英文带会计原理的 ✦ 演示回答可超过 `aiInterpretLimits.answer`（1200）。这个缺口与 AUDIT-12 的改动无关，TL 另立本任务。设计决定 D1162（PO 提议，TL 分配）。
- 基线：main `4b01e60`。前缀 `core/`、`infra/` 分别指 `packages/core/src/`、`packages/infra/src/`。开工时若行号已变，以新 main 上的位置为准，并在 PR 正文写明（规则 18）。
- 规则：D990（演示 AI 回答有长度上限测试）；S61 规则 29（检索表）。
- **开工条件**：须等 [AUDIT-12](AUDIT-12-premise-absent-fa-ma-p2c.md)（D1161）的实现合并到 main 后才开工。两者都改 `infra/demo-ai-flexible-budget.ts` 与 `packages/infra/test/support/demo-answer-cases-calculators.ts` 的 MA-5 部分。本任务在 AUDIT-12 的结果上改，不回退它的任何分支与测试。一个 PR 完成。

## 来由

`demoInterpretAnswer` 的长度不得超过 1200（`core/application/ai-interpret.ts:14`）。超过时解读服务把回答判为不可用。D990 的守护测试（`packages/infra/test/demo-ai-answer-limit.test.ts`）对 MA-5 只测样例、按字段加宽的样例和“每处带舍入标记”的上界。按字段加宽不保持判定，样例会退化成实际产量等于预算产量，所以测到的并不是最长情形。PO 在 `4b01e60` 实测英文、带会计原理（`text + "\n\n" + principles`）：

| 输入 | 长度 |
| --- | --- |
| 样例 `ma5FlexibleBudget.inputs` | 1028 |
| 加宽时保持“两个理由都为 null”（`calculatorCases` 带判定） | 1210 |
| 随机合法输入（种子固定，约 1.5 万组有效输入，取值偏向上下限） | 最长 1243 |
| 结构上界（见设计第 1 节） | 1340 |

中文带会计原理的结构上界为 644，英文不带会计原理为 1118，都在上限内。只有英文带会计原理会超。

## 设计

### 1. 结构上界

回答中随输入变长的只有 7 个金额及其判定词：营业利润的弹性预算差异与销量差异、制造费用总差异、四个制造费用差异。其余文字是固定的。所有输入不超过 10¹²（`core/contracts/flexible-budget.ts:38–41`），`budgetUnits`、`standardHoursPerUnit` 最小 0.000001。由 `core/contracts/flexible-budget-calc.ts` 的公式，各金额的整数位数上限：

| 金额 | 主项 | 整数位上限 |
| --- | --- | --- |
| 营业利润弹性预算差异 | 实际产量 × 单位标准工时 × 分配率 ≤ 10³⁶，加上不超过 10²⁵ 量级的其他项 | 37 |
| 营业利润销量差异 | (实际产量 − 预算产量) × 单位边际（含单位标准工时 × 分配率 ≤ 10²⁴） | 37 |
| 制造费用总差异 | 已分配变动费用 ≤ 10³⁶ 加已分配固定费用 ≤ 10³⁰ | 37 |
| 变动制造费用耗费差异 | 实际变动费用 − 实际工时 × 分配率，舍入后同量级 | 37 |
| 变动制造费用效率差异 | (实际工时 − 标准工时) × 分配率，标准工时 ≤ 10²⁴ | 37 |
| 固定制造费用耗费差异 | 实际 − 预算，各 ≤ 10¹² | 13 |
| 固定制造费用产量差异 | 预算 − 实际产量 / 预算产量 × 预算 ≤ 10³⁰ | 31 |

上界取法：每个金额都按“负号 + 上述位数的 9 + 千分位 + 两位小数”，判定都按 `unfavourable` 且带舍入标记，并带舍入脚注。各金额不能同时取到这些最大值，所以这是宽松上界。任何合法输入的回答都不会比它长。

### 2. 改动（只改英文）

在 `infra/demo-ai-flexible-budget.ts` 中只改英文两处：

1. `overheadNames.en` 改短。句中已写 “Total overhead variance …:”，四个差异都在制造费用之下，不必重复 “overhead … variance”：
   - `variableSpending`：“variable overhead spending variance” → “variable spending”
   - `variableEfficiency`：“variable overhead efficiency variance” → “variable efficiency”
   - `fixedSpending`：“fixed overhead spending variance” → “fixed spending”
   - `fixedVolume`：“fixed overhead volume variance” → “fixed volume”
2. 英文说明句改短。“restates the budget at the actual volume” 的内容会计原理段已经讲过：
   - 改前：“A flexible budget restates the budget at the actual volume: actual less flexible is the control variance (prices, usage and spending), flexible less static is the effect of selling a different volume.”
   - 改后：“Actual less flexible is the control variance; flexible less static is the effect of volume.”

以下都不改：

- 中文 `text`、`principles` 与 `overheadNames.zh`，逐字不变。
- 英文的开头免责句、营业利润一句、D1157 舍入脚注、`principles`。
- 结尾一般句 “ The fixed overhead volume variance only shows capacity used below or above plan; it is not extra spending.” 及 AUDIT-12 的替换句（AUDIT-12 的长度不变式以这句为准）。

单一规则，对所有输入都用短文案。不按长度临时截断，也不加开关。

PO 实测（英文、带会计原理，改前 → 改后）：

| 输入 | 改前 | 改后 |
| --- | --- | --- |
| 结构上界 | 1340 | 1159 |
| 结构上界，不带会计原理 | 1118 | 937 |
| 样例 | 1028 | 847 |
| 加宽保持两个理由为 null | 1210 | 1029 |
| 随机合法输入最长 | 1243 | 1062 |

AUDIT-12 合并后，任一理由非 null 时结尾句会换成不长于原句的短句，上界不会变大。开发须在开工时的 main 上重测结构上界，并在 PR 正文贴出。若超过 1200，停下报 PO。

### 3. 测试

都加在 D990 守护已有的入口中，由 `demo-ai-answer-limit.test.ts` 对中英、带与不带会计原理各测一次：

- **结构上界**：在 `packages/infra/test/support/demo-answer-cases-calculators.ts` 的 MA-5 条目旁加一条 “MA-5 structural bound” 用例，以样例结果为底，把 7 个金额按第 1 节的位数（37、37、37、37、37、13、31）换成最宽的负数，判定都改为 `unfavourable` 且带舍入标记。位数写成具名常量，并注明出处（本节表格）。
- **保持判定的加宽**：MA-5 样例条目改用 `calculatorCases(…, flexibleBudgetClaims)`，使两个理由都为 null 的样例加宽后仍为 null/null。AUDIT-12 已为其他组合加的用例保留。
- **随机**：用固定种子的伪随机数生成器生成至少 2000 组合法输入。每个字段约四成取上下限（10¹²；`budgetUnits`、`standardHoursPerUnit` 取 0.000001），其余随机取位数与小数。断言：
  - 每组的中英、带与不带会计原理的回答都 ≤ 1200；
  - 每个金额的整数位数不超过第 1 节的上限，以验证结构上界的前提。

  种子与组数写在测试中，失败时打印输入。若单独成文件，在 `scripts/test-shard-weights.json` 加键，运行 `node scripts/ci.ts weights-check`。整个测试耗时不超过 2 秒，以 PR 中的本地计时为证。
- **已有断言**：`packages/infra/test/http/ai-interpret-ma-s39.test.ts:109` 的 “variable overhead spending variance −0.01 (even*)” 改为 “variable spending −0.01 (even*)”，意义不变。若 AUDIT-12 合并后的测试中还有其他英文断言引用被改的文字，同样只改文字，并在 PR 正文逐条列出。
- **中文不变**：在已有 MA-5 演示测试中，对样例与上述加宽输入，断言中文回答与改前 main 上逐字相同（可写成改前字符串常量）。

### 4. 检索表（规则 29）

PR 正文按编号逐行回应，原样贴出命令与原始计数。

| 编号 | 检索 | 命令 | 基线与期望 |
| --- | --- | --- | --- |
| S1 | 被改的英文文字 | `git grep -n -F -e "overhead spending variance" -e "overhead efficiency variance" -e "control variance (prices" <rev> -- packages` | `4b01e60` 为 8 条：`demo-ai-flexible-budget.ts` 4 条（`:26`、`:27`、`:28`、`:72`）、`demo-ai-scenario.ts` 3 条、`ai-interpret-ma-s39.test.ts:109` 1 条。改后只剩 `demo-ai-scenario.ts` 3 条（另一范围，不改） |
| S2 | 结尾一般句保留 | `git grep -n -F "The fixed overhead volume variance only shows capacity used below or above plan" <rev> -- packages/infra/src` | 改前改后都为 1 条（`demo-ai-flexible-budget.ts`） |
| S3 | 只改英文 | `git diff <开工 main> <head> -- packages/infra/src/demo-ai-flexible-budget.ts` | 改动行只在 `overheadNames.en` 与 `en.text`；`zh` 与两处 `principles` 无改动 |

## 冲突域

- **专属**：`infra/demo-ai-flexible-budget.ts`（只改英文两处）。
- **共用**：
  - `packages/infra/test/support/demo-answer-cases-calculators.ts`：只改 MA-5 部分，不改其他条目与 `widest`；
  - `packages/infra/test/http/ai-interpret-ma-s39.test.ts`：只改 `:109` 一处文字；
  - `scripts/test-shard-weights.json`：只追加。
- **不改**：
  - `infra/demo-ai-scenario.ts`（另一范围的名称表）；
  - 中文文案与会计原理段；
  - `core/application/ai-interpret.ts` 的上限；
  - `core/contracts/flexible-budget*.ts` 的计算与输入规则；
  - AUDIT-12 的判定、钩子、页面与替换句；
  - 页面与 `packages/web/`。
- 若在“不改”的文件上冲突，说明越界，停下报 PO 与 TL。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 开工条件：AUDIT-12 实现已合并，PR 基于其后的 main | PR 正文写明基线 |
| 2 | 只改英文两处，文字与第 2 节逐字一致；中文与会计原理段逐字不变 | S1–S3 + 测试 |
| 3 | 所有合法输入的 MA-5 演示回答 ≤ 1200：结构上界用例、保持判定的加宽、随机输入都通过；在开工 main 上重测结构上界并贴出 | Full + PR 正文 |
| 4 | 随机测试同时验证各金额位数不超过第 1 节上限；种子固定，耗时 ≤ 2 秒 | 测试 + 计时 |
| 5 | 已有测试的预期只改英文文字，逐条列出 | PR 正文 |
| 6 | 已有的论断测试、✦ 回答测试、隐私测试、D990 长度测试与教材走查都通过 | Full |
| 7 | bundle 全部 ±0（只改 `infra` 与测试） | bundle-measure |
| 8 | **独立 QA**（✦ 英文回答对用户可见）：在 Demo 窗口外、真实 Windows Chrome、演示账套中，以 MA-5 样例与一组上下限输入各点一次英文 ✦，核对新名称与新说明句、结尾一般句仍在、回答完整；中文样例点一次，核对与改前相同。证据为回答原文与截图 | QA 回执 |

## 性能、可读性、R3

- 计算量不变，只换常量文字。
- 可读性：四个差异前已有 “Total overhead variance …:”，短名称不丢信息；删去的“按实际产量重排预算”由会计原理段讲；结尾一般句保留教学要点。
- R3：不涉及数据、迁移与隐私。

## 不在范围

- 其他范围的 ✦ 演示回答是否也有同类“按字段加宽不保持判定”的漏测：本任务不盘点。如开发中发现，记在 PR 正文，报 PO 另立。
- 中文文案与 `demo-ai-scenario.ts` 的英文名称。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1162 | AI-LEN-02（MA-5 英文 ✦ 演示回答长度）：<br>① 以结构上界证明所有合法输入 ≤ 1200：7 个金额按整数位上限（37、37、37、37、37、13、31）取最宽负数，判定都为 `unfavourable` 且带舍入标记；<br>② 只改英文：四个制造费用差异名称去掉 “overhead … variance”，说明句改为 “Actual less flexible is the control variance; flexible less static is the effect of volume.”；中文、会计原理段、结尾一般句与 AUDIT-12 替换句不变；单一规则，不截断、不加开关；改后上界 1159（PO 在 `4b01e60` 实测）；<br>③ D990 守护对 MA-5 加结构上界用例、保持判定的加宽、固定种子的随机输入（≥ 2000 组，同时验证位数上限）；<br>④ 须在 AUDIT-12 实现合并后开工；bundle ±0；需独立 QA | 设计（PO 提议，TL 分配） | D990；D1157；D1161；#918 设计评审；`core/application/ai-interpret.ts:14` |
