# FAMA-95 陆续供应和使用的经济订货量与自制外购（MA-44）

- 来源：[S86](S86.md) 槽位 ②（`design/tasks/S86.md:38`）与 S84 的“S85 候选”MA-43 候选 B“陆续供应和使用的经济订货量”（`design/tasks/S84.md:199`：“计算轻，可与候选 A 合为一页的另一种模型，由任务书定”）；设计决定 **D1353**（TL 分配编号；范围由 S86 定，设计由 PO 决定，随本书 PR 评审）。样例号 MA-44；任务书号 FAMA-95。题目：CPA《财务成本管理》“营运资本管理”章存货管理的**存货陆续供应和使用**模型，与教材同节的**自制与外购**比较。
- **接着 MA-20 与 MA-43 做**：MA-20 经济订货量的任务书把“陆续到货（生产批量）模型”列为不在范围（`design/tasks/FAMA-49-economic-order-quantity.md:193`）；MA-43 保险储备的任务书把“陆续供应和使用的经济订货量”列为不在范围（`design/tasks/FAMA-93-safety-stock.md:485`）。本页补上这一模型，不改 MA-20、MA-43。
- **排期**：S86 槽位 ②，一个开发位；与 ①（FAMA-94，FA-46）**并行**；③ Backlog 47 重排慢搜索文件（新增一个文件）。本项往 `splitSearchScopes` 加行的那一步等 47 合并后再做（`design/tasks/S86.md:58`，见“回答上界登记”）。后合并者 rebase 并按实际值改写计数（见“冲突域”）。
- 基线：main `836feb54`（S85 三项都已合并：BL-45 #1236、MA-43 #1238 与 FA-45；样例 88、✦ 范围 112、导航 108、迁移 039）。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。**开工与 rebase 时须在实际 base 上重核全部行号**；不符时停下报 PO。
- **开工条件**：本书 PR 已合并。首屏按 D1324 判定（gzip Δ ≤ +200 B 且原始 Δ ≤ +600 B，见“性能·预算”）。
- 只计算，不过账，不加迁移（D685；迁移仍为 039）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1228、D1230、D1231 与 D1253 ①②（两项真实 Chrome 自查**都适用**）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 开工前 PR 正文第一行写“任务书：design/tasks/FAMA-95-gradual-supply-eoq.md @ <sha>”（规则 22）。**PR 首次推送时正文就带“## AC / DoD”一节**，逐条列出本书验收 #1–#18，每条写证据或“待窗口”。
- 样例按钮统一措辞：“载入教学样例 MA-44” / “Load teaching sample MA-44”。
- **结构照 MA-43**（`packages/web/src/safety-stock/`，FAMA-93）：不带符号的两位小数字段与一个整数字段、整组规则（200 + `invalid`）、结果表、两个精确论断、始终显示的舍入脚注、D990 登记、复算脚本入库、教学样例 E2E 与 MA 走查写法。**凡本文没写的，一律照 FAMA-93 的对应小节与实现。**
- **页面骨架用 BL-45 的共享导出**（D1349，#1236）：`CalculatorResults`（`packages/web/src/management/calculator-results.tsx:91`–`:134`，结果区 id `${prefix}-results` 在 `:108`，阻断走 `blocked=` 在 `:115`–`:124`，原因顺序在 `calculatorBlockedReason` `:41`–`:51`，回答键 `answeredKey` `:57`），`firstFieldReason` 与 `useSampleDeepLink`（`packages/web/src/management/calculator-page.ts:20`、`:35`）。MA-43 的用法见 `packages/web/src/safety-stock/SafetyStock.tsx:7`–`:8`（导入）与 `:56`–`:70`（`<CalculatorResults prefix="ss" … scope={{ kind: "safetyStock", … }}>`）。本页照此写，**不复制私有副本**；接口不够用时停下报 PO，不改共享签名。
- **登记顺序**：`safetyStock` 是 `836feb54` 上各登记处的末项（如 `packages/core/src/contracts/ai-interpret.ts:489`，数组结尾 `:492`）。S86 ① 排在它之后，本项排在 ① 之后：`safetyStock` → ① → `gradualSupply`。① 未合并时本项直接追加在 `safetyStock` 之后，① rebase 时插到两者之间（`design/tasks/S86.md:57`）。
- **目录顺序**：`836feb54` 上 ID 顺序表为 “… FA-45 MA-43 FA-37”（`packages/core/src/textbook/catalogue.ts:276`–`:278`；契约顺序串 `packages/infra/test/http/demo-textbook.test.ts:75` 同）。①② 都合并后为 “… FA-45 MA-43 FA-46 MA-44 FA-37”；只有本项合并时为 “… FA-45 MA-43 MA-44 FA-37”。
- **与 MA-20、MA-43、MA-10 的主要不同**：
  - **8 个字段**：年需要量（整数）与 7 个两位小数，分“需求 / 自制 / 外购”三组。
  - **结果是一张 3 列表**（项目 / 自制 / 外购，9 行）：同一张表里自制按陆续供应模型、外购按基本模型。
  - **1 条整组规则**：日产量须高于每日耗用量；命中即 200 + `invalid`，模型调用 0 次。
  - **两个论断**：`cheaper`（`make` / `buy` / `same`）与 `tradeOff`（`yes` / `no`）；6 个组合都可达，各有固定见证；都按**精确值**判定。
  - 加入 MA 节已有组“营运资本管理”（MA-43 之后），**MA 组数不变，仍为 21**。

## PO 已定

以下 6 条由 PO 在本书中定下（D1353），开发中不改；评审若改，须同步改本书与复算脚本并重跑：

1. **自制与外购在范围内**，作为本页的第二部分（与陆续供应模型同表）。理由：
   - 它是教材本节的标准题：外购按基本模型（一次到货），自制按陆续供应模型（生产准备成本、日产量），各加购置成本后比较总成本；只讲陆续供应而不比较，学生做不了这道题；
   - 外购一列就是基本模型，正好给出 S86 要求的“与基本模型对比”（`design/tasks/S86.md:38`），不必另设开关或第二张表；
   - 计算仍很轻：多 2 个字段（每次订货成本、单价），同一套公式取 d/p = 0。
2. **储存成本用比率**：单位储存变动成本 Kc = 单位成本（或单价）× 储存变动成本率。教材的自制外购题按此给数；两列单价不同，Kc 也不同。MA-20 的字段是每件年储存成本（`holdingCost`，`packages/core/src/contracts/economic-order-quantity.ts:19`），本页不改 MA-20。
3. **批量不取整**：Q* 按精确值舍入到 0.01 显示。MA-20 比较 ⌊Q*⌋ 与 ⌊Q*⌋ + 1 两个整数批量（`packages/core/src/contracts/economic-order-quantity-calc.ts:100`–`:104`），本页不做（教材本题也不取整）。年批次可为小数（如 1.20）。
4. **整组规则只有 1 条**：`output_not_above_usage`（日产量 ≤ 每日耗用量）。它让 1 − d/p ≤ 0，模型不成立。日产量只高 0.01 时允许（见证 x3）。
5. **宽度**：上界 21 字符（见“宽度”）远超 390 px 下的列宽；按 D1343 / D1344 的通用规则，只有极值输入 w、w2 允许表格在 `scroll-hint` 容器内横向滚动，样例中英文都不横向滚动。不为凑宽度收窄字段范围。
6. **术语与路由**：中文用教材的“陆续供应”“生产准备成本”“日产量”“存货相关总成本”；英文 “gradual supply”“setup cost”“daily output”“inventory cost”。本页只说总成本“低于 / 相同”，不说“最优”“最佳”，也不说“建议自制 / 外购”。路由 `/management/gradual-supply`，目录 `packages/web/src/gradual-supply/`（S86 的 `gradual-supply-eoq/` 是暂名，`design/tasks/S86.md:38`；本书取短名与路由一致）。

## 来由

- **难点**：CPA《财务成本管理》“营运资本管理”章“存货陆续供应和使用”。学生常错在五处：
  1. 最高库存不是 Q：边送货边耗用，最高库存 = Q(1 − d/p)（样例 3,000 × (1 − 10/50) = 2,400）；
  2. 公式里的 (1 − d/p) 在根号下：Q* = √(2KD ÷ (Kc(1 − d/p)))，所以 p 越接近 d，批量越大（x3：p 10.01 时 Q* 84,895.23）；
  3. 自制的生产准备成本远高于外购的订货成本，但比较的是总成本，不是单项（样例 Km 600 对 Kb 10，自制仍便宜 2,400）；
  4. 漏加购置成本：只比较存货相关总成本时外购便宜（240 对 1,440），加上 D × 单价后自制便宜（见证 b 相反）；
  5. Kc 随单价变：自制与外购的单价不同，Kc 也不同（样例 0.60 与 0.80）。
- **选题检索**（S81 行动项 5，`836feb54` 上实跑）：
  - T1：`git grep -n -I -e "陆续供应" -e "陆续到货" -e "日供应量" -e "日产量" -e "gradualSupply" -e "productionRun" origin/main -- packages/core/src packages/web/src design/tasks` 为 **3 行**，都在任务书的“不在范围”：`design/tasks/FAMA-49-economic-order-quantity.md:193`（陆续到货）、`design/tasks/FAMA-93-safety-stock.md:485`、`design/tasks/S84.md:199`（陆续供应）。代码中 0 行。
  - T2：`git grep -c -I -e "自制" -e "外购" origin/main -- packages/core/src packages/web/src design/tasks`：代码只在 MA-10 自制或外购决策（`packages/web/src/management/make-or-buy-labels.ts` 28 行，标题 `:82`，口径“只比较自制与外购之间有差别的成本” `:83`；`interpret-labels-make-or-buy.ts` 2 行；`labels.ts` 1 行）与转移定价（`transfer-pricing-labels.ts` 5 行、`interpret-labels-transfer-pricing.ts` 1 行）；任务书中是它们的设计与审计记录。**都不含存货成本。**
  - T3：英文 “production runs” 只出现在 MA-20 的 ✦ 范围说明（`packages/core/src/application/ai-interpret-scopes/economic-order-quantity.ts:74`），是不在 MA-20 范围的说法。
  - P1：`git grep -n -I -w -e "gradual-supply" -e "gradualSupply" -e "GradualSupply" -e "MA-44" -e "FAMA-95" -e "D1353" origin/main -- packages scripts docs/user` 为 **0 行**；`git grep -n -I -e '"gs\.' -e '`gs\.' -e '"gs-' origin/main -- packages` 为 **0 行**：路由、范围字面量、键前缀 `gs.` 与 id `gs-` 都未被占用。
  - P2：✦ 范围 112 个（`git --no-pager grep -c "kind: z.literal(" origin/main -- packages/core/src/contracts/ai-interpret.ts`）、导航 108 个入口（`git --no-pager grep -c "{ to: " origin/main -- packages/web/src/app/navigation.ts`）、样例 88 个（`packages/infra/test/http/demo-textbook.test.ts:205`）；迁移末号 039（`039-accruals.sql`）。
- **与已有页面的区别**：（都不改）
  - **MA-20 经济订货量**（`/management/economic-order-quantity`，`docs/user/management-accounting.md:203`–`:211`）：基本模型，一次到货、不允许缺货（`packages/web/src/management/economic-order-quantity-labels-en.ts:16`），另算再订货点与自定批量。本页的外购列也是基本模型，但只为与自制比较：不算再订货点，不取整。
  - **MA-43 保险储备**（`/management/safety-stock`，`docs/user/management-accounting.md:213`–`:222`）：需求不确定时的缺货成本与储存成本。本页需求确定、不允许缺货，不含保险储备。
  - **MA-10 自制或外购**（`/management/make-or-buy`，`docs/user/management-accounting.md:99`）：比较相关成本（`make-or-buy-labels.ts:83`），不含存货成本。本页在购置成本之外加上存货相关总成本。

## 设计

### 口径（页面固定说明）

- 本页比较自制与外购：自制按陆续供应模型，外购按基本模型，各求经济批量与存货相关总成本，再加购置成本比较总成本。
- **教学简化**：（固定说明逐条写出）
  1. 自制时每批边生产边耗用，日产量 p 须高于每日耗用量 d；外购时每批一次到货（d/p 取 0）；
  2. 单位储存变动成本 Kc = 单位成本（或单价）× 储存变动成本率；
  3. 经济批量 Q = √(2KD ÷ (Kc(1 − d/p)))，K 为每次生产准备成本或订货成本；
  4. 最高库存 = Q(1 − d/p)，平均库存为其一半；每批送货天数 = Q ÷ p；年批次 = D ÷ Q；
  5. 存货相关总成本 = √(2KDKc(1 − d/p))；总成本 = 购置成本（D × 单位成本或单价）+ 存货相关总成本；
  6. 需求均匀且确定，不考虑数量折扣、缺货与保险储备；批量不取整；
  7. 各值由精确值分别舍入一次，判断都按精确值。
- 只计算，不读账，不生成凭证。

### 输入（8 个字段，都必填）

| 字段 | 符号 | 中文标签 | 英文标签 | 类型 | 范围 |
| --- | --- | --- | --- | --- | --- |
| `annualDemand` | D | 年需要量（件） | Annual demand | 整数 | 1–9,999,999 |
| `dailyUsage` | d | 每日耗用量 | Daily usage | 两位小数 | 0.01–999,999.99 |
| `carryingRate` | r | 储存变动成本率（%） | Carrying rate (%) | 两位小数 | 0.01–100.00 |
| `setupCost` | Km | 每次生产准备成本 | Setup cost per run | 两位小数 | 0.01–999,999.99 |
| `makeUnitCost` | Um | 自制单位成本 | Unit cost to make | 两位小数 | 0.01–999,999.99 |
| `dailyOutput` | p | 日产量 | Daily output | 两位小数 | 0.01–999,999.99 |
| `orderCost` | Kb | 每次订货成本 | Order cost | 两位小数 | 0.01–999,999.99 |
| `buyUnitPrice` | Ub | 外购单价 | Unit price to buy | 两位小数 | 0.01–999,999.99 |

- 三个字段组：“需求” / “Demand”（D、d、r）；“自制（陆续供应）” / “Make (gradual supply)”（Km、Um、p）；“外购（一次到货）” / “Buy (all at once)”（Kb、Ub）。**字段顺序**即上表顺序（Tab 顺序与 `firstFieldReason` 的顺序）。线上 8 个值都是字符串。
- 先 trim 再查长度（20 字符）、正则、`required` → `invalid` → `out_of_range` 的判定顺序，**都照 MA-43** `packages/core/src/contracts/safety-stock-fields.ts`（`MAX_TEXT` `:67`，trim `:69`，整数谓词 `:72`，正则 `DECIMAL` `:77` 与 `WHOLE` `:78`，判定函数 `:85` 起）。年需要量是整数：`3600.5` 与 `3600.0` 都为 `invalid`；`-0`、`5%`、`1e3` 为 `invalid`。
- 下限都大于 0：D = 0 无需求；d、Km、Kb 为 0 时公式退化为 0 或除以 0；r、Um、Ub 为 0 时 Kc = 0，除以 0。
- **字段错误用例**：（复算“字段错误”段）

| # | 改动（其余同样例） | 结果 |
| --- | --- | --- |
| n1 | 年需要量清空 | `required`（✦ 点名“年需要量（件）”） |
| n2 | 每次生产准备成本填三个空格 | `required`（trim 后为空） |
| n3 | 年需要量 = `3600.5` | `invalid`（整数字段；✦ 点名“年需要量（件）”） |
| n4 | 每日耗用量 = `-0` | `invalid`（不带符号） |
| n5 | 每次订货成本 = `1e3` | `invalid` |
| n6 | 外购单价 = 21 个 `1` | `invalid`（超过 20 字符） |
| n7 | 年需要量 = `0` | `out_of_range`（下限 1） |
| n8 | 储存变动成本率 = `100.01` | `out_of_range`（上限 100.00） |
| n9 | 日产量 = `0` | `out_of_range`（下限 0.01） |
| n10 | 自制单位成本 = `1000000` | `out_of_range`（上限 999,999.99） |

- 合法边界与其他（复算同段断言）：`3600.0`、`600.005` 为 `invalid`；储存变动成本率 `0`、每次订货成本 `0.00` 为 `out_of_range`；各字段上下限合法。
- 字段错误文案 `gs.issue.required`、`gs.issue.invalid`、`gs.issue.whole`、`gs.issue.range` 逐字照 MA-43 的 `ss.*` 同名键（`packages/web/src/safety-stock/safety-stock-labels.ts:39`–`:42`；英文 `safety-stock-labels-en.ts:37`–`:40`）。

### 计算

金额与每日数量以分、比率以 0.01%、年需要量以件为单位，全部用 bigint 与分数精确计算。设 f = 1 − d/p（自制）或 1（外购），K、U 分别取各列的准备 / 订货成本与单位成本 / 单价。

| 行（中文 / 英文） | 公式（精确） | 显示 |
| --- | --- | --- |
| 单位储存变动成本 / Carrying cost per unit | Kc = U × r | 2 位 |
| 经济批量 / Economic lot | Q = √(2KD ÷ (Kc × f)) | 2 位 |
| 每批送货天数 / Delivery days per lot | Q ÷ p（外购显示“—”） | 2 位 |
| 最高库存 / Peak stock | Q × f | 2 位 |
| 平均库存 / Average stock | Q × f ÷ 2 | 2 位 |
| 年批次 / Lots per year | D ÷ Q | 2 位 |
| 存货相关总成本 / Inventory cost | TC = √(2KD × Kc × f) | 2 位 |
| 加：购置成本 / Add: acquisition cost | D × U | 2 位 |
| 总成本 / Total cost | D × U + TC | 2 位 |

- **舍入**：每个显示值由精确值只舍入一次。有理值（Kc、购置成本）半分远离零（`roundedUnits`，`packages/core/src/contracts/exact-decimal.ts:5`；文本用 `fixed`，`:14`）。**含平方根的值**（Q、送货天数、最高库存、平均库存、年批次、TC）照 MA-20 的写法：把该值的平方写成精确分数 x，取 `integerSquareRoot(⌊x × 10⁶⌋)`（`packages/core/src/contracts/integer-square-root.ts:5`），再 `(s + 5) ÷ 10` 取整，得到 √x 四舍五入（半分进位）到 0.01；MA-20 见 `economic-order-quantity-calc.ts:99`、`:108`，导入见 `:1`–`:2`。复算脚本用同样方法，并对 39,930 个值与 Python `decimal`（60 位精度、`ROUND_HALF_UP`）逐值核对一致。
- 例：年批次 D ÷ Q 的平方为 D² ÷ Q²；见证 h 的年批次精确 7.625，显示 7.63。
- **总成本没有 0.01 的差**：购置成本 D × U 恰为整分，所以总成本的显示值始终等于两项显示值之和。
- **Kc 可能显示 0.00**：r = 0.01%、U = 0.01 时 Kc 精确 0.000001（见证 o、w、w3）。各行仍按精确值计算。
- **整组规则**：（8 个字段都有效后判定）`output_not_above_usage`：日产量 ≤ 每日耗用量。命中即阻断，不计算任何值。
- **论断**：（唯一判定在 `core/src/contracts/gradual-supply-claims.ts`，都用精确值，不比较显示文本、不用浮点）
  - `cheaper`：精确总成本自制较低 `make`、外购较低 `buy`、相等 `same`。总成本含平方根，比较 Dm·Um + √A 与 Db·Ub + √B 时只用整数与分数（移项后两边平方，逐步判号）。
  - `tradeOff`：一方购置成本严格较低、另一方存货相关总成本严格较低为 `yes`；否则 `no`（有一方两项都不高于另一方）。
  - **6 个组合都可达**，见“对照用例”。

### 样例 MA-44

自编数据，仿教材例题（D841）：年需要量 3,600 件，每日耗用 10，储存变动成本率 20%；自制每次生产准备成本 600、单位成本 3、日产量 50；外购每次订货成本 10、单价 4。

| 项目 | 自制 | 外购 |
| --- | --- | --- |
| 单位储存变动成本 | 0.60 | 0.80 |
| 经济批量 | 3,000.00 | 300.00 |
| 每批送货天数 | 60.00 | — |
| 最高库存 | 2,400.00 | 300.00 |
| 平均库存 | 1,200.00 | 150.00 |
| 年批次 | 1.20 | 12.00 |
| 存货相关总成本 | 1,440.00 | 240.00 |
| 加：购置成本 | 10,800.00 | 14,400.00 |
| **总成本** | **12,240.00** | **14,640.00** |

手算：自制 Q = √(2 × 600 × 3,600 ÷ (0.6 × 0.8)) = √9,000,000 = 3,000；TC = √(2 × 600 × 3,600 × 0.6 × 0.8) = 1,440。外购 Q = √(2 × 10 × 3,600 ÷ 0.8) = 300；TC = 240。每个显示值精确（样例无舍入）。论断：`cheaper = make`（12,240 < 14,640）；`tradeOff = yes`（自制购置成本低，外购存货相关总成本低）。

- 表的**行名与列头与本节逐字一致**（S81 回顾）；列头“项目 / 自制 / 外购”、“Item / Make / Buy”；英文行名见“计算”表。加项行带“加：” / “Add:”（照 MA-43 的写法）。外购的送货天数格写“—”，不写 0。
- 总成本行加粗。项目列 8rem，`<th scope="row">`。

### 对照用例

除注明外同样例，**只改所列字段**。数字全部来自复算输出，按“自制 / 外购”写。

| # | 改动 | 经济批量 | 存货相关总成本 | 总成本 | 论断 |
| --- | --- | --- | --- | --- | --- |
| a | Km 6 | 300.00 / 300.00 | 144.00 / 240.00 | 10,944.00 / 14,640.00 | `make` / `no` |
| b | Km 5,400 | 9,000.00 / 300.00 | 4,320.00 / 240.00 | 15,120.00 / 14,640.00 | `buy` / `yes` |
| c | Um 4，Km 200 | 1,500.00 / 300.00 | 960.00 / 240.00 | 15,360.00 / 14,640.00 | `buy` / `no` |
| e | Km 337.5，Ub 3.24 | 2,250.00 / 333.33 | 1,080.00 / 216.00 | 11,880.00 / 11,880.00 | `same` / `yes` |
| f | Um 4，Km 12.5 | 375.00 / 300.00 | 240.00 / 240.00 | 14,640.00 / 14,640.00 | `same` / `no` |
| g | Km 25，Um 10，p 30 | **367.42** / 300.00 | **489.90** / 240.00 | 36,489.90 / 14,640.00 | `buy` / `no` |
| h | D 3,721，Km 15.36 | 488.00 / 305.00 | 234.24 / 244.00 | 11,397.24 / 15,128.00 | `make` / `no` |
| t | Km 82.8，Ub 3.09 | 1,114.45 / 341.33 | 534.94 / 210.94 | **11,334.94 / 11,334.94** | `make` / `yes` |
| o | 各字段取下限：D 1，d 0.01，r 0.01，Km 0.01，Um 0.01，p 0.02，Kb 0.01，Ub 0.01 | 200.00 / 141.42 | 0.00 / 0.00 | 0.01 / 0.01 | `make` / `no` |
| x1 | p 10（= d） | — | — | 阻断 `output_not_above_usage` | — |
| x2 | p 9.99 | — | — | 阻断 `output_not_above_usage` | — |
| x3 | p 10.01 | **84,895.23** / 300.00 | 50.89 / 240.00 | 10,850.89 / 14,640.00 | `make` / `no` |

- **6 个组合见证**：样例（`make` / `yes`）、a（`make` / `no`）、b（`buy` / `yes`）、c（`buy` / `no`）、e（`same` / `yes`）、f（`same` / `no`）。
- **改变论断**：由样例只改 Km 即可翻转：6（a，`tradeOff` 变 `no`：自制两项都低）、5,400（b，`cheaper` 变 `buy`）。
- **其他行**（复算逐值断言）：
  - a：自制送货 6.00 天，最高 240.00，平均 120.00，年批次 12.00。
  - b：自制送货 180.00 天，最高 7,200.00，平均 3,600.00，年批次 0.40。
  - c：自制 Kc 0.80，送货 30.00 天，最高 1,200.00，平均 600.00，年批次 2.40，购置 14,400.00。
  - e：自制送货 45.00 天，最高 1,800.00，平均 900.00，年批次 1.60，购置 10,800.00；外购 Kc 精确 0.648 显示 **0.65**，最高 333.33，平均 166.67，年批次 10.80，购置 11,664.00。
  - f：自制送货 7.50 天，最高 300.00，平均 150.00，年批次 9.60；两列总成本与存货相关总成本都相等。
  - g：自制 Kc 2.00，Q² = 135,000，送货 12.25 天，最高 244.95，平均 122.47，年批次 9.80，购置 36,000.00。
  - h：自制送货 9.76 天，最高 390.40，平均 195.20，年批次精确 **7.625 显示 7.63**，购置 11,163.00；外购平均 152.50，年批次 12.20，购置 14,884.00。
  - t：自制送货 22.29 天，最高 891.56，平均 445.78，年批次 3.23；外购 Kc 0.62，平均 170.66，年批次 10.55，购置 11,124.00。**两列总成本都显示 11,334.94，精确值自制低约 0.0045**，所以 `cheaper = make`。
  - o：Kc 精确 0.000001 显示 **0.00**；自制送货 10,000.00 天，最高 100.00，平均 50.00；外购最高 141.42，平均 70.71；两列年批次 0.01、购置 0.01。
  - x3：自制送货 8,481.04 天，最高 84.81，平均 42.41，年批次 0.04。
- **边界**：g（平方根不尽）、h（半分进位）、t（显示相同、精确不同）、e（Kc 舍入）、o（下限，Kc 显示 0.00）、x1 / x2 / x3（规则两侧）各有固定用例。

### 宽度

- 合法上界（复算“宽度”段，由字段上限推出）：表中数量与金额都至多 **21 字符**。
  - **w**（D 9,999,999，d 999,999.98，r 0.01，Km 999,999.99，Um 0.01，p 999,999.99，Kb 999,999.99，Ub 999,999.99）：自制经济批量 `44,721,356,866,714.19`（21）。
  - **w2**（D 9,999,999，d 0.01，r 100，各成本 999,999.99，p 999,999.99）：外购总成本 `10,004,471,035,686.68`（21）。
  - **w3**（D 9,999,999，d 0.01，r 0.01，Km 999,999.99，Um 0.01，p 0.02，Kb 999,999.99，Ub 0.01）：送货天数 `316,227,748,624.31`（18）、外购经济订货量 `4,472,135,709.03`（16）。
- 样例与 6 个见证最宽 9 字符（`14,640.00`）。复算随机段 4,000 组（种子 95）：宽于上界 0 组。
- 数量与金额按语言分组千位（页面用 `decimalText`，`packages/web/src/management/page-text.ts:24`）；本页没有负数。
- **390 px 横向滚动**：按 D1343 / D1344 的通用规则，开工即照做：
  - 样例在中、英文下，**表格不得横向滚动**（`scrollWidth ≤ clientWidth`）；
  - 只有极值输入 w、w2 允许表格在其 `.scroll-hint` 容器内横向滚动（MA-43 的容器写法见 `packages/web/src/safety-stock/safety-stock-tables.tsx:55`），**页面不得溢出**（`document.documentElement.scrollWidth ≤ 390`）；
  - 列头可在词间换行，值单元格 `nowrap`，项目列 8rem（MA-43 的写法见 `packages/web/src/safety-stock/safety-stock.css:66`–`:69` 与 `:73`–`:76`）；字段上限不变；
  - 最长英文行名 “Add: acquisition cost”“Delivery days per lot”；
  - 不自行截断文字、缩短行名或改范围。**样例若在 390 px 下横向滚动，停下报 TL/PO。** 不预先加窄屏内边距：MA-43 的 4 px 内边距（`safety-stock.css:70`–`:72`，注释 `:3`–`:4`“as on MA-42”）是已有页面的写法；FA-45 分摊表的 4 px 是 CI 字体溢出后由 TL 事后追认的个案（D1350，`design/tasks/S86.md:10`、`:72`），**本页不照搬**。
- **本地按 Noto Sans SC 量测**（S84 行动项 2）：量测前把 `"Noto Sans SC"` 加到 `packages/web/src/theme/tokens.css:8` 的 `--font-sans` 最前（**只在本地，不提交**），并设 `ERP_E2E_BROWSER_CHANNEL=chrome` 用真实 Chrome；PR 写明量测时用了这两项。

### 论断清单

| 论断 | 取值 | 判定（唯一在 `core/src/contracts/gradual-supply-claims.ts`） |
| --- | --- | --- |
| `cheaper` | `make` / `buy` / `same` | 精确总成本的高低 |
| `tradeOff` | `yes` / `no` | sgn(购置成本差) × sgn(存货相关总成本差) < 0 为 `yes` |

随机段计数（4,000 组，种子 95）：`make` × `yes` 548、`make` × `no` 1,279、`buy` × `yes` 626、`buy` × `no` 1,162、`same` × `yes` 0、`same` × `no` 1；整组规则 384；宽度越界 0；精确判定与 `decimal` 旁证不一致 0。随机段只证明可达取值与界值；`same` 由固定见证 e、f 覆盖。

### 三端措辞

- **说**：本页实际填入的 8 个值（事实句）；两列的经济批量、送货天数、存货相关总成本、购置成本与总成本（方法句）；`cheaper` 与 `tradeOff` 的 Claim 原文；教学开关开时的 3 句原理。
- **不说**：（演示回答、AI 指令都禁止；本页 `NEVER` 清单）分录；“一定”“保证”；“应当”“应该”“建议”（本页不推荐自制或外购）；“最优”“最佳”（本页只说总成本“低于 / 相同”）；“数量折扣”“缺货”“保险储备”（不在本页模型内，避免读者以为本页考虑了它们）。
- **禁词检查覆盖回答全文**（✦ 回答的完整文字，含开头句、事实句、方法句、两句 Claim 与原理段）；**页面上的论断检查只覆盖论断句**（S84 行动项 3）。复算脚本对 6 个组合 × 中英回答全文（教学开，占位取最宽值与样例值各一次）检查清单词 0 处：`分录`、`一定`、`保证`、`应当`、`应该`、`建议`、`最优`、`最佳`、`数量折扣`、`缺货`、`保险储备`、`journal`、`guarantee`、`should`、`recommend`、`optimal`、`best`、`quantity discount`、`shortage`、`stockout`、`stock-out`、`safety stock`（英文不分大小写）。D990 用例文件与演示测试照此对回答全文断言；页面组件测试另对论断句断言。

### Claim 渲染清单

句子在 `core/src/contracts/gradual-supply-claim-text.ts`（照 `safety-stock-claim-text.ts`）。下表即复算 D990 段计长度的原文（`recompute-fama95.py` 的 `CHEAPER`、`TRADE`），实现须逐字一致：

| 句 | 中文 | 英文 |
| --- | --- | --- |
| cheaper = make | 自制的总成本低于外购。 | Making costs less in total than buying. |
| cheaper = buy | 外购的总成本低于自制。 | Buying costs less in total than making. |
| cheaper = same | 自制与外购的总成本相同。 | Making and buying cost the same in total. |
| tradeOff = yes | 一个方案的购置成本较低，另一个的存货相关总成本较低，所以比较两项之和。 | One option costs less to acquire and the other less to hold, so the totals are compared. |
| tradeOff = no | 一个方案的购置成本与存货相关总成本都不高于另一个。 | One option is no higher on both acquisition and inventory cost. |

- **事实句 FACTS**：中文“年需要量 {D} 件，每日耗用 {d}，储存变动成本率 {r}%；自制每次生产准备成本 {Km}、单位成本 {Um}、日产量 {p}；外购每次订货成本 {Kb}、单价 {Ub}。”；英文“Annual demand {D}, daily usage {d}, carrying rate {r}%; make: setup cost {Km} per run, unit cost {Um}, daily output {p}; buy: order cost {Kb}, unit price {Ub}.”
- **方法句 METHOD**：（回答中在事实句之后；页面不重复，表中已有）中文“自制按陆续供应模型：经济批量 {Qm}，每批送货 {days} 天，存货相关总成本 {TCm}，购置成本 {DUm}，总成本 {Tm}。外购按基本模型：经济订货量 {Qb}，存货相关总成本 {TCb}，购置成本 {DUb}，总成本 {Tb}。”；英文“Make (gradual supply): lot {Qm}, delivered over {days} days, inventory cost {TCm}, acquisition cost {DUm}, total {Tm}. Buy (basic model): order quantity {Qb}, inventory cost {TCb}, acquisition cost {DUb}, total {Tb}.”
- 页面顺序：表下依次为 `cheaper` 句 → `tradeOff` 句 → 舍入脚注 → 固定说明（口径 7 条与“只计算”一句）。
- **舍入脚注**：（键 `gs.rounding`，始终显示）“各值由精确值分别舍入；单位储存变动成本很小时可能显示 0.00；判断都按精确值，两列总成本显示相同时仍可能有高低。” / “Each value is rounded from its exact value; a very small carrying cost per unit may show 0.00; judgments use exact values, so totals that look equal may still differ.”（照 `safety-stock-labels.ts:64` 的 `ss.rounding` 写法。）
- 占位：{D} 整数分组千位；其余 2 位小数、分组千位；{r} 为规范值两位小数。t 的回答会写两列总成本都是 11,334.94 而 `cheaper = make`：读者凭口径第 7 条与舍入脚注理解。

### 中英教学段

教学开关开时追加，3 句，逐句同义（`recompute-fama95.py` 的 `TEACH`）：

| # | 中文 | 英文 |
| --- | --- | --- |
| 1 | 边送货边耗用时，最高库存 = 经济批量 × (1 − d/p)，d 为每日耗用量，p 为日产量。 | When stock arrives while it is used, peak stock = lot × (1 − d/p), with d daily usage and p daily output. |
| 2 | 经济批量 = √(2KD ÷ (Kc(1 − d/p)))，存货相关总成本 = √(2KDKc(1 − d/p))，K 为每次生产准备成本，D 为年需要量，Kc 为单位储存变动成本。 | Economic lot = √(2KD ÷ (Kc(1 − d/p))) and inventory cost = √(2KDKc(1 − d/p)), with K setup cost, D annual demand and Kc carrying cost per unit. |
| 3 | 外购按基本模型计算；自制与外购比较购置成本与存货相关总成本之和。 | Buying follows the basic model; the options are compared on acquisition plus inventory cost. |

### 结果 JSON 与 ✦ `gradualSupply`

- **新范围** `gradualSupply`：追加在 `packages/core/src/contracts/ai-interpret.ts` 的 `safetyStock`（`:489`，数组结尾 `:492`）之后；① 已合并时在 ① 之后。注释写 `// FAMA-95 (D1353): MA-44's eight gradual supply and make-or-buy inputs; the server swaps in its schema.`。本项合并后 `kind: z.literal(` 比合并时 base 多 1（只有本项时 **113**，①② 都合并后 **114**）。回答上限 1200 字符（`:502`）。
- **线上 `input`**：`core/src/contracts/gradual-supply-schema.ts`，恰好 8 键的严格对象，值都是字符串。多键、少键、附带 `result`、字段错误 → 400，模型调用 0 次。**整组规则命中 → 200 与 `invalid`（带规则码），模型调用 0 次**，照 MA-43（`packages/infra/test/http/ai-interpret-ma-s85-safety-stock.test.ts`）。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 3 键：`make`（恰好 9 键 `carryingCost`、`lot`、`deliveryDays`、`peakStock`、`averageStock`、`lotsPerYear`、`inventoryCost`、`acquisitionCost`、`totalCost`）；`buy`（同上去掉 `deliveryDays`，8 键）；`claims`（恰好 2 键 `cheaper`、`tradeOff`）。值都是两位小数字符串。8 个输入只在 `input` 中。
- **contracts 子路径**照 MA-43 只加 2 个：`./contracts/gradual-supply` 与 `-schema`（`packages/core/package.json:241`–`:242`、`packages/core/test/package-exports.test.ts:244`–`:245`、`scripts/check-boundaries-data.mjs:285`–`:286` 与 `:511`–`:512` 之后各追加 2 行，① 已合并时在 ① 之后）。
- **演示回答**：（`infra/src/demo-ai-gradual-supply.ts`，照 `packages/infra/src/demo-ai-safety-stock.ts`）开头句与 MA-43 逐字相同（`:14`–`:17`）；正文 = 事实句 + 方法句 + `cheaper` Claim + `tradeOff` Claim；教学开关开时追加 `"\n\n" + 原理段`。中文句间不加空格，英文句间一个空格（结构照 `:18`–`:34`）。
  - 原理段：“管理会计原理：” + 教学段 3 句 + “本页只计算，不记账。” / “Management accounting principles: ” + 3 句 + “ Nothing is posted.”
  - 长度（教学开）：样例中文 **516**、英文 **1,023**；a 499 / 991；b 519 / 1,026；c 504 / 996；e 517 / 1,025；f 501 / 994。全文见复算输出末尾。样例中文回答（教学开）：“演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。年需要量 3,600 件，每日耗用 10.00，储存变动成本率 20.00%；自制每次生产准备成本 600.00、单位成本 3.00、日产量 50.00；外购每次订货成本 10.00、单价 4.00。自制按陆续供应模型：经济批量 3,000.00，每批送货 60.00 天，存货相关总成本 1,440.00，购置成本 10,800.00，总成本 12,240.00。外购按基本模型：经济订货量 300.00，存货相关总成本 240.00，购置成本 14,400.00，总成本 14,640.00。自制的总成本低于外购。一个方案的购置成本较低，另一个的存货相关总成本较低，所以比较两项之和。

    管理会计原理：边送货边耗用时，最高库存 = 经济批量 × (1 − d/p)，d 为每日耗用量，p 为日产量。经济批量 = √(2KD ÷ (Kc(1 − d/p)))，存货相关总成本 = √(2KDKc(1 − d/p))，K 为每次生产准备成本，D 为年需要量，Kc 为单位储存变动成本。外购按基本模型计算；自制与外购比较购置成本与存货相关总成本之和。本页只计算，不记账。”
- **回答上界登记**：（D990）
  - 登记照 MA-43（同一批文件，按“登记顺序”追加）；新文件 `infra/test/support/demo-answer-cases-gradual-supply.ts`（照 `demo-answer-cases-safety-stock.ts`，含本页 `NEVER` 清单，断言回答全文）。搜索起点：样例、a、b、c、e、f、g、h、t、o、x3、w、w2、w3；断言覆盖 6 个组合。
  - **搜索文件**：（`splitSearchScopes`，`packages/infra/test/support/demo-answer-search-scopes.ts:824`；规则注释 `:841`–`:844`）**本书不指定文件。**
    - S86 ③ Backlog 47 重排慢搜索文件（新增一个文件）。本项先写页面、计算与测试；**往 `splitSearchScopes` 加 `"gradualSupply"` 那一行，等 47 合并后 rebase 再做**（`design/tasks/S86.md:58`）。
    - 加入**当时 D1179 有效 CI 耗时最少**的文件（`ci.yml` 的 test shards；不用 Full，不用本地），以加入当时最新的有效样本判定。① 若已先加入，本项在 ① 合并后**重看样本**再定。
    - 所进文件加入前已超过 12 s：**停下报 TL/PO**，不加入。47 若阻塞，由 TL 决定是否先加入现有文件。
    - **PR 写出**所进文件加入前后的有效 CI 耗时（附 run 号）。不放入 `slower` 或 `slowest`。
  - **结构上界**：6 个组合 × 中英 × 教学开关，每个占位取最宽：D `9,999,999`（9）、每日数量与金额字段 `999,999.99`（10）、比率 `100.00`（6）、自制经济批量 21、外购经济订货量 16、送货天数 18、存货相关总成本 16、购置成本 20、总成本 21：中文 463 / 中文 + 原理 653 / 英文 764 / **英文 + 原理 1,161**；四格最宽组合都是 `same` / `yes`；上限 1200，**余量 39**。四个上界写成精确断言。合法实测最大长度在 PR 中与结构上界分列。
  - 余量 39（比 MA-43 的 66 少）：措辞、开头句或原理段任何加长都必须先重跑复算脚本；英文 + 原理超过 1200 即**停下报 PO**，不得截断回答、缩短措辞或放宽上限。

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面** `web/src/gradual-supply/GradualSupply.tsx`（文件拆分照 `web/src/safety-stock/`：页面、`-fields`、`-inputs`、`-labels`、`-labels-en`、`-result`、`-tables`、`use-`、`.css`）。页面标题“陆续供应与自制外购” / “Gradual supply and make-or-buy”。结果区标题用 `gs.results`“计算结果” / “Results”，`id="gs-results"`（共享骨架 `calculator-results.tsx:108` 生成）。结果区：
  1. 三列表：项目 / 自制 / 外购，9 行（见“样例 MA-44”）。
  2. 表下 `cheaper` 与 `tradeOff` 论断句、舍入脚注，再是固定说明（口径 7 条）。
  - 整组规则命中时不显示表，只显示 `gs.rule.output_not_above_usage`；字段有问题时照 MA-43 只报字段。
- **整组规则文案**：（句式照 `ss.rule.*`，`safety-stock-labels.ts:43`–`:44`）“日产量须高于每日耗用量，超出本页范围，先修改输入” / “Daily output must be above daily usage, outside this page; change the inputs”。
- **✦ 入口**：一个 `InterpretButton`，在结果区标题旁，由共享 `CalculatorResults` 渲染；`aria-label` 为“解读陆续供应与自制外购” / “Interpret gradual supply and make-or-buy”；`key = 公司`；阻断用共享 `blocked=`，**不手写 `disabled`**。原因顺序由共享骨架给出（`calculator-results.tsx:41`–`:51`）：

  ```text
  gs.pending（解读中） → 有结果则无原因 → 整组规则命中则 gs.outOfScope → firstFieldReason(state, t, "gs")（gs.fixField / gs.missingField）
  ```

  `gs.pending`、`gs.outOfScope`、`gs.fixField`、`gs.missingField`、`gs.stale` 与 `gs.issue.*`、`gs.results` 的中英文逐字照 MA-43 的 `ss.*` 同名键（`safety-stock-labels.ts:34`–`:46`，`-labels-en.ts:32`–`:45`）。
- **换公司重置**：照 MA-43（共享骨架）；自有延迟加载往返用例 `packages/web/test/gradual-supply-loading.test.tsx`（照 MA-43 的同名测试）。
- **让回答过时的入口**：8 个字段中任一值的规范值或有效性变化；切换公司；载入样例或 `?sample=MA-44`；切换语言或教学开关按 S59 共用表。除此之外不得有别的入口。
- **异步事件表**：S59 共用表 a–i 逐行验收。业务键 = 公司 + 8 个字段的有效性 + 有效字段的规范值（D1280 ③）。
  - **a′ 行**：Km 由 `600` 改为 `600.00` 或 `0600` → 不过时；D 由 `3600` 改为 `03600` → 不过时；D 改为 `3600.0` → 过时（`invalid`）；r 改为 `20%` → 过时（`invalid`）。
  - **合法修改**：Km 改为 5400（b）→ `cheaper` 变为 `buy`；Km 改为 6（a）→ `tradeOff` 变为 `no`；p 改为 10（x1）→ 整组规则，✦ 原因 `gs.outOfScope`。
  - **第 i 行**：有回答且面板打开时清空 Km：✦ 仍可关闭（点击与 Esc 各一个测试），关闭后焦点回 ✦，且为 `blocked`，原因点名“每次生产准备成本”。
- **Tab 顺序**：D、d、r、Km、Um、p、Kb、Ub、“载入教学样例 MA-44”、✦，由组件测试断言。
- **输入方式**：D 为 `inputMode="numeric"`，其余 7 个为 `inputMode="decimal"`（照 MA-43），由组件测试逐字段断言。
- **规则 28 布局**：照 MA-43；三个字段组在 390 px 下纵向排列，标签不截断；表格按 w、w2 验证（见“宽度”）。
- **红绿主题**：本页没有负数；论断只用文字，不只用颜色；颜色只取主题变量。
- **菜单搜索别名**：不加；nav-search ±0。
- **导航**：`packages/web/src/app/navigation.ts` “预算与规划”子组在 `"/management/safety-stock"`（`:157`）之后、`"/management/credit-policy"`（`:158`）之前加 `{ to: "/management/gradual-supply" }`：紧跟同属存货题目的经济订货量（`:156`）与保险储备。侧栏名 `shell.gradualSupply`：“陆续供应与自制外购” / “Gradual supply and make-or-buy”（`packages/web/src/ui/labels.ts` 中文 `:107`、英文 `:279` 的 `shell.safetyStock` 之后）。S86 ① 的导航在 FA 侧，与本项不在同一子组。
- **菜单图标**：按 D1292 ③，`packages/web/src/app/icons.tsx` 在 `"/management/safety-stock"`（`:157`，锯齿与储备带）之后、`"/management/credit-policy"`（`:158`，信用卡）之前加 `"/management/gradual-supply"`，路径（“斜升的锯齿”：每批边送货边耗用，库存逐步升起再耗尽）：

  ```text
  M3 19h18M3 19l4-11l7 11l4-11l3 5
  ```

  32 字符。已核对 `836feb54` 的 `icons.tsx`：整条路径 0 处。与保险储备的竖直锯齿（瞬间到货）不同，本图每段先斜升再斜降。`design/tasks/UI-23-evidence/nav-icons.json` 在 safety-stock 项（`:364`–`:367`）之后、credit-policy 项（`:368`）之前同步加该键（`meaning`：“斜升的锯齿 = 边送货边耗用，库存逐步升起再耗尽”）；[UI-23](UI-23-site-and-nav-icons.md) 映射表末行（`:174`，序号 125）之后追加一行并注明“FAMA-95 追加”，计数行（`:176`）同步改写（只有本项时菜单项 109、共 126 项；与 ① 都合并时按实际行号与计数）。PR 用 `node -e` 或 Python 实算长度写入正文。**若实现者或 QA 认为它在 16 px 下不易辨认，停下报 PO 换图，不自行改。**

### D1253 自查（两项都适用）

- **往返**：照 FAMA-93“D1253 自查”的冷路径与已加载路径；清空的字段改为 Km。
- **窄屏**：390 px，中、英各一次，用 w、w2、样例与 n3（年需要量 = `3600.5`），**按 Noto Sans SC 与真实 Chrome 量测**（见“宽度”）。量测项照 FAMA-93：项目列每格 ≥ 8rem、英文每个单词恰 1 个矩形（最长字段标签 “Setup cost per run”、“Unit price to buy”，最长行名 “Add: acquisition cost”）、最宽值单元格 1 个矩形、**样例下表格不出现横向滚动，w、w2 下表格只在 `.scroll-hint` 容器内横向滚动**、`document.documentElement.scrollWidth ≤ 390`；n3 量阻断原因“先修正“年需要量（件）”。”在 ✦ `title` 与页面说明中一致；x1 量整组规则说明与 ✦ 原因“不在本页范围，先修改输入”一致；两句论断与舍入脚注不横向溢出。PR 附量测值。

### 端到端场景

- **教学样例 E2E**：（验收 #9）新慢测 `packages/infra/test/http/textbook-sample-ma44-gui.slow.test.ts`（照 `textbook-sample-ma43-gui.slow.test.ts`，184 行），**中文 / 红与英文 / 绿各一个用例**：
  1. 生成教学公司后进公司页，样例目录 MA 节“营运资本管理”组的 MA-44 行（MA-43 之后）“打开”；落在 `#/management/gradual-supply`，8 个字段已填好，地址里已没有 `sample`。
  2. 表格 9 行 × 2 列与样例逐值相符（外购送货天数为“—”）；`make` 与 `yes` 的本语言句子；舍入脚注可见。
  3. ✦ 可见、可聚焦、`aria-disabled` 不为 `true`；Enter 打开面板：回答以本语言引用 **3,000.00、60.00、1,440.00、12,240.00、300.00、240.00、14,640.00**，含方法句与两句 Claim 原文；Esc 关闭，焦点回 ✦。
  4. **改变论断**：Km 改为 `5400`（b）：自制经济批量 9,000.00、总成本 15,120.00，`cheaper` 变为 `buy` 的本语言句子；再开 ✦，回答引用 **9,000.00** 与 **15,120.00** 及 `buy` 句原文。
  5. **整组规则阻断**：再载入样例后日产量改为 `10`（x1）：表格消失，显示“日产量须高于每日耗用量，超出本页范围，先修改输入”；✦ 仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于本语言的“不在本页范围，先修改输入”；点击与 Enter 都不发 `/ai/interpret` 请求。
  6. **点名字段**：日产量改回 `50` 后清空年需要量：原因变为“还缺“年需要量（件）”……”；补回后年需要量改为 `3600.5`（n3）：原因变为“先修正“年需要量（件）”。”。
  7. 每步 `expectInView`（`packages/infra/test/support/ai-interpret-layout.ts`）与 `expectNoOverflow`。
- **GUI 走查慢测**：新增 `infra/test/support/textbook-walkthrough-ma44.ts`（照 `textbook-walkthrough-ma43.ts`，149 行），在 `textbook-walkthrough-samples.ts` 的 `walkMa43` 导出（`:81`）之后导出 `walkMa44`；按 D1134 新建用例 **`walkthrough-ma-15`**，标题 “MA-44”。步骤（只用键盘）：打开 MA-44 → 核对表格 → ✦ 回答 → Km 5400（b）→ 再载入样例并改日产量 10（x1）→ 再载入样例并清空年需要量。390 px 矩阵：w 中文 / 绿、w2 英文 / 红、样例与 n3 中英各一次；样例断言表格不横向滚动，w、w2 只断言表格在 `.scroll-hint` 容器内可滚动且页面不溢出。金额比较按 D1228 调用 `money()`。
  - **放在哪个文件**：两个 MA 走查慢测中较短的一个。`836feb54` 上 `textbook-walkthrough-ma-gui.slow.test.ts` 215 行、`textbook-walkthrough-ma-gui-2.slow.test.ts` **57 行**（文件头 `:1`–`:3` 说明“a new MA sample opens its own case at the end of this file”；末个用例 `walkthrough-ma-14` 在 `:55`–`:57`，FAMA-93 说明在 `:13`）。本项放 `-gui-2`：在文件头说明末尾加一行 `// FAMA-95 (D1353): MA-44, the gradual supply and make-or-buy, by keyboard in its own case walkthrough-ma-15 (D1134); 390 px w zh green, w2 en red, the sample and n3 in both.`，在文件末尾加用例；加后约 62 行，**仍须 ≤ 250 行**（PR 写出实际行数）。
- **HTTP 端到端**：（`infra/test/http/ai-interpret-ma-s86-gradual-supply.test.ts`，照 `ai-interpret-ma-s85-safety-stock.test.ts`）样例、a、b、c、e、f、g、h、t、o、x3、w、w2 得到完整回答且只含对应取值的说法；x1、x2 → 200 与 `invalid`、规则码 `output_not_above_usage`，模型调用 0 次；n1–n10 → 400，模型调用 0 次；隐私断言同文件。
- **场景测试**：`infra/test/scenarios/textbook/ma44-gradual-supply.test.ts`，照 `ma43-safety-stock.test.ts`：样例（18 个值）、a、b、c、e、f、g、h、t、o、x3 的完整计算与论断。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `836feb54` 计数 |
| --- | --- | --- | --- |
| P1 | 见“选题检索”P1 的两条命令 | 没有已有实现 | 0 / 0；head 上只出现本项文件与登记点追加行 |
| T1 | 见“选题检索”T1 | 没有已有的陆续供应实现 | 3（都是任务书的“不在范围”）；head 上新增的只有本项文件 |
| P3 | `git grep -n -I -e "toHaveLength(88)" -e "样例共 88" -e "88 行" -e "目录 88" <rev> -- packages docs/user scripts`（以实际 base 的样例数为准） | 样例数 +1，逐条分类 | 4 行：`demo-textbook.test.ts:205`、`docs/user/teaching-samples.md:116`、`:141`、`docs/user/ui-guide.md:249`（文档历史行不改，另加本项新行） |
| P3′ | `git grep -n -I -e "toHaveLength(112)" <rev> -- packages/infra/test` | 范围数 +1 的硬编码断言 | **16 行**（见“冲突域”）；PR 逐条回应 |
| P4 | `git grep -n -I -e "safety-stock" -e "credit-policy" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录位置、导航位置与图标 | PR 逐文件回应 |
| P5 | `git grep -n -I -w -e "MA-43" -e "FA-37" <rev> -- packages/infra/test` | 教材契约顺序串、路由表、分组表、来源表与 MA 走查 | PR 逐文件回应 |
| P6 | `git grep -n -I -e "function gcd" -e "function isqrt" -e "function integerSquareRoot" <rev> -- packages/core/src/contracts/gradual-supply* packages/web/src/gradual-supply` | 不新增本地 `gcd` 与平方根 | head 上 0 行 |

- **计数**：（在实际 base 上重跑；只有本项合并时 +1，①② 都合并后 +2）

  | 计数 | `836feb54` | 只有本项合并 | ①② 都合并 | 位置 / 命令 |
  | --- | --- | --- | --- | --- |
  | 样例 | 88（MA 43） | 89（MA 44） | **90** | `demo-textbook.test.ts:205` |
  | MA 分组数 | 21 | **21**（加入已有组） | 21 | `demo-textbook.test.ts:285` `["MA", 43, 21]` → `["MA", 44, 21]` |
  | ✦ 范围 | 112 | 113 | **114** | P2 命令；另见 P3′ 的 16 个文件 |
  | 导航 | 108 | 109 | **110** | P2 命令 |
  | 迁移 | 039 | 039 | 039 | — |

- **目录位置与分组**：
  - ID 顺序表 `packages/core/src/textbook/catalogue.ts` 中 `"MA-44"` 加在 `"MA-43"`（`:277`）之后、`"FA-37"`（`:278`）之前；① 的 `"FA-46"` 排在 MA-43 与 MA-44 之间。契约顺序串（`demo-textbook.test.ts:75`）末尾为 “… FA-45 MA-43 FA-46 MA-44 FA-37”（① 未合并时为 “… FA-45 MA-43 MA-44 FA-37”）。
  - `references` 写 `{ book: "cpa-caiwu-chengben", chapters: ["营运资本管理"] }`（与 MA-43 相同，`packages/core/src/textbook/ma43-safety-stock.ts:100`）。按章名归组，MA-44 **加入已有组“营运资本管理”**，组内排在 MA-43 之后：分组表 `demo-textbook.test.ts:263` 改为 `["MA", "营运资本管理", ["MA-20", "MA-25", "MA-26", "MA-37", "MA-42", "MA-43", "MA-44"]]`；分节计数 `:285` 改为 `["MA", 44, 21]`。组名与位置**以 `textbookSampleGroups` 实际输出为准，不符时停下报 PO**。
  - 路由表在 MA-43 行（`demo-textbook.test.ts:188`–`:190`）之后加 `["MA-44", "/management/gradual-supply"]`；来源表在 MA-43 行（`:520`–`:521`）之后加 MA-44 行（写法照相邻行，任务书列 `FAMA-95`）；① 的 FA-46 行按目录顺序排在两者之间。
  - 路由联合 `catalogue.ts` 在 `"/management/safety-stock"`（`:84`）之后加 `"/management/gradual-supply"`，注释 `// FAMA-95 (D1353): MA-44 joins MA-43's group; after MA-43's page.`；`contracts/demo-textbook.ts` 在 safety-stock（`:97`）之后同样追加（注释同上）。**`catalogue-ma.ts` 只本项改**（① 改 `catalogue-fa.ts`）：figures 导入在 ma43（`:38`）之后，样例导入在 ma43（`:92`）之后，条目在 MA-43 条目（`:309`–`:314`）之后；`textbook/index.ts`：在 MA-43 块（`:625`–`:642`）之后。
  - `routes.ts`（`:77` safety-stock 之后）、`lazy-pages.ts`（MA-43 `:210` 之后；① 已合并时在 ① 之后）、`packages/web/test/App.test.tsx`（导航序列 `:554`–`:556` 中 safetyStock 之后、creditPolicy 之前）、`packages/web/test/app-route-table-baseline.ts`（路由块 `:316`–`:324` 与导航块 `:1011`–`:1024` 中 safety-stock 块之后，注释 `// FAMA-95 (D1353): appended after safety-stock.`）；以实际 base 为准。
  - 菜单搜索别名 `packages/web/src/app/nav-aliases.ts` 不加。
- **登记点**：（MA-43 所在行，本项追加在其后；① 已合并时在 ① 之后）`packages/core/src/contracts/ai-interpret-request.ts:90`、`:247`、`:429`–`:430`；`packages/core/src/application/ai-interpret-scopes/registry.ts:141`、`:371`；`request-scope.ts:158`；`calculator-instructions.ts:73`、`:157`；`contexts.ts:123`；`ai-interpret-scopes/index.ts:123`、`:274`；`packages/core/src/application/index.ts:171`；`packages/infra/src/demo-ai-interpret.ts:102`、`:251`；`packages/infra/test/support/demo-answer-cases.ts:80`、`:174`；`packages/web/src/ai-interpret/interpret-labels-calculators.ts:78`、`:166`、`:253`。

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateGradualSupply(" -e "gradualSupplyClaims(" <head> -- packages/web/src packages/core/src/contracts/gradual-supply*` 及输出。预期：页面的结果所有者只调用一次计算函数；`gradualSupplyClaims(` 在 `packages/web/src` 中为 0 处；两列只在计算函数中算一次，页面与演示回答只读结果。

## AI 能力在界面上的体现

1. **在哪里、什么状态下看到 ✦，按下后看到什么**：侧栏“管理会计” → “预算与规划”子组 → “陆续供应与自制外购”页（保险储备之后、信用政策之前），结果区标题“计算结果”旁一个 ✦“解读陆续供应与自制外购”。8 个字段都有效且日产量高于每日耗用量时可按；按下后面板先念页面上实际填的 8 个值，再给两列的方法句（样例“自制按陆续供应模型：经济批量 3,000.00，每批送货 60.00 天……总成本 12,240.00。外购按基本模型：……总成本 14,640.00。”）与两个论断（“自制的总成本低于外购。一个方案的购置成本较低，另一个的存货相关总成本较低，所以比较两项之和。”）；教学开关开时追加 3 句原理。公司页样例目录的 MA-44 行可直达本页（`?sample=MA-44`）。
2. **阻断时可聚焦、可读原因**：整组规则命中时原因为“不在本页范围，先修改输入”，页面同时显示规则说明；字段为空或有误时点名**第一个出问题的字段**（D1280 ②，按“输入”的字段顺序）。按钮仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于页面上的说明。教学样例 E2E 步骤 5、6 与验收 #7 断言。
3. **同一组 claim 文字**：页面论断句、演示回答、AI 指令都取 `gradual-supply-claim-text.ts` 的同一组句子（规则 31），判定只在 `gradual-supply-claims.ts`。
4. **非 ✦ 情形**：本项新增 ✦；阻断来自字段与 1 条整组规则。

## 可读性

可读性是评审项：评审者逐条核对下列两节，**把页面上的字段标签、表格列头与行名、论断句、脚注与本书逐字对照**，并查看中文 / 红、英文 / 绿两张截图；不一致即打回。

### 界面可读性（进入验收 #16）

1. **不截断**：页面标题、三个字段组标题、8 个字段标签、表格列头与行名、两句论断、舍入脚注、整组规则说明、阻断说明、样例按钮、✦ 按钮文字都满足 `scrollWidth ≤ clientWidth + 1`；390 px 下页面与 `main` 不横向溢出（`expectNoOverflow`）；表格在样例中英文上**不出现横向滚动**，在 w、w2 上只在 `.scroll-hint` 容器内横向滚动（D1343 / D1344）。
2. **在视口内**：1440 × 900 下，面板标题、✦、表格总成本一行用 `expectInView` 断言；样例与 b 各一次。
3. **中英、红绿**：四种组合各一张自查截图（样例，面板打开），另附 t（显示相同）、x1 与 w 各一张；CSS 中不出现字面色值（PR 附 `git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" <head> -- packages/web/src/gradual-supply` 为 0 行）。
4. **答案长度**：结构上界英文 + 原理 1,161 ≤ 1200（余量 39）；合法实测最大值在 PR 分列。
5. **键盘**：Tab 依次到达 8 个字段、样例按钮、✦；Esc 收起后焦点回到 ✦。
6. **结果表行名逐字一致**：中英行名、列头与本书“计算”“样例 MA-44”两节逐字一致，加项行写“加：购置成本” / “Add: acquisition cost”，外购送货天数写“—”；组件测试逐行断言中英行名。
7. **文案出处**：PR 正文列出本页每个中英标签所在的 `-labels.ts` / `-labels-en.ts` 的 `path:line`（`gs.*` 与 `shell.gradualSupply`），评审逐条对照本书；写死的计数按 P3、P3′ 逐条回应，不留旧值。

### 代码可读性（进入验收 #17）

照 FAMA-71“代码可读性”表，数值不变：每个新增或改动的函数 ≤ 80 行、嵌套 ≤ 3 层；每个新文件 ≤ 250 行（figures 另立 `figures-ma44.ts`）；计算、论断、句子、字段、schema 分文件。**测试文件也 ≤ 250 行**，**超过 200 行即在 PR 中标出**。按 MA-43 在 `836feb54` 上的实测：HTTP 测试 `ai-interpret-ma-s85-safety-stock.test.ts` 211 行、接线测试 `packages/core/test/application/safety-stock-interpret.test.ts` 214 行已超过 200；`textbook-sample-ma43-gui.slow.test.ts` 184 行、`ma43-safety-stock.test.ts` 120 行、`demo-answer-cases-safety-stock.ts` 42 行。本页字段少、表只有一张，预计不超；**接近 200 即按职责拆分**，不要写到 250 再拆。另加：

| 要求 | 规则 | 验收方式 |
| --- | --- | --- |
| 重复 | 舍入与格式化复用 `roundedUnits` 与 `fixed`，平方根复用 `integerSquareRoot`；页面骨架只用 BL-45 的共享导出；两列走同一个计算函数（参数 f），不写两遍；不新增 `gcd` 与平方根 | PR 附 `git grep -c -e "export function roundedUnits(" -e "export function integerSquareRoot(" -e "export function firstFieldReason(" -e "function gcd" <head> -- packages` 前后对比（不增加）；`git grep -n -e "useSearchParams" -e "function firstFieldReason" -e "function blockedReason" -e "function answeredKey" <head> -- packages/web/src/gradual-supply` 为 0 行 |
| 共享常量 | 若须新增被多个路由导入的共享常量或小模块，加入 `copyPerImporter`（`packages/web/vite.config.ts:14`，CHUNK-01，D974），并先在 bundle 报告确认 | PR 附 bundle 报告 |
| 命名 | 函数与常量前缀 `gradualSupply`（如 `calculateGradualSupply`、`gradualSupplyClaims`），类型前缀 `GradualSupply`，文件与目录 `gradual-supply*`，✦ 范围 `gradualSupply`；页面文案键前缀 `gs.`，id 前缀 `gs-`，导航键 `shell.gradualSupply`；字段键用上表英文业务名，不用 `Km`、`Ub` 缩写 | 组件测试断言 `gs.*` 中英键集合相同；PR 附 P1 命令在 head 上的输出 |
| 常量 | 常量只定义一次，calc 与 claims 共用时从一处导出（如字段顺序、比率单位 10,000） | 评审在 `core/src/contracts/gradual-supply*.ts` 中检索同名 `const`，不得在两个文件中都有定义 |
| 精确比较 | 论断与整组规则只用 bigint 与分数；含平方根的比较移项平方后判号；不比较显示文本、不用浮点 | PR 附 `git grep -n -E "toFixed|parseFloat|Math\.round|Math\.sqrt|Math\.pow|Number\(" <head> -- packages/core/src/contracts/gradual-supply*` 为 0 行；e、f、t、x1、x3 用例断言 |

热点文件只追加并在 PR 写明。

## 冲突域

- **专属文件**：页面 `web/src/gradual-supply/`；契约 `core/src/contracts/gradual-supply*.ts`（主文件、`-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；应用层 `core/src/application/gradual-supply.ts` 与 `ai-interpret-scopes/gradual-supply.ts`；演示 `infra/src/demo-ai-gradual-supply.ts`；标签 `web/src/ai-interpret/interpret-labels-gradual-supply.ts`；样例 `core/src/textbook/ma44-gradual-supply.ts`、`ma44-gradual-supply-contrasts.ts`、`gradual-supply-types.ts`、`figures-ma44.ts`；D990 用例文件、E2E、走查支持文件、HTTP、场景与页面测试（文件名见上文）。
- **教材共享面、共用文件**：（都只追加）见“目录位置与分组”“登记点”“导航”“菜单图标”各条；`packages/web/src/ui/labels.ts`；`packages/web/src/app/icons.tsx`；`design/tasks/UI-23-evidence/nav-icons.json` 与 UI-23 计数行；contracts 子路径三处、`demo-answer-cases.ts`、`textbook-walkthrough-samples.ts` 与 MA 走查慢测 `-gui-2`、`scripts/test-shard-weights.json` 末尾（`836feb54` 上最后一键 `:1444`–`:1445` 之后、`:1446` 的 `}` 之前；D821：新键追加在末尾，不改已有键）。
  - **范围数硬编码**：`836feb54` 上 `toHaveLength(112)` 共 16 处，都在 `packages/infra/test/http/` 下：`ai-interpret-fa-s77-lessor-lease.test.ts:114`、`ai-interpret-fa-s79-business-combination.test.ts:118`、`ai-interpret-fa-s80-fair-value-measurement.test.ts:123`、`ai-interpret-fa-s81-defined-benefit-plan.test.ts:128`、`ai-interpret-fa-s82-equity-method-transition.test.ts:115`、`ai-interpret-fa-s83-sale-leaseback.test.ts:44`、`ai-interpret-fa-s84-variable-consideration.test.ts:47`、`ai-interpret-fa-s85-customer-loyalty-points.test.ts:50`、`ai-interpret-ma-s78-lease-or-buy.test.ts:106`、`ai-interpret-ma-s78-option-valuation.test.ts:116`、`ai-interpret-ma-s79-short-term-financing.test.ts:108`、`ai-interpret-ma-s79-sustainable-growth.test.ts:101`、`ai-interpret-ma-s80-portfolio-risk.test.ts:100`、`ai-interpret-ma-s81-convertible-bond.test.ts:112`、`ai-interpret-ma-s82-project-sensitivity.test.ts:128`、`ai-interpret-ma-s83-managerial-statement-analysis.test.ts:123`。①② 各把它们改为实际值（只有本项合并时 113，①② 都合并后 114）。
  - **demo-answer 搜索清单**：见“回答上界登记”；本书不指定文件，规则见 `design/tasks/S86.md:58`。
  - **用户文档**：`docs/user/teaching-samples.md` 在 FAMA-92 计数行（`:116`）之后加“FAMA-95 / MA-44 起样例共 N 个”，在目录行数说明（`:141`）之后加“MA-44 起公司页有 N 行样例目录”一行（MA-44 在“营运资本管理”组 MA-43 之后），表格在 MA-43 行（`:235`）之后加 MA-44 行；`docs/user/ui-guide.md` 在 `:249` 之后加一行；`docs/user/ai.md` 在 `:126` 之后加一行；`docs/user/management-accounting.md` 在保险储备节（`:213`–`:222`）之后、信用政策节（`:224`）之前加 `## 陆续供应与自制外购 \`#/management/gradual-supply\``，写入口、输入、1 条整组规则、两个论断、教学样例与对照（a、b、e、t、x1），并写一句与 MA-20（基本模型）、MA-10（不含存货成本）的区别。N 为合并时实际值。**逐行检查句末不被截断**。
- **rebase 自查清单**：（S84 行动项 1、6）本项会写序号或“right after”的测试标题与注释如下；后合并者 rebase 时逐条核对，PR 正文写“rebase 自查”一行并列出改了哪些：
  - **rebase 解决冲突后，把每个共用文件与 base 对比**（`git diff <base> -- <file>`），逐处检查接缝处是否丢行（S84 的 #1228 在 `demo-answer-search-scopes.ts` 丢过闭合行）。
  - **后合并者 `git grep` 所有计数改为实际值**（`toHaveLength`、样例数、目录行数、序号），不信 git 的静默合并。PR 附 P3、P3′ 在最终 head 上的输出。
  - 新测试 `packages/core/test/application/gradual-supply-interpret.test.ts`（照 `safety-stock-interpret.test.ts`）：文件头注释照 `:4` 写 “registry right after `safetyStock`”，用例标题与断言照 `:186`、`:190` 写 “right after `safetyStock`” 与 `kinds.indexOf("gradualSupply")` = `kinds.indexOf("safetyStock") + 1`。**① 先合并时三处都改为 ① 的范围名**；本项先合并时由 ① 改它自己的同类断言，本项不动。
  - 新 HTTP 测试照 `ai-interpret-ma-s85-safety-stock.test.ts:112`–`:114` 只写 “right after safetyStock” 与 `kinds[indexOf - 1]`，**不写 “the Nth interpret scope”**（已有文件中带序号的标题如 `ai-interpret-fa-s85-customer-loyalty-points.test.ts:48` “111th interpret scope” 不改）。① 先合并时改为 ① 的范围名。
  - P3′ 的 16 个文件：范围数改为实际值。
  - `packages/infra/test/http/demo-textbook.test.ts:205`（样例数）、`:75`（顺序串）、`:263`（分组）、`:285`（分节计数）、`:188`–`:190`、`:520`–`:521`（路由与来源表）：按实际值与目录顺序。
  - `catalogue.ts`、`demo-textbook.ts` 的 FAMA-95 注释写“after MA-43's page”，不写序号；MA 走查用例名 `walkthrough-ma-15` 以合并时 `-gui-2` 的实际末号为准。
  - UI-23 映射表序号与计数行（`:174`、`:176`）、`docs/user/*` 中的 N：按实际值。
- 与 S86 ①（FAMA-94，FA-46）并行：允许（`design/tasks/S86.md:57`）。两项导航不在同一子组，图标插入点不同，走查文件不同（本项在 MA 走查 `-gui-2`），`catalogue-fa.ts` 只 ① 改、`catalogue-ma.ts` 只本项改，都不加迁移。**后合并者 rebase**：保持“登记顺序”与目录顺序 “… FA-45 MA-43 FA-46 MA-44 FA-37”，并把样例、范围、导航与用户文档中的 N 改为实际值（①② 都合并后 90 / 114 / 110）。
- **与 S86 ③**（Backlog 47）：只影响搜索文件一行，见“回答上界登记”。
- **不改**：MA-10、MA-20、MA-43 及其他已有页面与契约；`web/src/ai-interpret/` 共用代码（除追加本页登记）；`interpret-button.tsx`；`management/calculator-page.ts` 与 `management/calculator-results.tsx`（接口不够用时停下报 PO）；`integer-square-root.ts` 与 `exact-decimal.ts`；`docs/demo/**`；`packages/web/src/theme/tokens.css`（Noto Sans SC 只在本地量测时临时加，不提交）。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例 18 个值，与 a、b、c、e、f、g、h、t、o、x3、w、w2、w3 的结果与论断逐值相符；平方根按 MA-20 写法半分进位（g、h、t）；随机性质测试（固定种子）断言最高库存 < 经济批量、年批次 × 经济批量 = D、TC = 2KD ÷ Q、宽度在界内 | 契约单测 |
| 2 | **字段**：n1–n10 照上表；先 trim 再查长度；D 为整数（`3600.5`、`3600.0` 为 `invalid`）；`-0`、`1e3` 为 `invalid`；上下界合法、越界 `out_of_range`；页面与 schema 互相接受 | 契约单测、组件测试 |
| 3 | **整组规则与论断**：`output_not_above_usage`（x1、x2 阻断，x3 允许）；唯一判定在 `gradual-supply-claims.ts`，用精确值；6 个组合各有固定见证；t 显示相同而 `cheaper = make` | 契约单测 |
| 4 | **三端措辞**：只含“说”的内容；**禁词检查覆盖回答全文**（6 个组合 × 中英，教学开），页面上的论断检查只覆盖论断句；Claim 渲染清单、方法句、事实句、教学段、舍入脚注中英逐行对应，与复算脚本逐字一致 | 组件测试、演示测试、D990 测试 |
| 5 | **✦ 与 HTTP**：新范围后共 113 项（①② 都合并后 114），P3′ 的 16 个文件同步；严格 8 键；字段错误 → 400，整组规则 → 200 与 `invalid`，模型调用都 0 次；白名单 3 键（`make` 9 键、`buy` 8 键、`claims` 2 键）；隐私断言 | HTTP 测试 |
| 6 | **回答上界**：搜索覆盖 6 个组合；结构上界精确断言（中 463 / 中 + 原理 653 / 英 764 / 英 + 原理 1,161）；合法实测最大长度在 PR 分列；搜索文件在 Backlog 47 合并后按当时有效 CI 计时取最少者（加入前未超 12 s），PR 写出该文件加入前后的 CI 耗时与 run 号 | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改、第 i 行；Tab 顺序；1 个 `numeric`、7 个 `decimal`；Esc 回焦点；✦ 阻断用共享 `blocked=`，顺序 pending → 结果 → 整组规则 → 点名第一个字段，无手写 `disabled`；骨架只用 BL-45 的导出 | 组件测试、PR 附 P 检索 |
| 8 | **换公司重置**：共享骨架；自有延迟加载往返用例 | 组件测试 |
| 9 | **✦ AI 入口与 AI 解读**：页面结果区有可见的 ✦ 入口（Tab 可达、Enter 打开）；样例计算后打开面板得到 AI 解读，回答以本语言引用 3,000.00、60.00、1,440.00、12,240.00、300.00、240.00、14,640.00，含方法句与两句 Claim 原文；步骤 4 改变输入后论断与回答随之变化（b 引用 9,000.00、15,120.00 与 `buy` 句）；步骤 5 整组规则阻断、步骤 6 点名字段的阻断可见；中文 / 红、英文 / 绿两个 E2E 用例全部步骤通过 | CI 链接 |
| 10 | **教材共享面**：目录条数、MA-44 在 MA 节“营运资本管理”组 MA-43 之后、分节计数 `["MA", 44, 21]`、顺序串、来源表、路由表、导航数与用户文档按合并时实际值同步；P3–P6 逐条回应；**rebase 自查清单逐条核对** | 契约测试、PR 正文 |
| 11 | **导航、图标与搜索**：“预算与规划”子组在保险储备之后新增一项；新图标在 `icons.tsx` 与 `nav-icons.json` 中一致（UI-23 t1 通过）；nav-search ±0 | App 测试、UI-23 测试、bundle 报告 |
| 12 | **走查慢测**：`walkthrough-ma-15` 在 `textbook-walkthrough-ma-gui-2.slow.test.ts` 末尾，步骤与 390 px 矩阵在 CI 通过；单个用例不超过 60 s（D1134）；该文件 ≤ 250 行 | CI 链接、PR 正文 |
| 13 | **D1253 自查与 390 px**：往返与窄屏量测结果附在 PR 正文（按 Noto Sans SC、真实 Chrome），样例中英文下表格无横向滚动、w、w2 下只在 `.scroll-hint` 容器内滚动、页面不溢出；列头词间换行，值单元格 `nowrap`，项目列 8rem | PR 正文 |
| 14 | **预算**：预算串通过，两次 run 链接（读键、带预算）；MA-20、MA-43 路由都 ±0 | bundle 报告、PR 正文 |
| 15 | **独立 QA**：走查样例与 a、b、e、t、g、o、x1、x3、w、n3，确认“陆续供应”“生产准备成本”“日产量”“最高库存”“存货相关总成本”“购置成本”的说法与教材一致；外购按基本模型、自制按陆续供应模型；t“显示相同、判断不同”与 o“Kc 显示 0.00”读者能从口径与脚注理解；与 MA-10、MA-20、MA-43 不混淆；表格行名与本书逐字一致；侧栏新图标在浅色与深色下可辨 | QA 回执 |
| 16 | **界面可读性 7 条**：评审逐字对照标签、行名、论断句与本书，并查看中文 / 红、英文 / 绿截图 | 慢测、组件测试、PR 截图与正文、评审 |
| 17 | **代码可读性**：FAMA-71 表 + 本书五条补充；测试文件 ≤ 250 行，> 200 行的在 PR 标出；评审逐条核对 | PR 正文、评审 |
| 18 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②）；PR 首次推送即带“## AC / DoD”一节；“rebase 自查”一行 | PR 正文 |

## 性能·预算

- **性能**：纯计算；两列各 6 次整数开方；解读请求服务端 < 50 ms（不含 AI）。
- **预算**：按 D1324，每个页面项首屏 gzip Δ ≤ +200 B **且**原始 Δ ≤ +600 B；154,700 B 硬上限与 D1076 ④ 不变。其余各项以 MA-43 实测为基础（#1238：首屏 +81 / 原始 +326；route +46,101、chunk +7,839、CSS +549、interpret-panel +295、Companies +7）。MA-43 已用 BL-45 的共享骨架，口径相同。**开工时在实际 base 上先跑一次不带预算的 bundle 报告重读各键**，额度不放宽：

  | 项 | 预算 | 说明 |
  | --- | --- | --- |
  | 首屏 gzip | ≤ +200 B | D1324。导航一项 + 路由登记 + 标签键 + 图标路径（32 字符，MA-43 为 41 字符）；**预测约 +80** |
  | 首屏原始 | ≤ +600 B | D1324，`--first-screen-raw +600`；**预测约 +320** |
  | 新路由 `GradualSupply.tsx`（route） | ≤ +47,000 B | MA-43 +46,101；本页字段少 5 个、只有一张表，但多平方根与三方比较；预测 +40,000 至 +46,000 |
  | 新路由 chunk | ≤ +8,000 B | MA-43 +7,839 |
  | 页面 CSS `assets/GradualSupply.css` | ≤ +600 B | MA-43 +549 |
  | 公司页 `Companies.tsx`（route、chunk 各一） | ≤ +16 B | 目录一行；MA-43 实测 +7 |
  | 面板 `interpret-panel.tsx`（route、chunk 各一） | ≤ +300 B | 标签登记一行与本范围 ✦ 披露原文；先例 MA-43 实测 +295。**超出即停下报 TL** |
  | MA-20、MA-43 路由 | **±0** | 本页不导入它们的模块（`integer-square-root.ts` 是共用模块，不是 MA-20 页面模块） |
  | nav-search | ±0 | 不加别名 |
  | 其他 | ±0 | 未列出的 route 与 chunk 一律 ±0（`scripts/measure/README.md:73`） |

- **预算串**：

  ```text
  --first-screen +200 --first-screen-raw +600 --route src/gradual-supply/GradualSupply.tsx=+47000 --chunk src/gradual-supply/GradualSupply.tsx=+8000 --chunk assets/GradualSupply.css=+600 --route src/companies/Companies.tsx=+16 --chunk src/companies/Companies.tsx=+16 --route src/ai-interpret/interpret-panel.tsx=+300 --chunk src/ai-interpret/interpret-panel.tsx=+300
  ```

  键以读键 run 报告为准；额度不变。先不带预算跑一次读出准确键（那次即实测），再带预算跑；两次 run 链接贴进 PR。①② 并行时各自对自己的 base 取证，后合并者 rebase 后重跑。
- **风险与停下条件**：`integer-square-root.ts` 已被 MA-20、MA-26 导入（`integer-square-root.ts:1`–`:2` 的 D1236 注释），本页加入第三个导入者；若因此出现新的共享 chunk 或 MA-20 / MA-26 路由变化，**停下报 PO**，按 D974 评估是否加入 `copyPerImporter`。**实测超过任一项、MA-20 / MA-43 路由非零、或出现任何未列出的新 chunk，即停下报 PO**（interpret-panel 一项报 TL），报告实测值；**不缩短用户可见文字、不压缩图标路径、不删图标**来凑预算。
- **基线命令**：（本地，开工与提交前；Demo 窗口内只跑非 Vitest 项）`npm run typecheck`、`node scripts/slot/preflight.mjs --root .`、`npm run check`、`node scripts/gen-decisions-index.mjs --check`；测试用 `npm run test:changed`；新测试文件在 `scripts/test-shard-weights.json` 末尾登记（`node scripts/ci.ts weights-check`，Demo 窗口内改由 CI 取证）。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python 标准库（`fractions.Fraction`、`math.isqrt`，另用 `decimal` 旁证）独立复算：金额与每日数量为分、比率为 0.01% 的整数。

- 脚本与输出：[`FAMA-95-evidence/recompute-fama95.py`](FAMA-95-evidence/recompute-fama95.py) 与 `recompute-fama95.out.txt`，**与本书同一 PR 入库**。复跑：Windows 先设 `PYTHONIOENCODING=utf-8`，在 `FAMA-95-evidence/` 下运行 `python recompute-fama95.py > recompute-fama95.out.txt`；`git diff --no-index --ignore-cr-at-eol` 与入库版无差异；随机段种子 `random.Random(95)`；末行 `ALL MATCH`。
- **平方根的舍入规则**：√x 显示到 0.01，半分进位；算法同 MA-20（`economic-order-quantity-calc.ts:99`、`:108`）：`(isqrt(⌊x × 10⁶⌋) + 5) // 10`。脚本对每个平方根另用 `decimal`（精度 60、`ROUND_HALF_UP`）核对，39,930 个值一致。
- 输出覆盖：样例表 18 个值与论断；6 个组合见证 a、b、c、e、f 与对照 g、h、t、o、x3，**逐值断言每格与两个论断**；整组规则 x1、x2、x3；字段错误 n1–n10 与合法边界；宽度上界与见证 w、w2、w3（各占位上界）；随机段 4,000 组的 6 个组合、整组规则计数、宽度越界 0 组、`decimal` 旁证不一致 0 组，每组断言最高库存 < 经济批量、年批次 × 经济批量 = D、TC = 2KD ÷ Q；D990 结构上界、`NEVER` 清单对回答全文的检查与样例、a、b、c、e、f 的回答长度及样例、b 的全文。显示值、计数、上界都由 `check()` 锁定，漂移即 `MISMATCH`。图标路径不在脚本内。
- 随机段只证明可达取值与界值，不作测试依据；开发者的单测须独立实现，不复制脚本。实现措辞若改动，须同步改脚本并重跑。

## 不在范围

- 数量折扣；允许缺货；保险储备与再订货点（MA-43、MA-20 已有）；
- 需求不确定；多品种联合生产或订货；外购也陆续到货；
- 批量取整与自定批量比较（MA-20 已有）；
- 推荐采用自制或外购；不含存货成本的相关成本比较（MA-10 已有）；与库存模块、生产或采购单联动；
- MA-10、MA-20、MA-43 页面与契约（都不改）；
- 读账取数；生成凭证、过账；迁移。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1353 | FAMA-95 MA-44 陆续供应和使用的经济订货量与自制外购（S86 ②）（TL 分配编号；范围由 S86 定，设计由 PO 决定，随本书 PR 评审）：<br>① **范围**：自制按陆续供应模型、外购按基本模型，各求单位储存变动成本、经济批量、每批送货天数（只自制）、最高库存、平均库存、年批次、存货相关总成本，加购置成本比较总成本；**自制外购比较在范围内**（教材本节标准题；外购列即基本模型，给出与基本模型的对比）；路由 `/management/gradual-supply`，目录 `web/src/gradual-supply/`，文案键前缀 `gs.`，导航在“预算与规划”子组保险储备之后，侧栏名“陆续供应与自制外购”，图标“斜升的锯齿”（32 字符，D1292 ③）；样例 MA-44（D 3,600，d 10，r 20%，Km 600，Um 3，p 50，Kb 10，Ub 4；自制 Q 3,000.00、TC 1,440.00、总成本 12,240.00，外购 Q 300.00、TC 240.00、总成本 14,640.00，`make` / `yes`，每个显示值精确），加入 MA 节已有组“营运资本管理”（MA-43 之后），MA 组数仍为 21；只有本项合并时样例 89、范围 113、导航 109，与 S86 ① 都合并后 90 / 114 / 110；不加迁移；<br>② **字段**：8 个，均必填；D 整数 1–9,999,999，r 两位小数 0.01–100.00，其余两位小数 0.01–999,999.99；Kc = 单位成本 × r；字段规则照 MA-43；<br>③ **计算**：精确计算，每个显示值由精确值只舍入一次；有理值半分远离零，平方根值照 MA-20 用 `integerSquareRoot` 半分进位到 0.01；批量不取整；总成本恰为两项显示值之和；舍入脚注 `gs.rounding` 始终显示；不新增 `gcd` 与平方根；<br>④ **整组规则**：output_not_above_usage（日产量 ≤ 每日耗用量），命中即 200 与 `invalid`，模型调用 0 次；✦ 原因 `gs.outOfScope`；<br>⑤ **论断**：`cheaper`（精确总成本 `make` / `buy` / `same`）与 `tradeOff`（一方购置成本低、另一方存货相关总成本低为 `yes`），6 个组合都可达，各有见证（样例、a、b、c、e、f）；t 显示相同而精确不同；本页只说总成本“低于 / 相同”，不推荐自制或外购；<br>⑥ **登记顺序** `safetyStock` → S86 ① → `gradualSupply`；目录顺序 “… FA-45 MA-43 FA-46 MA-44 FA-37”；`catalogue-ma.ts` 只本项改；后合并者 rebase、把共用文件与 base 对比查接缝丢行、`git grep` 所有计数改为实际值（含 16 个 `toHaveLength(112)` 文件）；搜索文件不在本书指定：Backlog 47 合并后再加 `splitSearchScopes` 一行，取当时 D1179 有效 CI 耗时最少的文件（① 先加入则重看样本），加入前超 12 s 即停下报 TL/PO，PR 写出前后耗时；MA 走查用例 `walkthrough-ma-15` 加在 `textbook-walkthrough-ma-gui-2.slow.test.ts` 末尾，该文件 ≤ 250 行；<br>⑦ **页面骨架**用 BL-45 的共享 `CalculatorResults`、`firstFieldReason` 与 `useSampleDeepLink`，不复制；✦ 阻断顺序 pending → 有结果无原因 → 整组规则 → 点名第一个字段；`id="gs-results"`；结果表 3 列 9 行，外购送货天数“—”，加项行“加：”/“Add:”；390 px 按 D1343 / D1344：样例中英表格都不横向滚动，只有 w、w2 允许在 scroll-hint 容器内横向滚动、页面不溢出，列头词间换行、值单元格 `nowrap`、项目列 8rem，开发在本地按 Noto Sans SC 与真实 Chrome 量测；样例滚动即停下报 TL/PO，不预先加 D1350 的 4 px 内边距；<br>⑧ **D990**：结构上界 中 463 / 中 + 原理 653 / 英 764 / 英 + 原理 1,161，余量 39；开头句同 MA-43；禁词检查覆盖回答全文，页面上的论断检查只覆盖论断句；禁词含“建议”“最优”“最佳”“数量折扣”“缺货”“保险储备”；超过上限即停下报 PO，不缩短措辞；<br>⑨ **预算**（D1324）：首屏 gzip ≤ +200 B 且原始 ≤ +600 B；route ≤ +47,000 B、chunk ≤ +8,000 B、`assets/GradualSupply.css` ≤ +600 B、Companies ≤ +16 B、interpret-panel ≤ +300 B（MA-43 先例 +295；超出报 TL），MA-20、MA-43 路由 ±0，其余 ±0；超出或出现新 chunk 即停下报 PO；<br>⑩ 独立 QA 需要；D1253 ①② 都适用；可见 ✦ 入口与 AI 解读写入验收（#9）；界面可读性与代码可读性是评审项（#16、#17）；教学样例 E2E 中文 / 红、英文 / 绿各一；权重新键按 D821 追加在末尾；测试文件 ≤ 250 行，> 200 行在 PR 标出；PR 首行“任务书：design/tasks/FAMA-95-gradual-supply-eoq.md @ <sha>”（规则 22），首次推送即带“## AC / DoD”；不做数量折扣、缺货、保险储备、批量取整、推荐与过账；不改 MA-10、MA-20、MA-43 | 场景 | S86；S84 “S85 候选”MA-43 候选 B；TL 分配；本书；`FAMA-95-evidence/`；FAMA-49（D1142，MA-20）；FAMA-93（D1348，MA-43）；BL-45（D1349）；D1343；D1344；D1350；D1324；D1342；D1280 ①②③；D1292 ③；D990；D1179；D1253；D1236；D1134；D821；D974 |
