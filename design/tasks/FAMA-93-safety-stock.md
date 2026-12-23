# FAMA-93 保险储备：缺货成本与储存成本的权衡（MA-43）

- 来源：[S84](S84.md) 评审与回顾的“S85 候选”MA-43 候选 A（`design/tasks/S84.md:198`）与 S85 范围决定 D1346 ②（`design/tasks/S84.md:116`；两处行号按 #1234 分支 `docs-s84-review-retro`，S84.md 的这一版不在 `cc4bd654` 上）；设计决定 **D1348**（TL 分配编号；题目由 TL 代 PO 在 D1346 定下，设计由 PO 决定，随本书 PR 评审）。样例号 MA-43；任务书号 FAMA-93。题目：CPA《财务成本管理》“营运资本管理”章存货管理的**保险储备**：交货期内需求量不确定、按概率分布给出时，以交货期平均需求及高于它的各需求量依次作再订货点，比较每个方案的年缺货成本（单位缺货成本 × 每次期望缺货量 × 年订货次数）与保险储备的年储存成本（保险储备 × 单位年储存变动成本），取两项合计最低的保险储备。
- **接着 MA-20 做**：MA-20 经济订货量的任务书把“按服务水平与需求分布计算安全库存”明确列为不在范围（`design/tasks/FAMA-49-economic-order-quantity.md:193`），MA-20 的安全库存是用户输入的件数（字段 `safetyStock`，`packages/core/src/contracts/economic-order-quantity.ts:34`；中文标签“安全库存（件）”，`packages/web/src/management/economic-order-quantity-labels.ts:28`），再订货点 = 交货期需求 + 安全库存（`design/tasks/FAMA-49-economic-order-quantity.md:51`）。本页由需求分布**求出**总成本最低的保险储备，不算批量，不改 MA-20。
- **排期**：S85 槽位 ②，一个开发位；与 ①（FAMA-92，FA-45 奖励积分，D1347，范围 `customerLoyaltyPoints`）**并行**；③ Backlog 45（抽出 ✦ 解读页共用骨架，任务书 `design/tasks/BL-45-interpret-page-skeleton.md`）**先合并**，①② 在 ③ 合并后才开工（D1346 ③，`design/tasks/S84.md:116`；S84 行动项 4，`:183`）。后合并者 rebase 并按实际值改写计数（见“冲突域”）。
- 基线：main `cc4bd654`（S84 ①② 都已合并：FA-44 #1227、MA-42 #1228；样例 86、✦ 范围 110、导航 106、迁移 039，`design/tasks/S84.md:134`）。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。**开工与 rebase 时须在实际 base（③ 合并后）上重核全部行号**；不符时停下报 PO。
- **开工条件**：本书 PR 已合并；Backlog 45 已合并。首屏按 D1324 判定（gzip Δ ≤ +200 B 且原始 Δ ≤ +600 B，见“性能·预算”）。
- 只计算，不过账，不加迁移（D685；迁移仍为 039）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1228、D1230、D1231 与 D1253 ①②（两项真实 Chrome 自查**都适用**）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 开工前 PR 正文第一行写“任务书：design/tasks/FAMA-93-safety-stock.md @ <sha>”（规则 22）。**PR 首次推送时正文就带“## AC / DoD”一节**，逐条列出本书验收 #1–#18，每条写证据或“待窗口”。
- 样例按钮统一措辞：“载入教学样例 MA-43” / “Load teaching sample MA-43”。
- **结构照 [FAMA-91](FAMA-91-working-capital-financing.md)**：（MA-42，`packages/web/src/working-capital-financing/`）不带符号的两位小数字段、按顺序判定的整组规则（200 + `invalid`）、至多 4 列的结果表、两个精确论断、始终显示的舍入脚注、D990 登记、复算脚本入库、教学样例 E2E 与 MA 走查写法，**凡本文没写的，一律照 FAMA-91 的对应小节与实现**。整数字段（需求量）照 MA-40（`packages/core/src/contracts/project-sensitivity-fields.ts:54`–`:56`、`:60`；键盘 `packages/web/src/project-sensitivity/project-sensitivity-inputs.tsx:44`）。
- **页面骨架用 Backlog 45 的共享导出**：MA-42 页面里从 FA-43 复制来的 `blockedReason`（`packages/web/src/working-capital-financing/WorkingCapitalFinancing.tsx:69`–`:78`）、`answeredKey`（`:81`）与 `Workspace`（`:100`）这一套，本页**不再复制**，按 BL-45 合并后的实际导出使用（导出名、参数以 BL-45 合并后的代码为准，本书不预设）；`firstFieldReason`、`useSampleDeepLink`（`packages/web/src/management/calculator-page.ts:20`、`:35`）、`thisMonth`、`closedPanel`、`useResetOnCompanyChange`（MA-42 的导入见 `WorkingCapitalFinancing.tsx:30`、`:7`、`:13`）若已并入 BL-45 的骨架，同样按其实际导出使用。**BL-45 的接口不够用时停下报 PO**，不在本页补一份私有副本，也不改 BL-45 的签名。
- **登记顺序**：`workingCapitalFinancing` 是 `cc4bd654` 上各登记处的末项（如 `packages/core/src/contracts/ai-interpret.ts:479`，注释 `:477`，数组结尾 `:482`）。S85 ① 的 `customerLoyaltyPoints` 排在它之后，本项 `safetyStock` 排在 ① 之后：`variableConsideration` → `workingCapitalFinancing` → ①（`customerLoyaltyPoints`）→ `safetyStock`。① 未合并时本项直接追加在 `workingCapitalFinancing` 之后，① rebase 时插到两者之间；① 已合并时追加在 ① 之后。
- **目录顺序**：`cc4bd654` 上 ID 顺序表末尾为 “… FA-44 MA-42 FA-37”（`packages/core/src/textbook/catalogue.ts:270`–`:272`，数组结尾 `:273`；契约顺序串 `packages/infra/test/http/demo-textbook.test.ts:75` 同）。①② 都合并后为 “… FA-44 MA-42 FA-45 MA-43 FA-37”；只有本项合并时为 “… FA-44 MA-42 MA-43 FA-37”。
- **与 MA-20、MA-25、MA-26、MA-37、MA-42 的主要不同**：
  - **13 个字段**：年订货次数、单位缺货成本、单位年储存变动成本 3 个两位小数，加 5 档交货期内需求量（整数）与各自概率（%，两位小数）。
  - **结果有两张表**：保险储备方案（至多 5 行 × 4 列，最低一行带文字标记）与最低方案汇总（2 列，7 行）。
  - **2 条整组规则**，依次判定（见“计算”）；命中即 200 + `invalid`，模型调用 0 次。
  - **两个论断**：`safetyStock`（`none` / `positive`）与 `stockout`（`none` / `remaining`）；4 个组合都可达，各有固定见证；都按**精确值**判定。
  - **舍入的固定脚注**始终显示；**并列脚注**只在总成本最低的方案不止一个时显示（不是论断，不进回答，见“PO 已定”第 3 条）。
  - MA-20 求批量，保险储备由用户填；本页不求批量，只求保险储备与再订货点。MA-43 加入 MA 节已有的“营运资本管理”组（MA-20、MA-25、MA-26、MA-37、MA-42 之后），**MA 组数不变，仍为 21**。

## PO 已定

以下 6 条由 PO 在本书中定下（D1348），开发中不改；评审若改，须同步改本书与复算脚本并重跑：

1. **候选再订货点**照 CPA 教材的逐级测试：交货期平均需求 d̄（保险储备 0），以及概率大于 0 且需求量大于 d̄ 的各档需求量（保险储备 = 该需求量 − d̄）。概率为 0 的行只是空位，不作候选（见证 x2′）；需求量低于或等于 d̄ 的档不作候选（保险储备不取负数）。至少一个概率大于 0 的档不超过 d̄，所以候选至多 5 行、至少 1 行。
2. **成本口径**：年缺货成本 = 单位缺货成本 × 每次期望缺货量 × 年订货次数；保险储备的年储存成本 = 保险储备 × 单位年储存变动成本（保险储备全年平均持有，不乘订货次数）。不含订货成本与周转库存的储存成本（与保险储备无关，MA-20 已有）。
3. **并列取较小的保险储备**：两个或更多方案的精确总成本相同时，取保险储备较小者，写进口径（固定说明第 5 条），**不阻断**。页面在汇总表下加一句并列脚注 `ss.tie`（只在并列时显示）；它是计算事实，不是论断：两个论断都只看取定的方案，并列与否不改变它们的取值，所以不进 Claim 清单与演示回答（也不占 D990 余量）。见证 t、u0k0。
4. **整组规则只有 2 条**：概率合计须恰为 100.00%；5 个需求量须严格递增（概率为 0 的行也须递增，使输入表始终按需求量排序）。不需要第 3 条：候选始终含 d̄ 一行，不会出现“没有候选”。
5. **宽度**：成本上界 25 字符（见“宽度”）远超 390 px 下的列宽；按 D1343 / D1344 的通用规则，只有极值输入 w 允许表格在 `scroll-hint` 容器内横向滚动，样例中英文都不横向滚动。不为凑宽度收窄字段范围。
6. **术语**：本页中文用教材的“保险储备”，英文 “safety stock”；MA-20 的中文“安全库存”（`economic-order-quantity-labels.ts:28`）是同一概念的另一种说法，本页不改 MA-20 的措辞，口径第 1 条写明二者的关系。“最低”只指总成本数值最低，本页不说“最优”“最佳”。路由按 MA 页面惯例放在 `/management/` 下（如 `packages/web/src/app/routes.ts:75`），为 `/management/safety-stock`。

## 来由

- **难点**：CPA《财务成本管理》“营运资本管理”章“保险储备”。学生常错在五处：
  1. 以为再订货点取交货期平均需求就不会缺货：样例 R = 100 时每次期望缺货 3 件，年缺货成本 144.00；
  2. 期望缺货量只算**超过再订货点的部分**乘概率：R = 110 时只有 120 那一档缺 10 件，S = 10 × 5% = 0.50，不是 (110 − 100) × 概率；
  3. 缺货成本按年订货次数放大，保险储备的储存成本不乘次数（样例 4 × 0.5 × 12 = 24.00 与 10 × 3 = 30.00）；
  4. 以为保险储备越大越好：样例保险储备 20 时不再缺货，但总成本 60.00 高于保险储备 10 的 54.00；
  5. 平均需求不是整数时，保险储备也不是整数（对照 m：d̄ = 101.50，最低方案保险储备 8.50）。
- **现状缺口**：（`cc4bd654` 上实跑）
  - P1：`git grep -n -I -e "safety-stock" -e "calculateSafetyStock" -e "safetyStockClaims" -e "SafetyStockInput" -e "SafetyStockResult" -e 'literal("safetyStock")' -e "shell.safetyStock" -e '"ss\.' -e '`ss\.' -e "'ss\." -e '"ss-' -e '`ss-' cc4bd654 -- packages scripts docs/user` 为 **0 行**；路由、✦ 范围字面量、文案键前缀 `ss.` 与 id `ss-` 都未被占用。`git grep -n -I -w -e "MA-43" -e "FAMA-93" -e "D1348" cc4bd654 -- packages scripts docs/user` 为 0 行。
  - P1″：`git grep -n -I -E "\bsafetyStock\b" cc4bd654 -- packages scripts docs/user` 为 46 行、19 个文件，**全部**是 MA-20 的字段名 `safetyStock`（`economic-order-quantity*`、`eoq`、`ma20` 文件；如 `packages/core/src/contracts/economic-order-quantity.ts:34`）。✦ 范围键 `safetyStock` 与该字段名不在同一命名空间（范围在 `interpretScopes` 与 `kind`，字段在 MA-20 的 `input`），不冲突；本页的字段键不用 `safetyStock`。
  - P1′：`git grep -n -I -e "保险储备" -e "缺货成本" -e "期望缺货" -e "缺货量" -e "stockout" -e "stock-out" cc4bd654 -- packages/core/src packages/web/src 'design/tasks/*.md'` 为 **1 行**：`packages/web/src/management/economic-order-quantity-labels-en.ts:16`（MA-20 的假定 “no stock-outs”，即 MA-20 不允许缺货），与本页不冲突。
  - P2：✦ 范围 110 个（`git --no-pager grep -c "kind: z.literal(" cc4bd654 -- packages/core/src/contracts/ai-interpret.ts`）、导航 106 个入口（`git --no-pager grep -c "{ to: " cc4bd654 -- packages/web/src/app/navigation.ts`）、样例 86 个（`packages/infra/test/http/demo-textbook.test.ts:203`）；迁移末号 039。
- **与已有页面的区别**：（都不改）
  - **MA-20 经济订货量**：（`/management/economic-order-quantity`，用户文档 `docs/user/management-accounting.md:203`–`:211`；样例说明 `packages/core/src/textbook/ma20-economic-order-quantity.ts:1`–`:7`）假定不允许缺货（`economic-order-quantity-labels-en.ts:16`），安全库存由用户填 30 件，只把它加进储存成本与再订货点。本页恰好相反：不算批量，把年订货次数当已知，由需求分布与两项单位成本求出保险储备。
  - **MA-25 信用政策**、**MA-26 最佳现金持有量**、**MA-37 短期筹资决策**、**MA-42 营运资本筹资策略**同属“营运资本管理”章（`packages/core/src/textbook/ma20-economic-order-quantity.ts:34`、`ma42-working-capital-financing.ts:83` 都引该章），各管应收账款、现金、短期信用与资金期限，都不涉及存货的缺货。

## 设计

### 口径（页面固定说明）

- 本页由年订货次数、单位缺货成本、单位年储存变动成本与交货期内需求量的概率分布，比较不同保险储备下的年缺货成本与年储存成本，求两项合计最低的保险储备与再订货点。
- **教学简化**：（固定说明逐条写出）
  1. 保险储备即 MA-20 的“安全库存”，全年平均持有；再订货点 = 交货期平均需求 + 保险储备；
  2. 交货期内需求量只取至多 5 档，各档概率合计 100%；概率为 0 的行不参与计算；
  3. 依次以交货期平均需求及高于它的各档需求量作再订货点；每次期望缺货量 = Σ（需求量 − 再订货点）× 概率，只计需求量高于再订货点的档；
  4. 年缺货成本 = 单位缺货成本 × 每次期望缺货量 × 年订货次数；年储存成本 = 保险储备 × 单位年储存变动成本；
  5. 取两项合计最低的方案；合计相同取保险储备较小者；
  6. 年订货次数视为已知，不计算订货批量，也不含订货成本与周转库存的储存成本；
  7. 各值由精确值分别舍入一次，判断都按精确值。
- 只计算，不读账，不生成凭证。

### 输入（13 个字段，都必填）

| 键 | 字段 | 中文标签 | 英文标签 | 类型 | 范围 |
| --- | --- | --- | --- | --- | --- |
| N | `ordersPerYear` | 年订货次数 | Orders per year | 两位小数 | 0.01–9,999.99 |
| Ku | `stockoutCostPerUnit` | 单位缺货成本 | Stockout cost per unit | 两位小数 | 0.00–999,999.99 |
| Kc | `carryingCostPerUnit` | 单位年储存变动成本 | Annual carrying cost per unit | 两位小数 | 0.00–999,999.99 |
| d1…d5 | `demand1`…`demand5` | 需求量 1 … 需求量 5 | Demand 1 … Demand 5 | 整数（件） | 0–9,999,999 |
| p1…p5 | `probability1`…`probability5` | 概率 1（%）… 概率 5（%） | Probability 1 (%) … Probability 5 (%) | 两位小数 | 0.00–100.00 |

- 两个字段组“订货与成本” / “Orders and costs”（N、Ku、Kc）与“交货期内需求分布” / “Lead-time demand distribution”（5 行，每行一个需求量与一个概率）。**字段顺序**（即 Tab 顺序与 `firstFieldReason` 的顺序）：N、Ku、Kc、d1、p1、d2、p2、d3、p3、d4、p4、d5、p5。线上 13 个值都是字符串。
- 先 trim 再查长度（20 字符规则）、正则、`required` → `invalid` → `out_of_range` 的判定顺序，**都照 MA-40** `packages/core/src/contracts/project-sensitivity-fields.ts`（错误码 `:43`，`MAX_TEXT` `:50`，trim `:52`，整数字段谓词 `:55`，正则 `DECIMAL` `:59` 与 `WHOLE` `:60`，判定函数 `:67`–`:78`；百分之一解析导入 `hundredths`，`:2`；概率单位照 `PERCENT_UNITS`，`:11`）。需求量是整数，`80.5` 与 `90.0` 都为 `invalid`；`-0`、`5%`、`1e3` 为 `invalid`；` 090 ` 合法，规范值 90；` 05.5 ` 合法，规范值 5.50。
- 下限：年订货次数 0.01；其余可为 0（单位成本为 0 见证 k0、u0；需求量 0 见证 o；概率 0 即空行）。
- **字段错误用例**：（复算“字段错误”段）

| # | 改动（其余同样例） | 结果 |
| --- | --- | --- |
| n1 | 年订货次数清空 | `required`（✦ 点名“年订货次数”） |
| n2 | 单位缺货成本填三个空格 | `required`（trim 后为空） |
| n3 | 需求量 1 = `80.5` | `invalid`（整数字段；✦ 点名“需求量 1”） |
| n4 | 概率 2（%）= `-0` | `invalid`（不带符号） |
| n5 | 单位年储存变动成本 = `1e3` | `invalid` |
| n6 | 需求量 3 = 21 个 `1` | `invalid`（超过 20 字符） |
| n7 | 年订货次数 = `0` | `out_of_range`（下限 0.01） |
| n8 | 概率 3（%）= `100.01` | `out_of_range`（上限 100.00） |
| n9 | 需求量 5 = `10000000` | `out_of_range`（上限 9,999,999） |
| n10 | 单位缺货成本 = `1000000` | `out_of_range`（上限 999,999.99） |

- 合法边界（复算同段）：需求量 1 `0`、需求量 5 `9999999`、概率 1 `0.00` 与 `100`、概率 4 ` 05.5 `、年订货次数 `0.01` 与 `9999.99`、单位缺货成本 `0`、单位年储存变动成本 `999999.99`、需求量 2 ` 090 ` 都合法；需求量 `90.0`、年订货次数 `12.345` 为 `invalid`。
- 字段错误文案：`ss.issue.required`、`ss.issue.invalid`、`ss.issue.range` 照 MA-42 的 `wcf.*` 同名键（`packages/web/src/working-capital-financing/working-capital-financing-labels.ts:35`–`:37`）；整数字段另用 `ss.issue.whole`“请输入整数，最多 20 个字符。” / “Enter a whole number of at most 20 characters.”（照 `packages/web/src/project-sensitivity/project-sensitivity-labels.ts:40`、`project-sensitivity-labels-en.ts:34`）。

### 计算

金额以分、概率以 0.01%（合计 10,000）、需求量以件为单位，全部用 bigint 与分数精确计算；**每个显示值由精确值只舍入一次，半分远离零**（`roundedUnits`，`packages/core/src/contracts/exact-decimal.ts:5`），两位小数文本用 `fixed`（`:14`）。

| 符号 | 项目 | 公式（精确） | 显示 |
| --- | --- | --- | --- |
| pᵢ | 概率 | 概率（%）÷ 100 | 原文规范值 |
| d̄ | 交货期平均需求 | Σ dᵢ × pᵢ | 2 位 |
| R | 再订货点（候选） | d̄，及每个 pᵢ > 0 且 dᵢ > d̄ 的 dᵢ | 2 位 |
| B | 保险储备 | R − d̄ | 2 位 |
| S | 每次期望缺货量 | Σ max(dⱼ − R, 0) × pⱼ | 2 位 |
| SC | 年缺货成本 | Ku × S × N | 2 位 |
| CC | 年储存成本 | B × Kc | 2 位 |
| TC | 总成本 | SC + CC | 2 位（由精确值舍入，不是两项显示值之和） |

- 候选按 B 递增排列，S 随之严格递减（复算对每组断言）。**最低方案** = 精确 TC 最小者；并列取 B 较小者（PO 已定第 3 条）。
- **舍入**：SC、CC、TC 各自由精确值舍入，所以 TC 的显示值可能与两项显示值之和相差 0.01（见证 r：25.13 + 28.31 = 53.44，总成本显示 53.43）；S 精确为正时可能显示 0.00（见证 z）。
- **约分**：比较只用交叉相乘；显示用 `roundedUnits(分子 × 100, 分母)`；不新增本地 `gcd`。
- **整组规则**：（13 个字段都有效后依次判定，第一条命中即阻断，不再计算后面的值）
  1. `probability_sum`：5 个概率合计不等于 100.00%；
  2. `levels_not_increasing`：需求量 1 < 需求量 2 < … < 需求量 5 不成立（概率为 0 的行也须递增）。
  - 都不命中时：候选 1–5 行；数量至多 12 字符，成本至多 25 字符（见“宽度”）。
- **论断**：（唯一判定在 `core/src/contracts/safety-stock-claims.ts`，都用精确值，只看最低方案）
  - `safetyStock`：最低方案 B > 0 为 `positive`，B = 0 为 `none`。`positive` 等价于“该方案的储存成本低于它比保险储备 0 少付的缺货成本”（并列取较小 B，所以取到 B > 0 时总成本严格低于 B = 0 的方案；复算逐组断言）。
  - `stockout`：最低方案 S > 0 为 `remaining`，S = 0 为 `none`。`none` 等价于“交货期需求高于再订货点的概率为 0”（复算逐组断言）。
  - **4 个组合都可达**：`none` × `none` 要求没有概率大于 0 的档高于 d̄，即全部概率集中在一档（见证 a）或 d̄ 恰为最高的正概率档（见证 o）；其余三个由样例只改单位缺货成本得到（b、c）。

### 样例 MA-43

某零件每年订货 12 次；缺货一件的损失 4 元，每件存货一年的储存变动成本 3 元。交货期内需求量 80、90、100、110、120 件的概率依次为 5%、20%、50%、20%、5%。输入：N 12；Ku 4；Kc 3；需求量 80 / 90 / 100 / 110 / 120；概率 5 / 20 / 50 / 20 / 5。

d̄ = 80 × 5% + 90 × 20% + 100 × 50% + 110 × 20% + 120 × 5% = 100。

**保险储备方案**

| 保险储备 | 年缺货成本 | 年储存成本 | 总成本 |
| --- | --- | --- | --- |
| 0.00 | 144.00 | 0.00 | 144.00 |
| 10.00（最低） | 24.00 | 30.00 | 54.00 |
| 20.00 | 0.00 | 60.00 | 60.00 |

（B = 0：S = 10 × 20% + 20 × 5% = 3，SC = 4 × 3 × 12 = 144；B = 10：S = 10 × 5% = 0.5，SC = 24，CC = 30；B = 20：S = 0，CC = 60。）

**最低方案**

| 项目 | 数值 |
| --- | --- |
| 交货期平均需求 | 100.00 |
| 加：保险储备 | 10.00 |
| 再订货点 | 110.00 |
| 每次期望缺货量 | 0.50 |
| 年缺货成本 | 24.00 |
| 加：年储存成本 | 30.00 |
| **总成本** | **54.00** |

精确值都等于显示值（样例无舍入）。论断：`safetyStock = positive`（B = 10 > 0；储存成本 30 低于少付的缺货成本 144 − 24 = 120）；`stockout = remaining`（S = 0.5 > 0）。

- 两张表的**行名与列头与本节逐字一致**（S81 回顾）；加项行带“加：” / “Add:”，照 MA-42 扣减行“减：”的写法（`working-capital-financing-labels.ts:51`）。英文：
  - 方案表标题 “Safety stock options”；列头 Safety stock / Stockout / Carrying / Total（中文列头“保险储备 / 年缺货成本 / 年储存成本 / 总成本”）。最低一行的保险储备格写 “10.00 (lowest)” / “10.00（最低）”：**用文字标记**，可另加粗，不只用颜色。
  - 汇总表标题“最低方案” / “Lowest-cost option”；列头 项目 / 数值、Item / Value；行名 Mean lead-time demand；Add: safety stock；Reorder point；Expected shortage per order；Annual stockout cost；Add: annual carrying cost；Total cost。
- 总成本行加粗（照样例表）。方案表的保险储备列即项目列（8rem，`<th scope="row">`）。

### 对照用例

除注明外同样例，**只改所列字段**。数字全部来自复算输出；方案表按“保险储备：年缺货成本 / 年储存成本 / 总成本”写，最低一行标 ★（页面上是“（最低）”）。

| # | 改动 | d̄ | 方案 | 最低方案 B / R / S | 论断 |
| --- | --- | --- | --- | --- | --- |
| a | 概率 0 / 0 / 100 / 0 / 0 | 100.00 | ★0.00：0.00 / 0.00 / 0.00 | 0.00 / 100.00 / 0.00 | `none` / `none` |
| b | Ku 40 | 100.00 | 0.00：1,440.00 / 0.00 / 1,440.00；10.00：240.00 / 30.00 / 270.00；★20.00：0.00 / 60.00 / 60.00 | 20.00 / 120.00 / 0.00 | `positive` / `none` |
| c | Ku 0.5 | 100.00 | ★0.00：18.00 / 0.00 / 18.00；10.00：3.00 / 30.00 / 33.00；20.00：0.00 / 60.00 / 60.00 | 0.00 / 100.00 / 3.00 | `none` / `remaining` |
| t | Ku 1（并列） | 100.00 | ★0.00：36.00 / 0.00 / 36.00；10.00：6.00 / 30.00 / 36.00；20.00：0.00 / 60.00 / 60.00 | 0.00 / 100.00 / 3.00；显示并列脚注 | `none` / `remaining` |
| k0 | Kc 0 | 100.00 | 0.00：144.00 / 0.00 / 144.00；10.00：24.00 / 0.00 / 24.00；★20.00：0.00 / 0.00 / 0.00 | 20.00 / 120.00 / 0.00（取最大的保险储备） | `positive` / `none` |
| u0 | Ku 0 | 100.00 | ★0.00：0.00 / 0.00 / 0.00；10.00：0.00 / 30.00 / 30.00；20.00：0.00 / 60.00 / 60.00 | 0.00 / 100.00 / 3.00 | `none` / `remaining` |
| u0k0 | Ku 0，Kc 0（全部并列） | 100.00 | 三行总成本都为 0.00，★0.00 | 0.00 / 100.00 / 3.00；显示并列脚注 | `none` / `remaining` |
| m | 概率 5 / 15 / 45 / 30 / 5 | **101.50** | 0.00：166.80 / 0.00 / 166.80；★8.50：24.00 / 25.50 / 49.50；18.50：0.00 / 55.50 / 55.50 | 8.50 / 110.00 / 0.50（B = 0 时 S 精确 3.475，显示 3.48） | `positive` / `remaining` |
| r | N 12.5，Ku 4.02，Kc 3.33，概率同 m | 101.50 | 0.00：174.62 / 0.00 / 174.62；★8.50：**25.13 / 28.31 / 53.43**；18.50：0.00 / 61.61 / 61.61 | 8.50 / 110.00 / 0.50（精确 25.125 + 28.305 = 53.43，两项显示值之和 53.44） | `positive` / `remaining` |
| z | 需求量 100 / 101 / 102 / 103 / 104，概率 99.99 / 0.01 / 0 / 0 / 0 | 100.00（精确 100.0001） | ★0.00：0.00 / 0.00 / 0.00；1.00：0.00 / 3.00 / 3.00 | 0.00 / 100.00 / **0.00**（精确 0.00009999 > 0） | `none` / `remaining` |
| o | 需求量 0 / 1 / 2 / 3 / 4，概率 100 / 0 / 0 / 0 / 0，N 0.01，Ku 0，Kc 0（下限） | 0.00 | ★0.00：0.00 / 0.00 / 0.00 | 0.00 / 0.00 / 0.00 | `none` / `none` |
| x1 | 概率 5 = 4.99（合计 99.99%） | — | 阻断 `probability_sum` | — | — |
| x1′ | 概率 5 = 5.01（合计 100.01%） | — | 阻断 `probability_sum` | — | — |
| x2 | 需求量 4 = 100（与需求量 3 相等） | — | 阻断 `levels_not_increasing` | — | — |
| x2′ | 概率 5 / 20 / 75 / 0 / 0 | 97.00 | 0.00：108.00 / 0.00 / 108.00；★3.00：0.00 / 9.00 / 9.00（110、120 概率为 0，不作候选） | 3.00 / 100.00 / 0.00 | `positive` / `none` |
| x2″ | 概率同 x2′，需求量 5 = 105（小于需求量 4，该行概率为 0） | — | 阻断 `levels_not_increasing` | — | — |
| x1+x2 | 需求量 120 / 110 / 100 / 90 / 80，概率 5 = 6 | — | 只报第一条 `probability_sum` | — | — |
| w | N 9,999.99，Ku、Kc 999,999.99，需求量 0 / 1 / 2 / 3 / 9,999,999，概率 50 / 0 / 0 / 0 / 50 | 4,999,999.50 | 0.00：24,999,972,250,002,775.00 / 0.00 / 24,999,972,250,002,775.00；★4,999,999.50：0.00 / 4,999,999,450,000.01 / 4,999,999,450,000.01 | 4,999,999.50 / 9,999,999.00 / 0.00 | `positive` / `none` |

- **4 个组合见证**：样例（`positive` / `remaining`）、a（`none` / `none`）、b（`positive` / `none`）、c（`none` / `remaining`）。
- **改变论断**：由样例只改单位缺货成本即可翻转：40（b，`stockout` 变 `none`）、0.5（c，`safetyStock` 变 `none`）、1（t，并列取 0）。
- **边界**：t / u0k0（并列）、k0 / u0（单位成本为 0 的两端）、m（非整数平均需求与半分舍入）、r（两项半分，合计差 0.01）、z（显示 0.00 而精确为正）、o（下限）、x1 / x1′ / x2 / x2′ / x2″（两条规则的两侧）各有固定用例。

### 宽度

- 合法上界（复算“宽度”段，由字段上限推出）：数量（d̄、B、R、S）至多 12 字符（`9,999,999.00`；S 至多 `2,499,999.75` = 9,999,999 ÷ 4）；成本至多 25 字符（年缺货成本上界 `24,999,972,250,002,775.00` = 999,999.99 × 2,499,999.75 × 9,999.99，年储存成本上界 `9,999,998,900,000.01`，取两者之和的位数）。
- **宽度见证 w**：数量与成本都恰取到上界（12 / 25 字符）。样例与 4 个组合见证的成本最宽 8 字符（`1,440.00`），样例最宽 6 字符。复算随机段 4,000 组（种子 93）：宽于上界 0 组，候选至多 5 行。
- 数量与金额按语言分组千位（页面用 `decimalText`，`packages/web/src/management/page-text.ts:24`）；本页没有负数。
- **390 px 横向滚动**：按 D1343 / D1344 的通用规则，开工即照做：
  - 样例在中、英文下，**两张表都不得横向滚动**（`scrollWidth ≤ clientWidth`）；
  - 只有极值输入 w 允许表格在其 `.scroll-hint` 容器内横向滚动（MA-42 的容器写法见 `packages/web/src/working-capital-financing/working-capital-financing-tables.tsx:58`），**页面不得溢出**（`document.documentElement.scrollWidth ≤ 390`）；
  - 列头可在词间换行，值单元格 `nowrap`（MA-42 的写法与注释见 `working-capital-financing.css:58`–`:60`）；项目列 8rem；字段上限不变；
  - 英文列头只用短词 “Safety stock / Stockout / Carrying / Total”“Item / Value”；最长英文行名 “Expected shortage per order”、“Add: annual carrying cost”；
  - 不自行截断文字、缩短行名或改范围；样例若在 390 px 下横向滚动，停下报 PO。
- **本地按 Noto Sans SC 量测**（S84 行动项 2，`design/tasks/S84.md:181`）：CI 的 Chrome 用 Noto Sans SC，本地 Windows 默认字体更窄。量测前把 `"Noto Sans SC"` 加到 `packages/web/src/theme/tokens.css:8` 的 `--font-sans` 最前（**只在本地，不提交**），并设 `ERP_E2E_BROWSER_CHANNEL=chrome` 用真实 Chrome；PR 写明量测时用了这两项。

### 论断清单

| 论断 | 取值 | 判定（唯一在 `core/src/contracts/safety-stock-claims.ts`） |
| --- | --- | --- |
| `safetyStock` | `none` / `positive` | 最低方案精确 B = 0 / > 0 |
| `stockout` | `none` / `remaining` | 最低方案精确 S = 0 / > 0 |

随机段计数（4,000 组，种子 93）：`none` × `none` 749、`none` × `remaining` 1263、`positive` × `none` 1567、`positive` × `remaining` 103；整组规则 `probability_sum` 142、`levels_not_increasing` 176；并列 5 组；宽度越界 0。随机段只证明可达取值与界值；并列与边界由固定见证覆盖。

### 三端措辞

- **说**：本页实际填入的 13 个值（事实句）；平均需求、再订货点与最低方案的两项成本（方法句）；`safetyStock` 与 `stockout` 的 Claim 原文；教学开关开时的 3 句原理。
- **不说**：（演示回答、AI 指令都禁止；本页 `NEVER` 清单）分录；“一定”“保证”；“应当”“建议”（本页不推荐采购做法）；“最优”“最佳”（本页只说总成本“最低”）；“经济订货量”（本页不算批量，避免读者以为本页重算 MA-20）；“服务水平”“正态分布”“标准差”（教材另一种按服务水平与正态分布定保险储备的方法，本页不用，避免混淆）。
- **禁词检查覆盖回答全文**（✦ 回答的完整文字，含开头句、事实句、方法句、两句 Claim 与原理段）；**页面上的论断检查只覆盖论断句**（S84 行动项 3，`design/tasks/S84.md:182`）。复算脚本对 4 个组合 × 中英回答全文（教学开，占位取最宽值与样例值各一次）检查清单词 0 处：`分录`、`一定`、`保证`、`应当`、`建议`、`最优`、`最佳`、`经济订货量`、`服务水平`、`正态分布`、`标准差`、`journal`、`guarantee`、`should`、`recommend`、`optimal`、`best`、`economic order quantity`、`eoq`、`service level`、`normal distribution`、`standard deviation`（英文不分大小写）。D990 用例文件与演示测试照此对回答全文断言；页面组件测试另对论断句断言。

### Claim 渲染清单

句子在 `core/src/contracts/safety-stock-claim-text.ts`（照 `working-capital-financing-claim-text.ts`）。下表即复算 D990 段计长度的原文（`recompute-fama93.py` 的 `SAFETY`、`STOCKOUT`），实现须逐字一致：

| 句 | 中文 | 英文 |
| --- | --- | --- |
| safetyStock = none | 不设保险储备时总成本最低，再订货点就是交货期平均需求。 | Total cost is lowest with no safety stock, so the reorder point is the mean lead-time demand. |
| safetyStock = positive | 保险储备 {B} 时总成本最低：它的年储存成本低于它减少的年缺货成本。 | Total cost is lowest with {B} of safety stock: its carrying cost is below the stockout cost it saves. |
| stockout = none | 此时交货期需求超过再订货点的概率为 0，每次期望缺货量为 0。 | Demand then exceeds the reorder point with probability 0, so expected shortage is 0. |
| stockout = remaining | 此时仍可能缺货，每次期望缺货量 {S}。 | Shortages are still possible: expected shortage per order is {S}. |

- **事实句 FACTS**：（回答开头句之后）中文“年订货 {N} 次，单位缺货成本 {Ku}，单位年储存变动成本 {Kc}；交货期内需求量 {d1}、{d2}、{d3}、{d4}、{d5} 的概率依次为 {p1}%、{p2}%、{p3}%、{p4}%、{p5}%。”；英文“Orders per year {N}, stockout cost per unit {Ku}, annual carrying cost per unit {Kc}; lead-time demand {d1}, {d2}, {d3}, {d4}, {d5} with probabilities {p1}%, {p2}%, {p3}%, {p4}%, {p5}%.”
- **方法句 METHOD**：（回答中在事实句之后；页面不重复，因为表中已有这些值）中文“交货期平均需求 {mean}，再订货点 {R}；年缺货成本 {SC}，保险储备年储存成本 {CC}，合计 {TC}。”；英文“Mean lead-time demand is {mean} and the reorder point {R}; annual stockout cost {SC}, safety stock carrying cost {CC}, total {TC}.”
- 页面顺序：汇总表下依次为 `safetyStock` 句 → `stockout` 句 → 并列脚注（只在并列时）→ 舍入脚注 → 固定说明（口径 7 条与“只计算”一句）。
- **舍入脚注**：（键 `ss.rounding`，始终显示）“各值由精确值分别舍入，总成本可能与两项之和相差 0.01；判断都按精确值，每次期望缺货量显示 0.00 时仍可能缺货。” / “Each value is rounded from its exact value, so the total may differ from the sum of its parts by 0.01; judgments use exact values, and a shown 0.00 shortage may still be above 0.”（照 `working-capital-financing-labels.ts:55` 的 `wcf.rounding` 写法。）
- **并列脚注**：（键 `ss.tie`，只在精确总成本最低的方案不止一个时显示）“总成本最低的方案不止一个，按口径取保险储备较小者。” / “More than one option has the lowest total cost; the smaller safety stock is taken.”
- 占位：{N}、{Ku}、{Kc}、{p1}–{p5} 为规范值两位小数并分组千位；{d1}–{d5} 为整数分组千位；数量与金额 2 位小数、分组千位。z 的 `remaining` 句会写“每次期望缺货量 0.00”：精确值为正，读者凭口径第 7 条与舍入脚注理解。

### 中英教学段

教学开关开时追加，3 句，逐句同义（`recompute-fama93.py` 的 `TEACH`）：

| # | 中文 | 英文 |
| --- | --- | --- |
| 1 | 交货期内需求不确定时，再订货点 = 交货期平均需求 + 保险储备。 | With uncertain lead-time demand, reorder point = mean lead-time demand + safety stock. |
| 2 | 年缺货成本 = 单位缺货成本 × 每次期望缺货量 × 年订货次数，保险储备的储存成本 = 保险储备 × 单位年储存变动成本。 | Annual stockout cost = stockout cost per unit × expected shortage per order × orders per year; carrying cost = safety stock × carrying cost per unit. |
| 3 | 以平均需求及高于它的各需求量依次作再订货点，取两项成本合计最低者。 | The mean and each higher demand level are tried as the reorder point, and the lowest total of the two costs is taken. |

### 结果 JSON 与 ✦ `safetyStock`

- **新范围** `safetyStock`：追加在 `packages/core/src/contracts/ai-interpret.ts` 的 `workingCapitalFinancing`（`:479`，数组结尾 `:482`）之后；① 已合并时在 ① 的 `customerLoyaltyPoints` 之后。注释照 `:477` 写为 `// FAMA-93 (D1348): MA-43's thirteen safety stock inputs; the server swaps in its schema.`。本项合并后 `kind: z.literal(` 比合并时 base 多 1（只有本项时 **111**，①② 都合并后 **112**）。回答上限 1200 字符（`:492`）。
- **线上 `input`**：`core/src/contracts/safety-stock-schema.ts`，恰好 13 键的严格对象，值都是字符串。多键、少键、附带 `result`、字段错误 → 400，模型调用 0 次。**整组规则命中 → 200 与 `invalid`（带规则码），模型调用 0 次**，照 MA-42（`packages/infra/test/http/ai-interpret-ma-s84-working-capital-financing.test.ts`）。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 4 键：`meanDemand`（两位小数字符串）；`options`（1–5 项的数组，每项恰好 6 键 `safetyStock`、`reorderPoint`、`expectedShortage`、`stockoutCost`、`carryingCost`、`totalCost`，都是两位小数字符串）；`lowest`（同 6 键，取定的方案）；`claims`（恰好 2 键 `safetyStock`、`stockout`，都是字符串）。13 个输入只在 `input` 中；并列只在页面显示，不进 `result`。
- **contracts 子路径**照 MA-42 只加 2 个：`./contracts/safety-stock` 与 `-schema`（`packages/core/package.json:236`–`:237`、`packages/core/test/package-exports.test.ts:239`–`:240`、`scripts/check-boundaries-data.mjs:280`–`:281` 与 `:501`–`:502` 之后各追加 2 行，① 已合并时在 ① 之后）。
- **演示回答**：（`infra/src/demo-ai-safety-stock.ts`，照 `packages/infra/src/demo-ai-working-capital-financing.ts`）开头句与 FA-43、FA-44、MA-42 逐字相同（MA-42 见 `:14`–`:17`）；正文 = 事实句 + 方法句 + `safetyStock` Claim + `stockout` Claim；教学开关开时追加 `"\n\n" + 原理段`。中文句间不加空格，英文句间一个空格（`:18`）。
  - 原理段：“管理会计原理：” + 教学段 3 句 + “本页只计算，不记账。” / “Management accounting principles: ” + 3 句 + “ Nothing is posted.”（照 `demo-ai-working-capital-financing.ts:21`–`:24`）。
  - 长度（教学开）：样例中文 **406**、英文 **983**；a（402 / 987）；b（416 / 1,001）；c（395 / 972）。全文见复算输出末尾。样例中文回答（教学开）：“演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。年订货 12.00 次，单位缺货成本 4.00，单位年储存变动成本 3.00；交货期内需求量 80、90、100、110、120 的概率依次为 5.00%、20.00%、50.00%、20.00%、5.00%。交货期平均需求 100.00，再订货点 110.00；年缺货成本 24.00，保险储备年储存成本 30.00，合计 54.00。保险储备 10.00 时总成本最低：它的年储存成本低于它减少的年缺货成本。此时仍可能缺货，每次期望缺货量 0.50。

    管理会计原理：交货期内需求不确定时，再订货点 = 交货期平均需求 + 保险储备。年缺货成本 = 单位缺货成本 × 每次期望缺货量 × 年订货次数，保险储备的储存成本 = 保险储备 × 单位年储存变动成本。以平均需求及高于它的各需求量依次作再订货点，取两项成本合计最低者。本页只计算，不记账。”
- **回答上界登记**：（D990）
  - 登记照 MA-42（同一批文件，按“登记顺序”追加）；新文件 `infra/test/support/demo-answer-cases-safety-stock.ts`（照 `demo-answer-cases-working-capital-financing.ts`，含本页 `NEVER` 清单，断言回答全文）。搜索起点：样例、a、b、c、t、k0、u0、u0k0、m、r、z、o、x2′、w；断言覆盖 4 个组合。
  - **搜索清单**：`cc4bd654` 上 `splitSearchScopes`（`packages/infra/test/support/demo-answer-search-scopes.ts:793`）有 `slowest`（`:795`）、`slower`（`:797` 起）与 `slow1`…`slow4`（`:815`–`:824`、`:826`–`:838`、`:840`–`:851`、`:853`–`:862`）。本项把 `"safetyStock"` **追加在 `slow3` 末尾**：`"variableConsideration"`（`:850`）之后、`],`（`:851`）之前，注释写 `// FAMA-93 (D1348): slow-3 took the second least valid CI time after slow-2, which FA-45 joins.`。由 `packages/infra/test/demo-ai-answer-search-slow-3.test.ts` 搜索。
    - 依据：`:811`–`:813` 的注释“A new scope joins the file that takes the least time; a file past 12 s is reported before anything else joins it. Those times count only samples from ci.yml's `test shards` jobs that D1179 accepts as valid.”与 D1342 的做法（`design/tasks/S84.md:112`）。最近两次成功的 `ci.yml`（51453232425、51452082898）是只改文档的 run，test shards 跳过，不是有效样本；往前最近两次跑了 test shards 的成功 run 计时如下（`gh run view <id> --log` 中 `demo-ai-answer-search-slow-` 各文件的耗时）：

      | 文件 | run 51436816482（`eb5575d`） | run 51430900455（`8a336ff`） |
      | --- | --- | --- |
      | `slow-1` | 8.66 s | 7.64 s |
      | `slow-2` | 4.79 s | 6.29 s |
      | `slow-3` | 5.99 s | 6.68 s |
      | `slow-4` | 10.20 s | 6.81 s |

      两次都是 `slow-2` 最少、`slow-3` 次少。① FA-45（FAMA-92）已定取最少的 `slow-2`（引用同样的两个 run）；① 加入后该文件变重，所以本项取次少的 `slow-3`（D1342 的做法：①② 不共用文件）。
    - **加入前检查**：只用 D1179 有效的 CI 计时（`ci.yml` 的 test shards，不用 Full，不用本地）。**开工时按最新有效样本复核**：若有更新的有效样本，按最新样本重排；若排序变了（`slow-3` 不再是 ① 所取文件之外最少的），**停下报 TL/PO** 再定，不自行换文件。若 `slow-3` 加入前已超过 12 s，**停下报 TL/PO**，不加入。
    - **PR 写出** `demo-ai-answer-search-slow-3.test.ts` 在加入前后的 CI 耗时（附 run 号）。
    - 不放入 `slower` 或 `slowest`。
  - **结构上界**：4 个组合 × 中英 × 教学开关，每个占位取最宽：N `9,999.99`（8 字符）、Ku 与 Kc `999,999.99`（10）、需求量 `9,999,999`（9）、概率 `100.00`（6）、数量 `9,999,999.00`（12）、S `2,499,999.75`（12）、成本取年缺货成本与年储存成本上界之和的位数（25）：中文 402 / 中文 + 原理 549 / 英文 725 / **英文 + 原理 1,134**；四格最宽组合都是 `positive` / `none`；上限 1200，**余量 66**。四个上界写成精确断言。合法实测最大长度在 PR 中与结构上界分列。
  - 余量 66：措辞、开头句或原理段任何加长都必须先重跑复算脚本；英文 + 原理超过 1200 即**停下报 PO**，不得截断回答、缩短措辞或放宽上限。

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面** `web/src/safety-stock/SafetyStock.tsx`（文件拆分照 `web/src/working-capital-financing/`：页面、`-form`、`-inputs`、`-labels`、`-labels-en`、`-result`、`-tables`、`use-`、`.css`；骨架部分按 BL-45 的实际导出，不复制）。页面标题“保险储备” / “Safety stock”。结果区标题用 `ss.results`“计算结果” / “Results”，`id="ss-results"`（D1313 ②，单词 id；照 `WorkingCapitalFinancing.tsx:111`–`:113`）。结果区：
  1. 四列表“保险储备方案” / “Safety stock options”：保险储备 / 年缺货成本 / 年储存成本 / 总成本；1–5 行，最低一行带“（最低）” / “ (lowest)”。
  2. 两列表“最低方案” / “Lowest-cost option”：项目 / 数值；7 行，行名见“样例 MA-43”。
  3. 表下 `safetyStock` 与 `stockout` 论断句、并列脚注（只在并列时）、舍入脚注，再是固定说明（口径 7 条）。
  - 整组规则命中时不显示两张表，只显示 `ss.rule.<code>` 的说明；字段有问题时照 MA-42 只报字段。
- **整组规则文案**：（新键，句式照 `wcf.rule.*`，`working-capital-financing-labels.ts:38`–`:40`）
  - `ss.rule.probability_sum`：“5 个概率合计不等于 100%，超出本页范围，先修改输入” / “The five probabilities do not add up to 100%, outside this page; change the inputs”
  - `ss.rule.levels_not_increasing`：“需求量须从上到下严格递增（概率为 0 的行也一样），超出本页范围，先修改输入” / “Demand levels must rise strictly from top to bottom (rows at 0% too), outside this page; change the inputs”
- **✦ 入口**：一个 `InterpretButton`，在结果区标题旁；`aria-label` 为“解读保险储备” / “Interpret the safety stock”；`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`。阻断用共享 `blocked=` 传原因（MA-42 写法 `WorkingCapitalFinancing.tsx:126`），**不手写 `disabled`**。原因顺序照 MA-42（`WorkingCapitalFinancing.tsx:74`–`:77`），由 BL-45 的共享骨架给出：

  ```text
  ss.pending（解读中） → 有结果则无原因 → 整组规则命中则 ss.outOfScope → firstFieldReason(state, t, "ss")（ss.fixField / ss.missingField）
  ```

  `ss.pending`、`ss.outOfScope`、`ss.fixField`、`ss.missingField`、`ss.stale`、`ss.issue.required`、`ss.issue.invalid`、`ss.issue.range` 的中英文逐字照 MA-42 的 `wcf.*` 同名键（`working-capital-financing-labels.ts:30`–`:37`，`-labels-en.ts:25`–`:32`）。
- **换公司重置**：共享 `useResetOnCompanyChange`（或 BL-45 骨架中的对应部分）；自有延迟加载往返用例 `packages/web/test/safety-stock-loading.test.tsx`（照 `working-capital-financing-loading.test.tsx`）。
- **让回答过时的入口**：13 个字段中任一值的规范值或有效性变化；切换公司；载入样例或 `?sample=MA-43`；切换语言或教学开关按 S59 共用表。除此之外不得有别的入口。
- **异步事件表**：S59 共用表 a–i 逐行验收。业务键 = 公司 + 13 个字段的有效性 + 有效字段的规范值（D1280 ③）。
  - **a′ 行**：N 由 `12` 改为 `12.00` 或 `012` → 不过时；需求量 1 由 `80` 改为 `080` → 不过时；需求量 1 改为 `80.0` → 过时（`invalid`）；概率 1 由 `5` 改为 `5%` → 过时（`invalid`）。
  - **合法修改**：Ku 改为 40（b）→ `stockout` 变为 `none`；Ku 改为 0.5（c）→ `safetyStock` 变为 `none`；概率 5 改为 4.99（x1）→ 整组规则，✦ 原因 `ss.outOfScope`。
  - **第 i 行**：有回答且面板打开时清空 Ku：✦ 仍可关闭（点击与 Esc 各一个测试），关闭后焦点回 ✦，且为 `blocked`，原因点名“单位缺货成本”。
- **Tab 顺序**：N、Ku、Kc、需求量 1、概率 1、…、需求量 5、概率 5、“载入教学样例 MA-43”、✦，由组件测试断言。
- **输入方式**：N、Ku、Kc 与 5 个概率为 `inputMode="decimal"`，5 个需求量为 `inputMode="numeric"`（照 `project-sensitivity-inputs.tsx:44`），由组件测试逐字段断言。
- **规则 28 布局**：照 MA-42；需求分布 5 行 × 2 个输入在 390 px 下每行仍是一个需求量与一个概率，标签不截断；两张表按 w 验证（见“宽度”）。
- **红绿主题**：本页没有负数；最低一行用文字标记，不只用颜色；颜色只取主题变量。
- **菜单搜索别名**：不加；nav-search ±0。
- **导航**：`packages/web/src/app/navigation.ts` “预算与规划”子组（`shell.nav.budgeting`，`:147`）在 `"/management/economic-order-quantity"`（`:155`）之后、`"/management/credit-policy"`（`:156`）之前加 `{ to: "/management/safety-stock" }`：紧跟同一存货题目的经济订货量。侧栏名 `shell.safetyStock`：“保险储备” / “Safety stock”（`packages/web/src/ui/labels.ts` 中文 `:105`、英文 `:275` 的 `shell.economicOrderQuantity` 之后）。S85 ① 的导航在 FA 侧，与本项不在同一子组。
- **菜单图标**：按 D1292 ③，`packages/web/src/app/icons.tsx` 在 `"/management/economic-order-quantity"`（`:153`–`:154`，货车）之后、`"/management/credit-policy"`（`:155`–`:156`，信用卡）之前加 `"/management/safety-stock"`，路径（“锯齿与储备带”：锯齿是库存随消耗下降、到货回升，底下两条横线围出一条始终保留的储备带）：

  ```text
  M3 19h18M3 15h18M5 15V5l5 10V5l5 10V5l4 8
  ```

  41 字符。已核对 `cc4bd654` 的 `icons.tsx`：整条路径 0 处；分段 `M3 15h18`、`V5l5 10`、`l4 8` 都 0 处；`M3 19h18` 只作为组合风险图标的末段出现（`icons.tsx:172`，两条反向波浪叠成平线），整体形状不同。相邻的经济订货量是货车，信用政策是信用卡。`design/tasks/UI-23-evidence/nav-icons.json` 在 economic-order-quantity 项（`:356`–`:359`）之后、credit-policy 项（`:360`）之前同步加该键（`meaning`：“锯齿与储备带 = 库存起落之下始终留一层保险储备”）；[UI-23](UI-23-site-and-nav-icons.md) 映射表末行（`:172`，序号 123）之后追加一行并注明“FAMA-93 追加”，计数行（`:174`）同步改写（与 ① 都合并时按实际行号与计数）。复算脚本不校验图标路径；PR 用 `node -e` 或 Python 实算长度写入正文。**若实现者或 QA 认为它在 16 px 下不易辨认，停下报 PO 换图，不自行改。**

### D1253 自查（两项都适用）

- **往返**：照 FAMA-91“D1253 自查”的冷路径与已加载路径；清空的字段改为 Ku。
- **窄屏**：390 px，中、英各一次，用 w、样例与 n3（需求量 1 = `80.5`），**按 Noto Sans SC 与真实 Chrome 量测**（见“宽度”）。量测项照 FAMA-91：项目列每格 ≥ 8rem、英文每个单词恰 1 个矩形（最长字段标签 “Annual carrying cost per unit”，最长行名 “Expected shortage per order”）、最宽值单元格 1 个矩形、**样例下两张表都不出现横向滚动，w 下表格只在 `.scroll-hint` 容器内横向滚动**、`document.documentElement.scrollWidth ≤ 390`；n3 量阻断原因“先修正“需求量 1”。”在 ✦ `title` 与页面说明中一致；x1 量整组规则说明与 ✦ 原因“不在本页范围，先修改输入”一致；两句论断、并列脚注（t）与舍入脚注不横向溢出。PR 附量测值。

### 端到端场景

- **教学样例 E2E**：（验收 #9）新慢测 `packages/infra/test/http/textbook-sample-ma43-gui.slow.test.ts`（照 `textbook-sample-ma42-gui.slow.test.ts`），**中文 / 红与英文 / 绿各一个用例**：
  1. 生成教学公司后进公司页，样例目录 MA 节“营运资本管理”组的 MA-43 行（MA-42 之后）“打开”；落在 `#/management/safety-stock`，13 个字段已填好，地址里已没有 `sample`。
  2. 方案表 3 行 × 4 格与样例逐值相符，第 2 行带“（最低）” / “(lowest)”；汇总表 7 行逐值相符（100.00、10.00、110.00、0.50、24.00、30.00、54.00）；`positive` 与 `remaining` 的本语言句子；舍入脚注可见，并列脚注不可见。
  3. ✦ 可见、可聚焦、`aria-disabled` 不为 `true`；Enter 打开面板：回答以本语言引用 **100.00、110.00、24.00、30.00、54.00、10.00、0.50**，含方法句与两句 Claim 原文；Esc 关闭，焦点回 ✦。
  4. **改变论断**：Ku 改为 `40`（b）：最低一行变为 20.00，汇总表再订货点 120.00、每次期望缺货量 0.00、总成本 60.00，`stockout` 变为 `none` 的本语言句子；再开 ✦，回答引用 **120.00** 与 **60.00** 及 `none` 句原文。Ku 改为 `1`（t）：最低一行为 0.00，并列脚注出现，`safetyStock` 变为 `none`；再开 ✦，回答含 `none` 句原文，不含并列脚注的文字。
  5. **整组规则阻断**：再载入样例后概率 5 改为 `4.99`（x1）：两张表消失，显示“5 个概率合计不等于 100%，超出本页范围，先修改输入”；✦ 仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于本语言的“不在本页范围，先修改输入”；点击与 Enter 都不发 `/ai/interpret` 请求。
  6. **点名字段**：概率 5 改回 `5` 后清空年订货次数：原因变为“还缺“年订货次数”……”；补回后需求量 1 改为 `80.5`（n3）：原因变为“先修正“需求量 1”。”。
  7. 每步 `expectInView`（`packages/infra/test/support/ai-interpret-layout.ts`）与 `expectNoOverflow`。
- **GUI 走查慢测**：新增 `infra/test/support/textbook-walkthrough-ma43.ts`（照 `textbook-walkthrough-ma42.ts`，151 行），在 `textbook-walkthrough-samples.ts` 的 `walkMa42` 导出（`:79`）之后导出 `walkMa43`；按 D1134 新建用例 **`walkthrough-ma-14`**，标题 “MA-43”。步骤（只用键盘）：打开 MA-43 → 核对汇总表 → ✦ 回答 → Ku 40（b）→ 再载入样例并改 Ku 1（t，并列脚注）→ 再载入样例并改概率 5 为 4.99（x1）→ 再载入样例并清空年订货次数。390 px 矩阵：w 中文 / 绿、w 英文 / 红、样例与 n3 中英各一次；样例断言两张表不横向滚动，w 只断言表格在 `.scroll-hint` 容器内可滚动且页面不溢出。金额比较按 D1228 调用 `money()`。
  - **放在哪个文件**：按 #1224（Backlog 43）的拆分，MA-34 起的用例在 `packages/infra/test/http/textbook-walkthrough-ma-gui-2.slow.test.ts`（文件头 `:1`–`:3` 说明“a new MA sample opens its own case at the end of this file”）；`cc4bd654` 上该文件 52 行，末个用例 `walkthrough-ma-13`（`:50`–`:52`），FAMA-91 说明在 `:12`。本项在文件头说明末尾加一行 `// FAMA-93 (D1348): MA-43, the safety stock, by keyboard in its own case walkthrough-ma-14 (D1134); 390 px w zh green, w en red, the sample and n3 in both.`，在文件末尾加用例；加后约 57 行，**仍须 ≤ 250 行**（PR 写出实际行数）。
- **HTTP 端到端**：（`infra/test/http/ai-interpret-ma-s85-safety-stock.test.ts`，照 `ai-interpret-ma-s84-working-capital-financing.test.ts`）样例、a、b、c、t、k0、u0、u0k0、m、r、z、o、x2′、w 得到完整回答且只含对应取值的说法；x1、x1′、x2、x2″、x1+x2 → 200 与 `invalid`、规则码与“对照用例”一致，模型调用 0 次；n1–n10 → 400，模型调用 0 次；隐私断言同文件。
- **场景测试**：`infra/test/scenarios/textbook/ma43-safety-stock.test.ts`，照 `ma42-working-capital-financing.test.ts`：样例（方案表 12 个值、汇总表 7 个值）、a、b、c、t、k0、u0、u0k0、m、r、z、o、x2′ 的完整计算与论断。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `cc4bd654` 计数 |
| --- | --- | --- | --- |
| P1 | 见“现状缺口”P1 的两条命令 | 没有已有实现 | 0 / 0；head 上只出现本项文件与登记点追加行 |
| P1′ | 见“现状缺口”P1′ 的命令 | 没有已有的保险储备文案 | 1（MA-20 的 “no stock-outs”）；PR 在 head 上重跑，新增的只有本项文件 |
| P1″ | 见“现状缺口”P1″ 的命令 | 范围键与 MA-20 字段名同名，确认不混用 | 46 行 / 19 文件，全在 MA-20；head 上新增的只有范围登记行 |
| P3 | `git grep -n -I -e "toHaveLength(86)" -e "样例共 86" -e "86 行" -e "目录 86" <rev> -- packages docs/user scripts`（以实际 base 的样例数为准） | 样例数 +1，逐条分类 | 4 行：`demo-textbook.test.ts:203`、`docs/user/teaching-samples.md:114`、`:137`、`docs/user/ui-guide.md:247`（文档历史行不改，另加本项新行） |
| P3′ | `git grep -n -I -e "toHaveLength(110)" <rev> -- packages/infra/test` | 范围数 +1 的硬编码断言 | **15 行**（见“冲突域”）；PR 逐条回应 |
| P4 | `git grep -n -I -e "economic-order-quantity" -e "credit-policy" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录位置、导航位置与图标 | PR 逐文件回应 |
| P5 | `git grep -n -I -w -e "MA-42" -e "FA-37" <rev> -- packages/infra/test` | 教材契约顺序串、路由表、分组表、来源表与 MA 走查 | PR 逐文件回应 |
| P6 | `git grep -n -I -e "function gcd" <rev> -- packages/core/src/contracts/safety-stock* packages/web/src/safety-stock` | 本页不新增本地 `gcd` | head 上 0 行 |

- **计数**：（在实际 base 上重跑；只有本项合并时 +1，①② 都合并后以实际值为准）

  | 计数 | `cc4bd654` | 只有本项合并 | ①② 都合并 | 位置 / 命令 |
  | --- | --- | --- | --- | --- |
  | 样例 | 86（MA 42） | 87（MA 43） | **88** | `demo-textbook.test.ts:203` |
  | MA 分组数 | 21 | **21**（加入已有组） | 21 | `demo-textbook.test.ts:283` `["MA", 42, 21]` → `["MA", 43, 21]` |
  | ✦ 范围 | 110 | 111 | **112** | P2 命令；另见 P3′ 的 15 个文件 |
  | 导航 | 106 | 107 | **108** | P2 命令 |
  | 迁移 | 039 | 039 | 039 | — |

- **目录位置与分组**：
  - ID 顺序表 `packages/core/src/textbook/catalogue.ts` 中 `"MA-43"` 加在 `"MA-42"`（`:271`）之后、`"FA-37"`（`:272`）之前；① 的 `"FA-45"` 排在 MA-42 与 MA-43 之间。契约顺序串（`demo-textbook.test.ts:75`）末尾为 “… FA-44 MA-42 FA-45 MA-43 FA-37”（① 未合并时为 “… FA-44 MA-42 MA-43 FA-37”）。
  - `references` 写 `{ book: "cpa-caiwu-chengben", chapters: ["营运资本管理"] }`（与 MA-20、MA-42 相同，`packages/core/src/textbook/ma20-economic-order-quantity.ts:34`、`ma42-working-capital-financing.ts:83`）。按章名归组（`textbookSampleGroups`，`packages/core/src/contracts/demo-textbook.ts:278`），所以 MA-43 **加入已有组“营运资本管理”**，组内按目录顺序排在 MA-42 之后：分组表 `demo-textbook.test.ts:261` 改为 `["MA", "营运资本管理", ["MA-20", "MA-25", "MA-26", "MA-37", "MA-42", "MA-43"]]`；分节计数 `:283` 改为 `["MA", 43, 21]`。组名与位置**以 `textbookSampleGroups` 实际输出为准，不符时停下报 PO**。
  - 路由表在 MA-42 行（`demo-textbook.test.ts:187`）之后加 `["MA-43", "/management/safety-stock"]`；来源表在 MA-42 行（`:517`）之后加 `["MA-43", "/management/safety-stock", "/management/safety", "FAMA-93"]`（第三列照相邻行写法，如 MA-42 行 `:517`）；① 的 FA-45 行按目录顺序排在两者之间。
  - 路由联合 `catalogue.ts` 在 `"/management/economic-order-quantity"`（`:81`–`:82`）之后、borrowing-costs（`:83`）之前加 `"/management/safety-stock"`，注释 `// FAMA-93 (D1348): MA-43 joins MA-20's group; after MA-20's page.`；`contracts/demo-textbook.ts` 在 economic-order-quantity（`:94`–`:95`）之后、`:96` 之前同样追加（注释同上）。**`catalogue-ma.ts` 只本项改**（① 改 `catalogue-fa.ts`）：figures 导入在 ma42（`:37`）之后，样例导入在 ma42（`:90`）之后，条目在 MA-42 条目（`:301`–`:306`）之后；`textbook/index.ts`：在 MA-42 块（`:612`–`:624`）之后。
  - `routes.ts`（`:75` economic-order-quantity 之后、`:76` 之前）、`lazy-pages.ts`（MA-42 `:204`–`:206` 之后；① 已合并时在 ① 之后）、`packages/web/test/App.test.tsx`（导航序列 `:553` economicOrderQuantity 之后、`:554` creditPolicy 之前）、`packages/web/test/app-route-table-baseline.ts`（路由块在 economic-order-quantity 块 `:300`–`:307` 之后、`:308` 之前，注释 `// FAMA-93 (D1348): appended after economic-order-quantity.`；导航块在 economicOrderQuantity 块 `:981`–`:987` 之后、`:988` creditPolicy 之前）；以实际 base 为准。
  - 菜单搜索别名 `packages/web/src/app/nav-aliases.ts` 不加。
- **登记点**：（MA-42 所在行，本项追加在其后；① 已合并时在 ① 之后）`packages/core/src/contracts/ai-interpret-request.ts:88`、`:243`、`:417`–`:418`；`packages/core/src/application/ai-interpret-scopes/registry.ts:139`、`:367`；`request-scope.ts:156`；`calculator-instructions.ts:71`、`:153`；`contexts.ts:121`；`ai-interpret-scopes/index.ts:121`、`:270`；`packages/core/src/application/index.ts:169`；`packages/infra/src/demo-ai-interpret.ts:100`、`:247`；`packages/infra/test/support/demo-answer-cases.ts:78`、`:170`；`packages/web/src/ai-interpret/interpret-labels-calculators.ts:76`、`:162`、`:247`。

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateSafetyStock(" -e "safetyStockClaims(" <head> -- packages/web/src packages/core/src/contracts/safety-stock*` 及输出。预期：页面的结果所有者只调用一次计算函数；`safetyStockClaims(` 在 `packages/web/src` 中为 0 处；各方案与最低方案只在计算函数中算一次，页面与演示回答只读结果。

## AI 能力在界面上的体现

1. **在哪里、什么状态下看到 ✦，按下后看到什么**：侧栏“管理会计” → “预算与规划”子组 → “保险储备”页（经济订货量之后、信用政策之前），结果区标题“计算结果”旁一个 ✦“解读保险储备”。13 个字段都有效且不触发整组规则时可按；按下后面板先念页面上实际填的 13 个值，再给方法句（样例“交货期平均需求 100.00，再订货点 110.00；年缺货成本 24.00，保险储备年储存成本 30.00，合计 54.00。”）与两个论断（“保险储备 10.00 时总成本最低：……此时仍可能缺货，每次期望缺货量 0.50。”）；教学开关开时追加 3 句原理。公司页样例目录的 MA-43 行可直达本页（`?sample=MA-43`）。
2. **阻断时可聚焦、可读原因**：整组规则命中时原因为“不在本页范围，先修改输入”，页面同时显示是哪条规则；字段为空或有误时点名**第一个出问题的字段**（D1280 ②，按“输入”一节的字段顺序）。按钮仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于页面上的说明。教学样例 E2E 步骤 5、6 与验收 #7 断言。
3. **同一组 claim 文字**：页面论断句、演示回答、AI 指令都取 `safety-stock-claim-text.ts` 的同一组句子（规则 31），判定只在 `safety-stock-claims.ts`。
4. **非 ✦ 情形**：本项新增 ✦；阻断来自字段与 2 条整组规则。

## 可读性

可读性是评审项：评审者逐条核对下列两节，**把页面上的字段标签、表格列头与行名、论断句、脚注与本书逐字对照**，并查看中文 / 红、英文 / 绿两张截图；不一致即打回。

### 界面可读性（进入验收 #16）

1. **不截断**：页面标题、两个字段组标题、13 个字段标签、两张表的列头与行标签、两句论断、并列与舍入脚注、整组规则说明、阻断说明、样例按钮、✦ 按钮文字都满足 `scrollWidth ≤ clientWidth + 1`；390 px 下页面与 `main` 不横向溢出（`expectNoOverflow`）；两张表在样例中英文上**不出现横向滚动**，在 w 中英文上只在 `.scroll-hint` 容器内横向滚动（D1343 / D1344）。
2. **在视口内**：1440 × 900 下，面板标题、✦、汇总表总成本一行用 `expectInView` 断言；样例与 b 各一次。
3. **中英、红绿**：四种组合各一张自查截图（样例，面板打开），另附 t（并列脚注）、x1 与 w 各一张；CSS 中不出现字面色值（PR 附 `git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" <head> -- packages/web/src/safety-stock` 为 0 行）。
4. **答案长度**：结构上界英文 + 原理 1,134 ≤ 1200（余量 66）；合法实测最大值在 PR 分列。
5. **键盘**：Tab 依次到达 13 个字段、样例按钮、✦；Esc 收起后焦点回到 ✦。
6. **结果表行名逐字一致**：两张表的中英行名、列头、“（最低）”标记与本书“样例 MA-43”一节逐字一致，加项行写“加：保险储备”“加：年储存成本” / “Add: safety stock”“Add: annual carrying cost”；组件测试逐行断言中英行名。
7. **文案出处**：PR 正文列出本页每个中英标签所在的 `-labels.ts` / `-labels-en.ts` 的 `path:line`（`ss.*` 与 `shell.safetyStock`），评审逐条对照本书；写死的计数（样例数、目录行数、范围数）按 P3、P3′ 逐条回应，不留旧值。

### 代码可读性（进入验收 #17）

照 FAMA-71“代码可读性”表，数值不变：每个新增或改动的函数 ≤ 80 行、嵌套 ≤ 3 层；每个新文件 ≤ 250 行（figures 另立 `figures-ma43.ts`）；计算、论断、句子、字段、schema 分文件。**测试文件也 ≤ 250 行**，**超过 200 行即在 PR 中标出**。按 MA-42 在 `cc4bd654` 上的实测，以下文件已超过 200 行：HTTP 测试（`ai-interpret-ma-s84-working-capital-financing.test.ts` 227 行）、页面主测试（`working-capital-financing.test.tsx` 211 行）、字段组件测试（`working-capital-financing-fields.test.tsx` 212 行）、竞态测试（`working-capital-financing-races.test.tsx` 210 行）、接线测试（`working-capital-financing-interpret.test.ts` 212 行）；计算契约测试 150 行、教学样例 E2E 183 行。本页字段多 7 个、方案表行数可变，**开工即按职责拆分**（如字段测试按“订货与成本”与“需求分布”两组分文件），不要写到 250 再拆。另加：

| 要求 | 规则 | 验收方式 |
| --- | --- | --- |
| 重复 | 舍入与格式化复用 `roundedUnits` 与 `fixed`，百分之一解析导入 `hundredths`；页面骨架只用 BL-45 的共享导出；✦ 原因与深链只用共享 helper；5 档需求的输入、校验与成本计算各走一个循环，不写 5 遍；不新增 `gcd` | PR 附 `git grep -c -e "export function hundredths(" -e "export function roundedUnits(" -e "export function firstFieldReason(" -e "export function thisMonth(" -e "export const closedPanel" -e "function gcd" <head> -- packages` 前后对比（不增加）；`git grep -n -e "useSearchParams" -e "function firstFieldReason" -e "function thisMonth" -e "function blockedReason" -e "function answeredKey" <head> -- packages/web/src/safety-stock` 为 0 行 |
| 共享常量 | 若须新增被多个路由导入的共享常量或小模块，加入 `copyPerImporter`（`packages/web/vite.config.ts:14`，CHUNK-01，D974），并先在 bundle 报告确认 | PR 附 bundle 报告 |
| 命名 | 函数与常量前缀 `safetyStock`（如 `calculateSafetyStock`、`safetyStockClaims`），类型前缀 `SafetyStock`，文件与目录 `safety-stock*`，✦ 范围 `safetyStock`；页面文案键前缀 `ss.`，id 前缀 `ss-`，导航键 `shell.safetyStock`；字段键用上表英文业务名，不用 `N`、`Ku`、`Kc` 缩写 | 组件测试断言 `ss.*` 中英键集合相同；PR 附 P1 第一条命令在 head 上的输出 |
| 常量 | 常量只定义一次，calc 与 claims 共用时从一处导出（如档数 5、字段顺序、概率合计 10,000） | 评审在 `core/src/contracts/safety-stock*.ts` 中检索同名 `const`，不得在两个文件中都有定义 |
| 精确比较 | 论断、并列与整组规则只用 bigint 与分数交叉相乘；不比较显示文本、不用浮点 | PR 附 `git grep -n -E "toFixed|parseFloat|Math\.round|Math\.pow|Number\(" <head> -- packages/core/src/contracts/safety-stock*` 为 0 行；t、u0k0、z、x1、x1′ 用例断言 |

热点文件只追加并在 PR 写明。

## 冲突域

- **专属文件**：页面 `web/src/safety-stock/`；契约 `core/src/contracts/safety-stock*.ts`（主文件、`-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；应用层 `core/src/application/safety-stock.ts` 与 `ai-interpret-scopes/safety-stock.ts`；演示 `infra/src/demo-ai-safety-stock.ts`；标签 `web/src/ai-interpret/interpret-labels-safety-stock.ts`；样例 `core/src/textbook/ma43-safety-stock.ts`、`ma43-safety-stock-contrasts.ts`、`safety-stock-types.ts`、`figures-ma43.ts`；D990 用例文件 `infra/test/support/demo-answer-cases-safety-stock.ts`、E2E `textbook-sample-ma43-gui.slow.test.ts`、走查支持文件 `textbook-walkthrough-ma43.ts`、HTTP `ai-interpret-ma-s85-safety-stock.test.ts`、场景 `ma43-safety-stock.test.ts` 与页面测试 `packages/web/test/safety-stock*.test.tsx`。
- **教材共享面、共用文件**：（都只追加）见“目录位置与分组”“登记点”与“导航”“菜单图标”各条；`packages/web/src/ui/labels.ts`；`packages/web/src/app/icons.tsx`；`design/tasks/UI-23-evidence/nav-icons.json` 与 UI-23 计数行；contracts 子路径三处、`demo-answer-cases.ts`、`textbook-walkthrough-samples.ts` 与 MA 走查慢测 `-gui-2`、`scripts/test-shard-weights.json` 末尾（`cc4bd654` 上最后一键 `:1407` 之后、`:1408` 的 `}` 之前；D821：新键追加在末尾，不改已有键）。
  - **范围数硬编码**：`cc4bd654` 上 `toHaveLength(110)` 共 15 处，都在 `packages/infra/test/http/` 下：`ai-interpret-fa-s77-lessor-lease.test.ts:114`、`ai-interpret-fa-s79-business-combination.test.ts:118`、`ai-interpret-fa-s80-fair-value-measurement.test.ts:123`、`ai-interpret-fa-s81-defined-benefit-plan.test.ts:128`、`ai-interpret-fa-s82-equity-method-transition.test.ts:115`、`ai-interpret-fa-s83-sale-leaseback.test.ts:44`、`ai-interpret-fa-s84-variable-consideration.test.ts:47`、`ai-interpret-ma-s78-lease-or-buy.test.ts:106`、`ai-interpret-ma-s78-option-valuation.test.ts:116`、`ai-interpret-ma-s79-short-term-financing.test.ts:108`、`ai-interpret-ma-s79-sustainable-growth.test.ts:101`、`ai-interpret-ma-s80-portfolio-risk.test.ts:100`、`ai-interpret-ma-s81-convertible-bond.test.ts:112`、`ai-interpret-ma-s82-project-sensitivity.test.ts:128`、`ai-interpret-ma-s83-managerial-statement-analysis.test.ts:123`。①② 各把它们改为实际值（只有本项合并时 111，①② 都合并后 112）；同一用例的标题与下标不受追加影响，不改。
  - **demo-answer 搜索清单**：① 只在 `slow2` 末尾追加，本项只在 `slow3` 末尾追加，两块不相交。不改 `slower`、`slowest` 与各搜索测试文件。
  - 用户文档：`docs/user/teaching-samples.md` 在 FAMA-91 计数行（`:114`）之后加“FAMA-93 / MA-43 起样例共 N 个”，在 MA-42 目录行数说明（`:137`）之后加“MA-43 起公司页有 N 行样例目录”一行（MA-43 行在“营运资本管理”组 MA-42 之后；N 为合并时实际值），表格在 MA-42 行（`:229`）之后加 MA-43 行；`docs/user/ui-guide.md` 在 `:247` 之后加一行；`docs/user/ai.md` 在 `:124` 之后加一行；`docs/user/management-accounting.md` 在 `## 经济订货量与再订货点` 节（`:203`–`:211`）之后、`## 信用政策决策`（`:213`）之前加 `## 保险储备 \`#/management/safety-stock\``，写入口、输入、2 条整组规则、并列取较小者、教学样例与对照（a、b、c、t、x1），并写一句与 MA-20（安全库存由用户填、不允许缺货）的区别。**逐行检查句末不被截断**。
- **rebase 自查清单**：（S83 行动项 1；S84 行动项 1，`design/tasks/S84.md:180`）本项会写序号或“right after”的测试标题与注释如下；后合并者 rebase 时逐条核对，PR 正文写“rebase 自查”一行并列出改了哪些：
  - **rebase 解决冲突后，把每个共用文件与 base 对比**（`git diff <base> -- <file>`），逐处检查接缝处是否丢行——S84 的 #1228 在 `demo-answer-search-scopes.ts` 按“两边都保留”解决冲突时丢了闭合行，CI 失败后才修（`design/tasks/S84.md:105`）。
  - **后合并者 `git grep` 所有计数改为实际值**（`toHaveLength`、样例数、目录行数、序号），不信 git 的静默合并：S84 两个 PR 都把 108 改为 109，git 静默合并成 109，后合并者手工改为 110（`design/tasks/S84.md:105`）。PR 附 P3、P3′ 在最终 head 上的输出。
  - 新测试 `packages/core/test/application/safety-stock-interpret.test.ts`（照 `working-capital-financing-interpret.test.ts`）：文件头注释照 `:4` 写 “registry right after `workingCapitalFinancing`”，用例标题照 `:180` 写 “…right after workingCapitalFinancing”，断言照 `:186`–`:187` 写 `kinds.indexOf("safetyStock")` = `kinds.indexOf("workingCapitalFinancing") + 1`。**① 先合并时三处都改为 `customerLoyaltyPoints`**；本项先合并时由 ① 改它自己的同类断言，本项不动。
  - P3′ 的 15 个文件：范围数改为实际值。
  - `packages/infra/test/http/demo-textbook.test.ts:203`（样例数）、`:75`（顺序串）、`:261`（分组）、`:283`（分节计数）、`:187`、`:517`（路由与来源表）：按实际值与目录顺序。
  - `catalogue.ts`、`demo-textbook.ts` 的 FAMA-93 注释写“after MA-20's page”，不写序号；MA 走查用例名 `walkthrough-ma-14` 以合并时 `-gui-2` 的实际末号为准。
  - 新 HTTP 测试不写 “the Nth interpret scope”，只断言紧邻关系。
- 与 S85 ①（FAMA-92，FA-45）并行：允许（D1346）。两项导航不在同一子组，图标插入点不同，走查文件不同（① 在 FA 走查新增 `walkthrough-fa-10`，本项在 MA 走查 `-gui-2` 新增 `walkthrough-ma-14`），`catalogue-fa.ts` 只 ① 改、`catalogue-ma.ts` 只本项改，都不加迁移。共用文件只有追加冲突（列表见上）。**后合并者 rebase**：保持“登记顺序”与目录顺序 “… FA-44 MA-42 FA-45 MA-43 FA-37”，并把样例、范围、导航与用户文档中的 N 改为实际值（①② 都合并后 88 / 112 / 108）。
- **与 S85 ③**：（Backlog 45）③ 先合并；本项开工时 rebase 到 ③ 之后，**骨架只用 ③ 的实际导出**。③ 改动的 MA-42、FA-44 等已有页面不归本项改。
- **不改**：MA-20、MA-25、MA-26、MA-37、MA-42 页面与契约（MA-20 的“安全库存”措辞也不改）；`web/src/ai-interpret/` 共用代码（除追加本页登记）；`interpret-button.tsx`；`management/calculator-page.ts` 与 BL-45 的共享骨架（接口不够用时停下报 PO，不改签名）；已有页面；`docs/demo/**`；`packages/web/src/theme/tokens.css`（Noto Sans SC 只在本地量测时临时加，不提交）。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例方案表 12 个值、汇总表 7 个值，与 a、b、c、t、k0、u0、u0k0、m、r、z、o、x2′、w 的结果与论断逐值相符；随机性质测试（固定种子）断言候选按 B 递增且 S 严格递减、最低方案总成本不高于任一候选、并列取较小 B、`positive` ⇔ 储存成本低于少付的缺货成本、`stockout = none` ⇔ 需求高于再订货点的概率为 0，宽度在界内 | 契约单测 |
| 2 | **字段**：n1–n10 照上表；先 trim 再查长度；需求量为整数（`80.5`、`90.0` 为 `invalid`）；`-0`、`1e3` 为 `invalid`；上下界合法、越界 `out_of_range`；页面与 schema 互相接受 | 契约单测、组件测试 |
| 3 | **整组规则与论断**：2 条规则顺序 probability_sum → levels_not_increasing（x1、x1′、x2、x2′、x2″、x1+x2）；唯一判定在 `safety-stock-claims.ts`，用精确值；4 个组合各有固定见证；t、u0k0 并列取 0，k0 取最大 | 契约单测 |
| 4 | **三端措辞**：只含“说”的内容；**禁词检查覆盖回答全文**（4 个组合 × 中英，教学开），页面上的论断检查只覆盖论断句；Claim 渲染清单、方法句、事实句、教学段、舍入与并列脚注中英逐行对应，与复算脚本逐字一致 | 组件测试、演示测试、D990 测试 |
| 5 | **✦ 与 HTTP**：新范围后共 111 项（①② 都合并后 112），P3′ 的 15 个文件同步；严格 13 键；字段错误 → 400，整组规则 → 200 与 `invalid`，模型调用都 0 次；白名单 4 键（`meanDemand`、`options` 每项 6 键、`lowest` 6 键、`claims` 2 键）；隐私断言 | HTTP 测试 |
| 6 | **回答上界**：搜索覆盖 4 个组合；结构上界精确断言（中 402 / 中 + 原理 549 / 英 725 / 英 + 原理 1,134）；合法实测最大长度在 PR 分列；范围加入 `slow3`（加入前按有效 CI 计时未超 12 s），PR 写出 `demo-ai-answer-search-slow-3.test.ts` 加入前后的 CI 耗时与 run 号 | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改、第 i 行；Tab 顺序；8 个 `decimal`、5 个 `numeric`；Esc 回焦点；✦ 阻断用共享 `blocked=`，顺序 pending → 结果 → 整组规则 → 点名第一个字段，无手写 `disabled`；骨架只用 BL-45 的导出 | 组件测试、PR 附 P 检索 |
| 8 | **换公司重置**：共享 hook；自有延迟加载往返用例 | 组件测试 |
| 9 | **✦ AI 入口与 AI 解读**：页面结果区有可见的 ✦ 入口（Tab 可达、Enter 打开）；样例计算后打开面板得到 AI 解读，回答以本语言引用 100.00、110.00、24.00、30.00、54.00、10.00、0.50，含方法句与两句 Claim 原文；步骤 4 改变输入后论断与回答随之变化（b 引用 120.00、60.00 与 `none` 句；t 的 `none` 句与并列脚注）；步骤 5 整组规则阻断、步骤 6 点名字段的阻断可见；中文 / 红、英文 / 绿两个 E2E 用例全部步骤通过 | CI 链接 |
| 10 | **教材共享面**：目录条数、MA-43 在 MA 节“营运资本管理”组 MA-42 之后、分节计数 `["MA", 43, 21]`、顺序串、来源表、路由表、导航数与用户文档按合并时实际值同步；P3–P6 逐条回应；**rebase 自查清单逐条核对**（含共用文件与 base 对比、计数 `git grep` 改为实际值） | 契约测试、PR 正文 |
| 11 | **导航、图标与搜索**：“预算与规划”子组在经济订货量之后新增一项；新图标在 `icons.tsx` 与 `nav-icons.json` 中一致（UI-23 t1 通过）；nav-search ±0 | App 测试、UI-23 测试、bundle 报告 |
| 12 | **走查慢测**：`walkthrough-ma-14` 在 `textbook-walkthrough-ma-gui-2.slow.test.ts` 末尾，步骤与 390 px 矩阵在 CI 通过；单个用例不超过 60 s（D1134）；该文件 ≤ 250 行 | CI 链接、PR 正文 |
| 13 | **D1253 自查与 390 px**：往返与窄屏量测结果附在 PR 正文（按 Noto Sans SC、真实 Chrome），样例中英文下两张表都无横向滚动、w 中英文下只在 `.scroll-hint` 容器内滚动、页面不溢出；列头词间换行，值单元格 `nowrap`，项目列 8rem | PR 正文 |
| 14 | **预算**：预算串通过，两次 run 链接（读键、带预算）；MA-20、MA-42 路由都 ±0 | bundle 报告、PR 正文 |
| 15 | **独立 QA**：走查样例与 a、b、c、t、k0、m、r、z、x1、x2′、w、n3，确认“保险储备”“再订货点”“每次期望缺货量”“缺货成本”“储存变动成本”的说法与教材一致，候选只取平均需求及高于它的各档，缺货成本乘年订货次数、储存成本不乘；并列取较小者、z“显示 0.00 仍可能缺货”读者能从口径与脚注理解；与 MA-20 的“安全库存”不混淆；两张表的行名与本书样例表逐字一致；侧栏新图标在浅色与深色下可辨 | QA 回执 |
| 16 | **界面可读性 7 条**：评审逐字对照标签、行名、论断句与本书，并查看中文 / 红、英文 / 绿截图 | 慢测、组件测试、PR 截图与正文、评审 |
| 17 | **代码可读性**：FAMA-71 表 + 本书五条补充；测试文件 ≤ 250 行，> 200 行的在 PR 标出；评审逐条核对 | PR 正文、评审 |
| 18 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②）；PR 首次推送即带“## AC / DoD”一节；“rebase 自查”一行 | PR 正文 |

## 性能·预算

- **性能**：纯计算；至多 5 个候选 × 5 档的分数加减乘；解读请求服务端 < 50 ms（不含 AI）。
- **预算**：按 D1324，每个页面项首屏 gzip Δ ≤ +200 B **且**原始 Δ ≤ +600 B；154,700 B 硬上限与 D1076 ④ 不变。其余各项以 MA-42 实测为基础（#1228：首屏 +130 / 原始 +461；route +45,270、chunk +7,008、CSS +540、interpret-panel +273、Companies +10；`design/tasks/S84.md:125`、`:130`）。**MA-42 的 route 含从 FA-43 复制的骨架；BL-45 合并后骨架移到共享模块，本页的 route 与 chunk 会变小，但共享模块的去处（首屏、某个共享 chunk 或 `copyPerImporter`）由 BL-45 决定**。所以下表是开工前的预算，**开工时在 BL-45 合并后的实际 base 上先跑一次不带预算的 bundle 报告重读各键**，若 BL-45 改变了计量方式或键名，按新键换算后在 PR 写明，额度不放宽：

  | 项 | 预算 | 说明 |
  | --- | --- | --- |
  | 首屏 gzip | ≤ +200 B | D1324。导航一项 + 路由登记 + 标签键 + 图标路径（41 字符，MA-42 为 65 字符）；**预测约 +120** |
  | 首屏原始 | ≤ +600 B | D1324，`--first-screen-raw +600`；**预测约 +440** |
  | 新路由 `SafetyStock.tsx`（route） | ≤ +47,000 B | MA-42 +45,270；本页字段多 7 个、方案表行数可变，骨架改为共享后会少一部分；预测 +40,000 至 +46,000 |
  | 新路由 chunk | ≤ +8,000 B | MA-42 +7,008；本页文案略多 |
  | 页面 CSS `assets/SafetyStock.css` | ≤ +600 B | MA-42 +540；多一个需求分布网格与最低行样式 |
  | 公司页 `Companies.tsx`（route、chunk 各一） | ≤ +16 B | 目录一行；MA-42 实测 +10 |
  | 面板 `interpret-panel.tsx`（route、chunk 各一） | ≤ +300 B | 标签登记一行与本范围 ✦ 披露原文；先例 MA-42 实测 +273。**超出即停下报 TL** |
  | MA-20、MA-42 路由 | **±0** | 本页不导入它们的模块 |
  | BL-45 共享骨架所在的 chunk | **±0** | 本页只导入，不改 |
  | nav-search | ±0 | 不加别名 |
  | 其他 | ±0 | 未列出的 route 与 chunk 一律 ±0（`scripts/measure/README.md:73`） |

- **预算串**：

  ```text
  --first-screen +200 --first-screen-raw +600 --route src/safety-stock/SafetyStock.tsx=+47000 --chunk src/safety-stock/SafetyStock.tsx=+8000 --chunk assets/SafetyStock.css=+600 --route src/companies/Companies.tsx=+16 --chunk src/companies/Companies.tsx=+16 --route src/ai-interpret/interpret-panel.tsx=+300 --chunk src/ai-interpret/interpret-panel.tsx=+300
  ```

  键以读键 run 报告为准；额度不变。先不带预算跑一次读出准确键（那次即实测），再带预算跑；两次 run 链接贴进 PR。①② 并行时各自对自己的 base 取证，后合并者 rebase 后重跑。
- **风险与停下条件**：本页导入的 `exact-decimal.ts`（`roundedUnits`、`fixed`）等共用模块已被多个路由导入，预测不产生新的共享 chunk。**实测超过任一项、MA-20 / MA-42 路由或 BL-45 骨架 chunk 非零、或出现任何未列出的新 chunk，即停下报 PO**（interpret-panel 一项报 TL），报告实测值，由 PO / TL 按实测改预算；**不缩短用户可见文字、不压缩图标路径、不删图标**来凑预算。
- **基线命令**：（本地，开工与提交前；Demo 窗口内只跑非 Vitest 项）`npm run typecheck`、`node scripts/slot/preflight.mjs --root .`、`npm run check`、`node scripts/gen-decisions-index.mjs --check`；测试用 `npm run test:changed`；新测试文件在 `scripts/test-shard-weights.json` 末尾登记（`node scripts/ci.ts weights-check`，Demo 窗口内改由 CI 取证）。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python `fractions.Fraction`（金额为分、概率为 0.01% 的整数）独立复算，只用标准库：

- 脚本与输出：[`FAMA-93-evidence/recompute-fama93.py`](FAMA-93-evidence/recompute-fama93.py) 与 `recompute-fama93.out.txt`，**与本书同一 PR 入库**。复跑：Windows 先设 `PYTHONIOENCODING=utf-8`，在 `FAMA-93-evidence/` 下运行 `python recompute-fama93.py > recompute-fama93.out.txt`；`git diff --no-index --ignore-cr-at-eol` 与入库版无差异；随机段种子 `random.Random(93)`；末行 `ALL MATCH`。
- 输出覆盖：样例两张表；4 个组合见证 a、b、c 与样例的方案表与论断，**逐值断言方案表每格、d̄、B、R、S、SC、CC、TC 与两个论断**；4 个组合可达；并列 t、u0k0；单位成本为 0 的 k0、u0；m（非整数平均需求、3.475 → 3.48）；r（25.125 与 28.305，两项显示之和比总成本多 0.01）；z（精确 0.00009999 显示 0.00）；下限 o；整组规则 x1、x1′、x2、x2′、x2″、x1+x2；字段错误 n1–n10 与合法边界；宽度上界与见证 w；随机段 4,000 组的 4 个组合、2 条规则与并列计数、宽度越界 0 组、候选至多 5 行；每组断言候选递增、最低方案、`positive` 与 `stockout = none` 的等价条件；D990 结构上界、`NEVER` 清单对回答全文的检查与样例、a、b、c 的回答长度及全文。显示值、计数、上界都由 `check()` 锁定，漂移即 `MISMATCH`。图标路径不在脚本内。
- 随机段只证明可达取值与界值，不作测试依据；开发者的单测须独立实现，不复制脚本。实现措辞若改动，须同步改脚本并重跑。

## 不在范围

- 按服务水平或正态分布（标准差）确定保险储备；交货期本身不确定（只给需求量分布）；
- 计算订货批量、订货成本与周转库存的储存成本（MA-20 已有）；陆续供应和使用的经济订货量（S85 候选 MA-43 B，`design/tasks/S84.md:199`）；
- 超过 5 档的需求分布；连续分布；
- 推荐采用哪种存货策略；与库存模块或采购单联动；
- MA-20、MA-25、MA-26、MA-37、MA-42 页面与契约（都不改）；
- 读账取数；生成凭证、过账；迁移。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1348 | FAMA-93 MA-43 保险储备：缺货成本与储存成本的权衡（S85 ②）（TL 分配编号；题目由 TL 代 PO 在 D1346 定下，设计由 PO 决定，随本书 PR 评审）：<br>① **范围**：由年订货次数 N、单位缺货成本 Ku、单位年储存变动成本 Kc 与 5 档交货期内需求量及概率，计算交货期平均需求 d̄ 与各候选再订货点（d̄ 及概率大于 0、需求量高于 d̄ 的各档）的保险储备 B、每次期望缺货量 S、年缺货成本 Ku × S × N、年储存成本 B × Kc 与总成本，取总成本最低者；路由 `/management/safety-stock`，文案键前缀 `ss.`，导航在“预算与规划”子组经济订货量之后，侧栏名“保险储备”，图标“锯齿与储备带”（41 字符，D1292 ③）；样例 MA-43（N 12、Ku 4、Kc 3，需求量 80 / 90 / 100 / 110 / 120，概率 5 / 20 / 50 / 20 / 5%；d̄ 100.00，方案 0 / 10 / 20 的总成本 144.00 / 54.00 / 60.00，最低方案保险储备 10.00、再订货点 110.00、每次期望缺货量 0.50，`positive` / `remaining`，每个显示值精确），加入 MA 节已有组“营运资本管理”（MA-42 之后），MA 组数仍为 21；只有本项合并时样例 87、范围 111、导航 107，与 S85 ① 都合并后 88 / 112 / 108；不加迁移；<br>② **字段**：13 个，均必填；N 两位小数 0.01–9,999.99，Ku、Kc 两位小数 0.00–999,999.99，需求量整数 0–9,999,999，概率两位小数 0.00–100.00；字段规则照 MA-40；<br>③ **计算**：金额以分、概率以 0.01% 精确计算，每个显示值由精确值只舍入一次（半分远离零）；总成本并列取较小的保险储备（固定口径，不阻断），并列脚注 `ss.tie` 只在页面显示，不是论断，不进回答；舍入脚注 `ss.rounding` 始终显示；不新增 `gcd`；<br>④ **整组规则**：probability_sum（概率合计不等于 100%）→ levels_not_increasing（需求量不严格递增，概率为 0 的行也算），命中即 200 与 `invalid`，模型调用 0 次；✦ 原因 `ss.outOfScope`；<br>⑤ **论断**：`safetyStock`（最低方案精确 B = 0 `none`、> 0 `positive`）与 `stockout`（最低方案精确 S = 0 `none`、> 0 `remaining`），4 个组合都可达，各有见证（样例、a、b、c）；本页只说总成本“最低”，不推荐策略；<br>⑥ **登记顺序** `workingCapitalFinancing` → S85 ①（`customerLoyaltyPoints`）→ `safetyStock`；目录顺序 “… FA-44 MA-42 FA-45 MA-43 FA-37”；`catalogue-ma.ts` 只本项改；后合并者 rebase、把共用文件与 base 对比查接缝丢行、`git grep` 所有计数改为实际值（含 15 个 `toHaveLength(110)` 文件）；demo-answer 搜索清单追加在 `slow3` 末尾（按 D1179 有效 CI 样本 run 51436816482 与 51430900455，`slow-2` 最少由 ① 取，`slow-3` 次少；开工时按最新有效样本复核，加入前超 12 s 或排序改变即停下报 TL/PO），PR 写出该文件加入前后的 CI 耗时；MA 走查用例 `walkthrough-ma-14` 加在 `textbook-walkthrough-ma-gui-2.slow.test.ts` 末尾，该文件 ≤ 250 行；<br>⑦ **页面骨架**用 Backlog 45 合并后的实际导出，不复制 FA-43 的 Workspace、blockedReason、answeredKey；✦ 阻断顺序 pending → 有结果无原因 → 整组规则 → 点名第一个字段；结果区标题用 `ss.results`，`id="ss-results"`（D1313 ②）；方案表 4 列（最低一行文字标记“（最低）”）、汇总表 2 列 7 行，加项行“加：”/“Add:”；390 px 按 D1343 / D1344 的通用规则：样例中英两张表都不横向滚动，只有 w 允许表格在 scroll-hint 容器内横向滚动、页面不溢出，列头可在词间换行、值单元格 `nowrap`、项目列 8rem，开发在本地按 Noto Sans SC 与真实 Chrome 量测；结果表行名与样例表逐字一致；<br>⑧ **D990**：结构上界 中 402 / 中 + 原理 549 / 英 725 / 英 + 原理 1,134，余量 66；开头句同 FA-43、FA-44、MA-42；禁词检查覆盖回答全文（✦ 回答的完整文字），页面上的论断检查只覆盖论断句；禁词含“经济订货量”“服务水平”“正态分布”“标准差”与“最优”“最佳”；超过上限即停下报 PO，不缩短措辞；<br>⑨ **预算**（D1324）：首屏 gzip ≤ +200 B 且原始 ≤ +600 B；route ≤ +47,000 B、chunk ≤ +8,000 B、`assets/SafetyStock.css` ≤ +600 B、Companies ≤ +16 B、interpret-panel ≤ +300 B（MA-42 先例 +273；超出报 TL），MA-20、MA-42 路由与 BL-45 骨架 chunk ±0，其余 ±0；开工时在 BL-45 合并后的 base 上重读各键；超出或出现新 chunk 即停下报 PO；<br>⑩ 独立 QA 需要；D1253 ①② 都适用；可见 ✦ 入口与 AI 解读写入验收（#9）；界面可读性与代码可读性是评审项（#16、#17）；教学样例 E2E 中文 / 红、英文 / 绿各一；权重新键按 D821 追加在末尾；测试文件 ≤ 250 行，> 200 行在 PR 标出；PR 首行“任务书：design/tasks/FAMA-93-safety-stock.md @ <sha>”（规则 22），首次推送即带“## AC / DoD”；不做服务水平法、批量计算、策略推荐与过账；不改 MA-20、MA-25、MA-26、MA-37、MA-42 | 场景 | S84 评审与回顾；D1346；TL 分配；本书；`FAMA-93-evidence/`；FAMA-49（D1142，MA-20）；FAMA-91（D1341，MA-42）；D1342；D1343；D1344；D1324；D1338；D1280 ①②③；D1298；D1292 ③；D1313；D990；D1179；D1253；D1134；D821；D974 |
