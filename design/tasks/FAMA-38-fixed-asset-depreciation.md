# FAMA-38 第二十一批教学样例：固定资产折旧方法（FA-20，S55）

- 本文设计 D1086（PO 提议，待评审）。排入 [S55](S55.md) 第 ① 项，甲线。
- 基线：main `9107bd5`（S54 全部合并）。“现状”表的计数（样例 34 → 35；范围 50 → 51）与行号是该基线上的实测值。开工时在当时的 main 上重新 grep，与本表不符时以实际为准，并在 PR 正文写明。
- 不加迁移。实现中发现需要迁移或索引，停下报 PO 与 TL（D685）。
- 数据规则同 FAMA §1：样例全部自编，只记来源类型与教材章名。
- 独立 QA：**需要**（新增界面，D1010 ②）。

## 来由

非流动资产章最核心、最常考的计算是折旧，学员最常犯的错：
- 以为双倍余额递减法也先扣净残值——前几年按**期初账面净值** × 2 / 年限计算，不扣净残值；
- 忘了双倍余额递减法在**最后两年**改为把“账面净值 − 净残值”平均摊销；
- 以为年数总和法的分母随年份变化——分母始终是 n(n+1)/2，分子是尚可使用年数；
- 以为方法不同、折旧总额也不同——三种方法的折旧总额都等于原值 − 净残值，只是各年分配不同。

本页只计算、不过账，不建固定资产卡片，不碰 OQ-08（[requirements](../requirements.md) OQ-08），先例是 FAMA-32 租赁（D1047）。

所依教材（只记来源与章名）：OpenStax《Principles of Accounting, Volume 1》第 11 章（Long-Term Assets）；《初级会计实务》第四章 固定资产折旧；CPA《会计》固定资产章。

## 现状（main `9107bd5`）

- **样例与路由**：教学样例 34 个，目录 `order` 末项 `"FA-19"`，路由 `/bond-payable`。侧栏“总账与结账”组依次是 …、`/expected-credit-loss`、`/bond-payable`（`shell.bondPayable`，`web/src/app/navigation.ts` 第 74 行）、`/costing-postings`（第 75 行）。
- **解读范围**：50 个（`git grep -c 'kind: z.literal(' -- packages/core/src/contracts/ai-interpret.ts`）。
- **可复用的纯函数**：`contracts/exact-decimal.ts` 的 `roundedUnits`（四舍五入，远离零）；FIN-1 `contracts/debt-investment-figures.ts` 的 `money` 与 `entryOf` 的写法（金额为 0 的行不出现）。只调用、不改；需改时停下报 PO。
- **契约子路径**：新增子路径要改三处：`packages/core/package.json` 的导出、`scripts/check-boundaries-data.mjs` 的 `applicationContracts`、`packages/core/test/package-exports.test.ts`。
- **首屏**：Linux CI 151,202 B（S54 评审），绝对上限 154,700 B（D1058 ③），余量 3,498 B。
- **全仓写死的样例数与侧栏序列**，按 D1022 ④ 逐处列出（行号为 `9107bd5` 实测）：

  | 位置 | 现值 | 改为 |
  | --- | --- | --- |
  | `infra/test/http/demo-textbook.test.ts` 第 69 行 `later` | `… FA-18 FA-19";` | 末尾追加 ` FA-20` |
  | 同文件 `tail` 末项 `["FA-19", "/bond-payable"],`（第 130 行） | — | 其后追加 `["FA-20", "/fixed-asset-depreciation"],` |
  | 同文件第 137 行 “all thirty-four samples”、第 142 行 `toHaveLength(34)` | 34 | 35（“thirty-five”） |
  | `infra/test/http/companies-textbook-gui.slow.test.ts` 第 139 行标题 “thirty-four samples (… FA-19 from FAMA-11..37)”、第 152 行 `1 + 34`、第 154 行 `/^FA-19 ·/u`、第 156 行 “打开 FA-19”、第 159 行 `"#/bond-payable?sample=FA-19"` | 34 / FA-19 | 35（“thirty-five samples”，标题追加 “, FA-20”，“FAMA-11..38”）/ 末行 FA-20，“打开 FA-20”，`"#/fixed-asset-depreciation?sample=FA-20"` |
  | `web/test/ledger-ratio-analysis-page.test.tsx` 第 40 行注释 “9 + 25 = 34”、第 67 行映射末项 FA-19、第 97 行 `toHaveLength(34)` | 34 | 35（“9 + 26 = 35”，追加 `"FA-20": "#/fixed-asset-depreciation?company=TB01&sample=FA-20",`） |
  | `infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts` 第 19 行标题、第 44 行 `walkFa19` | FA-19 | 标题追加 FA-20；`walkFa19` 之后加 `walkFa20` |
  | `web/test/App.test.tsx` 第 407、468 行两处侧栏序列 | — | 各在 `shell.bondPayable` 之后插入 `shell.fixedAssetDepreciation` |
  | `web/test/app-route-table-baseline.ts` 第 164–165 行与第 323 行 | — | 在 `/bond-payable` 之后插入 `/fixed-asset-depreciation` 的路由行与导航行 |
  | `docs/user/teaching-samples.md` 第 60 行与样例表（第 102 行起） | 34 | 新增“FAMA-38 起样例共 35 个”一条；目录行数改为 35；样例表追加 FA-20 |
  | `docs/user/ui-guide.md` 第 171 行附近 | 34 | 追加一行：“FAMA-38 起目录 35 行，新增 FA-20；‘总账与结账’组在可转换公司债券之后新增‘固定资产折旧’” |
  | `docs/user/ledger.md` | — | FA-19 一节（第 163 行起）之后新增 FA-20 一节 |
  | `docs/user/ai.md` 范围表 | 50 | 追加 `fixedAssetDepreciation` 一行，写合并时的范围总数（51；AI-25 先合并时为 52）；顺带把第 60 行过时的“49”改为合并时的总数 |

## 设计（D1086）

- **新页面** `/fixed-asset-depreciation`（`web/src/fixed-assets/FixedAssetDepreciation.tsx`）。
  - 名称：“固定资产折旧方法”（en “Depreciation methods”）。
  - 导航短键 `shell.fixedAssetDepreciation`，放在“总账与结账”组，可转换公司债券之后、成本结转过账之前。
  - `?sample=FA-20` 预填深链，读取一次后从地址中去掉。
  - 边输入边算。页面顶部写明“只在浏览器里计算，不读公司账簿，不生成凭证”。
- **页面一句话**：“三种方法的折旧总额都等于原值减预计净残值，区别只在各年怎么分：直线法每年大致相等；年数总和法的权数逐年递减（按分取整后，显示金额可能受舍入影响，不一定逐年递减）；双倍余额递减法前几年按期初账面净值 × 2 / 年限计提（可能取到上限，之后为 0），剩余至多两年按直线平分剩余额——年限很长时末年可能跳升，甚至超过第 1 年。”
- **假设**（页面注明）：年初取得、按整年计提；不考虑减值、改良与处置；预计净残值与使用年限在使用期内不变。

### 输入

| 字段 | 规则 | 字段问题码 |
| --- | --- | --- |
| `cost` 原值 | 0.01 .. 999,999,999.99，至多 2 位小数 | 沿用 FIN-1 的 `required` / `format` / `too_small` / `too_large` |
| `residualValue` 预计净残值 | 0.00 .. ，至多 2 位小数；必须 **小于** `cost` | 同上；≥ `cost` 时为跨字段 `{ path: ["residualValue"], code: "too_large" }` |
| `usefulLifeYears` 使用年限 | 整数 1 .. 50 | 同上；小数为 `format` |
| `method` 选中方法 | `straightLine` / `doubleDeclining` / `sumOfYears` | 枚举外为 `format` |

- 没有 `invalid` 状态：每个问题都是字段问题。三项数值字段有问题时不显示结果。
- 文本输入最长 40 字符，超长为 `format`（同 FIN-1）。

### 计算（全部为整数分，D11）

记 C = 原值，R = 预计净残值，D = C − R（应计折旧额），n = 年限；舍入一律为 `roundedUnits` 的四舍五入、远离零。

- **直线法**：按累计取整，第 k 年累计 cum_k = round(D·k / n)，当年折旧 = cum_k − cum_{k−1}。**不用** round(D / n) 乘年数（那样合计可能不等于 D）。
- **年数总和法**：T = n(n+1)/2；第 k 年的权数为 n − k + 1，S_k 为前 k 年权数之和；cum_k = round(D·S_k / T)，当年折旧 = cum_k − cum_{k−1}。
- **双倍余额递减法**：
  - 第 1 .. n−2 年：当年折旧 = min(round(期初账面净值 × 2 / n), 期初账面净值 − R)；取到上限的第一年记为 `cappedYear`。
  - 转换年 = max(n − 1, 1)：从这一年起，剩余 m = min(2, n) 年把“期初账面净值 − R”按累计取整平均分摊：第 j 年累计 round(余额·j / m)。
  - n = 1 时第 1 年即转换年，折旧 = D；n = 2 时第 1 年即转换年。
- **不变式**（AC2）：每种方法各年折旧之和 = D；各年期末账面净值 = 期初 − 当年折旧，末年期末 = R；每年折旧 ≥ 0；累计折旧单调不减。
- **一个数一种算法**（S55“防止打回”第 1 条）：页面、教学说明与演示回答描述的就是上面的算法。直线法写“按累计取整，各年可能差 0.01”，不写“每年 = 应计折旧额 ÷ 年限”；年数总和法写“权数逐年递减，按累计取整，显示金额可能受舍入影响”（反例：0.01 / 0 / 4 的未取整累计为 0.4 / 0.7 / 0.9 / 1.0 分，取整后逐年为 0.00 / 0.01 / 0.00 / 0.00），不写无条件的“逐年递减”；双倍余额递减法写“前几年按期初账面净值 × 2 / 年限，不扣净残值，可能取到上限后为 0；剩余至多两年平均摊销期初账面净值减净残值”。

### 首年分录

- 选中方法第 1 年：借 管理费用、贷 累计折旧，金额为第 1 年折旧。
- 金额为 0 时整笔省略，页面显示“第 1 年折旧为 0，没有分录”（用例 8）。
- 只生成一笔分录作说明，不进账簿。

### 样例 FA-20（手算）

原值 100,000.00，预计净残值 4,000.00，年限 5，选中双倍余额递减法。应计折旧额 96,000.00。

| 方法 | 第 1–5 年折旧 | 各年期末账面净值 |
| --- | --- | --- |
| 直线法 | 19,200.00 × 5 | 80,800.00 / 61,600.00 / 42,400.00 / 23,200.00 / 4,000.00 |
| 双倍余额递减法 | 40,000.00 / 24,000.00 / 14,400.00 / 8,800.00 / 8,800.00（第 4 年起平均摊销） | 60,000.00 / 36,000.00 / 21,600.00 / 12,800.00 / 4,000.00 |
| 年数总和法 | 32,000.00 / 25,600.00 / 19,200.00 / 12,800.00 / 6,400.00 | 68,000.00 / 42,400.00 / 23,200.00 / 10,400.00 / 4,000.00 |

首年分录（双倍余额递减法）：借 管理费用 40,000.00、贷 累计折旧 40,000.00。

### 对照用例（每个用例各方法合计都等于 D，已手算核对）

| 用例 | 输入（C / R / n） | 直线法 | 双倍余额递减法 | 年数总和法 | 要点 |
| --- | --- | --- | --- | --- | --- |
| 1 舍入 | 1,000.00 / 0 / 3 | 333.33 / 333.34 / 333.33 | 666.67 / 166.67 / 166.66 | 500.00 / 333.33 / 166.67 | 直线法各年不全相等，`equalYears` 为 false；若写成 round(D / n) × 3 = 999.99 ≠ 1,000.00 |
| 2 一年 | 5,000.00 / 500.00 / 1 | 4,500.00 | 4,500.00（第 1 年即转换年） | 4,500.00 | 三种方法相同 |
| 3 两年 | 10,000.00 / 1,000.00 / 2 | 4,500.00 × 2 | 4,500.00 × 2（第 1 年即转换年） | 6,000.00 / 3,000.00 | 双倍余额递减法与直线法相同 |
| 4 封顶 | 100,000.00 / 30,000.00 / 5 | 14,000.00 × 5 | 40,000.00 / 24,000.00 / 6,000.00 / 0.00 / 0.00 | 23,333.33 / 18,666.67 / 14,000.00 / 9,333.33 / 4,666.67 | 双倍余额递减法第 3 年取到上限，`cappedYear` = 3，转换后两年为 0 |
| 5 无残值 | 10,000.00 / 0 / 4 | 2,500.00 × 4 | 5,000.00 / 2,500.00 / 1,250.00 / 1,250.00 | 4,000.00 / 3,000.00 / 2,000.00 / 1,000.00 | 转换年 3 |
| 6 跨字段 | 5,000.00 / 5,000.00 / 5 | — | — | — | `residualValue` `too_large`，不显示结果 |
| 7 全上限 | 999,999,999.99 / 0 / 50 | 第 1 年 20,000,000.00；第 26 年 19,999,999.99，其余各年 20,000,000.00 | 第 1 年 40,000,000.00；第 48 年 5,872,296.08；第 49、50 年各 70,467,552.91 | 第 1 年 39,215,686.27；第 50 年 784,313.73 | 直线法 `equalYears` 为 false；双倍余额递减法最后两年远大于第 48 年，也大于第 1 年的 40,000,000.00：年限长时转换前计提不足，最后两年按直线平分剩余额，折旧跳升（教材的固有结果，不是错误） |
| 8 首年为 0 | 0.01 / 0 / 3 | 0.00 / 0.01 / 0.00 | 0.01 / 0.00 / 0.00 | 0.01 / 0.00 / 0.00 | 选中直线法时首年分录整笔省略 |
| 8b | 0.02 / 0 / 3 | 0.01 / 0.00 / 0.01 | 0.01 / 0.01 / 0.00 | 0.01 / 0.01 / 0.00 | `equalYears` 为 false |
| 8c 舍入反例 | 0.01 / 0 / 4 | 0.00 / 0.01 / 0.00 / 0.00 | 0.01 / 0.00 / 0.00 / 0.00 | 0.00 / 0.01 / 0.00 / 0.00 | 年数总和法权数 4/3/2/1 递减，但未取整累计 0.4 / 0.7 / 0.9 / 1.0 分，显示额并不逐年递减 |

- 用例 7 的累计取整：直线法第 1 年 round(99,999,999,999 / 50) = round(1,999,999,999.98) = 2,000,000,000 分；双倍余额递减法第 1 年 round(99,999,999,999 × 2 / 50) = round(3,999,999,999.96) = 4,000,000,000 分。中间值至多约 10^14，`BigInt` 或安全整数内计算均可，PR 写明所用方式。

### 结果 JSON（`result`，也是实际发给 adapter 的上下文）

- `status`：`ok`。
- `method`：选中方法。
- `depreciableAmount`：D。
- `firstYear`：`{ straightLine, doubleDeclining, sumOfYears }`，三种方法第 1 年折旧。
- `scheduleRows`：n。
- `scheduleExcerpt`：选中方法的第 1、2 行与末行（n ≤ 3 时为全部行，不重复），每行 `year`、`opening`、`depreciation`、`accumulated`、`closing` 五键。
- `switchYear`：双倍余额递减法的转换年；其他方法为 `null`。
- `cappedYear`：双倍余额递减法取到上限的第一年，没有则 `null`；其他方法为 `null`。
- `equalYears`：选中方法各年折旧是否全部相等，**逐行**判定。
- `entry`：首年分录行（借、贷两行，每行 `account`、`side`、`amount`），首年为 0 时为 `null`。
- 金额一律为十进制字符串（两位小数）。不发原值、净残值与年限之外的输入回显（输入原文在 `inputs` 中）。
- 上下文顶层键严格为 `scope` / `teaching` / `language` / `inputs` / `result`；`inputs` 为四个文本键原文。

### 演示回答

- 样例：引用应计折旧额 96,000.00、三种方法第 1 年 19,200.00 / 40,000.00 / 32,000.00、转换年第 4 年，以及首年分录金额。
- 用例 4：说明第 3 年取到上限，之后折旧为 0。
- 用例 7、1、8b：只引用 `result` 中的值；**只有 `equalYears` 为 true 时**才可说“每年折旧相等”，否则不说“每年 / 各年都”之类的全称结论（S54“防止两次打回”第 2 条）。
- 用例 8：说明第 1 年折旧为 0，所以没有首年分录；不说“每年都没有折旧”。
- **教学模式开启**时说明“三种方法折旧总额相同，只是各年分法不同”“年数总和法权数逐年递减，显示金额受按分取整影响”“双倍余额递减法前几年不扣净残值，剩余至多两年平分剩余额，年限长时末年会跳升”（与页面一句话同一口径，不写无条件的“加速折旧把折旧提前”或“逐年递减”）；关时不显示“会计原理”段。中英各一。演示答案用同一口径。
- **用例 7 的跳升演示**：选中方法为双倍余额递减法（`method = doubleDeclining`），摘录为第 1、2 与第 50 行；演示答案用已披露的第 50 年 70,467,552.91 与第 1 年 40,000,000.00 比较，说明末年跳升且超过第 1 年；不引用不在摘录内的第 48 年。

### 解读范围 `fixedAssetDepreciation`

- 请求 `{ kind: "fixedAssetDepreciation", inputs }`，`inputs` 严格为四个文本键。服务端用 `fixedAssetDepreciationInputSchema` 严格解析并用同一纯函数重算。夹带 `result`、缺键或多余键、任一字段问题（含跨字段）→ 400，`adapter.calls` 为空。
- 入口文案“✦ 解读这项折旧”（en “✦ Explain this depreciation”）。字段有问题时按钮禁用并说明原因。
- **工具输入边界**（D900）：各字段测 N 与 N+1（0.00 与 0.01、上限与上限 + 0.01、2 位与 3 位小数、年限 0 / 1 / 50 / 51、41 字符）；`residualValue` = `cost` − 0.01 与 = `cost`。
- 面板披露（懒加载 `interpret-labels-fixed-asset-depreciation.ts`）逐字段对应上述键；页面不另写“发送 / 不发送”的文字（S55“防止打回”第 2 条）。

### 入口与提示的状态转换

| 前一状态 | 事件 | 后一状态 | ✦ 入口 | 提示 |
| --- | --- | --- | --- | --- |
| 样例已算出（双倍余额递减法） | 选中方法改为直线法 | ok，明细表换为直线法 | 可用；旧回答清除（同 PANEL-01） | 无 |
| ok | 把净残值改为 100,000.00 | 字段问题 | 禁用，说明原因 | 字段旁显示“必须小于原值”，`role="alert"` 朗读 |
| 字段问题 | 把净残值改回 4,000.00 | ok | 可用 | 不显示 |
| ok | 把净残值改为 30,000.00 | ok，`cappedYear` = 3 | 可用 | 明细表第 3 年标“已至净残值” |
| ok（直线法） | 原值改为 0.01、残值 0、年限 3 | ok，首年为 0 | 可用 | 显示“第 1 年折旧为 0，没有分录”，不渲染空分录 |
| ✦ 回答已显示 | 改任一输入 | 新结果 | 可用；旧回答清除 | 依新结果 |

## 冲突域

- **专属文件**：
  - 新 `contracts/fixed-asset-depreciation*.ts`、`application/fixed-asset-depreciation.ts`；
  - `textbook/fa20-fixed-asset-depreciation.ts`（对照用例另拆）、`figures-fa20.ts`；
  - `web/src/fixed-assets/FixedAssetDepreciation.tsx` 及其子模块与标签；
  - `infra/src/demo-ai-fixed-asset-depreciation.ts`；
  - 上述文件的单元与组件测试。新测试文件要在 `scripts/test-shard-weights.json` 中追加权重（D821）。
- **FA 共享面**：同一时刻只有一个修改者（S49 D1041，S55 甲线独占）。清单同 FAMA-37“冲突域”。场景测试为 `infra/test/scenarios/textbook/fa20-fixed-asset-depreciation.test.ts`，解读 HTTP 测试新增 `ai-interpret-fa-s55*.test.ts`，走查支持新增 `textbook-walkthrough-fa20.ts`。
- **只追加**（与丙 AI-25 同碰）：`contracts/ai-interpret.ts` 范围并集、`ai-interpret-request.ts`、`calculator-instructions.ts`、`demo-ai-interpret.ts` 分派一行、D990 长度表、`docs/user/ai.md`、契约子路径三处、`ui/labels.ts` 中英各一条 `shell.fixedAssetDepreciation`。后合并者把范围总数再加一。
- **不碰**：迁移；`App.tsx`；FIN-1..5 的文件；`interpret-panel.tsx` 与 `interpret-button.tsx`；成本过账（乙线）；`web/src/ledger-reports/**`（丙线）。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | FA-20 手算常数：单元测试断言样例三种方法逐年折旧与期末账面净值每格、`result` 每个键与首年分录每行；对照用例 1–8c 的每个给出值逐格断言（用例 7 断言所列各年）。场景测试只断言样例经 HTTP 往返后的 `depreciableAmount`、`firstYear` 与 `switchYear` | 单元 + 场景 | Linux CI | 新增 `core/test/application/fixed-asset-depreciation.test.ts`、`infra/test/scenarios/textbook/fa20-fixed-asset-depreciation.test.ts` |
| 2 | 不变式（§计算）对全部用例、全上限与固定种子随机输入（≥ 2,000 组，含 n = 1、2、3、50，R = 0，R = C − 0.01，封顶）都成立；`equalYears` 与逐行比较结果一致；字段边界各测 N 与 N+1 | 单元测试 | Linux CI | 同 1 |
| 3 | 页面：深链预填；对比表三种方法逐年并列，明细表为选中方法；显示 96,000.00、40,000.00、8,800.00 与转换年说明；页面说明文字与 §计算 的算法描述逐字一致（组件测试断言说明文本中出现“累计取整”“不扣净残值”）；“状态转换”表每行一个组件测试；只用键盘可完成；中英、红绿主题；缺键测试（390 px 不在组件层断言，见 7） | 组件测试 | Linux CI | 新增 `web/test/fixed-asset-depreciation.test.tsx` |
| 4 | 解读：对 `adapter.calls[0]` 实际收到的上下文逐层断言键集：顶层五键、`inputs` 四键且值为原文、`result` 十键、摘录行五键、分录行三键；`result` 与样例 JSON 逐键逐值相等；用例 2 摘录 1 行、用例 7 摘录 3 行且 `scheduleRows` 50；用例 8 选直线法时 `entry` 为 `null`；面板披露文案与上述键一致（组件测试）；夹带 `result`、多余键、跨字段问题 → 400，且 `adapter.calls` 为空 | HTTP 测试 | Linux CI | 新增 `ai-interpret-fa-s55*.test.ts` |
| 5 | 演示回答：样例中英都引用 §演示回答 的金额；用例 4 含“第 3 年”与上限说明；用例 1、7、8b 的回答不含“每年”“各年都”（en “every year”“each year”）之类全称断言，样例选直线法（`equalYears` 为 true）时可以含；用例 8 说明没有首年分录；用例 7（选双倍余额递减法）的回答以第 50 年与第 1 年比较说明末年跳升，且不含第 48 年金额；任何回答与说明文字不含无条件的年数总和法“逐年递减”（en “decreases every year”）；教学关时无“会计原理”。D990 长度表含样例、用例 1、4、7、8 × 中英 × 教学开 / 关，每条 ≤ 1,200 字符 | 单元测试 | Linux CI | 新增；D990 长度表 |
| 6 | 零写入：解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 4 |
| 7 | 走查：财务会计用例在 FA-19 之后只用键盘打开 FA-20，显示 40,000.00 与 8,800.00；✦ 引用“96000.00”，并满足 PANEL-01；真实 Chrome 390 px 中英两种语言实测几何：页面无横向溢出（表只允许在自身框内横滚）；表头的每个词与每个金额单元格的文字行框不跨行（用 Range `getClientRects` 的行顶比较，同 `infra/test/support/costing-gl-check-gui.ts`）；不用 CSS 值或单元格高度代理；用例 ≤ 90 s；慢测与新支持文件各 ≤ 250 行 | 走查慢测 | Linux Full | 财务会计走查慢测 |
| 8 | 教材契约：新路由被接受；`GET /api/v1/demo/textbook` 严格解析，35 项，末项 FA-20 | 契约 + HTTP | Linux CI | 既有测试追加 |
| 9 | 写死计数（D1022 ④）：现状表逐处更新；PR 贴命令 A（空）与命令 B（每个测试文件至少一行）在 head 上的输出；合并前本地跑 `companies-textbook-gui.slow`、`textbook-walkthrough-fa-gui.slow`、`ledger-ratio-analysis-page`、`demo-textbook`、`App.test`，贴结果 | 测试输出 | Linux CI + 本地 | PR |
| 10 | 打包：按下文“预期 bundle 增长”；PR 列出首屏新增的全部源码行 | bundle-measure | Linux CI | PR |
| 10b | 合并前在最终 PR head 上手动触发 Full（OPS-02 / D869：`gh workflow run full.yml -f ref=<head SHA>`）全绿，含走查慢测与 390 px 断言；PR 贴运行链接（S55 D1085 ⑥） | CI 运行 | Linux Full | PR |
| 11 | 独立 QA（D989）：在合并候选 head 上复跑验收 3、7 与 R3，逐行走查“状态转换”表，并由独立 QA 本人在真实 Windows Chrome 中对该 head 手工走一遍样例与用例 4（[D1084](S54.md#决定)）；回执写 40 位 head、浏览器版本、步骤、截图、命令原文与产物链接 | QA 回执 | Linux CI + Windows Chrome | QA |

AC9 的命令（main `9107bd5`：A 现在命中各处旧值，B 现在为空）：

```sh
# A：旧计数与旧末项应全部消失
git grep -n -F -e "all thirty-four samples" -e "toHaveLength(34);" -e "1 + 34);" -e "9 + 25" -e "FAMA-11..37" -e 'FA-18 FA-19";' -e '"#/bond-payable?sample=FA-19"' -- packages/infra/test/http packages/web/test/ledger-ratio-analysis-page.test.tsx
# B：新计数、末项准确跳转、tail 末项、标题与侧栏
git grep -n -F -e "thirty-five samples" -e "toHaveLength(35)" -e "1 + 35" -e "9 + 26" -e "FAMA-11..38" -e '"#/fixed-asset-depreciation?sample=FA-20"' -e '"#/fixed-asset-depreciation?company=TB01&sample=FA-20"' -e 'FA-19 FA-20";' -e '["FA-20", "/fixed-asset-depreciation"]' -e "shell.fixedAssetDepreciation" -- packages/infra/test packages/web/test
```

- 若命令 A 命中与样例数无关的断言，须保留并在 PR 逐行说明；不得为让命令 A 为空而改无关断言。`docs/user` 不进命令 A。

## 性能考虑

- 计算是三种方法各至多 50 行整数运算。组件测试在全上限下断言一次计算 ≤ 50 ms（Linux CI）。超出停下报 PO，不得改用浮点（D11）。
- 对比表与明细表各至多 50 行，不分页。

## 预期 bundle 增长

| 项 | 预算 |
| --- | --- |
| 首屏 | 单项 ≤ +130 B（以 FAMA-37 实测 +106 B 为参照，本任务书自身的预算）；绝对上限 154,700 B，不调高（D1058 ③）；超出即停下报 TL |
| 受影响路由 | 新路由 `src/fixed-assets/FixedAssetDepreciation.tsx` 合计 ≤ 20,480 B；公司页 ≤ +128 B；其余路由 ±0 |
| 共用解读面板与 `_interpret-button.js` | 面板 ≤ +450 B（只追加文案，D1052）；`_interpret-button.js` ±0 |

- 首屏只新增四样：懒加载注册、导航数据、路由表各一项，`ui/labels.ts` 中英各一条导航文案。

## 可读性

- **输入**：一块“资产”（原值、预计净残值、使用年限），一块“方法”（三选一单选组）。
- **结果**：
  1. **对比**：三种方法逐年折旧并列，末行“合计”三列都等于应计折旧额；
  2. **明细**：选中方法，列顺序 年 → 期初账面净值 → 当年折旧 → 累计折旧 → 期末账面净值；双倍余额递减法的转换年与封顶年用文字标出（“改为平均摊销”“已至净残值”），不只靠颜色；
  3. **首年分录**。
- **教学模式开启时**：说明三种方法的公式与“总额不变，只是各年分法不同；年数总和法权数逐年递减但显示金额受舍入影响；双倍余额递减法剩余至多两年平分剩余额，年限长时末年会跳升”；关时不显示。
- **展示**：数字右对齐、千分位；表在自身框内横滚，首列固定；390 px 时输入块上下排列。
- **代码**：具名函数（三种方法各一、不变式、摘录、分录、展示），每个 ≤ 80 行、嵌套 ≤ 3；新文件各 ≤ 250 行；PR 列出最长三个文件与三个函数（D940）。

## R3 与迁移

- **R3**：需要（界面）。中、英样例各一张；用例 4、8 各一张；AI 面板一张；红、绿主题各一张；390 px 一张。
- **迁移**：不加。

## 不在范围

- 工作量法；按月计提与年中取得；减值、改良、处置与重估后的折旧；会计估计变更。
- 固定资产卡片与按期折旧过账（OQ-08）；税法折旧与递延所得税。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1086 | FAMA-38 / FA-20 设计：<br>① 新页面 `/fixed-asset-depreciation`、样例 FA-20、范围 `fixedAssetDepreciation`，导航在可转换公司债券之后；只计算不过账，不碰 OQ-08；<br>② 四个输入，沿用 FIN-1 字段问题码；净残值 ≥ 原值为跨字段 `too_large`；年限整数 1..50；没有 `invalid` 状态；<br>③ 全部整数分：直线法与年数总和法按累计取整，双倍余额递减法前 n − 2 年按期初账面净值 × 2 / n 且不低于净残值、最后 min(2, n) 年平均摊销（累计取整）；页面、教学说明与演示回答描述同一算法；<br>④ 首年分录借管理费用、贷累计折旧，为 0 时整笔省略；<br>⑤ ✦ 上下文为四项输入原文与 `result` 白名单（含三种方法首年、选中方法摘录第 1、2 与末行、转换年、封顶年、逐行判定的 `equalYears`）；演示回答只有 `equalYears` 为 true 时才可说各年相等；<br>⑥ 首屏 ≤ +130 B，新路由 ≤ 20,480 B，面板 ≤ +450 B；<br>⑦ 任务书带状态转换表与 S55“防止打回”三条新要求 | 产品 / 设计（PO 提议） | S55 D1085；D1047；S54 评审 |
