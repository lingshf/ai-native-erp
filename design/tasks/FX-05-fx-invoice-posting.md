# FX-05 外币：发票与贷项过账、订单开票、入库成本、账龄合计按币种

- Sprint：S37 及以后（[外币设计](../fx-design.md)；[S36 计划](S36.md#s36-期间决定) D684、D778）　依赖：**FX-01 合并**（`convertLines`、`selectRate`，已于 `c1f8f26` 合并）、**FX-04 合并**（旁表与写入函数、核对读会计币、`FX_ITEM_SOURCE_MISSING`、`FX_ERROR_PARAMS` 中的 `count`）　不加迁移　建议分支：`fx-05-fx-invoice-posting`
- 冲突域（逐个列文件）：
  - 修改（热点）：`packages/core/src/application/trade-documents.ts`（净增 ≤ 100 行，见“可读性”）；
  - 修改：`packages/core/src/domain/trade-calculation-input.ts`（`:35-40` 放开“原币 = 会计币”）、`packages/core/src/application/trade-invoice-calculation.ts`（`:31` 精度）、`trade-invoice-order-match.ts`（`:42-47` 只留“订单币 = 发票币”）、`trade-inventory-receipt.ts`（`:35` 成本）、`trade-action-credit.ts`、`trade-action-credit-line.ts`（贷项继承快照）、`trade-action-context.ts`（外币未结项的动作守卫，FX-06 再放开）；
  - 新增：`packages/core/src/application/trade-invoice-fx.ts`（取汇率、逐行换算、凭证行原币汇总、旁表写入参数；热点外的全部外币逻辑）；
  - 修改（共享单文件）：`packages/core/src/application/fx-errors.ts`（加 `FX_RATE_STALE`、`FX_REPORT_CURRENCY_LIMIT`）、`packages/core/src/domain/index.ts`（`FxFieldIssue` 规则加 `rateStale`、`currencyLimit`）、`packages/core/src/contracts/trade-documents.ts`（`fx` 只读块、确认的 `rate`）、`packages/core/src/contracts/journals.ts`（计划行可选 `fx`）、`packages/core/src/contracts/trade-reporting.ts`（`totals` 改为按币种分组，D778）；
  - 修改（D778 消费方）：`packages/infra/src/storage/trade-reporting.ts`（`:31-58` 合计 SQL）、`packages/web/src/trade-reports/use-company-reports.ts:53`、`packages/web/src/trade-reports/open-items-view.tsx:7,68-74`、`packages/infra/bench/trade-http.ts:277,418-446`、`packages/infra/test/support/trade-reporting-legacy.ts:111-140`；现有测试 `packages/web/test/trade-reports.test.tsx`、`packages/infra/test/application/trade-documents.test.ts` 中的合计断言；
  - 新增测试：`packages/infra/test/fx-invoice-posting.test.ts`、`packages/infra/test/fx-credit-posting.test.ts`、`packages/infra/test/fx-aging-totals.test.ts`、`packages/infra/test/http/fx-invoice.test.ts`；`scripts/test-shard-weights.json` 追加；
  - **不涉及**：结算、预收预付、核销、取消、冲销的外币换算（FX-06）；重估与 `FX` 适配器（FX-07）；页面上的币种与汇率、账龄按币种显示（FX-08）；迁移。
- 类型：服务 + 契约 + 报表读　优先级：P2

## 现状（main `48086f9`，FX-04 合并后在实际 base 上重核行号）

- 币种校验：私有 `company(repo, code, currency)`（`packages/core/src/application/trade-documents.ts:671-675`）在 `currency` ≠ 法人会计币时报 `tradeDocumentError("currency","currency")`；调用方为结算 `:407`、`createOrder` `:733`、`priceOrder` `:751`（报价经它定价，`trade-quotes.ts:87,196`）、发票 `prepare` `:792`。
- 计算器入参要求 `currency === accountingCurrency`（`packages/core/src/domain/trade-calculation-input.ts:35-40`）；订单、发票用法人精度（`trade-documents.ts:691`、`:823`，`trade-invoice-calculation.ts:31`）。
- 发票 `prepare`（`trade-documents.ts:790-870`）的指纹（`:833-845`）哈希 `"trade-invoice-preview-v1"`、commandHash、`journal.fingerprint`、伙伴、档案、条款、配置、科目、订单、匹配与库存；`confirm`（`:903-1012`）重跑 `prepare`，指纹不同报过期，然后过账、写单据与库存。
- 订单开票：`trade-invoice-order-match.ts:42-47` 已校验订单币 = 发票币；现在只是 `company()` 挡住了外币订单。
- 贷项：`trade-action-credit.ts` 生成贷项未结项；原发票只把版本 +1，剩余不变（贷项与原发票的核销在 FX-06）。`trade_credit_lines.credit_id` 指向 `trade_item_sources`，不是 `trade_documents`。
- 其他动作：预收预付 `trade-action-advance.ts:38` 与结算 `trade-documents.ts:407` 已要求会计币；核销 `trade-action-settlement.ts:26` 只比较两边币种相同，取消、冲销不检查币种，凭证币种取 `company.currency`（`trade-action-journal.ts:51`）。
- 入库成本取计算器 `expense`（`trade-inventory-receipt.ts:35`）。
- 汇率：`repo.effectiveFxRate(company, type, currency, date)` 与 `selectRate`（`packages/core/src/application/fx-rates.ts:195-199`）；缺汇率报 `FX_RATE_MISSING`，`params` 为 `currency`、`date`。逐行换算 `convertLines`（`packages/core/src/domain/fx.ts:127`，内部 `convertLine` `:105`）与 `convertToAccounting`（`:81`），溢出返回 `overflow`。币种查询 `repo.currency(company, code)`（`fx-rates.ts:161`）。
- 账龄合计：`packages/infra/src/storage/trade-reporting.ts:31-58` 对范围内全部未结项按 `kind`、`bucket` 求和，不分币种；契约 `totals` 是一个 `strictObject`（`packages/core/src/contracts/trade-reporting.ts:58-67`），单项已带 `currency`（`:32`）。消费方：网页 `use-company-reports.ts:53`、`open-items-view.tsx:68-74`（逐键渲染 KPI，表头显示 `company.currency`）；bench `trade-http.ts:277`、`:418-446`；测试支撑 `trade-reporting-legacy.ts:111-140`。

## 设计决定（产品负责人）

按 [外币设计](../fx-design.md) §4–§5、§6.4、§8 落实。下面是设计稿留给本片的细化，以及 TL 决定 D778。

### 币种

- 发票、订单、报价的币种 = 法人会计币，或 `repo.currency(company, code)` 查到的启用币种；未登记或停用报 `FX_CURRENCY_UNKNOWN`（FX-AC-3）。会计币路径一字不改。
- 原币金额用该币种自己的精度（`currencies.scale`，`025-fx-rates.sql:1`）计算；会计币金额用法人精度。订单、报价只存原币，不取汇率（§5.3）。
- 结算 `:407` 与预收预付 `trade-action-advance.ts:38` 的会计币校验保留，FX-06 放开。

### 发票（§5.1、§5.2、§4.3）

1. 计算：共享计算器按原币与原币精度算全部金额（现有行为）。
2. 取汇率：类型 `spot`，业务日 = 发票 `accountingDate`。没有汇率时，预览报 `FX_RATE_MISSING`，不写任何表。
3. 换算：用 FX-01 `convertLines` 逐行、逐构成换算（净额、可抵扣税、不可抵扣税）。单据会计币合计 = 各行之和，不对合计再换算。换算溢出按现有“金额越界”拒绝（与原币计算越界同一错误与路径）。
4. 凭证：沿用现有凭证计划，计划里的金额换成会计币。每条凭证行的原币借贷，等于并入该行的各构成的原币之和，与会计币按同一个行键汇总：控制科目行是全部行，收入或费用行与税科目行按现有键。每条凭证行写一条 `journal_line_currency`，带原币借贷与汇率快照。凭证仍须平衡；逐行换算使会计币天然平衡，所以不做尾差调整。
5. 写入（同一事务，用 FX-04 的写入函数）：
   - `fx_document_amounts`：快照与会计币 net/tax/gross；
   - `fx_document_line_amounts`：逐行；
   - `fx_item_amounts`：发票未结项的 H，等于单据会计币合计，引用同一快照；
   - `journal_line_currency`：逐凭证行。
   - 会计币发票一行旁表都不写（§13.1）。
6. 库存：外币采购入库的层成本 = 该行会计币的净额 + 不可抵扣税（§8，D742）；会计币发票不变。
7. 指纹：
   - 会计币发票的指纹输入与现在完全相同，不加空元素。所以现有回执、重放、预览指纹逐字节不变。
   - 外币发票在现有输入之后追加快照（类型、币种、生效日、版本、`rate_e8`、换算因子）。
8. 确认（§4.3）：
   - 外币发票的确认请求必须带 `rate: { validFrom, version }`（预览 `fx` 块原样回传）；会计币发票带了报 400，外币发票缺了也报 400。
   - 确认时先重新取汇率：没有汇率报 `FX_RATE_MISSING`；选中的（生效日，版本）与请求不同报 `FX_RATE_STALE`（`CONFLICT`，`params` 为 `currency`、`date`）。
   - 然后才做现有的指纹比较。两种情况都不写任何表。
   - 这样“汇率变了”与“其他输入变了”可以区分，不需要猜测旧快照。
9. 订单开票：订单币 = 发票币（现有校验）。汇率取开票业务日即期，与订单日无关（§5.3）。

### 贷项（§6.4、D737）

- 原发票是外币时，贷项继承原发票快照（从原发票的 `fx_document_amounts` 读取），不取当日汇率，所以不会出现 `FX_RATE_MISSING` 或 `FX_RATE_STALE`。
- 贷项逐行用同一快照、同一 `convertLines` 换算。贷项未结项的 H = 逐行之和，写入该未结项的 `fx_item_amounts`，引用原快照的汇率行。贷项凭证行写 `journal_line_currency`。
- 贷项没有 `trade_documents` 行，所以不写 `fx_document_amounts`（FX-04“约束归属”：该表只用于外币发票）。逐行会计币不落表，需要时由原快照与 `trade_credit_lines` 重算，结果确定。
- 原发票只升版本，不写 `fx_action_item_amounts`（剩余不变，H 不消耗）。贷项与原发票核销时的 H、U 份额由 FX-06 按 D776 处理。
- 采购退货：存货按来源层成本冲出（D697），会计币贷项与层成本的差额规则不变，不另设汇兑分录（§8）。
- 指纹：会计币贷项不变；外币贷项在现有输入之后追加继承快照的键。

### 外币未结项上的其他动作（到 FX-06 之前）

核销（`apply`）、取消（`cancel`）、冲销（`reverse`）的目标或来源只要有一方是外币未结项，就在 `trade-action-context.ts` 报 `tradeDocumentError(<目标路径>, "currency")`，不写入。错误码与现有结算、预收预付的币种拒绝相同。贷项不受此限。FX-06 删除这条守卫，并在那里实现换算。这样 FX-05 合并后，任何动作都不会用会计币公式去改外币未结项。

### 契约

- 发票预览、详情（`document`）、回执加可选 `fx` 只读块，会计币单据没有这个键，所以现有响应逐字节不变：
  - `rate`：`type`、`currency`、`validFrom`、`version`、`rate`（十进制字符串，FX-02 `formatRate`）、`factor`；
  - `netAccMinor`、`taxAccMinor`、`grossAccMinor`；
  - `lines`：逐行 `lineNo`、`netAccMinor`、`deductibleTaxAccMinor`、`expenseTaxAccMinor`、`grossAccMinor`。
- 贷项动作的预览与回执加可选 `fx`：继承的 `rate`，以及贷项 `netAccMinor`、`taxAccMinor`、`grossAccMinor`。
- 凭证计划行（`contracts/journals.ts`）加可选 `fx`：`currency`、`debitTxnMinor`、`creditTxnMinor`。凭证读取页的原币显示在 FX-08。
- 发票确认加可选 `rate: { validFrom, version }`，规则见上面“确认”。

### 账龄合计按币种（D778）

- 契约 `tradeReportSchema.totals` 改为数组，每个元素是 `{ currency, invoiceGrossMinor, notDue, overdue1_30, overdue31_60, overdue61_90, overdue91Plus, creditGrossMinor, advanceGrossMinor }`。每个元素只对该币种的未结项求和，各金额是该币种原币最小单位。不同币种永不相加，也不另出会计币合计（会计币合计列由 FX-08 按 §11 决定是否加）。
- 组的取舍与顺序：
  - 法人会计币一组总是存在，并排在第一位；范围内没有会计币项时，各值为 0。所以只有会计币数据时，数组恰好一个元素，值与现在的 `totals` 逐字段相同；空范围也是一个全 0 组。
  - 每个外币，只要它在所选范围、截至 cutoff 的八个合计里有任何一个 ≠ 0，就出一组；外币组按币种代码升序排列。已结清的外币不出组。
- 范围与现在相同：`party`、`side`、`basis`/`month`，每页返回同样的完整合计（合计覆盖整个范围，不随分页变化）。
- 上限：外币组最多 999 个（加会计币组共 1,000）。超过时整次报表报 `FX_REPORT_CURRENCY_LIMIT`（`CONFLICT`，`params.count` = 有余额的外币数，十进制字符串）。FX-02 允许任意三位大写代码，所以不能假设币种数有上限。
- SQL：在现有聚合里，把 `GROUP BY kind,bucket` 改为 `GROUP BY currency,kind,bucket`，外层按 `currency` 汇总。仍是同一次扫描，同一个 `open_items_reporting` 范围。
- 消费方：
  - 网页 KPI 只显示会计币组（`use-company-reports.ts:53` 取 `currency === company.currency` 的组，即第一组）。外币组到 FX-08 才显示。在此之前页面不出现跨币种相加的数字。
  - bench 与测试支撑改为比较数组。

## 用户可见变化

- 无界面变化（页面上的币种与汇率在 FX-08）。
- HTTP 可以录入外币发票、订单、报价，以及外币发票的贷项；预览与详情带 `fx` 块。
- 账龄报表的 `totals` 变为按币种分组的数组（契约变更，网页与 bench 同步）。
- 外币未结项上的核销、取消、冲销在 FX-06 前被拒。

## 范围

1. 币种放开：订单、报价、发票按“币种”一节处理；计算器与精度。
2. 发票换算、凭证原币、旁表写入、指纹、确认的汇率比较；订单开票。
3. 贷项继承快照与旁表写入。
4. 入库成本取会计币。
5. 外币未结项的动作守卫。
6. 契约 `fx` 块、确认的 `rate`、计划行 `fx`；错误码 `FX_RATE_STALE`、`FX_REPORT_CURRENCY_LIMIT` 与 HTTP 映射（`params` 只用白名单里的 `currency`、`date`、`count`）。
7. D778：账龄合计按币种，以及全部消费方。

## 入口参数与异常

| 入口 | 新增或改变的拒绝 | 写入 |
| --- | --- | --- |
| 订单、报价创建与定价 | 未登记或停用币种 `FX_CURRENCY_UNKNOWN` | 无 |
| 发票预览 | `FX_CURRENCY_UNKNOWN`；`FX_RATE_MISSING`（`currency`、`date`）；换算溢出按现有金额越界 | 无 |
| 发票确认 | `rate` 缺失（外币）或多余（会计币）400；`FX_RATE_MISSING`；`FX_RATE_STALE`；然后是现有的指纹过期 | 无 |
| 贷项预览与确认 | 无新增（快照继承） | — |
| 核销、取消、冲销 | 任一方为外币未结项：`tradeDocumentError(…, "currency")` | 无 |
| 账龄列表 | 外币组 > 999：`FX_REPORT_CURRENCY_LIMIT`（`count`） | — |

## 不在范围

- 外币结算、预收预付、核销、取消、冲销与已实现差额（FX-06）；重估（FX-07）；报告币（FX-09）。
- 页面：发票币种与汇率、凭证原币列、账龄按币种分组及会计币合计列（FX-08）。
- 业务事件与旧账导入仍只接受会计币（§3 末段）。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 币种：法人会计币 EUR，登记启用 USD（精度 2）与 JPY（精度 0）。USD 订单、USD 报价、JPY 订单创建与定价成功，原币按各自精度；未登记 `GBP` 与停用币种在订单、报价、发票上都报 `FX_CURRENCY_UNKNOWN`，无写入；EUR 单据的响应与基线逐字段相同 | 集成测试 | 全平台 | FX-AC-3 |
| 2 | 取汇率：§4.4 例，7-03 的发票取版本 1，7-06 的发票取版本 2；没有汇率的业务日预览报 `FX_RATE_MISSING`，`params` 为 `currency`、`date`，单据、凭证、未结项、七张旁表行数不变 | 集成测试 | 全平台 | FX-AC-2 |
| 3 | 过账（§5.1 例 1）：USD 发票一行净额 1,000.00、税 200.00，即期 0.91234567。凭证会计币控制 109482、收入 91235、税 18247，借贷平衡；每条凭证行有一条 `journal_line_currency`，原币借贷等于并入该行的原币之和（控制 120000、收入 100000、税 20000），快照指向所用汇率行；`fx_document_amounts`（109482 = 91235 + 18247）、`fx_document_line_amounts`、`fx_item_amounts`（H = 109482）各一行；`open_items` 金额为 USD 原币。多行发票（三行、两个税码、两个维度）：会计币合计 = 逐行之和，不等于合计直接换算时以逐行为准；JPY 例 2 得 6123。同一夹具的 EUR 发票：七张旁表无新行 | 集成测试 | 全平台 | FX-AC-6、FX-AC-1 |
| 4 | 过期与重现：预览后，同一生效日录入新版本汇率，确认报 `FX_RATE_STALE`，无写入；按新预览确认成功并取新版本。外币确认缺 `rate`、会计币确认带 `rate` 各报 400。过账后再录入同日新版本：重新读发票详情、未结项、凭证与旁表，会计币金额与快照不变；新发票取新版本 | 集成测试 | 全平台 | FX-AC-4、§4.3 |
| 5 | 兼容：一组固定的会计币发票命令，预览指纹等于在 base（未改代码）上算出的值（测试内记录的常量）；用 base 写下的回执在本片上重放，返回逐字节相同；现有 Full 中发票、订单、报价、贷项、核对与账龄测试全部不变通过 | 集成测试 + 现有 Full | 全平台 | D735 |
| 6 | 订单开票：USD 订单（订单日 7-01）在 7-06 开票，取 7-06 适用的汇率；订单币 USD、发票币 EUR 报现有的币种不符；部分开票两次各取自己业务日的汇率 | 集成测试 | 全平台 | §5.3 |
| 7 | 贷项：USD 应收发票 1,000.00（0.90，H 90000），之后录入 0.95 的汇率；对它开 200.00 USD 贷项。贷项会计币 18000（继承 0.90，不读新汇率），凭证行有 `journal_line_currency`；贷项未结项 `fx_item_amounts` H = 18000，引用原汇率行；没有新的 `fx_document_amounts` 行；原发票的旁表行与 H 不变。删掉相关日期的全部汇率后，同样的贷项仍成功。三行贷项的会计币 = 逐行换算之和 | 集成测试 | 全平台 | §6.4、D737 |
| 8 | 入库成本：USD 采购发票一行库存品，净额 500.00、不可抵扣税 50.00，汇率 0.90。层成本 = 45000 + 4500 = 49500（会计币）；随后对它开采购贷项退货，存货按来源层成本冲出，无汇兑分录；存货核对差额 0 | 集成测试 | 全平台 | FX-AC-16 |
| 9 | 守卫：对外币发票做核销（与另一 USD 项）、取消、冲销，各报 `tradeDocumentError(…, "currency")`，无写入；外币发票上收款（结算）与 USD 预收仍报现有币种错误；同一夹具里 EUR 项的这些动作照常成功 | 集成测试 | 全平台 | §15 FX-06 边界 |
| 10 | 核对：第 3、7、8 条之后，AP、AR 核对差额 0（会计币余额来自 FX-04 的旁表公式），`otherSourceMinor` 不变 | 集成测试 | 全平台 | FX-AC-15（发票与贷项部分） |
| 11 | 账龄合计（D778）：EUR 会计币，范围内有 EUR、USD、JPY 未结项，以及一个已结清的 GBP 项。`totals` 依次为 EUR、JPY、USD 三组，每组只含本币种的金额，没有 GBP 组；`party`、`side` 过滤后组随之变化；只有 EUR 数据时，恰好一组，值等于改动前 `totals` 的各字段；空范围是一个全 0 的 EUR 组；第二页的 `totals` 与第一页相同。上限：999 个有余额的外币通过，1,000 个报 `FX_REPORT_CURRENCY_LIMIT`，`params.count` = `"1000"`（测试库可直写未结项与旁表行） | 存储测试 + 集成测试 | 全平台 | D778、§11 |
| 12 | HTTP（经真实 worker 执行器）：外币发票预览与确认成功各一条，响应带 `fx` 块且按契约解析；`FX_CURRENCY_UNKNOWN`、`FX_RATE_MISSING`、`FX_RATE_STALE`、`FX_REPORT_CURRENCY_LIMIT` 各一条，状态码与 `params`（`currency`、`date`、`count`）跨 worker 后仍在；账龄响应按新契约解析 | HTTP 测试 | 全平台 | FX-AC-18 |
| 13 | 网页：`trade-reports.test.tsx` 中账龄 KPI 显示会计币组；模拟响应含 USD 组时，KPI 数值只等于 EUR 组，不含 USD 金额；现有网页测试全部通过 | 组件测试 | 全平台 | D778 |
| 14 | bench：`trade-http.ts` 按数组比较合计。合并前，在 PR 头上手动触发一次 `bench.yml`（`workflow_dispatch`，`ref` = PR 分支），作业 `trade-http` 成功、各场景 `pass`；合并后，一次检出 SHA 包含合并提交的实际运行（判定同 FX-04 验收 9），`trade-http` 与 `inventory` 作业成功。交接附两次运行号 | bench | Linux CI | FX-AC-21 F5 |
| 15 | 规模：`trade-documents.ts` 净增 ≤ 100 行；新文件 ≤ 300 行；新函数 ≤ 80 行、嵌套 ≤ 3 层 | 评审 | — | §15、路线图 §5 |

## 性能考虑

- 会计币单据：不取汇率、不写旁表，多一次币种比较；发票与贷项的过账路径与现在相同。
- 外币发票：多一次主键读汇率（`fx_rates` 主键前缀），旁表写入行数 = 2 + 行数 + 凭证行数（发票上限 100 行），在同一事务里。不设新预算，现有发票过账预算适用（bench 未覆盖外币过账，F1–F3 由 FX-10 正式记录）。
- 账龄合计：仍是一次扫描，只是分组多了 `currency`；只有会计币数据时结果是一组。证据是验收 14。

## 可读性

- 按[路线图 §5](../roadmap.md#5-团队流程) ①–⑥。
- `trade-documents.ts` 只改调用点：`company()` 拆为“单据币种”（`repo.currency`）与原有的结算检查，在 `prepare` 中调用 `trade-invoice-fx.ts`，在 `confirm` 中加一次汇率比较。净增 ≤ 100 行；超过时把逻辑移进 `trade-invoice-fx.ts`。
- 换算只调用 FX-01 的纯函数，不在应用层重写舍入。
- 发票与贷项共用一个“按快照逐行换算并汇总凭证行原币”的函数。
- 账龄合计只改一段 SQL 与一个映射函数，不复制投影。

## 设计阶段质量项

- **UI**：`not_applicable`。网页只把 KPI 的数据源改成会计币组（显示不变）；币种与汇率的界面在 FX-08。
- **功能边界**：`applicable`。管单据（发票、贷项、订单、报价）的外币换算与写入；结算和动作的换算属于 FX-06，所以本片加守卫。
- **性能计划**：`applicable`。会计币路径零额外读写；账龄合计同一扫描，见验收 14。
- **数据迁移**：`not_applicable`。不加迁移；旁表由 FX-04 建立，本片只写入新单据。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| 1–6、9–10 | `npx vitest run packages/infra/test/fx-invoice-posting.test.ts` | 本机 + CI | QA |
| 7–8 | `npx vitest run packages/infra/test/fx-credit-posting.test.ts` | 本机 + CI | QA |
| 11 | `npx vitest run packages/infra/test/fx-aging-totals.test.ts` | 本机 + CI | QA |
| 12 | `npx vitest run packages/infra/test/http/fx-invoice.test.ts` | 本机 + CI | QA |
| 13 | `npx vitest run packages/web/test/trade-reports.test.tsx` | 本机 + CI | QA |
| 5（现有部分） | push Full | CI | QA |
| 14 | `gh workflow run bench.yml --ref <PR 分支>`，`gh run view <id>`；合并后同 FX-04 验收 9 | CI | QA |
| 15、门禁 | `git diff --stat`；`npm run typecheck`、`npx biome ci .`、`npm run check:boundaries` | 本机 + CI | Reviewer |

## 设计自查

- [x] 1 事实断言有来源（见“现状”，按 `48086f9`；开工时在 FX-04 合并后的 base 上重核行号）
- [x] 2 不加迁移
- [x] 3 依赖与 [§15](../fx-design.md#15-切片问题-12des-4d747) 一致（FX-01、FX-04）；动作守卫在 FX-06 删除
- [x] 4 错误码：`FX_RATE_MISSING`、`FX_RATE_STALE` 与 §4.3 同名；`FX_REPORT_CURRENCY_LIMIT` 为 D778 新增
- [x] 5 验收与 FX-AC 对应（FX-AC-1、2、3、4、6、15、16、18、21 中属于本片的部分）
- [x] 6 共享单文件（`fx-errors.ts`、`domain/index.ts`、三个契约、权重文件）已列入冲突域
- [x] 7 “可读性”一节列出热点与净增
- [x] 8 设计阶段质量项已填
