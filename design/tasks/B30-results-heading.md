# B30 计算器结果区标题改为“计算结果”

- 来源：[S78](S78.md) 有序 Backlog ③；设计决定 **D1313**（TL 分配编号；本书设计由 PO 决定）。
- **排期**：一个开发位，与 ① [FAMA-77](FAMA-77-lease-or-buy.md)（MA-34）、② [FAMA-78](FAMA-78-option-valuation.md)（MA-35）并行，冲突域见下。
- 基线：main `4a01f68`。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。**开工与 rebase 时须在实际 base 上重跑下面的检索命令**；行号或条数不符时停下报 PO。
- 只改文案与测试，不改计算、不加迁移。独立 QA：**需要，轻量**（中英文各走 3 个页面，见验收 #6）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用；D1253 ① 往返自查**不适用**（不改加载与状态），② 窄屏自查**适用**（标题变短，只需确认不溢出）。本地只用 `npm run test:local` 或 `test:changed`；Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/B30-results-heading.md` @ `<main 上的提交>`”（规则 22）。

## 来由

- **问题**：26 个计算器页面的结果区三级标题 `h3#<前缀>-results` 显示的是页面标题 `t("<前缀>.title")`，与页头二级标题逐字相同（例：`packages/web/src/bond-valuation/BondValuation.tsx:32` 页头与 `:87` 结果区都用 `bv.title`）。读屏用户按标题跳转时听到两次同一名称，结果区区域（`section aria-labelledby`）的可访问名称也只是页面名，看不出“这是结果”。已有页面早用专门的结果标题，例：每股收益 `eps.results`“计算结果” / “Results”（`packages/web/src/earnings/earnings-per-share-labels.ts:48`、`-en.ts:46`）。
- **检索**（`4a01f68` 上实跑）：
  - R1：`git grep -n -E 'id="[a-z]+-results">\{t\("[a-z]+\.title' 4a01f68 -- 'packages/web/src/*.tsx'` 为 **26 行**，即下表。
  - R2：`git grep -n -E 'id="[a-z]+-results"' 4a01f68 -- 'packages/web/src/*.tsx'` 为 40 行；其余 14 行已用专门键（`eps.results`、`cash.results`、`cf.result` 等），**不改**。
  - R3：在 26 个页面目录对应的 `packages/web/test/<目录>*` 中检索 `level: 3` 为 **52 行**，即每页两行：`*-state.test.tsx` 中按中文标题找结果区（例 `packages/web/test/bond-valuation-state.test.tsx:84`），`*.test.tsx` 中按英文标题断言（例 `packages/web/test/bond-valuation.test.tsx:164`）。
  - R4：`packages/infra/test` 中按这 26 个页面结果区的 id、标题或区域名查找的为 0 行（`getByRole("region"` 的全部用法都指向别的页面）；`packages/infra/test/support/textbook-walkthrough-fa25.ts:137` 用类名 `.bc-results p.bc-emphasis`，不受影响。

## 设计

- **新键**：每页标签加 `<前缀>.results`，中文“计算结果”、英文“Results”，与 `eps.results` 逐字相同；中文放在 `<前缀>-labels.ts`、英文放在 `<前缀>-labels-en.ts`，位置紧跟 `<前缀>.title` 之后（若该文件有按主题分组的注释，放在结果相关键之前；不重排已有键）。
- **改用**：下表 26 行把 `{t("<前缀>.title")}` 改为 `{t("<前缀>.results")}`。`<前缀>.title` 键保留（页头与导航仍用）。
- **不变**：`id`、`className`、`aria-labelledby`（`4a01f68` 上 29 处引用这些 id，改名后仍指向同一元素）；结果正文、✦ 位置、计算与解读；另 14 个已有专门键的页面；导航与页面标题。
- **通则**：按 D1313 ②，今后新建的计算器页面结果区标题一律用 `<前缀>.results`“计算结果” / “Results”；S78 ① `lb.results`、② `ov.results` 照此。评审时把 R1 作为检查命令，合并后应为 0 行。

### 页面清单（R1 的 26 行）

| 前缀 | 结果区标题位置 |
| --- | --- |
| `apc` | `packages/web/src/accounting-policy-change/AccountingPolicyChange.tsx:101` |
| `agi` | `packages/web/src/asset-group-impairment/AssetGroupImpairment.tsx:104` |
| `bv` | `packages/web/src/bond-valuation/BondValuation.tsx:87` |
| `bc` | `packages/web/src/borrowing-costs/BorrowingCosts.tsx:85` |
| `coc` | `packages/web/src/cost-of-capital/CostOfCapital.tsx:87` |
| `cp` | `packages/web/src/credit-policy/CreditPolicy.tsx:83` |
| `dr` | `packages/web/src/debt-restructuring/DebtRestructuring.tsx:86` |
| `dvp` | `packages/web/src/dividend-policy/DividendPolicy.tsx:89` |
| `eva` | `packages/web/src/economic-value-added/EconomicValueAdded.tsx:97` |
| `ev` | `packages/web/src/enterprise-valuation/EnterpriseValuation.tsx:101` |
| `erc` | `packages/web/src/error-correction/ErrorCorrection.tsx:89` |
| `flv` | `packages/web/src/financial-leverage/FinancialLeverage.tsx:93` |
| `fnf` | `packages/web/src/funding-need-forecast/FundingNeedForecast.tsx:103` |
| `fst` | `packages/web/src/fx-statement-translation/FxStatementTranslation.tsx:101` |
| `gg` | `packages/web/src/government-grant/GovernmentGrant.tsx:88` |
| `hfs` | `packages/web/src/held-for-sale/HeldForSale.tsx:89` |
| `hl` | `packages/web/src/high-low/HighLow.tsx:85` |
| `ip` | `packages/web/src/investment-property/InvestmentProperty.tsx:100` |
| `ll` | `packages/web/src/lessor-lease/LessorLease.tsx:89` |
| `ne` | `packages/web/src/nonmonetary-exchange/NonmonetaryExchange.tsx:98` |
| `ocb` | `packages/web/src/optimal-cash-balance/OptimalCashBalance.tsx:98` |
| `pp` | `packages/web/src/product-pricing/ProductPricing.tsx:87` |
| `sm` | `packages/web/src/sales-mix/SalesMix.tsx:85` |
| `sbp` | `packages/web/src/share-based-payment/ShareBasedPayment.tsx:93` |
| `sv` | `packages/web/src/stock-valuation/StockValuation.tsx:88` |
| `sev` | `packages/web/src/subsequent-events/SubsequentEvents.tsx:89` |

### 测试改动（R3 的 52 行）

- `*-state.test.tsx` 的 26 行：`screen.getByRole("heading", { name: zh["<前缀>.title"], level: 3 })` 改为 `zh["<前缀>.results"]`。
- `*.test.tsx` 的 26 行：`screen.getByRole("heading", { name: en["<前缀>.title"], level: 3 })` 改为 `en["<前缀>.results"]`。
- 另加一个守护测试（放在已有的标签或 App 级测试文件中，**不新建测试文件**，避免新增权重键）：对 26 个前缀断言中英文 `<前缀>.results` 分别为“计算结果”“Results”，且与 `<前缀>.title` 不同。若某页有中英键集合相等的断言，加键后自动满足。
- **过时注释**：`packages/infra/test/support/textbook-walkthrough-ma21.ts:106` 与 `textbook-walkthrough-ma22.ts:102` 写“The results section repeats the title as an h3; the page title is the h2.”，改为说明结果区标题为“计算结果”；它们后面的 `level: 2` 查找（`:107`、`:102`）保留不改。

## Demo 脚本清单（交版本管理）

`docs/demo/**` 不在本项改动范围。下面是 `4a01f68` 上 `docs/demo` 中引用这 26 个页面结果区（id、类名或标题）的全部位置（`4a01f68` 上按 `<前缀>-results` 检索共 42 行，下表逐文件列出），供版本管理在 B30 合并后核对 Demo 是否需要读新标题：

| 文件（`docs/demo/v0.50.0/scripts/`） | 行 | 选择方式 | 受影响 |
| --- | --- | --- | --- |
| `capture/blocked-states.mjs` | `:211`、`:221` | id / 类名 | 否 |
| `capture/fa-assets-and-revenue.mjs` | `:30`、`:232`、`:355`–`:356` | id / 类名 | 否 |
| `capture/fa-investments-and-debt.mjs` | `:274`、`:276`、`:354`、`:359` | id / 类名 | 否 |
| `capture/fa-reporting-adjustments.mjs` | `:13`、`:15`、`:17`、`:112`、`:114` | id / 类名 | 否 |
| `capture/management-calculators.mjs` | `:31`、`:343`、`:555`、`:557`、`:559`、`:633`、`:676` | id / 类名 | 否 |
| `capture/s73-scenes.mjs` | `:15`、`:75` | id / 类名 | 否 |
| `capture/s74-scenes.mjs` | `:16`、`:58`、`:90` | id / 类名 | 否 |
| `capture/s75-scenes.mjs` | `:19`–`:21`、`:53`、`:79` | id / 类名 | 否 |
| `fake-browser.mjs` | `:370`–`:442`、`:530`、`:536` | id / 类名（假浏览器的选择器实现） | 否 |

- 另：`docs/demo/v0.20.0/scripts/capture.mjs:88` 断言的是页头 h2 标题，不受影响；v0.40 / v0.41 的抓图脚本用 `.bc-results-body`、`.hl-results-body` 类名，不受影响。
- 结论：现有 Demo 脚本都按 id 或类名选择，**不读结果区标题文字**，B30 合并后无需改动即可运行。若版本管理在下一次 Demo 中要展示新标题（例如读区域名“计算结果”），可在这些位置改读 `<前缀>.results`；那是 Demo 的改动，不在本项。
- PR 正文须在实际 head 上重跑 `git grep -n -E '(apc|agi|bv|bc|coc|cp|dr|dvp|eva|ev|erc|flv|fnf|fst|gg|hfs|hl|ip|ll|ne|ocb|pp|sm|sbp|sv|sev)-results' <head> -- docs/demo`，逐行确认仍按 id 或类名选择；若出现按标题文字选择结果区的行，列进 PR 并通知版本管理。

## 冲突域

- **专属**：上表 26 个页面文件与它们的中英标签文件；R3 的 52 行所在的 52 个测试文件；两个走查支持文件的注释行。
- **与 ① MA-34、② MA-35**：①② 新建页面并只在共享登记处追加，不改这 26 个页面文件（含 `ProductPricing.tsx`、`LessorLease.tsx`、`EnterpriseValuation.tsx`）及其测试；B30 不碰登记处。文件不相交，三项互不阻塞。①② 的新页面直接用 `lb.results` / `ov.results`。
- **权重文件**：不新建测试文件，不改 `scripts/test-shard-weights.json`。
- **不改**：14 个已有专门结果键的页面；`docs/demo/**`；`web/src/ai-interpret/`；任何计算与契约。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | R1 在 head 上为 0 行；R2 仍为 40 行（id 不变） | PR 正文附两条命令输出 |
| 2 | 26 页中英文 `<前缀>.results` 为“计算结果” / “Results”，与 `<前缀>.title` 不同（守护测试） | 组件测试 |
| 3 | R3 的 52 行改为 `.results` 后通过；`aria-labelledby` 区域名变为“计算结果” / “Results” | 组件测试 |
| 4 | 页头 h2、导航、页面标题不变；结果正文与 ✦ 行为不变（已有测试不改断言即通过） | CI 链接 |
| 5 | 两个过时注释已改；Demo 脚本清单在 head 上重跑并附进 PR | PR 正文 |
| 6 | **独立 QA（轻量）**：中文 / 红与英文 / 绿各走债券价值评估、出租人租赁、企业价值评估 3 页，确认结果区标题为“计算结果” / “Results”，读屏按标题跳转不再重复页面名；390 px 下标题不溢出 | QA 回执 |
| 7 | **预算**：两次 run 链接（读键、带预算） | bundle 报告 |
| 8 | **DoD** 逐条勾选 | PR 正文 |

## 性能·预算

- 每页标签文件加一对短字符串（中文 4 字、英文 7 字符），落在各自的路由 chunk；首屏、nav-search 不变。
- 预算：首屏 ±0；26 个页面各 `--route` 与 `--chunk` ≤ +128 B；其余 ±0。先不带预算跑一次读出准确键（那次即实测），再带预算跑。若某页标签被打进共享 chunk 或首屏，停下报 PO。
- 预算串（由 R1 生成）：

  ```text
  --first-screen +0 --route src/accounting-policy-change/AccountingPolicyChange.tsx=+128 --chunk src/accounting-policy-change/AccountingPolicyChange.tsx=+128 --route src/asset-group-impairment/AssetGroupImpairment.tsx=+128 --chunk src/asset-group-impairment/AssetGroupImpairment.tsx=+128 --route src/bond-valuation/BondValuation.tsx=+128 --chunk src/bond-valuation/BondValuation.tsx=+128 --route src/borrowing-costs/BorrowingCosts.tsx=+128 --chunk src/borrowing-costs/BorrowingCosts.tsx=+128 --route src/cost-of-capital/CostOfCapital.tsx=+128 --chunk src/cost-of-capital/CostOfCapital.tsx=+128 --route src/credit-policy/CreditPolicy.tsx=+128 --chunk src/credit-policy/CreditPolicy.tsx=+128 --route src/debt-restructuring/DebtRestructuring.tsx=+128 --chunk src/debt-restructuring/DebtRestructuring.tsx=+128 --route src/dividend-policy/DividendPolicy.tsx=+128 --chunk src/dividend-policy/DividendPolicy.tsx=+128 --route src/economic-value-added/EconomicValueAdded.tsx=+128 --chunk src/economic-value-added/EconomicValueAdded.tsx=+128 --route src/enterprise-valuation/EnterpriseValuation.tsx=+128 --chunk src/enterprise-valuation/EnterpriseValuation.tsx=+128 --route src/error-correction/ErrorCorrection.tsx=+128 --chunk src/error-correction/ErrorCorrection.tsx=+128 --route src/financial-leverage/FinancialLeverage.tsx=+128 --chunk src/financial-leverage/FinancialLeverage.tsx=+128 --route src/funding-need-forecast/FundingNeedForecast.tsx=+128 --chunk src/funding-need-forecast/FundingNeedForecast.tsx=+128 --route src/fx-statement-translation/FxStatementTranslation.tsx=+128 --chunk src/fx-statement-translation/FxStatementTranslation.tsx=+128 --route src/government-grant/GovernmentGrant.tsx=+128 --chunk src/government-grant/GovernmentGrant.tsx=+128 --route src/held-for-sale/HeldForSale.tsx=+128 --chunk src/held-for-sale/HeldForSale.tsx=+128 --route src/high-low/HighLow.tsx=+128 --chunk src/high-low/HighLow.tsx=+128 --route src/investment-property/InvestmentProperty.tsx=+128 --chunk src/investment-property/InvestmentProperty.tsx=+128 --route src/lessor-lease/LessorLease.tsx=+128 --chunk src/lessor-lease/LessorLease.tsx=+128 --route src/nonmonetary-exchange/NonmonetaryExchange.tsx=+128 --chunk src/nonmonetary-exchange/NonmonetaryExchange.tsx=+128 --route src/optimal-cash-balance/OptimalCashBalance.tsx=+128 --chunk src/optimal-cash-balance/OptimalCashBalance.tsx=+128 --route src/product-pricing/ProductPricing.tsx=+128 --chunk src/product-pricing/ProductPricing.tsx=+128 --route src/sales-mix/SalesMix.tsx=+128 --chunk src/sales-mix/SalesMix.tsx=+128 --route src/share-based-payment/ShareBasedPayment.tsx=+128 --chunk src/share-based-payment/ShareBasedPayment.tsx=+128 --route src/stock-valuation/StockValuation.tsx=+128 --chunk src/stock-valuation/StockValuation.tsx=+128 --route src/subsequent-events/SubsequentEvents.tsx=+128 --chunk src/subsequent-events/SubsequentEvents.tsx=+128
  ```

- **迁移**：无。

## 不在范围

- 另 14 个页面的结果标题措辞统一（如“现金预算”“经济订货量”“预测结果”保留）；
- 改 id、类名或区域结构；
- 任何 Demo 脚本改动（交版本管理）。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1313 | B30 计算器结果区标题（S78 ③）（TL 已批准；已合并 #1172 `10d22fa`）：<br>① **改动**：26 个计算器页面（R1）的结果区 h3 由页面标题改为新键 `<前缀>.results`“计算结果” / “Results”，与 `eps.results` 一致；`<前缀>.title` 保留给页头与导航；id、类名、`aria-labelledby` 不变；52 行测试同步，另加一个守护测试，不新建测试文件；<br>② **通则**：今后新计算器页面的结果区标题一律用 `<前缀>.results`；S78 ① `lb.results`、② `ov.results` 照此；结果区标题的 id 用单个词、不含连字符，因为 B30 守护测试只对单词 id 做键与文字检查，带连字符的 id 只受 `.title` 检查（#1172 评审 N4）；R1 作为评审检查命令；<br>③ **Demo**：现有 Demo 脚本都按 id / 类名选择，不受影响；本书列出全部相关脚本位置交版本管理，B30 合并后由版本管理决定 Demo 是否改读新标题；<br>④ **预算**：首屏 ±0；26 页 route 与 chunk 各 ≤ +128 B；<br>⑤ 独立 QA 轻量（3 页 × 中英）；D1253 ② 适用、① 不适用；不加迁移 | 范围 | 本书；[S78](S78.md) ③；FAMA-77（D1311）；FAMA-78（D1312）；`earnings-per-share-labels.ts:48` |