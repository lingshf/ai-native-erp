# FAMA-92 客户额外购买选择权（奖励积分）：交易价格分摊与积分收入（FA-45）

- 来源：S85 槽位 ①，范围由 **D1346** 定（[S84](S84.md)“S85 候选”与 D1346，随 S84 评审 PR [#1234](https://github.com/lingshf/ai-native-erp/pull/1234) 入库；该 PR 合并前见 `origin/docs-s84-review-retro` 上 `design/tasks/S84.md:116`（D1346）、`:185`–`:201`（S85 候选）、`:179`–`:182`（S84 回顾行动项 1–4））。设计决定 **D1347**（TL 分配编号；题目由 D1346 定下，设计由 PO 决定，随本书 PR 评审）。样例号 FA-45；任务书号 FAMA-92。题目：CPA《会计》“收入”章的**客户额外购买选择权**（奖励积分）：销售商品时授予客户奖励积分，积分向客户提供了一项重大权利，构成单项履约义务；交易价格按商品与积分单独售价的相对比例分摊，分摊至积分的部分先作为合同负债，在积分兑换时按兑换进度确认收入。
- **排期**：S85 槽位 ①，与 ②（FAMA-93，MA-43 保险储备，D1348，✦ 范围 `safetyStock`、路由 `/safety-stock`、文案键前缀 `ss.`）**并行**；③ Backlog 45（✦ 解读页共用骨架，任务书 `design/tasks/BL-45-interpret-page-skeleton.md`，不占决定号）**先合并**。①② 都在 Backlog 45 合并后才开工写页面，并直接使用“Backlog 45 的共享骨架（见 BL-45 任务书）”，不再从 FA-43 / FA-44 复制 Workspace / blockedReason / answeredKey 骨架（S84 回顾行动项 4，`origin/docs-s84-review-retro` 上 `design/tasks/S84.md:182`）。两项可同时开发，后合并者 rebase 并按实际值改写计数（见“冲突域”）。
- 基线：main `cc4bd654`（#1233 合并后，含 S84 的 FA-44 #1231 与 MA-42 #1228）。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。**开工与 rebase 时须在实际 base（Backlog 45 合并后）上重核全部行号**；Backlog 45 会改动 FA-43、FA-44、MA-42 等页面目录，本书引用这些页面的行号届时多半移动，以实际 base 为准；不符时停下报 PO。
- **开工条件**：本书 PR 已合并；**Backlog 45 已合并**（共享骨架按 BL-45 合并后的实际导出使用，本书不预设其名称）。首屏按 D1324 判定（gzip Δ ≤ +200 B 且原始 Δ ≤ +600 B，见“性能·预算”）。
- 只计算，不过账，不加迁移（D685；迁移仍为 039，`packages/infra/migrations/sqlite/039-accruals.sql`）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1228、D1230、D1231 与 D1253 ①②（两项真实 Chrome 自查**都适用**）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-92-customer-loyalty-points.md` @ `<main 上的提交>`”（规则 22）。**PR 首次推送时正文就带“## AC / DoD”一节**，逐条列出本书验收 #1–#18，每条写证据或“待窗口”（S82 行动项）。
- 样例按钮统一措辞：“载入教学样例 FA-45” / “Load teaching sample FA-45”。
- 结构照 [FAMA-90](FAMA-90-variable-consideration.md)（FA-44 可变对价，`packages/web/src/variable-consideration/`）与 [FAMA-87](FAMA-87-project-sensitivity.md)（MA-40，整数字段的写法）：不带符号的两位小数字段与整数字段、整组规则（200 + `invalid`）、至多 4 列的结果表与两个精确论断，本页全都有。**凡本文没写的做法，一律照 FAMA-90 的对应小节与 FA-44 的实现**：字段规范化、20 字符规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式、三端措辞验收、复算脚本入库、bundle 取证、PR 正文写法、教学样例 E2E 与 FA 走查写法。页面骨架（工作区、✦ 阻断原因与已回答键）**只用 Backlog 45 的共享骨架（见 BL-45 任务书），按 BL-45 合并后的实际导出**；FA-44 现有写法（`packages/web/src/variable-consideration/VariableConsideration.tsx:60` `blockedReason`、`:72` `answeredKey`、`:87` `Workspace`）只作行为参照，不复制。✦ 原因与样例深链**直接用** `packages/web/src/management/calculator-page.ts` 的 `firstFieldReason`（`:20`–`:29`）与 `useSampleDeepLink`（`:35`–`:48`）（D1298；FA-44 的导入见 `VariableConsideration.tsx:12`），若 BL-45 已把它们并入共享骨架，则按 BL-45 的导出用；`thisMonth` 与 `closedPanel` **只导入，不复制**（`VariableConsideration.tsx:4`、`:27`）；**不改** `packages/web/src/ui/this-month.ts` 与 `calculator-page.ts`。
- **登记顺序**：`workingCapitalFinancing` 是 `cc4bd654` 上各登记处的末项（如 `packages/core/src/contracts/ai-interpret.ts:477`–`:481`，数组结尾 `:482`）。本项 `customerLoyaltyPoints` 追加在它之后，② 的 `safetyStock` 再排在本项之后。② 先合并时，本项 rebase 插到 `workingCapitalFinancing` 与 `safetyStock` 之间。
- **与 FA-21、FA-44 的主要不同**：
  - **8 个字段**：合同价款、商品单独售价、授予积分数、每积分单独售价、预计兑换率、截至期末累计已兑换积分、期末预计兑换积分总数、以前期间已确认的积分收入；金额与比率为不带符号的两位小数，三个积分数为不带符号的整数（本页第一次在 FA 计算器中出现整数字段，写法照 MA-40）。
  - **结果有两张表**：交易价格分摊表（2 行 + 合计行，4 列）与积分收入表（6 行，2 列）。
  - **3 条整组规则**，依次判定（见“计算”）；命中即 200 + `invalid`，模型调用 0 次。
  - **两个论断**：`allocation`（`discounted` / `atStandalone` / `premium`）与 `redemption`（`none` / `partial` / `complete`）；9 个组合全部可达，各有固定见证；都按**精确值**判定。
  - **舍入差的固定脚注**：分摊表两行、两行比例与合同负债各自舍入，相加可能与合计或上两行相减差 0.01（见证 r1、r2）。
  - FA-21 把交易价格按单独售价分摊到用户列出的履约义务，单独售价由用户直接输入，分摊用最大余额法使各份之和恰等于交易价格（`packages/web/src/revenue/revenue-recognition-labels.ts:16`），不处理奖励积分；FA-44 只确定交易价格，不分摊、不确认。本页的分摊对象固定为商品与积分两项，积分的单独售价由兑换率推出，并按兑换进度确认积分收入，见“与已有页面的区别”。
  - FA-45 加入 FA 节已有的“收入”组（FA-44 之后），**FA 组数不变，仍为 29**。

## PO 已定

以下 5 条由 PO 在本书中定下（D1347），开发中不改；评审若改，须同步改本书与复算脚本并重跑：

1. **积分的单独售价由输入推出**：积分的单独售价 = 授予积分数 × 每积分单独售价 × 预计兑换率，精确计算；用户输入的是每积分单独售价与预计兑换率，不直接输入积分的单独售价（教材题面的给法）。
2. **分摊不用最大余额法**：分摊表两行与两行比例各由精确值舍入一次，相加可能与合计差 0.01（r1、r2），用始终显示的固定脚注说明。不照 FA-21 的最大余额法，是因为本页的分摊额还要乘兑换进度得积分收入，若先按最大余额调整显示值，积分收入就不再是“精确值舍入一次”。随机段中分摊表与比例的显示差都为 0（只在恰为半分时出现，由固定见证 r1、r2 覆盖），合同负债有 95 / 1,749 组差 0.01。
3. **以前期间已确认的积分收入由用户输入，且不得超过精确的累计应确认额**：本页不处理收入冲回（预计兑换总数调高后累计额可能低于以前已确认额）。比较用精确值，所以把显示的累计额 4,109.59 原样填作“以前期间已确认”会被阻断（x3：精确累计额 4,109.589…），本期收入因此总不为负，且“本期 = 累计 − 以前期间”在显示值上恰好成立。
4. **预计兑换率与期末预计兑换总数分开输入**：前者用于签约时的分摊（积分单独售价），后者用于期末的兑换进度；两者在教材续题中本就不同（样例 95% 即 9,500 分，第二期 t 预计总数改为 9,700 分）。本页不要求两者一致，只要求预计兑换总数不超过授予积分数（规则 1）。
5. **样例数字**：下表数字由 PO 定下（教材常见题型：售价 100,000 元，授予 10,000 分，每分 1 元，预计兑换 95%）；样例分摊额不是整数（91,324.200913…），用于展示“各值舍入一次”的写法；`discounted` 与 `partial` 同时出现，适合作为讲解主线。

## 来由

- **难点**：CPA《会计》“收入”章“附有客户额外购买选择权的销售”。学生常错在四处：
  1. 把积分当作销售费用或预计负债，而不是单项履约义务，于是在销售时全额确认商品收入（样例 100,000 中只有 91,324.20 属于商品）；
  2. 积分的单独售价漏掉预计兑换率（样例 10,000 分 × 1 元 × 95% = 9,500，不是 10,000）；
  3. 按积分单独售价直接扣减，而不是按相对比例分摊（样例积分分得 8,675.80，不是 9,500）；
  4. 兑换进度的分母用授予积分数，或预计兑换总数变化后不做累计追补（样例 8,675.80 × 4,500 ÷ 9,500 = 4,109.59；第二期按新的预计总数 9,700 重算累计额再减以前期间已确认额）。
- **现状缺口**：`cc4bd654` 上实跑。
  - P1：`git grep -n -I -e "customer-loyalty-points" -e "customerLoyaltyPoints" -e "CustomerLoyaltyPoints" -e '"clp\.' -e "clp-" cc4bd654 -- packages scripts docs/user` 为 **0 行**；路由、✦ 范围名、文案键前缀 `clp.` 与 id `clp-` 都未被占用。`git grep -n -I -w -e "FA-45" -e "fa45" -e "FAMA-92" -e "D1347" cc4bd654 -- packages scripts docs/user` 为 0 行。
  - P1′：`git grep -n -I -e "奖励积分" -e "额外购买选择权" -e "重大权利" cc4bd654 -- packages scripts docs design` 为 **0 行**；`积分` 在 `packages scripts docs/user` 中 0 行；`git grep -n -I -i -e "loyalty" -e "material right" cc4bd654 -- packages scripts docs/user` 为 0 行。
  - P1″：`单独售价` 只命中 FA-21 的页面与契约（`packages/web/src/revenue/revenue-recognition-labels.ts:16` 等 `revenue-recognition*` 文件）与 FA-21 任务书（`design/tasks/FAMA-41-revenue-recognition.md:13`、`:24`、`:41`），都是用户直接输入的单独售价，没有由兑换率推出的积分单独售价。
  - P2：✦ 范围 110 个（`git --no-pager grep -c "kind: z.literal(" cc4bd654 -- packages/core/src/contracts/ai-interpret.ts`）、导航 106 个入口（`git --no-pager grep -c "{ to: " cc4bd654 -- packages/web/src/app/navigation.ts`）、样例 86 个（`packages/infra/test/http/demo-textbook.test.ts:203`）；迁移末号 039。
- **与已有页面的区别**：都不改。
  - **FA-21 收入确认五步法**（`#/revenue-recognition`，`docs/user/ledger.md:186`–`:188`；任务书 `design/tasks/FAMA-41-revenue-recognition.md`）：用户列出若干履约义务并输入各自的单独售价，交易价格按比例分摊，最大余额法使各份之和恰等于交易价格（`revenue-recognition-labels.ts:16`），折扣与溢价都按比例分摊（`design/tasks/FAMA-41-revenue-recognition.md:41`）。本页把其中一种特殊的履约义务——奖励积分——单独展开：积分的单独售价由兑换率推出，分摊后还要按兑换进度确认积分收入并给出合同负债余额。两页同在“收入”组，本页可作 FA-21 的延伸练习。
  - **FA-44 可变对价**（`#/variable-consideration`，`docs/user/ledger.md:408`–`:417`）只确定交易价格，不分摊、不确认；本页的合同价款是已确定的交易价格，不含可变对价。
  - FA-44 是本书的结构样板，FA-21 是分摊口径的参照。

## 设计

### 口径（页面固定说明）

- 本页由合同价款、商品单独售价与积分的授予数、每积分单独售价、预计兑换率，算出积分的单独售价，把合同价款按商品与积分单独售价的相对比例分摊；再按截至期末累计已兑换积分占期末预计兑换积分总数的比例，算出累计应确认的积分收入、本期确认的积分收入与合同负债期末余额。
- **教学简化**：固定说明逐条写出。
  1. 合同只有两项履约义务：商品与奖励积分；商品在销售时交付；
  2. 积分的单独售价 = 授予积分数 × 每积分单独售价 × 预计兑换率，本页不另行估计；
  3. 积分收入按“已兑换积分 ÷ 预计兑换总数”的比例累计计算，预计兑换总数变化时在本期一次调整（本期 = 累计 − 以前期间已确认）；
  4. 以前期间已确认的积分收入由用户输入，不得超过本期末累计应确认的积分收入；本页不处理收入冲回；
  5. 本页不处理积分有效期、合同变更与积分转让，也不生成凭证；
  6. 每个值由精确值各自舍入一次：分摊表两行相加可能与合计相差 0.01，两行比例相加可能与 100.00 相差 0.01，合同负债可能与“分摊至积分 − 累计收入”的显示值相差 0.01；论断按精确值判定。
- 只计算，不读账，不生成凭证。

### 输入（8 个字段，都必填）

| 键 | 字段 | 中文标签 | 英文标签 | 范围 |
| --- | --- | --- | --- | --- |
| P | `contractPrice` | 合同价款 | Contract price | 0.01–999,999,999.99 |
| Sg | `goodsStandalonePrice` | 商品单独售价 | Goods stand-alone selling price | 0.01–999,999,999.99 |
| N | `pointsGranted` | 授予积分数 | Points granted | 整数 1–9,999,999 |
| u | `pointValue` | 每积分单独售价 | Stand-alone price per point | 0.01–99.99 |
| r | `expectedRedemptionRate` | 预计兑换率（%） | Expected redemption rate (%) | 0.01–100.00 |
| R | `pointsRedeemed` | 截至期末累计已兑换积分 | Points redeemed to date | 整数 0–9,999,999 |
| E | `expectedTotalRedemption` | 期末预计兑换积分总数 | Expected total redemptions at period end | 整数 1–9,999,999 |
| Q | `priorPointsRevenue` | 以前期间已确认的积分收入 | Points revenue recognised before | 0.00–999,999,999.99 |

- 页面顺序同上，分两组：“合同与分摊” / “Contract and allocation”（P、Sg、N、u、r）与“期末兑换” / “Redemption at period end”（R、E、Q）。
- **范围的取法**：积分数与每积分单独售价不取 999,999,999 与 9,999.99，否则积分的单独售价可达 10¹⁶ 元量级（22 字符），撑破任何表格；取 9,999,999 分 × 99.99 元 × 100% = 999,899,900.01，与金额上限同为 14 字符，商品与积分单独售价之和至多 `1,999,899,900.00`（16 字符），与 FA-44 交易价格同宽（见“宽度”）。三个积分数上限相同，所以规则 1、2 的比较不受范围影响。
- 5 个两位小数字段：至多 2 位小数，不带符号；3 个积分数字段：只接受数字（`/^\d+$/u`），带小数点即 `invalid`（`10000.5`、`5.0`）。先 trim 再查长度（20 字符规则）、正则、`required` → `invalid` → `out_of_range` 的判定顺序，**都照 MA-40** `packages/core/src/contracts/project-sensitivity-fields.ts`（`hundredths` 导入 `:2`，定义在 `packages/core/src/contracts/job-costing-field-rule.ts:6`；各字段下界与上界的表 `:18`–`:27`；错误码 `:43`，`MAX_TEXT` `:50`，trim `:52`，整数字段判定 `projectSensitivityFieldWhole` `:55`–`:56`，两位小数正则 `:59`，整数正则 `:60`，判定函数 `:67`–`:78`）。`-0`、`95%`、`1e3` 为 `invalid`；`" 0100000.5 "` 合法，规范值 100,000.50；`" 010000 "` 合法，规范值 10,000。
- 整数字段的格式错误提示用 `clp.issue.whole`，中英文逐字照 MA-40 的 `pjs.issue.whole`（`packages/web/src/project-sensitivity/project-sensitivity-labels.ts:40`，`-labels-en.ts:34`）：“请输入整数，最多 20 个字符。” / “Enter a whole number of at most 20 characters.”
- **字段错误用例**：

| # | 改动（其余同样例） | 结果 |
| --- | --- | --- |
| n1 | 合同价款清空 | `required`（✦ 点名“合同价款”） |
| n2 | 商品单独售价填三个空格 | `required`（trim 后为空） |
| n3 | 授予积分数 = `10000.5` | `invalid`（整数字段带小数点；提示 `clp.issue.whole`） |
| n4 | 每积分单独售价 = `-0` | `invalid`（不带符号） |
| n5 | 预计兑换率 = `1e3` | `invalid` |
| n6 | 合同价款 = 21 个 `1` | `invalid`（超过 20 字符） |
| n7 | 预计兑换率 = `100.01` | `out_of_range`（上限 100.00） |
| n8 | 期末预计兑换积分总数 = `0` | `out_of_range`（下限 1） |
| n9 | 授予积分数 = `10000000` | `out_of_range`（上限 9,999,999） |
| n10 | 每积分单独售价 = `0` | `out_of_range`（下限 0.01） |

- 合法边界：R = 0、Q = 0、r = 100 与 0.01、u = 99.99、P = 999,999,999.99、N = 9,999,999 都合法；P = 0、u = 100、Q = 1,000,000,000 为 `out_of_range`，R = `-1` 为 `invalid`（复算脚本逐条断言）。

### 计算

金额与每积分单独售价以分的 bigint、兑换率以 0.01% 的 bigint、积分数以 bigint 计算；分摊额、累计收入与合同负债都保持精确分数；每个显示值只在显示时舍入一次（半分远离零，复用 `packages/core/src/contracts/exact-decimal.ts:5` 的 `roundedUnits` 与 `:14` 的 `fixed`）。

1. 积分的单独售价 Sp = N × u × r ÷ 100%（精确）；单独售价之和 S = Sg + Sp。
2. 分摊至商品 G = P × Sg ÷ S；分摊至积分 A = P × Sp ÷ S（精确，G + A = P）；分摊比例 Sg ÷ S 与 Sp ÷ S，以百分数两位小数显示。
3. 累计应确认的积分收入 C = A × R ÷ E；本期确认的积分收入 I = C − Q；合同负债期末余额 L = A − C（都精确）。

- **整组规则**：依次判定，命中第一条即停；200 + `invalid` 带规则码，模型调用 0 次。
  1. `expected_exceeds_granted`：E > N（预计兑换的积分多于授予的积分）；
  2. `redeemed_exceeds_expected`：R > E（已兑换的积分多于预计兑换总数；兑换已超出预计时，用户应先把预计总数调到至少等于已兑换数）；
  3. `prior_exceeds_cumulative`：Q > 精确的 C（见“PO 已定”3）。
- 三条已够：E ≥ 1、P > 0、S > 0 由字段下界保证，不会除以 0；R ≤ E ≤ N 后 C ≤ A，L 不为负；规则 3 后 I 不为负。
- 宽度：S 至多 `1,999,899,900.00`（16 字符，见证 w）；其余金额至多 14 字符；比例与兑换率至多 6 字符（`100.00`）；积分数至多 9 字符（`9,999,999`）。

### 样例 FA-45

题面（`core/src/textbook/fa45-customer-loyalty-points.ts` 的 `story`）：某商场推行奖励积分计划，客户每消费 10 元获得 1 个积分，每个积分可在以后购物时抵减 1 元。本期销售商品 100,000 元（商品单独售价 100,000 元），授予客户 10,000 个积分；商场预计积分的兑换率为 95%。截至本期末，客户已兑换 4,500 个积分，商场预计将兑换的积分总数仍为 9,500 个。以前期间尚未确认积分收入。

输入：P 100,000；Sg 100,000；N 10,000；u 1.00；r 95；R 4,500；E 9,500；Q 0。

**交易价格分摊表**（标题“交易价格分摊” / “Price allocation”；列头 项目 / 单独售价 / 分摊比例（%） / 分摊的交易价格；英文 Item / Stand-alone price / Ratio (%) / Allocated price）：

| 项目 | 单独售价 | 分摊比例（%） | 分摊的交易价格 |
| --- | --- | --- | --- |
| 商品 | 100,000.00 | 91.32 | 91,324.20 |
| 奖励积分 | 9,500.00 | 8.68 | 8,675.80 |
| 合计 | 109,500.00 | 100.00 | 100,000.00 |

- 行名“商品” / “Goods”、“奖励积分” / “Loyalty points”、“合计” / “Total”；合计行“单独售价”格显示精确 S 的舍入值，“分摊比例”格固定 100.00，“分摊的交易价格”格显示合同价款 P（不是两行显示值之和）。
- 精确值：G = 91,324.200913…，A = 8,675.799086…；两行显示值之和恰等于 100,000.00，样例无舍入差。

**积分收入表**（标题“积分收入与合同负债” / “Points revenue and contract liability”；列头 项目 / 金额；英文 Item / Amount）：

| 项目 | 金额 |
| --- | --- |
| 累计应确认的积分收入 | 4,109.59 |
| 减：以前期间已确认的积分收入 | 0.00 |
| **本期确认的积分收入** | **4,109.59** |
| 分摊至积分的交易价格 | 8,675.80 |
| 减：累计应确认的积分收入 | 4,109.59 |
| **合同负债期末余额** | **4,566.21** |

- 英文行名依次为 Cumulative points revenue；Less: points revenue recognised before；Points revenue this period；Price allocated to points；Less: cumulative points revenue；Contract liability at period end。
- 扣减行带“减：” / “Less:”，与 FA-43、FA-44、MA-41 的写法一致（S81 回顾）；第 3、6 行为小计，加粗。
- 精确值：C = 4,109.589041…，L = 4,566.210045…。
- 论断：`allocation = discounted`（P 100,000 < S 109,500）；`redemption = partial`（0 < R 4,500 < E 9,500）。

### 对照用例

只改所列字段，其余同样例；数值都由复算脚本逐值断言（分摊表的 Sp、S、G、A 与两行比例，积分收入表的 C、I、L，与两个论断；Q 为输入）：

| # | 改动 | G / A（比例） | C / I / L | 论断 |
| --- | --- | --- | --- | --- |
| t | R 8,500，E 9,700，Q 4,109.59（第二期） | 91,324.20 / 8,675.80（91.32 / 8.68） | 7,602.50 / 3,492.91 / 1,073.29 | `discounted` / `partial` |
| a | R 0 | 91,324.20 / 8,675.80 | 0.00 / 0.00 / 8,675.80 | `discounted` / `none` |
| b | R 9,500 | 91,324.20 / 8,675.80 | 8,675.80 / 8,675.80 / 0.00 | `discounted` / `complete` |
| c | P 109,500 | 100,000.00 / 9,500.00 | 4,500.00 / 4,500.00 / 5,000.00 | `atStandalone` / `partial` |
| d | P 109,500，R 0 | 100,000.00 / 9,500.00 | 0.00 / 0.00 / 9,500.00 | `atStandalone` / `none` |
| e | P 109,500，R 9,500 | 100,000.00 / 9,500.00 | 9,500.00 / 9,500.00 / 0.00 | `atStandalone` / `complete` |
| f | P 120,000 | 109,589.04 / 10,410.96 | 4,931.51 / 4,931.51 / 5,479.45 | `premium` / `partial` |
| g | P 120,000，R 0 | 109,589.04 / 10,410.96 | 0.00 / 0.00 / 10,410.96 | `premium` / `none` |
| h | P 120,000，R 9,500 | 109,589.04 / 10,410.96 | 10,410.96 / 10,410.96 / 0.00 | `premium` / `complete` |
| q | P 109,500，Q 4,500 | 100,000.00 / 9,500.00 | 4,500.00 / 0.00 / 5,000.00 | `atStandalone` / `partial` |
| x1′ | E 10,000（= N） | 91,324.20 / 8,675.80 | 3,904.11 / 3,904.11 / 4,771.69 | `discounted` / `partial` |
| x3′ | Q 4,109.58 | 91,324.20 / 8,675.80 | 4,109.59 / 0.01 / 4,566.21 | `discounted` / `partial` |
| r1 | P 0.01，Sg 9,500 | 0.01 / 0.01（50.00 / 50.00） | 0.00 / 0.00 / 0.00 | `discounted` / `partial` |
| r2 | Sg 12,345，N 87,655，r 100 | 12,345.00 / 87,655.00（12.35 / 87.66） | 41,520.79 / 41,520.79 / 46,134.21 | `atStandalone` / `partial` |
| u | u 0.01，r 0.01 | 99,999.99 / 0.01（100.00 / 0.00） | 0.00 / 0.00 / 0.01 | `discounted` / `partial` |
| w | P、Sg 999,999,999.99，N、R、E 9,999,999，u 99.99，r 100，Q 0 | 500,025,026.24 / 499,974,973.75（50.00 / 50.00） | 499,974,973.75 / 499,974,973.75 / 0.00 | `discounted` / `complete` |

- 除 r1、r2、u、w 外，各行 Sp 9,500.00、S 109,500.00，比例 91.32 / 8.68。r1：Sp 9,500.00、S 19,000.00；r2：Sp 87,655.00、S 100,000.00；u：Sp 0.01、S 100,000.01；w：Sp 999,899,900.01、S 1,999,899,900.00。
- **样例与 a–h** 是 9 个论断组合的见证（样例为 `discounted` × `partial`）。**c**：P 恰等于 S，各分得其单独售价（G 100,000.00、A 9,500.00 精确），`atStandalone`。**b、e、h**：R = E，累计额等于分摊至积分的全部金额，合同负债 0.00，`complete`。**a、d、g**：R = 0，`none`。
- **t**：教材续题的第二期，预计兑换总数由 9,500 调为 9,700，累计额按新比例重算（8,675.799… × 8,500 ÷ 9,700 = 7,602.50），减去第一期已确认的 4,109.59 得本期 3,492.91。
- **q**：Q 恰等于精确的 C（4,500.00），本期 0.00，不阻断；**x3′**：Q 4,109.58 低于精确的 C 4,109.589…，本期显示 0.01。
- **r1**：G、A 精确都为 0.005，各舍入为 0.01，两行之和 0.02 比合计 0.01 多 0.01；C 精确 0.00237…，显示 0.00，L 精确 0.00263…，显示 0.00，而“分摊至积分 − 累计”的显示值为 0.01，舍入脚注的见证。**r2**：比例 12.345% 与 87.655% 各舍入为 12.35 与 87.66，相加 100.01。
- **u**：每积分单独售价与兑换率都取下界，Sp 恰为 0.01；A 精确 0.0099999…，显示 0.01，比例显示 0.00。
- **整组规则**：

| # | 改动 | 结果 |
| --- | --- | --- |
| x1 | E 10,001（> N 10,000） | `expected_exceeds_granted` |
| x1′ | E 10,000（= N） | 不阻断（见上表） |
| x2 | R 9,501（> E 9,500） | `redeemed_exceeds_expected` |
| x3 | Q 4,109.59（> 精确 C 4,109.589…，等于显示的 C） | `prior_exceeds_cumulative`（PO 已定 3） |
| x3″ | R 0，Q 0.01 | `prior_exceeds_cumulative` |
| q′ | 同 q，Q 4,500.01 | `prior_exceeds_cumulative` |
| x1+x2 | E 10,001，R 10,002 | 只报 `expected_exceeds_granted` |
| x2+x3 | R 9,501，Q 999,999 | 只报 `redeemed_exceeds_expected` |

### 宽度（390 px 通用规则，D1343 / D1344，S84 回顾行动项 2）

- **通用规则先写在前**：依据 S84 回顾行动项 2（`origin/docs-s84-review-retro` 上 `design/tasks/S84.md:180`）与 D1343、D1344（`design/tasks/S84.md:94`–`:95`）。390 px 下，**样例在中文与英文下，所有表格都不得横向滚动**；**只有极值输入 w 允许表格在 `scroll-hint` 容器内横向滚动，页面本身不得溢出**；列头可在词间换行，值单元格 `nowrap`；项目列 8rem 与金额上限都不变；不缩短行名、列头或文案，不改字号。写法照 FA-44 的 `packages/web/src/variable-consideration/variable-consideration.css:60`–`:73`（值单元格 `nowrap` `:62`，项目列 `min-inline-size: 8rem` `:65`，列头在词间换行 `:70`–`:73`），两张表各在自己的 `.grid-wrap.scroll-hint` 中（`variable-consideration-result.tsx:47`、`:101`）。
- 分摊表最宽：单独售价列 16 字符（S `1,999,899,900.00`，w），分摊额 14 字符，比例 6 字符；积分收入表金额 14 字符。样例、t 与 a–h 中最宽金额 10 字符（`109,500.00`）。
- **本地按 CI 字体量测**（S84 回顾行动项 2）：CI Linux 的 Noto Sans CJK 比本地 Segoe UI / 微软雅黑宽，FA-44、MA-42 都是到 Full 才发现超宽。开发在本地量 390 px 前，临时把 `"Noto Sans SC"` 加到 `packages/web/src/theme/tokens.css:8` 的 `--font-sans` 最前，并以 `ERP_E2E_BROWSER_CHANNEL=chrome` 跑（变量的用法见 `packages/infra/test/support/trade-gui/harness.ts:37`、`docs/ci.md:61`）；量完即还原 `tokens.css`，**不提交**该改动。PR 写出本地按 Noto Sans SC 量得的两张表宽度（样例中英、w 中英）。
- 若样例在 CI 字体下仍有表格横向滚动，**停下报 TL/PO**，不缩短文字、不改金额上限（FA-44 的先例：按 TL 预先批准把 `.grid.vc-outcomes` 内边距改为 4 px，`variable-consideration.css:74`–`:75` 的注释）。

### 论断清单

| 论断 | 取值 | 判定（唯一在 `core/src/contracts/customer-loyalty-points-claims.ts`） |
| --- | --- | --- |
| `allocation` | `discounted` / `atStandalone` / `premium` | 精确 P 与 S 比较：P < S 为 `discounted`，P = S 为 `atStandalone`，P > S 为 `premium` |
| `redemption` | `none` / `partial` / `complete` | R = 0 为 `none`；0 < R < E 为 `partial`；R = E 为 `complete` |

随机段计数（4,000 组，种子 92）：`discounted` × `none` 281 / `partial` 364 / `complete` 232；`atStandalone` × `none` 46 / `partial` 66 / `complete` 57；`premium` × `none` 217 / `partial` 313 / `complete` 173；整组规则 `expected_exceeds_granted` 999、`redeemed_exceeds_expected` 582、`prior_exceeds_cumulative` 670。显示差分布：分摊表两行之和 − 合计与比例之和 − 100.00 都为 0（1,749 组）；合同负债（显示的 A − 显示的 C − 显示的 L）−0.01 有 44 组、0 有 1,654 组、+0.01 有 51 组；没有 ±0.02；宽度越界 0 组。随机段只证明可达取值与界值；分摊表与比例的 0.01 差由固定见证 r1、r2 覆盖。

### 三端措辞

- **说**：本页实际填入的 8 个值（事实句）；积分的单独售价（方法句）；`allocation` 与 `redemption` 的 Claim 原文；教学开关开时的 3 句原理。
- **不说**：演示回答、AI 指令都禁止；本页 `NEVER` 清单。分录；“一定”“保证”；“应当”“建议”（不替用户判断兑换率、不评价积分计划）；可变对价、期望值（FA-44 的内容）；退货（S84 候选 B 的题目，仓内“退货”另指贸易退货单据，`origin/docs-s84-review-retro` 上 `design/tasks/S84.md:194`）。
- **禁词检查覆盖回答全文（✦ 回答的完整文字）；页面上的论断检查只覆盖论断句**（S84 回顾行动项 3，#1231 N2）。“回答全文”指 ✦ 回答的完整文字：开头句、事实句、方法句、两句论断与教学开关开时的原理段，**不是页面全文**；页面固定文字（口径、脚注、规则说明）不在禁词检查之内，页面上的禁词检查只对两句论断。复算脚本对 9 个组合 × 中英 × 回答全文（教学开），在最宽占位与样例取值两组数字上，检查清单词 0 处：`分录`、`一定`、`保证`、`应当`、`建议`、`可变对价`、`期望值`、`退货`、`journal`、`guarantee`、`should`、`recommend`、`variable consideration`、`expected value`、`refund`（英文不分大小写）。英文原理段以 “Nothing is posted.” 收尾，不写 “no journal”。

### Claim 渲染清单

句子在 `core/src/contracts/customer-loyalty-points-claim-text.ts`（照 `variable-consideration-claim-text.ts`）。下表即复算 D990 段计长度的原文（`recompute-fama92.py` 的 `ALLOCATION`、`REDEMPTION`），实现须逐字一致：

| 句 | 中文 | 英文 |
| --- | --- | --- |
| allocation = discounted | 合同价款 {P} 低于商品与积分的单独售价之和 {S}，折扣按单独售价比例分摊：商品分得 {G}，积分分得 {A}。 | The contract price {P} is below the total stand-alone price {S}, so the discount is shared in proportion: goods get {G}, points get {A}. |
| allocation = atStandalone | 合同价款 {P} 等于商品与积分的单独售价之和 {S}：商品分得 {G}，积分分得 {A}，各为其单独售价。 | The contract price {P} equals the total stand-alone price {S}: goods get {G} and points get {A}, each its own stand-alone price. |
| allocation = premium | 合同价款 {P} 高于商品与积分的单独售价之和 {S}，溢价按单独售价比例分摊：商品分得 {G}，积分分得 {A}。 | The contract price {P} exceeds the total stand-alone price {S}, so the premium is shared in proportion: goods get {G}, points get {A}. |
| redemption = none | 截至期末尚无积分兑换：本期不确认积分收入，分摊至积分的 {A} 全部留在合同负债中。 | No points have been redeemed: no points revenue this period, and all {A} allocated to the points stays a contract liability. |
| redemption = partial | 按已兑换 {R} 分占预计兑换总数 {E} 分的比例确认收入：累计 {C}，本期 {I}，合同负债余额 {L}。 | Revenue follows {R} redeemed of {E} expected points: {C} to date, {I} this period, and a contract liability of {L}. |
| redemption = complete | 预计兑换的积分已全部兑换：分摊至积分的 {A} 全部确认为收入，本期 {I}，合同负债余额 0.00。 | All expected points have been redeemed: the {A} allocated to the points is all revenue, {I} this period, and the contract liability is 0.00. |

- **方法句 METHOD**：回答中在事实句之后；页面分摊表已有该值，不重复。中文“积分的单独售价为 {Sp}。”；英文“The points' stand-alone price is {Sp}.”
- 页面顺序：积分收入表下依次为 `allocation` 句 → `redemption` 句 → 舍入脚注 → 固定说明（口径 6 条）。
- **舍入脚注**：键 `clp.rounding`，始终显示。“各值由精确值分别舍入，分摊表两行相加可能与合计相差 0.01，合同负债可能与上两行相减相差 0.01。” / “Each value is rounded from its exact value, so the two allocation rows may differ from the total by 0.01, and the contract liability from the two rows above it by 0.01.”
- 占位：金额 2 位小数、分组千位；积分数分组千位、无小数；{S}、{Sp} 在页面上即分摊表的值。`complete` 句的 0.00 是固定文字（R = E 时 L 精确为 0）。

### 中英教学段

教学开关开时追加，3 句，逐句同义：

| # | 中文 | 英文 |
| --- | --- | --- |
| 1 | 授予客户的奖励积分向客户提供了一项重大权利，构成单项履约义务。 | Loyalty points give the customer a material right, which is a separate performance obligation. |
| 2 | 交易价格按商品与积分单独售价的相对比例分摊；积分的单独售价考虑了预计兑换的可能性。 | The transaction price is allocated by the relative stand-alone prices of the goods and the points; the points' price reflects the likelihood of redemption. |
| 3 | 分摊至积分的金额先确认为合同负债，在积分兑换时按已兑换积分占预计兑换总数的比例确认收入。 | The amount allocated to the points is a contract liability, recognised as revenue in proportion to the points redeemed over the total expected redemptions. |

### 结果 JSON 与 ✦ `customerLoyaltyPoints`

- **新范围** `customerLoyaltyPoints`：追加在 `packages/core/src/contracts/ai-interpret.ts` 的 `workingCapitalFinancing`（注释 `:477`，块 `:478`–`:481`，数组结尾 `:482`）之后，注释照写为 `// FAMA-92 (D1347): FA-45's eight loyalty-points inputs; the server swaps in its schema.`。本项合并后 `kind: z.literal(` 比合并时 base 多 1（只有本项时 **111**，①② 都合并后 **112**）。回答上限 1200 字符（`:492`）。
- **线上 `input`**：`core/src/contracts/customer-loyalty-points-schema.ts`，恰好 8 键的严格对象，值都是字符串。多键、少键、附带 `result`、字段错误（n1–n10）→ 400，模型调用 0 次。**整组规则命中 → 200 与 `invalid`（带规则码），模型调用 0 次**，照 FA-44（`packages/infra/test/http/ai-interpret-fa-s84-variable-consideration-rules.test.ts`）。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 10 键：`pointsStandalonePrice`、`standaloneTotal`、`goodsAllocated`、`pointsAllocated`、`cumulativeRevenue`、`currentRevenue`、`contractLiability`（7 个两位小数字符串）；`ratios`（恰好 2 键 `goods`、`points`，两位小数字符串，即分摊表两行比例）；`claims`（恰好 2 键 `allocation`、`redemption`，都是字符串）；共 9 个顶层键加 `claims` 的嵌套，以 HTTP 测试的白名单断言为准。8 个输入只在 `input` 中。
- **演示回答**：`infra/src/demo-ai-customer-loyalty-points.ts`，照 `packages/infra/src/demo-ai-variable-consideration.ts`。开头句与 FA-43、FA-44 逐字相同（`:20`–`:23`）；正文 = 开头句 + 事实句 + 方法句 + `allocation` Claim + `redemption` Claim；教学开关开时追加 `"\n\n" + 原理段`。中文句间不加分隔，英文句间一个空格（`:52`，拼接见 `:61`–`:66`、`:73`–`:78`）。
  - 事实句：中文“合同价款 {P}；商品单独售价 {Sg}；授予积分 {N} 分，每分单独售价 {u}，预计兑换率 {r}%；截至期末已兑换 {R} 分，预计兑换总数 {E} 分；以前期间已确认积分收入 {Q}。”；英文“Contract price {P}; goods stand-alone price {Sg}; {N} points granted at {u} each, expected redemption {r}%; {R} redeemed of {E} expected in total; points revenue recognised before {Q}.”（金额与每积分单独售价分组千位、两位小数；兑换率两位小数；积分数分组千位、无小数。）
  - 原理段：“会计原理：” + 教学段 3 句 + “本页只计算，不记账。” / “Accounting principles: ” + 3 句（以空格相接）+ “ Nothing is posted.”（照 `demo-ai-variable-consideration.ts:55`–`:58`）。
  - 长度（中文 + 原理 / 英文 + 原理）：样例 **462** / **1,081**；t 466 / 1,085；c 459 / 1,074；h 452 / 1,099。全文见复算输出。样例中文回答（教学开）：“演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。合同价款 100,000.00；商品单独售价 100,000.00；授予积分 10,000 分，每分单独售价 1.00，预计兑换率 95.00%；截至期末已兑换 4,500 分，预计兑换总数 9,500 分；以前期间已确认积分收入 0.00。积分的单独售价为 9,500.00。合同价款 100,000.00 低于商品与积分的单独售价之和 109,500.00，折扣按单独售价比例分摊：商品分得 91,324.20，积分分得 8,675.80。按已兑换 4,500 分占预计兑换总数 9,500 分的比例确认收入：累计 4,109.59，本期 4,109.59，合同负债余额 4,566.21。”+ `"\n\n"` +“会计原理：授予客户的奖励积分向客户提供了一项重大权利，构成单项履约义务。交易价格按商品与积分单独售价的相对比例分摊；积分的单独售价考虑了预计兑换的可能性。分摊至积分的金额先确认为合同负债，在积分兑换时按已兑换积分占预计兑换总数的比例确认收入。本页只计算，不记账。”
- **演示回答的搜索与长度上界**：按 D990。
  - 登记照 FA-44（同一批文件，按“登记顺序”追加）；新文件 `infra/test/support/demo-answer-cases-customer-loyalty-points.ts`（照 `demo-answer-cases-variable-consideration.ts`，含本页 `NEVER` 清单）。搜索起点：样例、t、a–h、q、x1′、x3′、r1、r2、u、w；断言覆盖 9 个组合。
  - **搜索清单**：按 D1342 的规则（`design/tasks/S84.md:93`；`packages/infra/test/support/demo-answer-search-scopes.ts:810`–`:813` 的 Backlog 39 注释：新范围加入耗时最少的文件，只用 `ci.yml` test shards 的 D1179 有效样本），本项把 `"customerLoyaltyPoints"` **追加在 `slow2` 末尾**（`demo-answer-search-scopes.ts:826`–`:838`，末项 `"workingCapitalFinancing"` `:837` 之后、`],` `:838` 之前，注释照 `:836` 写为 `// FAMA-92 (D1347): FA-45 joins slow-2, the least valid CI time when S85 was planned.`），由 `packages/infra/test/demo-ai-answer-search-slow-2.test.ts` 搜索；② 进耗时次少的 `slow3`（① 加入后 `slow2` 变重，同 D1342 的理由），与本项不共用列表块。
    - **依据**：最新的两次 D1179 有效 CI 样本（`ci.yml` 的 test shards，Full 不计；两次的各分片都在 1–5.1 min 内，测试总时长在基线 × 1.3 之内）：

      | 文件 | CI [51436816482](https://github.com/lingshf/ai-native-erp/actions/runs/51436816482)（#1228 rebase 后 head `eb5575d`，含 FA-44 与 MA-42） | CI [51430900455](https://github.com/lingshf/ai-native-erp/actions/runs/51430900455)（#1228 rebase 前 head `8a336ff`） |
      | --- | --- | --- |
      | `demo-ai-answer-search-slow-1.test.ts` | 8.66 s | 7.64 s |
      | `demo-ai-answer-search-slow-2.test.ts` | **4.79 s** | **6.29 s** |
      | `demo-ai-answer-search-slow-3.test.ts` | 5.99 s | 6.68 s |
      | `demo-ai-answer-search-slow-4.test.ts` | 10.20 s | 6.81 s |

      两次样本中 `slow-2` 都最少，`slow-3` 都次少。有效样本的排序在各次 run 之间会变（D1342）；**开工时在实际 base（Backlog 45 合并后）上按最新的有效样本复核**，若最少者已不是 `slow2`，停下报 TL，由 TL 改定 ①② 的文件，不自行改换。
    - **加入前检查**：`slow-2` 最近的有效 CI 计时已超过 12 s 即**停下报 TL/PO**，不加入。
    - **PR 写出** `demo-ai-answer-search-slow-2.test.ts` 在加入前后的 CI 耗时（按 D1179 有效样本）。
    - **不放入 `slower`（`:797`–`:809`）或 `slowest`（`:795`）**。
  - **结构上界**：9 个组合 × 中英 × 教学开关，每个占位取最宽：金额 `999,999,999.99`（14 字符）、单独售价之和 `1,999,899,900.00`（16）、积分数 `9,999,999`（9）、每积分单独售价 `99.99`（5）、兑换率 `100.00`（6）：中文 413 / 中文 + 原理 546 / 英文 717 / **英文 + 原理 1,167**；中文最宽组合为 `premium` / `partial`，英文为 `discounted` / `complete`；上限 1200，**余量 33**。四个上界写成精确断言。合法实测最大长度在 PR 中与结构上界分列。
  - 余量 33：措辞、开头句或原理段任何加长都必须先重跑复算脚本；英文 + 原理超过 1200 即**停下报 PO**，不得截断回答、缩短措辞或放宽上限（S82 行动项）。
- **登记**：与 FAMA-90 同一批文件，按“登记顺序”追加在 `workingCapitalFinancing` 之后：`core/src/contracts/ai-interpret-request.ts`（`:88`、`:243`、`:417`–`:418` 之后）、`core/src/application/ai-interpret-scopes/registry.ts`（`:139`、`:367`）、`request-scope.ts`（`:156`）、`calculator-instructions.ts`（`:71`、`:153`）、`contexts.ts`（`:121`）、`ai-interpret-scopes/index.ts`（`:121`、`:270`）、`core/src/application/index.ts`（`:169`）、`infra/src/demo-ai-interpret.ts`（`:100`、`:247`）、`infra/test/support/demo-answer-cases.ts`（`:78`、`:170`）、`web/src/ai-interpret/interpret-labels-calculators.ts`（`:76`、`:162`、`:247`）、`infra/test/support/demo-answer-search-scopes.ts`（类型与函数导入在 `:182`–`:184` 之后；论断函数照 FA-44 的 `:436`–`:438`，加在 MA-42 的 `:442`–`:444` 之后；搜索用例列表在 `:777`–`:785` 之后、`];` `:786` 之前）。contracts 子路径三处照 FA-44（FA-44 有 `-claims` 子路径，MA-42 没有），加在 MA-42 项之后：`packages/core/package.json:236`–`:237`、`packages/core/test/package-exports.test.ts:239`–`:240`、`scripts/check-boundaries-data.mjs:280`–`:281` 与 `:501`–`:502`；新子路径为 `customer-loyalty-points`、`customer-loyalty-points-claims`、`customer-loyalty-points-schema`。`docs/user/ai.md` 在营运资本筹资策略行（`:124`）之后加一行（写明 8 个 `input` 键、3 条整组规则返回 200 与 `invalid`、与 FA-21 的区别、范围总数）。

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面** `web/src/customer-loyalty-points/CustomerLoyaltyPoints.tsx`（文件拆分照 `web/src/variable-consideration/`：页面、`-form`、`-inputs`、`-labels`、`-labels-en`、`-result`、`use-`、`.css`；工作区、✦ 阻断原因与已回答键用 Backlog 45 的共享骨架）。结果区标题用 `clp.results`“计算结果” / “Results”，`id="clp-results"`（D1313 ②，单词 id；照 FA-44 `vc.results`，`variable-consideration-labels.ts:48`、`-labels-en.ts:44`）。结果区：
  1. 四列表“交易价格分摊” / “Price allocation”：项目 / 单独售价 / 分摊比例（%） / 分摊的交易价格；2 行 + 合计行，见“样例 FA-45”。
  2. 两列表“积分收入与合同负债” / “Points revenue and contract liability”：项目 / 金额；6 行，见“样例 FA-45”。
  3. 表下 `allocation` 句、`redemption` 句、舍入脚注，再是固定说明（口径 6 条）。
  - 整组规则命中时不显示两张表，只显示 `clp.rule.<code>` 的说明；字段有问题时照 FA-44 只报字段。
- **整组规则文案**：新键，句式照 `vc.rule.*`（`packages/web/src/variable-consideration/variable-consideration-labels.ts:46`–`:47`，`-labels-en.ts:41`–`:42`）。
  - `clp.rule.expected_exceeds_granted`：“期末预计兑换积分总数超过授予积分数，先修改输入” / “Expected total redemptions exceed the points granted; change the inputs”
  - `clp.rule.redeemed_exceeds_expected`：“累计已兑换积分超过期末预计兑换积分总数，先修改输入” / “Points redeemed exceed the expected total redemptions; change the inputs”
  - `clp.rule.prior_exceeds_cumulative`：“以前期间已确认的积分收入超过累计应确认的积分收入，本页不处理收入冲回，先修改输入” / “Points revenue recognised before exceeds the cumulative points revenue, and this page does not reverse revenue; change the inputs”
- **✦ 入口**：一个 `InterpretButton`，在结果区标题旁；`aria-label` 为“解读奖励积分” / “Interpret the loyalty points”；`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`。阻断用共享 `blocked=` 传原因（`VariableConsideration.tsx:113`），**不手写 `disabled`**。原因顺序照 FA-44：

  ```text
  clp.pending（解读中） → 有结果则无原因 → 整组规则命中则 clp.outOfScope → firstFieldReason(state, t, "clp")（clp.fixField / clp.missingField）
  ```

  `clp.pending`、`clp.outOfScope`、`clp.fixField`、`clp.missingField`、`clp.stale`、`clp.issue.required`、`clp.issue.invalid`、`clp.issue.range` 的中英文逐字照 FA-44 的 `vc.*` 同名键（`variable-consideration-labels.ts:38`–`:45`，`-labels-en.ts:33`–`:40`）；`clp.issue.whole` 照 MA-40（见“输入”）。
- **换公司重置**：共享 `useResetOnCompanyChange`（FA-44 的用法 `VariableConsideration.tsx:10`、`:90`；或 BL-45 的共享骨架已包含它）；自有延迟加载往返用例 `packages/web/test/customer-loyalty-points-loading.test.tsx`（照 `variable-consideration-loading.test.tsx`）。
- **让回答过时的入口**：8 个字段中任一值的规范值或有效性变化；切换公司；载入样例或 `?sample=FA-45`；切换语言或教学开关按 S59 共用表。除此之外不得有别的入口。
- **异步事件表**：S59 共用表 a–i 逐行验收。业务键 = 公司 + 8 个字段的有效性 + 有效字段的规范值（D1280 ③）。
  - **a′ 行**：P 由 `100000` 改为 `100000.00` 或 `0100000` → 不过时；N 由 `10000` 改为 `010000` → 不过时；P 改为 `100,000` → 过时（`invalid`）；N 改为 `10000.0` → 过时（`invalid`）。
  - **合法修改**：P 改为 120000（f）→ 分摊至积分 10,410.96，`allocation` 变为 `premium`；R 改为 9500（b）→ 合同负债 0.00，`redemption` 变为 `complete`；E 改为 10001（x1）→ 整组规则，✦ 原因 `clp.outOfScope`。
  - **第 i 行**：有回答且面板打开时清空 Q：✦ 仍可关闭（点击与 Esc 各一个测试），关闭后焦点回 ✦，且为 `blocked`，原因点名“以前期间已确认的积分收入”。
- **Tab 顺序**：P、Sg、N、u、r、R、E、Q、“载入教学样例 FA-45”、✦，由组件测试断言。
- **输入方式**：5 个两位小数字段为 `inputMode="decimal"`，3 个积分数字段为 `inputMode="numeric"`（照 MA-40 `packages/web/src/project-sensitivity/project-sensitivity-inputs.tsx:44`），由组件测试逐字段断言。
- **规则 28 布局**：照 FA-44；两张表按 w 验证（见“宽度”）。
- **红绿主题**：本页没有负数；不用颜色区分论断取值；颜色只取主题变量。
- **菜单搜索别名**：不加（不改 `packages/web/src/app/nav-aliases.ts`）；nav-search ±0。
- **导航**：`packages/web/src/app/navigation.ts` “财务会计专题”（`shell.nav.topics`，`:69`）的“收入、所得税与坏账”子组（`shell.nav.revenueTax`，`:120`）在 `{ to: "/variable-consideration" }`（`:123`）之后、`"/deferred-tax"`（`:124`）之前加 `{ to: "/customer-loyalty-points" }`：紧跟同章的收入确认五步法（`:122`）与可变对价。侧栏名 `shell.customerLoyaltyPoints`：“奖励积分” / “Loyalty points”（`packages/web/src/ui/labels.ts` 中文 `:90`、英文 `:260` 的 `shell.variableConsideration` 之后）。② 的导航在 MA 侧，与本项不在同一子组。
- **菜单图标**：按 D1292 ③，`packages/web/src/app/icons.tsx` 在 `"/variable-consideration"`（`:119`，三柱与封顶线）之后、`"/deferred-tax"`（`:120`）之前加 `"/customer-loyalty-points"`，路径（“带撕线的兑换券”：两侧带半圆缺口的券面是可兑换的积分，竖向虚线是撕开兑换处）：

  ```text
  M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v2M14 11v2M14 15v2
  ```

  68 字符。已核对 `icons.tsx` 与 `design/tasks/UI-23-evidence/nav-icons.json`（`cc4bd654`）中没有这条路径，也没有 `M3 7h18` 与 `M14 7v2`；`nav-icons.json` 中没有“票券”“兑换券”“撕线”类含义（相近的只有“锯齿底边的票据 = 发票”`:58`，形状不同）。同子组已有“打叉的信用卡”（坏账准备，`nav-icons.json:286`），所以不用卡片形状；“礼盒”已用于政府补助（`:158`），不用礼盒。`nav-icons.json` 在 variable-consideration 项（`:276`–`:279`）之后、deferred-tax 项（`:280`）之前同步加该键（`meaning`：“带撕线的兑换券 = 可兑换的奖励积分”）；[UI-23](UI-23-site-and-nav-icons.md) 映射表末行（`design/tasks/UI-23-site-and-nav-icons.md:172`，序号 123）之后追加一行并注明“FAMA-92 追加”，计数行（`:174`）同步改写为菜单项 107、共 124 项（与 ② 都合并时按实际行号与计数）。**若实现者或 QA 认为它在 16 px 下与发票图标不易区分，停下报 PO 换图，不自行改。**

### D1253 自查（两项都适用）

- **往返**：照 FAMA-90“D1253 自查”的冷路径与已加载路径；清空的字段改为 Q。
- **窄屏**：390 px，中、英各一次，用 w（单独售价之和 16 字符）、样例与 n3（N = `10000.5`）。量测项照 FAMA-90：项目列每格 ≥ 8rem、英文每个单词恰 1 个矩形（最长字段标签 “Expected total redemptions at period end”，最长行名 “Less: points revenue recognised before”，最长列头 “Stand-alone price”）、最宽值单元格 1 个矩形且 `scrollWidth ≤ clientWidth`、**样例中英文上两张表都不出现横向滚动，w 上只有表格可在 `scroll-hint` 容器内横向滚动、页面不溢出（D1343 / D1344 通用规则）**、`document.documentElement.scrollWidth ≤ 390`；n3 量阻断原因“先修正“授予积分数”。”在 ✦ `title` 与页面说明中一致；x1 量整组规则说明与 ✦ 原因“不在本页范围，先修改输入”一致；两句论断与舍入脚注不横向溢出。**量测先在本地按 Noto Sans SC 做一次（见“宽度”），再以 CI 结果为准**。PR 附量测值。

### 端到端场景

- **教学样例 E2E**：验收 #9。新慢测 `packages/infra/test/http/textbook-sample-fa45-gui.slow.test.ts`（照 `textbook-sample-fa44-gui.slow.test.ts`），**中文 / 红与英文 / 绿各一个用例**：
  1. 生成教学公司后进公司页，样例目录 FA 节“收入”组的 FA-45 行（FA-44 之后）“打开”；落在 `#/customer-loyalty-points`，8 个字段已填好，地址里已没有 `sample`。
  2. 分摊表两行 91,324.20 / 8,675.80、比例 91.32 / 8.68、合计行 109,500.00 / 100.00 / 100,000.00；积分收入表 6 行与样例逐值相符（含“减：以前期间已确认的积分收入”0.00 与合同负债期末余额 4,566.21）；`discounted`、`partial` 的本语言句子；舍入脚注可见。
  3. ✦ 可见、可聚焦、`aria-disabled` 不为 `true`；Enter 打开面板：回答以本语言引用 **9,500.00、91,324.20、8,675.80、4,109.59、4,566.21**，含方法句与两句 Claim 原文；Esc 关闭，焦点回 ✦。
  4. **改变论断**：P 改为 `120000`（f）：分摊至积分 10,410.96，`allocation` 变为 `premium` 的本语言句子；再开 ✦，回答引用 **10,410.96** 与 **5,479.45**。再载入样例后 R 改为 `9500`（b）：合同负债 0.00，`redemption` 变为 `complete`；再开 ✦，回答引用 **8,675.80**。
  5. **整组规则阻断**：再载入样例后 E 改为 `10001`（x1）：两张表消失，显示“期末预计兑换积分总数超过授予积分数，先修改输入”；✦ 仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于本语言的“不在本页范围，先修改输入”；点击与 Enter 都不发 `/ai/interpret` 请求。
  6. **点名字段**：E 改回 `9500` 后清空 Q：原因变为“还缺“以前期间已确认的积分收入”……”；Q 补回后 N 改为 `10000.5`（n3）：原因变为“先修正“授予积分数”。”，字段下方为整数提示。
  7. 每步 `expectInView`（`packages/infra/test/support/ai-interpret-layout.ts`）与 `expectNoOverflow`。
- **GUI 走查慢测**：`packages/infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts`，`cc4bd654` 上 185 行。新增 `infra/test/support/textbook-walkthrough-fa45.ts`（照 `textbook-walkthrough-fa44.ts`），在 `textbook-walkthrough-samples.ts` 的 `walkFa44` 导出（`:54`）之后导出 `walkFa45`；按 D1134 新建用例 **`walkthrough-fa-10`**，标题 “FA-45, FA-2”，放在 `walkthrough-fa-9`（`:180`–`:185`）之后，并把 `fillFa2`（`:184`）移入新用例、`walkthrough-fa-9` 标题改为 “FA-44”（照 FAMA-90 对 fa-9 的做法，使每个用例远低于 60 s）；文件头 FAMA-90 说明（`:31`）之后加一行 FAMA-92 说明。步骤（只用键盘）：打开 FA-45 → 核对两张表的分摊额、本期收入与合同负债 → ✦ 回答 → P 改 120000（f）→ 再载入样例并改 R 9500（b）→ 再载入样例并改 E 10001（x1）→ 再载入样例并清空 Q。390 px 矩阵：w 中文 / 绿、w 英文 / 红、样例与 n3 中英各一次。金额比较按 D1228 调用 `money()`。
- **HTTP 端到端**：`infra/test/http/ai-interpret-fa-s85-customer-loyalty-points.test.ts` 与 `-rules.test.ts`，照 `ai-interpret-fa-s84-variable-consideration.test.ts` 与 `-rules.test.ts`。样例、t、a–h、q、x1′、x3′、r1、r2、u、w 得到完整回答且只含对应取值的说法；x1、x2、x3、x3″、q′、x1+x2、x2+x3 → 200 与 `invalid`、规则码与“对照用例”一致，模型调用 0 次；n1–n10 → 400，模型调用 0 次；隐私断言同文件。
- **场景测试**：`infra/test/scenarios/textbook/fa45-customer-loyalty-points.test.ts`，照 `fa44-variable-consideration.test.ts`：样例（两张表全部 15 个值：分摊表 9、积分收入表 6）、t、a–h、q、x1′、x3′、r1、r2、u、w 的完整计算与论断。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `cc4bd654` 计数 |
| --- | --- | --- | --- |
| P1 | 见“现状缺口”P1 的两条命令 | 没有已有实现 | 0 / 0；head 上只出现本项文件 |
| P1′ | 见“现状缺口”P1′ 的三条命令 | 没有已有的奖励积分页面或说法 | 0 / 0 / 0；head 上只出现本项文件与用户文档新行 |
| P3 | `git grep -n -I -e "toHaveLength(86)" -e "样例共 86" -e "86 行" -e "目录 86" <rev> -- packages docs/user scripts`（以实际 base 的样例数为准） | 样例数 +1，逐条分类 | PR 在实际 base 上重跑，逐条回应（历史行不改，另加本项新行） |
| P3′ | `git grep -n -I -e "toHaveLength(110)" <rev> -- packages/infra/test` | 范围数 +1 的硬编码断言 | 15 行（见“冲突域”rebase 自查）；PR 逐条回应 |
| P4 | `git grep -n -I -e "variable-consideration" -e "deferred-tax" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录位置、导航位置与图标 | PR 逐文件回应 |
| P5 | `git grep -n -I -w -e "FA-44" -e "FA-37" -e "FA-21" <rev> -- packages/infra/test` | 教材契约顺序串、路由表、分组表、来源表与 FA 走查 | PR 逐文件回应 |
| P6 | `git grep -n -I -e "function gcd" <rev> -- packages/core/src/contracts/customer-loyalty-points* packages/web/src/customer-loyalty-points` | 本页不新增本地 `gcd` | head 上 0 行 |

- **计数**：在实际 base 上重跑；只有本项时 +1，①② 都合并后以实际值为准。

  | 计数 | `cc4bd654` | 只有本项合并 | ①② 都合并 | 位置 / 命令 |
  | --- | --- | --- | --- | --- |
  | 样例 | 86（FA 44） | 87（FA 45） | **88** | `demo-textbook.test.ts:203` |
  | FA 分组数 | 29 | **29**（加入已有组） | 29 | `demo-textbook.test.ts:282` `["FA", 44, 29]` → `["FA", 45, 29]` |
  | ✦ 范围 | 110 | 111 | **112** | P2 命令；P3′ 的 15 行 |
  | 导航 | 106 | 107 | **108** | P2 命令 |
  | 迁移 | 039 | 039 | 039 | — |

- **目录位置与分组**：
  - ID 顺序表 `packages/core/src/textbook/catalogue.ts` 中 `"FA-45"` 加在 `"MA-42"`（`:271`）之后、`"FA-37"`（`:272`）之前；② 的 `"MA-43"` 排在 FA-45 之后。契约顺序串（`demo-textbook.test.ts:75`）末尾由 “… FA-44 MA-42 FA-37” 改为 “… FA-44 MA-42 FA-45 FA-37”（② 也合并后为 “… FA-44 MA-42 FA-45 MA-43 FA-37”）。
  - `references` 写 `{ book: "cpa-kuaiji", chapters: ["收入"] }`（与 FA-21、FA-44 相同，`packages/core/src/textbook/fa44-variable-consideration.ts:86`）。按章名归组，所以 FA-45 **加入已有组“收入”**，排在 FA-44 之后：分组表 `demo-textbook.test.ts:233` 改为 `["FA", "收入", ["FA-21", "FA-44", "FA-45"]]`；分节计数改为 `["FA", 45, 29]`（`:282`）。组名与位置**以 `textbookSampleGroups` 实际输出为准，不符时停下报 PO**。
  - 路由表在 MA-42 行（`demo-textbook.test.ts:187`）之后加 `["FA-45", "/customer-loyalty-points"]`；来源表在 MA-42 行（`:517`）之后加 `["FA-45", "/customer-loyalty-points", "/customer", "FAMA-92"]`（第三列照相邻行写法，以实际 base 为准）；② 的 MA-43 行排在本项之后。
  - 路由联合 `catalogue.ts` 在 `"/variable-consideration"`（`:161`–`:162`，联合末项）之后加 `"/customer-loyalty-points"`（分号移到新末项），注释 `// FAMA-92 (D1347): FA-45 joins group 收入 after FA-44.`；`contracts/demo-textbook.ts` 在 variable-consideration（`:162`–`:163`）之后、MA 路由（`:164`–`:169`）之前同样追加（插入点以实际 base 为准）。**`catalogue-fa.ts` 只本项改**：样例导入在 fa44（`:47`）之后、fa37（`:48`）之前，figures 导入在 fa44（`:83`）之后，条目在 FA-44 条目（`:306`–`:311`）之后、FA-37 条目（`:312`）之前；`textbook/index.ts`：在 FA-44 块（`:824`–`:841`）之后、`:842` 之前。
  - `routes.ts`（`:65` variable-consideration 之后、`:66` 之前）、`lazy-pages.ts`（WCF `:204`–`:206` 之后，写法照 `:201`–`:203`）、`packages/web/test/App.test.tsx`（导航序列 `:518`–`:523` 中 `shell.variableConsideration`（`:521`）之后、`shell.deferredTax`（`:522`）之前）、`packages/web/test/app-route-table-baseline.ts`（路由块在 variable-consideration 块 `:226`–`:233` 之后、`:234` 之前，注释 `// FAMA-92 (D1347): appended after variable-consideration.`；导航块在 variableConsideration 块 `:892`–`:898` 之后、`:899` 之前）；以实际 base 为准。

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateCustomerLoyaltyPoints(" -e "customerLoyaltyPointsClaims(" <head> -- packages/web/src packages/core/src/contracts/customer-loyalty-points*` 及输出。预期：页面的结果所有者只调用一次计算函数；`customerLoyaltyPointsClaims(` 在 `packages/web/src` 中为 0 处；分摊与积分收入只在计算函数中算一次，页面与演示回答只读结果。

## AI 能力在界面上的体现

1. **在哪里、什么状态下看到 ✦，按下后看到什么**：侧栏“财务会计专题” → “收入、所得税与坏账”子组 → “奖励积分”页（可变对价之后、递延所得税之前），结果区标题“计算结果”旁一个 ✦“解读奖励积分”。8 个字段都有效且不触发整组规则时可按；按下后面板先念页面上实际填的 8 个值，再给方法句（样例“积分的单独售价为 9,500.00。”）与两个论断（“合同价款 100,000.00 低于商品与积分的单独售价之和 109,500.00，折扣按单独售价比例分摊：商品分得 91,324.20，积分分得 8,675.80。按已兑换 4,500 分占预计兑换总数 9,500 分的比例确认收入：累计 4,109.59，本期 4,109.59，合同负债余额 4,566.21。”）；教学开关开时追加 3 句原理。公司页样例目录的 FA-45 行可直达本页（`?sample=FA-45`）。
2. **阻断时可聚焦、可读原因**：整组规则命中时原因为“不在本页范围，先修改输入”，页面同时显示是哪条规则；字段为空或有误时点名**第一个出问题的字段**（D1280 ②）。按钮仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于页面上的说明。教学样例 E2E 步骤 5、6 与验收 #7 断言。
3. **同一组 claim 文字**：页面论断句、演示回答、AI 指令都取 `customer-loyalty-points-claim-text.ts` 的同一组句子（规则 31），判定只在 `customer-loyalty-points-claims.ts`。
4. **非 ✦ 情形**：本项新增 ✦；阻断来自字段与 3 条整组规则。

## 可读性

**可读性是评审项**（D1346）：评审者逐字对照本书检查页面的字段标签、表格行名与列头、论断句、舍入脚注与规则说明（中英各一遍），并查看截图（中文 / 红、英文 / 绿）；不一致即为评审意见，不是 nit。下面两小节分别进入验收 #16、#17。

### 界面可读性（进入验收 #16）

1. **不截断**：页面标题、两个字段组标题、8 个字段标签、两张表的标题、列头与行标签、论断句、舍入脚注、整组规则说明、阻断说明、样例按钮、✦ 按钮文字都满足 `scrollWidth ≤ clientWidth + 1`；390 px 下页面与 `main` 不横向溢出（`expectNoOverflow`），**两张表在样例中英文上不出现横向滚动；w 中英文上表格只可在 `scroll-hint` 容器内横向滚动**（D1343 / D1344 通用规则）。
2. **在视口内**：1440 × 900 下，面板标题、✦、积分收入表“合同负债期末余额”一行用 `expectInView` 断言；样例与 f 各一次。
3. **中英、红绿**：四种组合各一张自查截图（样例，面板打开），另附 f、b 与 x1 各一张；CSS 中不出现字面色值（PR 附 `git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" <head> -- packages/web/src/customer-loyalty-points` 为 0 行）。
4. **答案长度**：结构上界英文 + 原理 1,167 ≤ 1200（余量 33）；合法实测最大值在 PR 分列。
5. **键盘**：Tab 依次到达 8 个字段、样例按钮、✦；Esc 收起后焦点回到 ✦。
6. **结果表行名逐字一致**（S81 回顾）：两张表的中英行名、列头与本书“样例 FA-45”逐字一致，扣减行写“减：以前期间已确认的积分收入”“减：累计应确认的积分收入” / “Less: points revenue recognised before”“Less: cumulative points revenue”；组件测试逐行断言中英行名。
7. **文案出处**（回顾行动项）：PR 正文列出本页每个中英标签所在的 `-labels.ts` / `-labels-en.ts` 的 `path:line`（`clp.*` 与 `shell.customerLoyaltyPoints`），评审逐条对照本书；写死的计数（样例数、目录行数、范围数）按 P3、P3′ 逐条回应，不留旧值。

### 代码可读性（进入验收 #17）

照 FAMA-71“代码可读性”表，数值不变：每个新增或改动的函数 ≤ 80 行、嵌套 ≤ 3 层；每个新文件 ≤ 250 行（figures 另立 `figures-fa45.ts`）；计算、论断、句子、字段、schema 分文件。**测试文件也 ≤ 250 行**（S82 行动项）。按 FA-44 的实测，以下文件预计**超过 200 行**，开工即按职责拆分，不要写到 250 再拆：HTTP 测试（FA-44 已拆为主文件与 `-rules`）、字段组件测试（本页 8 个字段含 3 个整数字段）、页面主测试、竞态与状态路径测试（FA-44 拆为 `-races`、`-state` 与 `-state-paths`）。FA 走查慢测本项只加 1 行文件头说明与一个约 6 行用例（185 行 → 约 192 行）。另加：

| 要求 | 规则 | 验收方式 |
| --- | --- | --- |
| 共享骨架 | 页面的工作区、✦ 阻断原因与已回答键**只用 Backlog 45 的共享骨架（见 BL-45 任务书）**，按 BL-45 合并后的实际导出；本页目录中不出现从 FA-43 / FA-44 复制的同类函数（S84 回顾行动项 4） | PR 附 `git grep -n -e "function blockedReason" -e "function answeredKey" -e "function Workspace" <head> -- packages/web/src/customer-loyalty-points` 的输出（预期 0 行；若 BL-45 的导出仍要求页面自写其中某个函数，PR 写明 BL-45 的对应条目）与 BL-45 导出的导入行 |
| 重复 | 舍入与格式化复用 `roundedUnits` 与 `fixed`，百分之一解析导入 `hundredths`；✦ 原因与深链只用 `management/calculator-page.ts`（或 BL-45 的导出）；`thisMonth` 与 `closedPanel` 只从 `ui/this-month.ts`、`ai-interpret/closed-panel.ts` 导入；两行分摊走同一个比例函数；不新增 `gcd` | PR 附 `git grep -c -e "export function hundredths(" -e "export function roundedUnits(" -e "export function firstFieldReason(" -e "export function thisMonth(" -e "export const closedPanel" -e "function gcd" <head> -- packages` 前后对比（不增加）；`git grep -n -e "useSearchParams" -e "function firstFieldReason" -e "function thisMonth" <head> -- packages/web/src/customer-loyalty-points` 为 0 行 |
| 共享常量 | 若须新增被多个路由导入的共享常量或小模块，加入 `copyPerImporter`（CHUNK-01，D974），并先在 bundle 报告确认 | PR 附 bundle 报告 |
| 命名 | 函数与常量前缀 `customerLoyaltyPoints`（如 `calculateCustomerLoyaltyPoints`、`customerLoyaltyPointsClaims`），类型前缀 `CustomerLoyaltyPoints`，文件与目录 `customer-loyalty-points*`，✦ 范围 `customerLoyaltyPoints`；页面文案键前缀 `clp.`，id 前缀 `clp-`，导航键 `shell.customerLoyaltyPoints`；字段键用上表英文名，不用 `P`、`Sg`、`N` 缩写 | 组件测试断言 `clp.*` 中英键集合相同；PR 附 P1 第一条命令在 head 上的输出 |
| 常量 | 常量只定义一次，calc 与 claims 共用时从一处导出（如字段顺序、整数字段集合、100% 的单位数） | 评审在 `core/src/contracts/customer-loyalty-points*.ts` 中检索同名 `const`，不得在两个文件中都有定义 |
| 精确比较 | 论断与整组规则只用 bigint / 精确分数；不比较显示文本、不用浮点 | PR 附 `git grep -n -E "toFixed|parseFloat|Math\.round|Math\.pow|Number\(" <head> -- packages/core/src/contracts/customer-loyalty-points*` 为 0 行；c、q、x3、x3′、r1、r2、u 用例断言 |

热点文件只追加并在 PR 写明。

## 冲突域

- **专属文件**：页面 `web/src/customer-loyalty-points/`；契约 `core/src/contracts/customer-loyalty-points*.ts`（主文件、`-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；应用层 `core/src/application/customer-loyalty-points.ts` 与 `ai-interpret-scopes/customer-loyalty-points.ts`；演示 `infra/src/demo-ai-customer-loyalty-points.ts`；标签 `web/src/ai-interpret/interpret-labels-customer-loyalty-points.ts`；样例 `core/src/textbook/fa45-customer-loyalty-points.ts`、`fa45-customer-loyalty-points-contrasts.ts`、`customer-loyalty-points-types.ts`、`figures-fa45.ts`；D990 用例文件 `infra/test/support/demo-answer-cases-customer-loyalty-points.ts`、E2E `textbook-sample-fa45-gui.slow.test.ts`、走查支持文件 `textbook-walkthrough-fa45.ts`、HTTP `ai-interpret-fa-s85-customer-loyalty-points*.test.ts`、场景 `fa45-customer-loyalty-points.test.ts`、core 测试 `packages/core/test/application/customer-loyalty-points*.test.ts` 与页面测试 `packages/web/test/customer-loyalty-points*.test.tsx`。
- **与 ③ Backlog 45 的关系**：③ 先合并（D1346）。本项在 ③ 合并后的 main 上开工，不与 ③ 并行改共用骨架；③ 合并后共享骨架所在的文件与导出名以 BL-45 任务书与其合并提交为准。若 ③ 迟迟不能合并，**不自行复制骨架先做**，停下报 TL（是否改为“45 合并前的新页仍按 FA-43 复制”由 TL 定，S84 回顾行动项 4 的后半句）。③ 改动的 FA-43、FA-44、MA-42 页面文件与本项专属文件不相交；③ 若改了 `calculator-page.ts` 或 `closed-panel.ts` 的导出，本项照 ③ 的结果导入。
- **教材共享面、共用文件**：都只追加，与 ② 同一批。见“目录位置与分组”“登记”与“导航”“菜单图标”各条；`packages/web/src/ui/labels.ts`；`packages/web/src/app/icons.tsx`；`design/tasks/UI-23-evidence/nav-icons.json` 与 UI-23 计数行；contracts 子路径三处、`demo-answer-cases.ts`、`demo-answer-search-scopes.ts` 的 `slow2`、`textbook-walkthrough-samples.ts` 与 FA 走查慢测、`scripts/test-shard-weights.json` 末尾（`cc4bd654` 上最后一键 `:1407` 之后、`:1408` 的 `}` 之前；D821：新键追加在末尾，不改已有键）。
  - 用户文档：`docs/user/teaching-samples.md` 在 MA-42 计数行（`:114`）之后加“FAMA-92 / FA-45 起样例共 N 个”，在 MA-42 目录行数说明（`:137`）之后加“FA-45 起公司页有 N 行样例目录”一行（FA-45 行在“收入”组 FA-44 之后；N 为合并时实际值），表格在 MA-42 行（`:229`）之后、FA-37 行（`:230`）之前加 FA-45 行；`docs/user/ui-guide.md` 在 `:247` 之后加一行；`docs/user/ai.md` 在 `:124` 之后加一行；`docs/user/ledger.md` 在 `## 可变对价（FA-44，S84）` 节（`:408`–`:417`）之后、`## 成本结转过账` 节（`:419`）之前加 `## 奖励积分（FA-45，S85）`，写入口、输入、3 条整组规则、教学样例与对照（t、a、b、c、f、x1、x3），并写一句与 FA-21（用户输入单独售价、最大余额法分摊，`:191`）、FA-44（只确定交易价格）的区别。**逐行检查句末不被截断**（S76+S77 回顾行动项）。
- **与 S85 ② 并行**：② 即 FAMA-93 / MA-43 保险储备（D1348），允许并行。两项导航不在同一子组，图标插入点不同，走查文件不同（本项改 FA 走查，② 改 MA 走查），`catalogue-fa.ts` 只本项改、`catalogue-ma.ts` 只 ② 改，都不加迁移。共用文件只有追加冲突：`ai-interpret.ts` 等登记处、目录 ID 顺序表与契约顺序串、`textbook/index.ts`、`contracts/demo-textbook.ts`、`demo-textbook.test.ts` 的计数、路由表与来源表、`routes.ts`、`lazy-pages.ts`、`navigation.ts`、`App.test.tsx`、`app-route-table-baseline.ts`、`labels.ts`、`icons.tsx`、`nav-icons.json` 与 UI-23 计数行、`demo-answer-search-scopes.ts`（本项改 `slow2`、② 改 `slow3`，不同块；但两项都在登记块末尾追加导入、论断函数与用例列表，**会在同一接缝相接**）、P3′ 的 15 行、用户文档计数行（`teaching-samples.md`、`ui-guide.md`、`ai.md`）、`scripts/test-shard-weights.json` 末尾。**后合并者 rebase**：保持“登记顺序”与目录顺序 “… FA-44 MA-42 FA-45 MA-43 FA-37”，并把样例、范围、导航与用户文档中的 N 改为实际值（①② 都合并后 88 / 112 / 108）。各自所进文件加入前按有效 CI 计时已超 12 s，即停下报 TL/PO（D1342）。
- **rebase 自查清单**：依据 S83 行动项 1 与 S84 回顾行动项 1（`origin/docs-s84-review-retro` 上 `design/tasks/S84.md:179`），rebase 后逐条核对下列标题、注释与断言里的序号、“right after”与计数，PR 正文写“rebase 自查”一节并列出改了哪些：
  - **接缝逐文件对比**（S84 新增）：rebase 解决冲突后，对每个共用文件跑 `git diff <新 base> -- <文件>`，逐处检查本项与对方追加块相接的接缝，确认没有丢行（闭合的 `}`、`],`、`];`、`},`、注释行）、没有重复行。#1228 在 `demo-answer-search-scopes.ts` 中按“两边都保留”解决冲突时丢了接缝处的闭合行（CI 51434931065 失败，`eb5575d1` 修复，`origin/docs-s84-review-retro` 上 `design/tasks/S84.md:105`）。本项的高危接缝：`demo-answer-search-scopes.ts` 的导入、论断函数与用例列表末尾，`ai-interpret.ts` 与 `ai-interpret-request.ts` 的 schema 块，`check-boundaries-data.mjs` 两处列表，`test-shard-weights.json` 末尾（逗号）。
  - **计数不信 git 的静默合并**（S84 新增）：①② 都会把同一个计数从 110 改为 111，git 会静默合并成 111；**后合并者在 rebase 后 `git grep -n -e "toHaveLength(" -e "th interpret scope" -e "样例共" -e "行样例目录" -e "菜单项" <head> -- packages docs/user design/tasks/UI-23-site-and-nav-icons.md`，逐条按实际值改写**（①② 都合并后范围 112、样例 88、导航 108），不以 git 的合并结果为准。S84 的先例：两个 PR 都把 108 改为 109，后合并者手工改为 110（15 个文件，`origin/docs-s84-review-retro` 上 `design/tasks/S84.md:105`）。
  - 范围数 `expect(kinds).toHaveLength(110)` 共 15 处，都在 `packages/infra/test/http/`：`ai-interpret-fa-s77-lessor-lease.test.ts:114`、`ai-interpret-fa-s79-business-combination.test.ts:118`、`ai-interpret-fa-s80-fair-value-measurement.test.ts:123`、`ai-interpret-fa-s81-defined-benefit-plan.test.ts:128`、`ai-interpret-fa-s82-equity-method-transition.test.ts:115`、`ai-interpret-fa-s83-sale-leaseback.test.ts:44`、`ai-interpret-fa-s84-variable-consideration.test.ts:47`、`ai-interpret-ma-s78-lease-or-buy.test.ts:106`、`ai-interpret-ma-s78-option-valuation.test.ts:116`、`ai-interpret-ma-s79-short-term-financing.test.ts:108`、`ai-interpret-ma-s79-sustainable-growth.test.ts:101`、`ai-interpret-ma-s80-portfolio-risk.test.ts:100`、`ai-interpret-ma-s81-convertible-bond.test.ts:112`、`ai-interpret-ma-s82-project-sensitivity.test.ts:128`、`ai-interpret-ma-s83-managerial-statement-analysis.test.ts:123`；改为实际值（只有本项时 111，①② 都合并后 112）。MA-42 的 `ai-interpret-ma-s84-working-capital-financing.test.ts:115`–`:119` 不断言总数（用 `indexOf` 断言前一项），不在此列。
  - 已有序号标题不改：`ai-interpret-fa-s84-variable-consideration.test.ts:45`（“variableConsideration is the 109th interpret scope, right after managerialStatementAnalysis”，`:48`–`:49` 的 `kinds[108]`、`kinds[107]`）仍成立；`ai-interpret-ma-s84-working-capital-financing.test.ts:115`、`:118`（“right after variableConsideration”）仍成立。
  - 本项新写：HTTP 测试标题 “customerLoyaltyPoints is the 111th interpret scope, right after workingCapitalFinancing”，断言 `kinds[110]`、`kinds[109]`；core 测试 `packages/core/test/application/customer-loyalty-points-interpret.test.ts` 标题与注释 “right after workingCapitalFinancing”（照 `working-capital-financing-interpret.test.ts:4`、`:180`、`:187`）。② 先合并时本项序号不变（② 排在本项之后），② 的测试写 “right after customerLoyaltyPoints”。
  - E2E 与走查：`textbook-sample-fa45-gui.slow.test.ts` 文件头写 “in FA's group 收入 right after FA-44”（照 `textbook-sample-fa44-gui.slow.test.ts:3`）；FA 走查的 fa-9 标题与文件头一行（`textbook-walkthrough-fa-gui.slow.test.ts:31`、`:180`）按“GUI 走查慢测”同步。
  - 计数：`demo-textbook.test.ts:203`、`:233`、`:282`；`docs/user/teaching-samples.md:114`、`:137` 之后的新行；UI-23 计数行 `:174`。
- **不改**：FA-21、FA-44 页面与契约；`web/src/ai-interpret/` 共用代码（除追加本页登记）；`interpret-button.tsx`；Backlog 45 的共享骨架（接口不够用时停下报 PO，不改签名）；`management/calculator-page.ts`；`ui/this-month.ts`、`ai-interpret/closed-panel.ts`；`packages/web/src/theme/tokens.css`（本地量测的改动不提交）；已有页面；`docs/demo/**`。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例两张表 15 个值与 t、a–h、q、x1′、x3′、r1、r2、u、w 的结果与论断逐值相符；随机性质测试（固定种子）断言 G + A = P、I = C − Q、L = A − C 都精确成立，I ≥ 0、L ≥ 0，显示的本期收入 = 显示的累计 − Q，分摊表、比例与合同负债的显示差至多 0.01，宽度在界内 | 契约单测 |
| 2 | **字段**：n1–n10 照上表；先 trim 再查长度；`-0`、`1e3`、整数字段带小数点为 `invalid`；上下界合法、越界 `out_of_range`；R 与 Q 可为 0；页面与 schema 互相接受；整数字段提示 `clp.issue.whole` | 契约单测、组件测试 |
| 3 | **整组规则与论断**：3 条规则顺序 expected_exceeds_granted → redeemed_exceeds_expected → prior_exceeds_cumulative（x1、x1′、x2、x3、x3′、x3″、q、q′、x1+x2、x2+x3）；规则 3 用精确累计额；唯一判定在 `customer-loyalty-points-claims.ts`，用精确值；9 个组合各有固定见证；c（P = S）、b（R = E）、a（R = 0）、q（Q = C）边界判定正确 | 契约单测 |
| 4 | **三端措辞**：只含“说”的内容；**禁词检查覆盖回答全文（✦ 回答的完整文字），页面上的论断检查只覆盖论断句**，两者分开断言；Claim 渲染清单、方法句、事实句与舍入脚注中英逐行对应，与复算脚本逐字一致 | 组件测试、演示测试 |
| 5 | **✦ 与 HTTP**：新范围后共 111 项（①② 都合并后 112），P3′ 的 15 行同步；严格 8 键；字段错误 → 400，整组规则 → 200 与 `invalid`，模型调用都 0 次；`result` 白名单（7 个金额、`ratios` 2 键、`claims` 2 键）；隐私断言 | HTTP 测试 |
| 6 | **D990**：搜索覆盖 9 个组合；结构上界精确断言（中 413 / 中 + 原理 546 / 英 717 / 英 + 原理 1,167）；合法实测最大长度在 PR 分列；范围加入 `slow2`（加入前按有效 CI 计时未超 12 s，且开工时复核仍为最少），PR 写出 `demo-ai-answer-search-slow-2.test.ts` 加入前后的 CI 耗时 | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改、第 i 行；Tab 顺序；5 个 `decimal`、3 个 `numeric`；Esc 回焦点；✦ 阻断用共享 `blocked=`，顺序 pending → 结果 → 整组规则 → 点名第一个字段，无手写 `disabled`；页面骨架用 Backlog 45 的共享骨架 | 组件测试、PR 正文 |
| 8 | **换公司重置**：共享 hook（或 BL-45 骨架内含）；自有延迟加载往返用例 | 组件测试 |
| 9 | **✦ AI 入口与 AI 解读**：页面结果区有可见的 ✦ 入口（Tab 可达、Enter 打开）；样例计算后打开面板得到 AI 解读，回答以本语言引用 9,500.00、91,324.20、8,675.80、4,109.59、4,566.21，含方法句与两句 Claim 原文；步骤 4 改变输入后论断与回答随之变化（引用 10,410.96、5,479.45、8,675.80）；步骤 5 整组规则阻断、步骤 6 点名字段的阻断可见；中文 / 红、英文 / 绿两个 E2E 用例全部步骤通过 | CI 链接 |
| 10 | **教材共享面**：目录条数、FA-45 在 FA 节“收入”组 FA-44 之后、分节计数 `["FA", 45, 29]`、顺序串、来源表、路由表、导航数与用户文档按合并时实际值同步；P3–P6 逐条回应；rebase 自查清单（含接缝逐文件对比与计数 `git grep`）逐条核对 | 契约测试、PR 正文 |
| 11 | **导航、图标与搜索**：“收入、所得税与坏账”子组在可变对价之后新增一项；新图标在 `icons.tsx` 与 `nav-icons.json` 中一致（UI-23 t1 通过）；nav-search ±0 | App 测试、UI-23 测试、bundle 报告 |
| 12 | **走查慢测**：`walkthrough-fa-10` 步骤与 390 px 矩阵在 CI 通过；单个用例不超过 60 s（D1134） | CI 链接 |
| 13 | **D1253 自查与 390 px 通用规则**：往返与窄屏量测结果附在 PR 正文；样例中英文下两张表都无横向滚动，w 中英文下表格只在 `scroll-hint` 容器内滚动、页面不溢出，列头可在词间换行、值单元格 `nowrap`（D1343 / D1344）；附本地按 Noto Sans SC（`ERP_E2E_BROWSER_CHANNEL=chrome`）的量测值与 CI 结果 | PR 正文、CI 链接 |
| 14 | **预算**：预算串通过，两次 run 链接（读键、带预算）；FA-21、FA-44 路由都 ±0 | bundle 报告、PR 正文 |
| 15 | **独立 QA**：走查样例与 t、a、b、c、f、h、q、r1、r2、w、x1、x3、n3，确认“单独售价”“重大权利”“合同负债”“兑换率”说法与教材一致，分摊与积分收入的计算正确，9 种论断组合与教材结论一致；r1、r2 的 0.01 舍入差读者能从口径第 6 条与脚注理解；x3 被阻断的原因读者能从规则说明理解；与 FA-21、FA-44 不混淆；两张表的行名与本书样例表逐字一致；侧栏新图标在浅色与深色下可辨 | QA 回执 |
| 16 | **界面可读性 7 条**；评审者按“可读性”一节逐字对照本书，并查看中文 / 红、英文 / 绿截图（评审项） | 慢测、组件测试、PR 截图与正文、评审 |
| 17 | **代码可读性**：FAMA-71 表 + 本书六条补充（含共享骨架一条）；测试文件 ≤ 250 行 | PR 正文、评审 |
| 18 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②）；PR 首次推送即带“## AC / DoD”一节，并带“rebase 自查”一节 | PR 正文 |

## 性能·预算

- **性能**：纯计算；两次比例分摊与一次乘除，常数次有理数运算；解读请求服务端 < 50 ms（不含 AI）。
- **预算**：按 D1324，每个页面项首屏 gzip Δ ≤ +200 B **且**原始 Δ ≤ +600 B；154,700 B 硬上限与 D1076 ④ 不变；原始一项由 `--first-screen-raw` 自动判定。其余各项以 FA-44 实测为基础（S84 评审，`origin/docs-s84-review-retro` 上 `design/tasks/S84.md:124`、`:130`：#1231 首屏 +86 / 原始 +373（Bundle [51410243130](https://github.com/lingshf/ai-native-erp/actions/runs/51410243130)）；route +45,720、chunk +7,458、CSS +518、interpret-panel +214、Companies +9）。**Backlog 45 会改变共享骨架所在的 chunk 与各页路由大小**：下表额度不变，但基线一律在 BL-45 合并后的实际 base 上读键重取，FA-44 实测只作参照：

  | 项 | 预算 | 说明 |
  | --- | --- | --- |
  | 首屏 gzip | ≤ +200 B | D1324。导航一项 + 路由登记 + 标签键 + 图标路径（68 字符，比 FA-44 长 26 字符）；**预测约 +100** |
  | 首屏原始 | ≤ +600 B | D1324，`--first-screen-raw +600`；**预测约 +400** |
  | 新路由 `CustomerLoyaltyPoints.tsx`（route） | ≤ +49,152 B | 同 FA-44 预算；FA-44 实测 +45,720；本页两张表、8 个字段，骨架改用共享代码后预计不大于 FA-44 |
  | 新路由 chunk | ≤ +10,240 B | 同 FA-44 预算（实测 +7,458） |
  | 页面 CSS `assets/CustomerLoyaltyPoints.css` | ≤ +700 B | 同 FA-44 预算（实测 +518） |
  | 公司页 `Companies.tsx`（route、chunk 各一） | ≤ +32 B | 目录一行；FA-44 实测 +9 |
  | 面板 `interpret-panel.tsx`（route、chunk 各一） | ≤ +450 B | 标签登记一行；FA-44 实测 +214；**超出即报 TL** |
  | FA-21、FA-44 路由 | **±0** | 本页不导入它们的模块 |
  | Backlog 45 共享骨架所在的 chunk | **±0** | 本页只导入，不改共享骨架 |
  | nav-search | ±0 | 不加别名 |
  | 其他 | ±0 | 未列出的 route 与 chunk 一律 ±0 |

- **预算串**：

  ```text
  --first-screen +200 --first-screen-raw +600 --route src/customer-loyalty-points/CustomerLoyaltyPoints.tsx=+49152 --chunk src/customer-loyalty-points/CustomerLoyaltyPoints.tsx=+10240 --chunk assets/CustomerLoyaltyPoints.css=+700 --route src/companies/Companies.tsx=+32 --chunk src/companies/Companies.tsx=+32 --route src/ai-interpret/interpret-panel.tsx=+450 --chunk src/ai-interpret/interpret-panel.tsx=+450
  ```

  键以读键 run 报告为准；额度不变。先不带预算跑一次读出准确键（那次即实测），再带预算跑；两次 run 链接贴进 PR。①② 并行时各自对自己的 base 取证，后合并者 rebase 后重跑。
- **风险与停下条件**：本页导入的 `exact-decimal.ts` 与 `job-costing-field-rule.ts` 已被多个路由导入，Backlog 45 的共享骨架也已被 FA-43、FA-44 等路由导入，预测不产生新的共享 chunk。**实测超过任一项、FA-21 / FA-44 路由或共享骨架 chunk 非零、或出现任何未列出的新 chunk，即停下报 PO**（interpret-panel 报 TL），报告实测值，由 PO 按实测改预算（同 D1324、D1328、D1334 的做法）；**不缩短用户可见文字、不压缩图标路径、不删图标**来凑预算（S82 行动项）。
- **基线命令**：本地，开工与提交前；Demo 窗口内只跑非 Vitest 项。`npm run typecheck`、`node scripts/slot/preflight.mjs --root .`、`npm run check`、`node scripts/gen-decisions-index.mjs --check`；测试用 `npm run test:changed`；新测试文件在 `scripts/test-shard-weights.json` 末尾登记（`node scripts/ci.ts weights-check`，Demo 窗口内改由 CI 取证）。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python `fractions.Fraction`（金额与每积分单独售价为分的整数，兑换率为 0.01% 的整数，积分数为整数）独立复算，只用标准库：

- 脚本与输出：[`FAMA-92-evidence/recompute-fama92.py`](FAMA-92-evidence/recompute-fama92.py) 与 `recompute-fama92.out.txt`，**与本书同一 PR 入库**。复跑：Windows 先设 `PYTHONIOENCODING=utf-8`，在 `FAMA-92-evidence/` 下运行 `python recompute-fama92.py > recompute-fama92.out.txt`；`git diff --no-index --ignore-cr-at-eol` 与入库版无差异；随机段种子 `random.Random(92)`；末行 `ALL MATCH`。
- 输出覆盖：样例两张表；第二期 t；9 个组合见证 a–h 与 q、x1′、x3′、r1、r2、u、w 的结果与论断，**每个对照用例逐值断言**分摊表的 Sp、S、G、A、两行比例与积分收入表的 C、I、L 共 9 个计算值与两个论断（S83 行动项 2）；舍入差见证 r1、r2 与至多 0.01 的说明；整组规则 x1、x1′、x2、x3、x3′、x3″、q′、x1+x2、x2+x3；字段错误 n1–n10 与合法、越界边界；宽度上界与见证 w；随机段 4,000 组的 9 个组合与 3 条规则计数、三种显示差分布、宽度越界 0 组；D990 结构上界、`NEVER` 清单对回答全文的检查与样例、t、c、h 的回答长度及全文。显示值、计数、上界都由 `check()` 锁定，漂移即 `MISMATCH`。图标路径长度（68 字符）不在脚本内，由 UI-23 t1 与评审核对。
- 随机段只证明可达取值与界值，不作测试依据；开发者的单测须独立实现，不复制脚本。实现措辞若改动，须同步改脚本并重跑。

## 不在范围

- 积分以外的客户选择权（续约选择权、折扣券）；积分由第三方兑付（主要责任人与代理人）；
- 生成凭证、过账；收入冲回（以前期间已确认额超过累计额）；积分有效期与过期失效的单独处理；合同变更；
- 估计单独售价（商品与每积分单独售价都由用户输入）；多于一项商品的分摊（FA-21 已有）；
- 可变对价、重大融资成分、附有销售退回条款的销售；
- FA-21、FA-44 页面与契约（都不改）；Backlog 45 的共享骨架（只导入）；迁移。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1347 | FAMA-92 FA-45 客户额外购买选择权（奖励积分）：交易价格分摊与积分收入（S85 ①）（TL 分配编号；题目由 D1346 定下，设计由 PO 决定，随本书 PR 评审）：<br>① **范围**：由合同价款、商品单独售价与授予积分数、每积分单独售价、预计兑换率算积分的单独售价，按两者单独售价的相对比例分摊合同价款，再按截至期末累计已兑换积分占期末预计兑换积分总数的比例算累计应确认的积分收入、本期积分收入（减以前期间已确认额）与合同负债期末余额；只计算，不过账；路由 `/customer-loyalty-points`，✦ 范围 `customerLoyaltyPoints`，文案键前缀 `clp.`，id 前缀 `clp-`，导航在“财务会计专题”的“收入、所得税与坏账”子组可变对价之后，侧栏名“奖励积分” / “Loyalty points”，图标“带撕线的兑换券”（68 字符，D1292 ③）；样例 FA-45（P 100,000；Sg 100,000；N 10,000；u 1.00；r 95%；R 4,500；E 9,500；Q 0；积分单独售价 9,500.00，商品 91,324.20、积分 8,675.80，累计与本期积分收入 4,109.59，合同负债 4,566.21，`discounted` / `partial`），加入 FA 节已有组“收入”（FA-44 之后），FA 组数仍为 29；只有本项合并时样例 87、范围 111、导航 107，与 S85 ② 都合并后 88 / 112 / 108；不加迁移；<br>② **字段**：8 个，均必填；合同价款与商品单独售价 0.01–999,999,999.99，每积分单独售价 0.01–99.99，预计兑换率 0.01–100.00，以前期间已确认额 0.00–999,999,999.99，均为不带符号的两位小数；授予积分数 1–9,999,999、累计已兑换积分 0–9,999,999、期末预计兑换总数 1–9,999,999 为整数（写法照 MA-40，`inputMode="numeric"`，带小数点为 `invalid`）；<br>③ **计算**：金额以分、兑换率以 0.01% 的 bigint / 精确分数计算，分摊额、累计收入与合同负债保持精确，每个显示值只舍入一次（半分远离零）；不用 FA-21 的最大余额法，分摊表两行、比例与合同负债的显示差至多 0.01（见证 r1、r2），用始终显示的固定脚注说明；不新增 `gcd`；<br>④ **整组规则**：expected_exceeds_granted（E > N）→ redeemed_exceeds_expected（R > E）→ prior_exceeds_cumulative（Q > 精确的累计应确认额，本页不处理收入冲回），命中即 200 与 `invalid`，模型调用 0 次；✦ 原因 `clp.outOfScope`；<br>⑤ **论断**：`allocation`（精确 P 与 S 比较：`discounted` / `atStandalone` / `premium`）与 `redemption`（`none` R = 0 / `partial` / `complete` R = E），9 个组合都可达，各有见证；<br>⑥ **登记顺序** `workingCapitalFinancing` → `customerLoyaltyPoints` → S85 ② `safetyStock`；目录顺序 “… FA-44 MA-42 FA-45 MA-43 FA-37”；`catalogue-fa.ts` 只本项改；③ Backlog 45 先合并，本项开工在其后并只用其共享骨架；后合并者 rebase 后逐文件对比接缝、`git grep` 全部计数（含 15 处 `toHaveLength(110)`）按实际值改写，不信 git 的静默合并，并按 rebase 自查清单核对序号与 “right after”；demo-answer 搜索清单加入 `slow2` 末尾（D1179 有效样本 CI 51436816482 与 51430900455 中 `slow-2` 都最少；② 进次少的 `slow3`；开工时复核，最少者已变即停下报 TL；不进 `slower`、`slowest`；加入前已超 12 s 即停下报 TL/PO），PR 写出该文件加入前后的 CI 耗时；<br>⑦ **✦ 阻断顺序** pending → 有结果无原因 → 整组规则 → 点名第一个字段；页面骨架只用 Backlog 45 的共享骨架（按 BL-45 合并后的实际导出），`calculator-page.ts`、`thisMonth` 与 `closedPanel` 只导入；结果区标题用 `clp.results`，`id="clp-results"`（D1313 ②）；分摊表 4 列（含合计行）、积分收入表 6 行，扣减行带“减：” / “Less:”；390 px 通用规则（D1343 / D1344）：样例中英两张表都不横向滚动，只有 w 可在 `scroll-hint` 容器内横向滚动、页面不溢出，列头可在词间换行、值单元格 `nowrap`、项目列 8rem，本地按 Noto Sans SC 与 `ERP_E2E_BROWSER_CHANNEL=chrome` 量测；<br>⑧ **D990**：结构上界 中 413 / 中 + 原理 546 / 英 717 / 英 + 原理 1,167，余量 33；开头句与原理段写法同 FA-44；禁词检查覆盖回答全文（✦ 回答的完整文字），页面上的论断检查只覆盖论断句；超过即停下报 PO，不缩短措辞；<br>⑨ **预算**（D1324）：首屏 gzip ≤ +200 B 且原始 ≤ +600 B；route ≤ +49,152 B、chunk ≤ +10,240 B、`assets/CustomerLoyaltyPoints.css` ≤ +700 B、Companies ≤ +32 B、interpret-panel ≤ +450 B（超出报 TL），FA-21、FA-44 路由与共享骨架 chunk ±0，其余 ±0；基线在 Backlog 45 合并后的实际 base 上重取；超出或出现新 chunk 即停下报 PO；<br>⑩ 独立 QA 需要；D1253 ①② 都适用；可读性为评审项（标签、行名、论断句逐字对照本书，截图中文 / 红、英文 / 绿）；可见 ✦ 入口与 AI 解读写入验收（#9）；教学样例 E2E 中文 / 红、英文 / 绿各一；走查新建 `walkthrough-fa-10`（D1134），FA-2 移入其中；权重新键按 D821 追加在末尾；测试文件 ≤ 250 行，预计超 200 行的文件开工即拆；PR 首次推送即带“## AC / DoD”与“rebase 自查”；不做凭证、收入冲回、积分过期、合同变更、单独售价估计与多商品分摊；不改 FA-21、FA-44 与 Backlog 45 的共享骨架 | 场景 | 本书；`FAMA-92-evidence/`；D1346（S84，#1234）；TL 分配；D1343；D1344；D1342；D1179；D1324；FAMA-90（D1340，FA-44）；FAMA-41（D1103，FA-21）；FAMA-87（MA-40）；D1298；D1292 ③；D1313；D990；D1253；D1134；D821；D685 |
