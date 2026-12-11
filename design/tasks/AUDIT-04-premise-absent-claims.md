# AUDIT-04 计算器 ✦ 范围“前提不存在”论断盘点（只交清单）

- S62 第 ② 项（[S62](S62.md#有序-backlogd1146)），设计决定 D1150（PO 提议，待评审）。
- 基线：main `c9970e3`。凡描述现有代码的句子都附基线上核对过的 `path:line`（规则 18）；开工与 rebase 时重核，不符时停下报 PO。
- **只交清单**：不改 `packages/`、`scripts/`，不改测试，不加迁移，bundle 全部 ±0。独立 QA：**需要**（按清单抽查复现，见验收 5）。
- 与 [FAMA-50](FAMA-50-borrowing-costs.md)、FA-19-FIX（[D1148](S62.md#fa-19-fix-设计d1148)）无合并顺序；合并前 rebase 到最新 main，并按下文“所核对的 revision”重放检索。
- 开工前 PR 正文第一行写“任务书：`design/tasks/AUDIT-04-premise-absent-claims.md` @ `<main 上的提交>`”（规则 22）。

## 来由

S61 的 #892、#897 三次发现：Copilot 出站或 ✦ 演示回答把“前提不存在”说成“否”（[S61 回顾问题三](S61.md#问题三布尔判定把前提不存在并入否)）：

- #892 MA-20 用例 10：出站说“完全相同，但不完全相同”（精确相等）；
- #897 FA-22：未做减值测试时出站说 “It is not impaired.”（未测试）；
- #897 FA-19：`couponAtMarket` 从未产生利息调整，出站说“已全部摊销”（从未产生）；演示端同类文案由 FA-19-FIX 处理。

规则 31（D1147 ㉛）自 S62 起约束新任务书，但存量 ✦ 范围没有按“前提不存在”的输入检查过。本项盘点存量，修正按清单在 S63 另立任务。

## 范围

- **盘点对象**：现有 **37 个计算器样例**（`kind: "calculator"`；`core/src/textbook/catalogue-shared.ts:19`，FA 19 个、MA 18 个，检索 A2）各自的 ✦ 范围的三端文本：
  1. **Copilot 出站**：该范围的指令文本（`calculator-instructions.ts:38–73` 汇集的 31 个范围，或 `ai-interpret.ts` 中其余计算器范围的指令）与 `claims?(context)` 钩子（`registry.ts:111`）输出；
  2. **✦ 演示回答**：`packages/infra/src/demo-ai-*.ts` 中该范围的回答主文与教学原则段；
  3. **页面文案**：只记录与 1、2 共用同一判定函数的条件句（AUDIT-01 清单已盘点页面，本项不重做，只在“判定位置”列引用）。
- 账簿样例（7 个）与非计算器范围（报表、往来、凭证等，共 65 − 计算器范围数）**不在范围**；清单首行写明这些范围数与排除理由。
- **什么算“前提不存在”**：一个有条件的论断，其成立前提在本次输入中不存在。按规则 31 的四种：
  - **未测试**（如没有做减值测试、没有填写可选输入）；
  - **从未产生**（如利息调整、借款、亏损在整个期间都没有出现过）；
  - **精确相等**（两个比较对象相等，既非“高于”也非“低于”）；
  - **不适用**（该论断所比较的对象在本例中不存在，如没有一般借款、没有可比产品）。
- 以下**不算**问题，不列 P1/P2：措辞对“前提存在且为否”与“前提不存在”两种情况都真（中性表述，如 FA-19 出站 `bond-payable.ts:92`）；或判定已返回区分这些状态的枚举且三端各按枚举取文。

## 步骤

1. **范围对照**：列出 37 个计算器样例 → ✦ 范围 kind → 出站指令位置 → `claims?` 钩子（有 / 无）→ 判定函数位置（contracts 子路径或 application）→ 演示文件。没有专属 ✦ 范围的样例也列一行写“无”。
2. **论断清单**（每个范围一节，按教材目录顺序）：逐条列出三端中所有依赖结果数据的论断，每条一行：
   - 论断（中文原文 / 英文原文）与出现端（出站 / 演示 / 页面）；
   - 判定来源（`path:line`；“无判定，固定文本”也要写）及取值（布尔 / 枚举值全集）；
   - 四种“前提不存在”状态各自**是否可能出现**（可能 / 不可能，并写理由，如“输入校验要求 > 0，`path:line`”）；
   - 对每个“可能”的状态：输入（优先复用 `core/src/textbook/*-contrasts.ts` 的对照用例，没有时写出最小输入 JSON）、三端在该输入下的**实际文本**、是否为真；
   - 分类（见第 3 步）。
3. **分类**：
   - **P1 缺陷**：在某个可能出现的“前提不存在”状态下，至少一端输出假话或无依据的论断（如说“未减值”“已摊完”“优于”“不需要”）。必须给出复现输入与实际文本。
   - **P2 隐患**：判定把“前提不存在”并入布尔 `false`（或某个枚举值），但三端当前措辞恰好都真。无可见错误，不符合规则 31；记录，修与不修由 PO 在 S63 决定。
   - **N 无问题**：前提不存在的状态不可能出现（附理由与 `path:line`），或已按枚举区分，或措辞中性。
   - **F 已修 / 已立项**：S61 已修的三处（MA-20、FA-22、FA-19 出站）记 F 并附合并 PR 与 `path:line`；FA-19 演示端按下文规则记录。
4. **FA-19 演示端“已摊完”**（[S62 第 54 行规则](S62.md#有序-backlogd1146)）按**所核对的 revision** 如实记录：
   - 该 revision 上 FA-19-FIX 尚未合并：记为“**已立项待修**（FA-19-FIX，D1148），不重复立项”，同时照常列出命中与 `path:line`（`c9970e3` 上为 `packages/infra/src/demo-ai-bond-payable.ts:81`、`:88`），不写“已修”；
   - 该 revision 已含 FA-19-FIX 的合并提交：记为“**已修**”，写出合并 SHA，并在该 revision 上重放检索 A7，核对原句不再出现。
   - 清单不得把任何在所核对 revision 上仍可见的问题记为已修；FA-19 以外的同类命中照常按 P1/P2 分类，不并入 FA-19-FIX。
5. **复现方式**：实际文本必须在所核对 revision 上由现有函数生成，不靠读代码推断。可用不提交的临时脚本调用现有导出（演示回答函数、`calculatorBaseInstructions` 与 `claims?` 钩子），PR 正文贴出脚本内容、运行命令与原始输出摘录；脚本不进 diff。无法运行时（如需要浏览器）写明原因，改由 QA 在页面上复现。
6. **拆分建议**：按 P1 → P2 列出 S63 后续任务建议，每项写所含范围、论断行号与预估改动端（出站 / 演示 / 页面 / 判定函数）。单个后续任务不超过 **6 个范围**，P1 与 P2 不混在一项中；各 P1 行恰好出现在一个建议中。P1 为 0 时写“无 P1，无须立修正项”，P2 仍给出建议。后续任务书由 PO 写，决定号另行申领。
7. **清单位置**：清单写入 `design/tasks/AUDIT-04-inventory.md`（[S62 人员与并行](S62.md#人员与并行) 乙线独占文件）；PR 正文给摘要（P1/P2/N/F 计数、所核对 revision、拆分建议）。

## 检索表（规则 29）

PR 正文按编号逐行回应：原样贴出完整命令（带 revision 与 pathspec），写出**所核对 revision** 上的原始计数。与基线计数不同时说明原因（如 FAMA-50 已合并使范围 +1）。正则未命中不能当作“不存在”的证据：A3–A5 只用来确定要逐个阅读的文件集合。

| # | 用途 | 命令（`<rev>` 为所核对 revision） | `c9970e3` 计数 |
| --- | --- | --- | --- |
| A1 | 解读范围总数 | `git grep -c "kind: z.literal(" <rev> -- packages/core/src/contracts/ai-interpret.ts` | 65 |
| A2 | 计算器样例数 | `git grep -c "\.\.\.calculator" <rev> -- packages/core/src/textbook/catalogue-fa.ts packages/core/src/textbook/catalogue-ma.ts` | 19 + 18 = 37 |
| A3 | 汇集在 `calculatorBaseInstructions` 的范围 | `git grep -n -E "^\s+\w+: joined\(" <rev> -- packages/core/src/application/ai-interpret-scopes/calculator-instructions.ts` | 31 行 |
| A4 | 有 `claims` 钩子的范围文件 | `git grep -l -E "^\s+claims[(:]" <rev> -- packages/core/src/application/ai-interpret-scopes` | 11 个文件 |
| A5 | 判定函数文件 | `git grep -l -E "export function \w+Claims\(" <rev> -- packages/core/src` | 15 个文件（contracts 14、application 1） |
| A6 | 使用判定函数的演示文件 | `git grep -l -E "Claims\(" <rev> -- "packages/infra/src/demo-ai-*.ts"` | 14 个文件 |
| A7 | FA-19 “已摊完”（第 4 步） | `git grep -n -e "已摊完" -e "fully amortised" <rev> -- packages/` | 3（`fa19-bond-payable-contrasts.ts:38` 注释、`demo-ai-bond-payable.ts:81`、`:88`） |

- A2 的每个样例都要在第 1 步对照表中出现一次；A3、A4 之外的计算器范围（指令不在 `calculator-instructions.ts` 或没有 `claims` 钩子）同样逐个阅读，不得因为未命中而跳过。
- A7 中 `fa19-bond-payable-contrasts.ts:38` 是对照用例注释（该例确有摊完的折价），不是用户可见文本，清单写明不计入。

## 冲突域

- **专属**：`design/tasks/AUDIT-04-inventory.md`（新增）。
- **只读**：全部计算器范围的 scope、instructions、contracts 判定函数、`packages/infra/src/demo-ai-*.ts`、对照用例与页面结果组件。
- **不改**：`packages/`、`scripts/`、测试、`scripts/test-shard-weights.json`、`design/decisions.md` 以外的生成文件。发现必须改代码才能完成盘点时停下报 PO。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 第 1 步对照表覆盖所核对 revision 上全部计算器样例（`c9970e3` 为 37 个；FAMA-50 已合并则 38 个），每个样例恰好一行；首行写明所核对 revision 与排除的范围数及理由 | 清单文件 |
| 2 | 每个范围的论断清单列出三端全部有条件论断，四种“前提不存在”状态逐一写“可能 / 不可能”及理由；P1 行都有复现输入与实际文本（第 5 步方式生成） | 清单文件 + PR 正文脚本与输出 |
| 3 | 检索表 A1–A7 逐行回应，命令带 revision 与 pathspec，原始计数原样贴出，与基线不同处说明原因（规则 29） | PR 正文 |
| 4 | FA-19 演示端按第 4 步记录：未含 FA-19-FIX 时为“已立项待修”并列出命中；已含时为“已修”并附合并 SHA 与重放的 A7 计数；没有把仍可见的问题记为已修 | 清单文件 |
| 5 | 独立 QA 抽查：P1 行抽 min(3, P1 数)，用清单输入在所核对 revision 上复现实际文本（页面可见的在真实 Windows Chrome 上看；只在出站的用临时脚本）；P2 与 N 行各抽 min(2, 该类数)，按 `path:line` 确认分类；P1 为 0 时写明“P1 0 行，不适用”。QA 在 Demo 窗口外执行（规则 16） | QA 回执 |
| 6 | 拆分建议符合第 6 步：单项 ≤ 6 个范围，P1、P2 不混，各 P1 行恰好出现一次 | PR 正文 |
| 7 | `git diff --name-only <base>...HEAD` 只有 `design/tasks/AUDIT-04-inventory.md`（及必要的 `design/` 文档链接）；不含 `packages/`、`scripts/`；bundle 与 Full 不适用 | diff |
| 8 | [S62 DoD](S62.md#dod开发任务书共用逐条勾选后才能请求合并) 逐条勾选：规则 13、20、21、24、26、30 与代码、测试、bundle 相关条目写“不适用（只交清单）”；规则 29 按验收 3；规则 31 以本清单为产出 | PR 正文 |

合并后 AUDIT-04 记为“完成：清单已交”；S63 规划按清单立项。

## 性能、可读性、R3

- 不改代码，性能与 bundle 不适用（全部 ±0）。
- 可读性：清单按教材目录顺序，每个范围一节，表头固定（论断 / 端 / 判定 / 四状态 / 复现 / 分类）；中英原文并列，不意译。
- R3：不适用（无界面改动）。迁移：无。

## 不在范围

修改任何出站指令、演示回答、页面文案或判定函数（含 FA-19 演示端，由 FA-19-FIX 处理）；账簿样例与非计算器范围；新增测试；重新盘点 AUDIT-01 已覆盖的页面静态文案。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1150 | AUDIT-04 设计：<br>① 只交清单：盘点全部计算器样例（`c9970e3` 37 个）的 ✦ 范围在 Copilot 出站、✦ 演示回答（及共用判定的页面条件句）中有条件的论断，按规则 31 的四种“前提不存在”状态（未测试、从未产生、精确相等、不适用）逐一判断；不改 `packages/`、`scripts/` 与测试，bundle ±0；<br>② 分类 P1 缺陷（某端说假话，须有在所核对 revision 上由现有函数生成的复现输入与实际文本）/ P2 隐患（判定并入 `false` 但措辞恰好都真）/ N / F（S61 已修三处与 FA-19 演示端）；<br>③ FA-19 演示端按 S62 第 ② 与 ③ 项关系规则：所核对 revision 未含 FA-19-FIX 记“已立项待修”并列命中，已含记“已修”并附合并 SHA 与重放检索；<br>④ 检索表 A1–A7（带 revision 与 pathspec 的命令和原始计数，规则 29），未命中不作为“不存在”的证据；<br>⑤ 拆分建议单项 ≤ 6 个范围，P1、P2 不混；后续任务书由 PO 写，决定号另申领；<br>⑥ 独立 QA 抽查 P1 min(3, n) 行复现、P2 与 N 各 min(2, n) 行核分类，在 Demo 窗口外 | 质量（PO 提议） | 本文；[S61 回顾问题三](S61.md#问题三布尔判定把前提不存在并入否)；D1146；D1147 ㉙ ㉛；D1148；#892、#897 评审；AUDIT-01（D1143）清单结构 |
