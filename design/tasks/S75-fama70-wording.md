# S75 ④：FAMA-70 两处教学措辞（Backlog 19、20，D1288）

- 来源：[S75](S75.md) 有序 Backlog ④（D1283）；[S74](S74.md) Backlog 19、20（#1121 评审 O1、O2）。
- 冲突域：`packages/core/src/contracts/funding-need-forecast-claims.ts`、`-claim-text.ts`、`-calc.ts`；`application/funding-need-forecast.ts` 与 `ai-interpret-scopes/funding-need-forecast.ts`；`infra/src/demo-ai-funding-need-forecast.ts`；`web/src/funding-need-forecast/funding-need-forecast-result.tsx`；MA-29 教材文件与对照；对应测试。不碰 ②、③ 的新页面目录与 `scripts/ci.ts`、workflow。
- 基线：main `ec52483`。下文凡描述现有代码的句子都附该 SHA 上核对过的 `path:line`（规则 18）；开工时在实际 base 上重核。
- PR 正文第一行：`S75 ④ / D1288：FAMA-70 c2 原因句与 F = RE = 0 措辞`
- 适用规则：S63 规则 19、23、27、31（论断只在 claims 一处决定、三个表面只读）；D990（✦ 回答 ≤ 1,200 字符）；D1253（真实 Chrome 自查）；规则 18、29、30、34。
- 复算：[recompute-s75-fama70-wording.py](S75-fama70-wording-evidence/recompute-s75-fama70-wording.py)（输出 [.out.txt](S75-fama70-wording-evidence/recompute-s75-fama70-wording.out.txt)，末行 `ALL MATCH`）。脚本经 importlib 复用 [FAMA-70 复算](FAMA-70-evidence/recompute-fama70.py) 的计算，不另写一套。运行：在脚本目录下 `PYTHONIOENCODING=utf-8 PYTHONDONTWRITEBYTECODE=1 python recompute-s75-fama70-wording.py`。

## 来由

**Backlog 19（c2 缺原因）**：对照用例 c2 销售下降，却仍需外部融资（`FAMA-70-funding-need-forecast.md:100`）。页面只说“销售减少……同比例减少”和“还需外部融资”，学生看不出为什么。

S74 记录 Backlog 19 时的猜测是“释放的经营资产少于留存收益或股利的减少”。**按 c2 的数据，这个猜测不成立**（复算 §1）：

| 项 | c2 |
| --- | --- |
| S0 → S1 | 10,000,000.00 → 9,000,000.00（ΔS = −1,000,000.00） |
| A0、L0 | 2,000,000.00、6,000,000.00 |
| ΔA、ΔL | −200,000.00、−600,000.00 |
| N = ΔA − ΔL | **400,000.00** |
| F、RE（P = 0） | 0.00、0.00 |
| E = N − F − RE | 400,000.00 |

真实原因是：**经营负债比经营资产减少得更多**，净经营资产反而增加。c2 里 F = RE = 0，与留存收益、股利都无关。

这一点对整格成立，不只对 c2：**销售减少且需外部融资 ⇒ N > 0 且 |ΔL| > |ΔA|**。推导：E = N − F − RE > 0，而 F ≥ 0、RE ≥ 0（P ≥ 0、d ≤ 100 %），所以 N > 0。又因 ΔS < 0 时 N = (A0 − L0) × ΔS / S0，N > 0 即 L0 > A0，也就是 |ΔL| > |ΔA|。复算 §3 用 `random.Random(75)` 抽 200,000 组有效输入，反例 0 个。

**Backlog 20（零值分句）**：F = RE = 0 时，现在的 need 句仍说“先由可动用的金融资产 0.00 和留存收益增加 0.00 满足”（`funding-need-forecast-claim-text.ts:43`–`:44`）。这一句没有信息量，还容易让人以为有东西被抵减了。surplus、none 两句同理（`:45`–`:48`；英文 `:67`–`:72`）。

## 设计

### 新论断 `offsets`（规则 27、31：只在 claims 一处决定）

在 `FundingNeedForecastClaims`（`funding-need-forecast-claims.ts:16`–`:19`）加第三个论断：

| 论断 | 取值 | 判定（精确分） |
| --- | --- | --- |
| `offsets` | `"present"` | F + RE > 0 |
| | `"absent"` | F = RE = 0 |

- `fundingNeedForecastClaimValues`（`:7`–`:10`）加 `offsets: ["present", "absent"]`。
- `FundingNeedForecastExact`（`:22`–`:27`）加 `financialAssets` 与 `retainedEarningsIncrease`（bigint 分）。
- `funding-need-forecast-calc.ts:93` 现在传入的 `cents` 里没有 F。F 在输入换算后的 `units.financialAssets` 上，调用处须补上。
- 判定只看精确分，不看显示串（S63 规则 27）。
- 只有一个为 0 时（例如 F = 0、RE > 0），仍用现在带两个数的句子。不为“只省一个”再分支：只省一个时句子不对称，而且分支数翻倍，D990 上界也要重算。
- 文件头注释 `:1`–`:4` 的“Eight of the nine branches are reachable”改为 18 格中可达 14 格（见下表），并写明不可达的理由。

### 原因句（Backlog 19）

只在 **sales = decrease ∧ financing = need** 时插在销售句与融资句之间。由已有论断推出，不新增取值，也不引用新数字：

| 语言 | 句子 |
| --- | --- |
| zh | 经营负债减少得更多，净经营资产反而增加。 |
| en | Spontaneous liabilities fall more, so net operating assets rise. |

- `fundingNeedForecastClaimText`（`:115`–`:122`）在这一格返回 3 句，其余格仍返回 2 句。
- **不引用 ΔA、ΔL 的数字**：曾试过带数字的长句，en + principles 的上界算出 1,241，超过 D990 的 1,200（复算 §4 的前一版）。不带数字的句子由已有论断推出即可成立（来由中的推导），不需要新数字。
- 教学段第 2 句（`:52`、`:76`）不改：它讲的是一般原理，不随样例变化。

### 零值措辞（Backlog 20）

`offsets = absent` 时，去掉“先由……满足”分句：

| 论断 | zh | en |
| --- | --- | --- |
| need | 融资总需求 {N} 全部需外部融资。 | The total financing need of {N} must all be raised externally. |
| surplus | 融资总需求为 {N}，资金剩余 {E}，无需外部融资。 | The total financing need of {N} leaves a surplus of {E}; no external financing is needed. |
| none | 融资总需求为 {N}，外部融资额为 0.00。 | The total financing need is {N}; external financing is 0.00. |

- absent 时 E = N，所以 need 句只引 N，不再重复同一个数。
- surplus 的 {N} 为负（N 带符号，`:18`–`:19`），{E} = |E|，沿用现有约定（`:10`–`:11`）。
- `offsets = present` 的三句与现在逐字相同。

`Language` 接口（`:28`–`:32`）的 `financing` 改为按 `offsets` 再分一层，并加 `reason: string`。实现方式由开发者定，但须满足：**每个格子的文字只由 `claims` 选出**，三个表面（页面、演示回答、Copilot 说明）都调用 `fundingNeedForecastClaimText`，不各自拼句。

### 格子（3 × 3 × 2 = 18，可达 14）

| sales \ financing × offsets | need·present | need·absent | surplus·present | surplus·absent | none·present | none·absent |
| --- | --- | --- | --- | --- | --- | --- |
| increase | MA-29 | d1 | a、w2 | **a2（新）** | b | d3 |
| decrease | **c4（新）** | c2、d5、w3 | c | d2 | 复算随机 | c3 |
| unchanged | 不可达 | 不可达 | e | 不可达 | 不可达 | e2 |

不可达的理由：ΔS = 0 时 N = 0，所以 E = −F − RE ≤ 0。need 两格不可达；surplus·absent 要求 E < 0 而 F = RE = 0，不可达；none·present 要求 F + RE > 0 而 E = 0，不可达。复算 §3 的 200,000 组输入见到全部 14 个可达格，不可达格 0 次。

表中 increase·surplus·present 由 FAMA-70 任务书的 a 与 w2 覆盖（[FAMA-70](FAMA-70-funding-need-forecast.md) `:95`、`:112`，均为增加、资金剩余且 F + RE > 0；#1136 评审 N3 更正，原写“复算随机”）。decrease·none·present 目前没有固定用例，只由复算随机覆盖；本项不为它加固定用例（防止对照表膨胀），由下面的 claims 性质测试覆盖。

### 新增用例

| 用例 | 输入 | 格子 | 用途 |
| --- | --- | --- | --- |
| **c4** | c2 改 P = 5 %、d = 40 %：RE = 270,000.00，E = 130,000.00 | decrease·need·present | 原因句与带两数的 need 句同现；D990 最宽分支的实例 |
| **a2** | 样例改 A0 = 2,000,000.00、L0 = 6,000,000.00、P = 0、F = 0 | increase·surplus·absent | surplus 的 absent 措辞 |

现有对照用例只加 `offsets` 的期望值，输入与数字不变（复算 §2）：MA-29、b、c、e 为 present；c2、c3、d1、d2、d3、d5、w3、e2 为 absent。

### D990 上界（复算 §4）

14 个可达分支 × 每个占位取最宽：

| 口径 | 上界 | 最宽分支 | 余量 |
| --- | --- | --- | --- |
| zh | 379 | decrease·need·present | 821 |
| zh + 原则 | 521 | 同上 | 679 |
| en | 760 | 同上 | 440 |
| en + 原则 | **1,175** | 同上 | **25** |

- need 句的 {E} 收紧到 ≤ M（14 字符）：E ≤ N ≤ M。现在的 FAMA-70 上界（366 / 508 / 718 / 1,133，`FAMA-70-evidence/recompute-fama70.out.txt`）里，E 按一般金额宽度算。
- 余量只有 25。**任何人改原因句或 need 句的英文，都须先重跑复算**；在任务书或评审里改一个词也算。
- c2 演示回答实测：zh 421、en 1,017（复算 §5，教学开）。

## 要求

1. 只在 `funding-need-forecast-claims.ts` 判定 `offsets`（规则 27、31）。页面、演示与 Copilot 说明只读 `result.claims`。
2. `fundingNeedForecastClaimText` 按上表返回 2 或 3 句，中英同改。
3. 上下文白名单 `application/funding-need-forecast.ts:27`–`:51` 里“claims exactly two”改为三个论断；`:50` 复制 claims 的那行随之带上 `offsets`。
4. AI 说明 `ai-interpret-scopes/funding-need-forecast.ts:76`–`:115`（claims 说明在 `:91`–`:102`）：写明第三个论断及其两个取值，原因句只在 decrease·need 时说；仍要求逐字使用 claim text，不改写。
5. 演示回答 `infra/src/demo-ai-funding-need-forecast.ts:56`–`:63` 仍只调用 `fundingNeedForecastClaimText`，不自拼。
6. 页面 `web/src/funding-need-forecast/funding-need-forecast-result.tsx:77`–`:90` 把句子映射为 `<p className="fnf-claim">`，key 为句子本身；3 句时多一个 `<p>`，不加新样式。
7. 教材：`textbook/funding-need-forecast-types.ts:17`、`:32` 的 claims 类型随之加 `offsets`；`ma29-funding-need-forecast.ts:37`–`:67` 样例期望加 `offsets: "present"`；`ma29-funding-need-forecast-contrasts.ts:4`、`:36` 及各对照行（c2 在 `:82`）加 `offsets`；新增 c4、a2 两行。
8. 检索表 `infra/test/support/demo-answer-search-scopes.ts:257`–`:260` 登记 c4、a2（规则 29：凡长度测试重算的 scope 都须登记）。
9. 测试用的句式 `infra/test/support/funding-need-forecast-claim-patterns.ts` 增加 need·absent 的句式（`全部需外部融资|must all be raised externally`）和原因句的句式（只在 decrease·need 时出现）。surplus、none 的 absent 句仍命中现有句式，不放宽。
10. FAMA-70 任务书同步：论断表 `:143`–`:154` 加 `offsets` 行，分支表 `:130`–`:138` 改为 18 格 / 14 可达，c2 行 `:100` 与说明 `:118` 加原因句，QA 第 15 行 `:331` 改为三论断。只改事实，不改当时的决定。
11. 不加迁移，不改字段规则、计算公式与显示数字。

## 测试

| 用例 | 文件 | 断言 |
| --- | --- | --- |
| t1 论断 | `core/test/application/funding-need-forecast.test.ts` | MA-29、c2、c4、a2 及全部现有对照的 `offsets`；F = 0 < RE 与 RE = 0 < F 都判 present |
| t2 性质 | `core/test/application/funding-need-forecast-properties.test.ts` | 随机输入下：decrease·need ⇒ N > 0 且 \|ΔL\| > \|ΔA\|；不可达 4 格从不出现；offsets 只由 F + RE 的符号决定 |
| t3 句子 | 同 t1 或 claim-text 所在测试 | 14 格逐格 zh、en 的句数（decrease·need 为 3，其余 2）与首尾句式；present 三句与 `ec52483` 逐字相同 |
| t4 页面 | `web/test/funding-need-forecast-claims.test.tsx` | c2：页面出现 3 个 `.fnf-claim`，第二个为原因句（zh、en 各一例）；MA-29 仍为 2 个 |
| t5 演示与 D990 | `infra/test/demo-ai-funding-need-forecast.test.ts`、`demo-answer-cases-funding-need-forecast.ts` | c2、c4 的演示回答逐字含 claim text；长度 ≤ 1,200（中英、教学开关） |
| t6 HTTP | `infra/test/http/ai-interpret-ma-s74-funding-need-forecast.test.ts` | c2、c4 经接口：context 的 claims 含 `offsets`，回答命中原因句句式 |
| t7 教材 | `infra/test/scenarios/textbook/ma29-funding-need-forecast.test.ts` | 对照表含 c4、a2，期望的 claims 与计算一致 |

新测试文件（若有）须在 `scripts/test-shard-weights.json` 登记（`node scripts/ci.ts weights-check`）。尽量加在现有文件里。

## 真实 Chrome 自查（D1253）

在真实 Chrome 中按 c2 输入：
- 中、英文界面各看一次，三句依次出现，原因句在中间；
- 教学模式开、关各一次，教学段不变；
- ✦ 回答含原因句，且不出现“0.00 和留存收益增加 0.00”。

截图放 PR 正文。

## 验收

| # | 条件 | 证据 |
| --- | --- | --- |
| v1 | t1–t7 通过；t4 在 base 上失败、head 上通过 | CI run |
| v2 | 复算 `ALL MATCH`，PR 里没有改过它的数字 | 评审重跑 |
| v3 | 中英逐句对照：原因句与三个 absent 句意义一致 | 评审对照 |
| v4 | ✦ 回答长度：D990 界内（en + 原则 ≤ 1,200） | t5 |
| v5 | `git grep -n "0.00 和留存收益增加 0.00"` 在测试期望外 0 行 | 命令输出 |
| v6 | bundle：按下节 `budgets` 运行 `Bundle measure`，作业成功 | run 链接 |
| v7 | FAMA-70 任务书按要求 10 同步 | diff |

不需要独立 QA（D1283 ④：评审对照中英）。

## 首屏与 bundle

D1283 ④：首屏 ±0。页面路由懒加载，但 claim text 与 claims 在页面 chunk 里，加句会增加该路由的字节。

```text
--first-screen 0 --route src/funding-need-forecast/FundingNeedForecast.tsx=+512 --chunk src/funding-need-forecast/FundingNeedForecast.tsx=+512
```

- +512 B 为上限估计（4 个中文句、4 个英文句与一个分支）。**plan 阶段**先用 `Bundle measure` 实测，按实测值收紧后写进 PR。
- 若 claim text 还进了别的 chunk（例如教材样例的共用 chunk），plan 阶段在实测输出里列出全部受影响的路由与 chunk，逐一写进 `budgets`（S74“共用 chunk 列全路由”）。
- 首屏不是 ±0，或任一路由超过上限时，停下报 TL，不自行放宽。

## AI 能力在界面上的体现

- ✦ 入口与位置不变。回答经 `fundingNeedForecastClaimText` 多出原因句，c2 的回答能说清“为什么销售下降仍要融资”。
- F = RE = 0 时 ✦ 不再念“0.00 和 0.00”。
- Copilot 说明（要求 4）把 `offsets` 写进论断清单，模型只能照 claims 说，不能自行推原因。

## 可读性

- `funding-need-forecast-claim-text.ts` 现为 112 行；加 6 句与一层分支后仍须 ≤ 200 行。超出时把 zh / en 两张表拆到同目录的文件，不改导出名。
- 函数 ≤ 40 行；`fundingNeedForecastClaimText` 的分支用表驱动，不写嵌套三元。
- 命名：`offsets`、`present`、`absent`，与 `sales`、`financing` 同风格；不用 `hasOffsets` 之类的布尔。
- 不复制句式：测试用 `funding-need-forecast-claim-patterns.ts` 的句式，不在各测试里各写一份。
- 验收：评审逐项看；`npx biome ci` 通过。

## 防止打回

- 共用 chunk 列全路由（见上节）。
- D990 余量 25：评审意见若涉及改英文措辞，先在复算里改并重跑，再改代码。
- present 三句逐字不变：t3 对照 `ec52483` 的原文，防止“顺手润色”。
- 原因句只由已有论断推出，不加新数字（来由中的推导）。若评审要求带数字，先重算 D990 上界（前一版带数字为 1,241，超限）。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1288 | S75 ④ FAMA-70 两处教学措辞（Backlog 19、20）：<br>① **新论断** `offsets`（present：F + RE > 0；absent：F = RE = 0），只在 `funding-need-forecast-claims.ts` 按精确分判定；只有一个为 0 时仍用现句；<br>② **原因句** 只在 decrease·need 时插在两句之间，由已有论断推出、不引用新数字；Backlog 19 原先的猜测（留存收益或股利）经 c2 数据否定，真实原因是 \|ΔL\| > \|ΔA\|，对整格成立（复算 §1、§3）；<br>③ **absent 措辞** 去掉“先由……满足”分句，need 只引 N；present 三句逐字不变；<br>④ 18 格可达 14；新增对照 c4、a2；<br>⑤ D990 上界 zh 379、zh + 原则 521、en 760、en + 原则 1,175（余量 25），改原因句或 need 句英文须先重跑复算；<br>⑥ 首屏 ±0，路由上限 +512 B 并于 plan 阶段实测收紧；不需要独立 QA | 教学文案 | 本文；[复算](S75-fama70-wording-evidence/recompute-s75-fama70-wording.out.txt)；D1283 ④；D990；S63 规则 27、31 |
