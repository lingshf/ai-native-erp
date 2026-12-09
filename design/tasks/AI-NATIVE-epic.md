# AI-NATIVE 史诗：让 AI 成为主要工作方式

- Sprint：S37 第一目标（D831）　来源：用户“注意这是一个AInative的系统”（经 TL 转达），TL 派发：AI-native 列为下一个 Sprint 的首要目标，排在 FX-13、OPS-02 之前
- 现状依据：[AI 助手事实](../ai-assistant-facts.md)（F1–F35）
- 决定：D831–D839，见 [S37](S37.md#决定)
- 类型：服务 + 契约 + 页面，分 10 个切片，每片一个 PR、一份验收　优先级：P1（AI-01..AI-05）、P2（AI-06..AI-09）、P3（AI-10）

## 1. 差距分析：用户本应通过 AI 工作、但现在做不到的地方

现状：AI 只能做两件事，起草凭证（`POST /api/v1/ai/draft`）和解释（`POST /api/v1/ai/explain`），入口只在凭证页的 AI 面板（`web/src/journals/company-journals.tsx:80` 挂载 `AiPanel`）。`AI_MODEL` 为空、为 `auto` 或 `AI_PROVIDER` 不是 `copilot` 时没有 AI 服务，两个端点都返回 503（`infra/src/main.ts`，F 系列事实）；`.env.example` 里 `AI_MODEL` 为空，所以 Demo 与 R3 默认看不到 AI。教学模式关闭时“解释”隐藏（D563）。

| 模块 / 页面 | 用户本应怎样用 AI | 现在 | 由哪个切片补 |
| --- | --- | --- | --- |
| 全局 / 应用栏 | 在任何页面用一句话说出要做的事，得到候选单据并填进现有表单 | 无全局入口 | AI-02（命令栏 + 凭证候选填表）+ AI-03（发票候选填表） |
| 总览（首页） | 打开就看到需要关注的事项（逾期应收应付、草稿与队列、结账阻断、库存与外币敞口），可一键深链、可问 AI | 只有健康卡片 | AI-05 |
| Demo / R3 / 教学 | 不配凭据也能看到 AI 的样子，且明确标出是脚本输出 | 无模型即 503，AI 不可见 | AI-01 |
| 凭证 | 从业务描述起草分录（已有）；解读一张已过账凭证的借贷、科目性质与来龙去脉 | 起草有；已过账凭证无解读 | 起草保留，AI-01 让它在 Demo 中可见；已过账凭证的只读解读归 [AI-14](#ai-14-解读扩展已过账凭证s44)（D981） |
| 发票（AP/AR） | “收到 A 公司 3 台显示器的发票，含税 5,650 元” → 候选发票 | 只能手填 | AI-02（命令栏里的候选卡片）、AI-03（填入发票表单） |
| 报价、订单、付款与收款、盘点 | 同上，自然语言 → 候选单据 | 只能手填 | AI-07 |
| 付款与收款（核销） | AI 建议这笔收款对应哪些未结项，用户确认后放入核销页 | 只能手选 | AI-08 |
| 贸易报表（账龄、对账） | “这个数为什么是这样、比上月变了什么、有什么风险” | 无 | AI-06（框架来自 AI-04） |
| 发票详情 | 解读一张发票的到期与逾期天数、合计与剩余、收付款与五类调整（只计本发票的份额）和各行金额 | 无 | [AI-21](#ai-21-解读扩展发票详情s48)（D1038；取代 AI-06，原在此行，D1039 ③）；报表页单个未结项仍归 AI-06 `tradeItem` |
| 库存台账（存货明细） | 解读一项存货的结存、平均成本、按类型的收发与先进先出成本层 | 无 | [AI-15](#ai-15-解读扩展库存台账存货明细s45)（D995） |
| 订单详情（采购 / 销售订单） | 解读一张订单的合计、开票状态与各行已开票、已贷项、未开票数量 | 无 | [AI-16](#ai-16-解读扩展订单详情s46)（D1008） |
| 报价详情 | 解读一张销售报价的有效期与状态（有效、过期、已转订单）、含税合计与各行金额 | 无 | [AI-17](#ai-17-解读扩展销售报价详情s47)（D1012） |
| 发票列表 | 解读当前筛选下的发票：按方向 × 币种的张数、含税合计、未结余额与逾期分布（只发聚合） | 无 | [AI-18](#ai-18-解读扩展发票列表s47)（D1021） |
| 订单列表 | 解读当前筛选下的订单：按方向 × 币种的张数、价税合计与三种开票状态的分布（只发聚合） | 无 | [AI-19](#ai-19-解读扩展订单列表s48)（D1026） |
| 报价列表 | 解读全部报价：按币种的张数、价税合计与有效、已过期、已转订单的分布（只发聚合，状态按营业日判定） | 无 | [AI-20](#ai-20-解读扩展报价列表s48)（D1032） |
| 试算与报表 | 解读利润、资产负债的构成与变化 | 无 | AI-04（首个范围） |
| 期末结账 | AI 结账清单：按预览结果说明阻断项与建议顺序 | 结账预览只有确定性列表 | AI-09 |
| 主数据、汇率、税、迁移、业务事件 | 本期不做 AI 入口：主数据与迁移是低频配置，错误代价高；汇率与税以确定性规则为准 | 无 | 主数据、迁移、业务事件仍不在本史诗。税结算与外币重估的只读解读归 [AI-12](#ai-12-解读扩展税结算与外币重估s38)（D876、D893）；税额与汇率仍只由确定性规则算出 |
| 管理会计（新） | AI 解读本量利、差异、分部利润，AI 起草预算 | 功能尚无 | [FAMA 任务书](FAMA-teaching-scenarios.md) 各切片 |

## 2. 共同的安全边界（D832，每个切片都适用）

1. **只给候选，零业务写入**：AI 端点只读；返回的是候选（单据、核销建议、解读文字），不写任何业务表，不写事件，不改设置。
2. **用户做主**：候选填进现有表单后仍是未保存状态；保存、预览、确认都由用户在原有流程里完成，原有校验与预览全部照走。
3. **官方 Copilot SDK，空工具集**：沿用 `copilot-ai-session.ts` 的做法（工具、MCP、子代理全部禁用），每个新模式只加一段系统指令；环境变量白名单不变（SEC-02/D568）。零写入与工具禁用对**所有模式**（`copilot`、`demo`）都成立；演示适配器不访问网络。
4. **发出载荷白名单**：每个调用模型的端点在 [§2.1](#21-发出载荷白名单d832) 有一行逐键白名单，包括用户文字（原文、长度上限）与公司范围（只限请求中的这一家公司）；白名单以外的键一律不发。序列化后的载荷 ≤ 64 KB（新端点），超过时返回 `invalid`（原因“范围过大”）而不截断。页面在 AI 区域写明“本次发送给 AI 的数据：…”（一行，可展开），所列项目与白名单一致。**派发门槛**：§2.1 没有该调用方的行，或行中有“待定”，该切片不得派发。
5. **测试用假适配器**：所有单元、HTTP、GUI 测试用假 SDK 客户端或演示适配器（AI-01），不访问网络。每个调用方必须有一条测试：截取交给假适配器的 `{mode, prompt, context}`，与 §2.1 的键集合**逐键、含嵌套**比较（多一个、少一个都失败），并检查行数上限；另一条测试证明零写入：用共用测试工具 `snapshotCompanyDb`（AI-01 引入，测试专用）对该公司库**全部表**（不只业务表；按主键排序、全部列）做内容哈希，调用前后哈希相等，同时打开 SQLite 的变更计数（`total_changes()`）前后相等。行数或事件数比较不算证据，因为原地改写不改变行数。
6. **不持久化 AI 输出**：本史诗不加迁移、不存候选与解读文字；溯源标记另立 AI-10。
7. **并发与失败**沿用现有规则：每进程同时只有一个 AI 调用，第二个得 409 `busy`；`AiFailure` 的 6 种原因照用，页面显示可恢复的提示，不阻断原有手工流程。

### 2.1 发出载荷白名单（D832）

每行都另含该模式的系统指令（固定文字，不含数据）。“公司”一律指请求中的这一家公司：代码、名称、会计币种、小数位；从不发送其他公司的任何数据，也不发送编辑器里未保存的内容（F17）。

| 调用方 | 模式 | 用户文字 | 业务数据（逐项；以外不发） | 行数上限 |
| --- | --- | --- | --- | --- |
| 现有凭证起草（M0-14） | `draft` | `prompt` 原文，去首尾空白，1–4,000 字 | 现状 F15：公司（另含结账方式）；期间；报表水位；启用且可手工记账科目（9 个字段）；维度目录 | 不变（AI-01 补逐键比较测试） |
| 现有讲解（M0-14） | `explain` | 同上 | F15 + F16：调整后科目余额、报表、结账阻断计数 | 不变 |
| AI-02 意图 | `intent` | `prompt` 原文，1–4,000 字 | 公司（含本位币）；当前开放月份与凭证日期；往来单位（代码、名称、`sides`，按 AI-02 资格规则）；商品（代码、名称、类型、`sides`、默认税码，按 AI-02 资格规则）；有效税码（代码、税率）；币种代码；启用且可手工记账科目（代码、名称、报表分组、正常方向）；维度（维度代码、值代码、值名称）。**不发**余额、未结项、单据金额、历史单据 | 往来单位、商品按提示词预筛各 ≤ 20；科目 ≤ 500；维度值 ≤ 200 |
| AI-04 `statements` | `interpret` | 追问原文 ≤ 500 字，可空；教学模式标志；界面语言（D852） | 公司；月份与上月；试算阶段；各报表分组的期初、本期、期末合计；本月与上月利润。**不发**科目明细、凭证、往来单位 | 报表分组 ≤ 30 |
| AI-05 `insight` | `interpret` | 同 AI-04 | 单条洞见：类别、计数、金额、币种、月份。**不发**单号、往来单位名称 | 1 条 |
| FAMA-02 `scenario`（FAMA-09 扩到全部 7 个样例） | `interpret` | 同 AI-04 | `sample`、`month`、`steps`（编号与说明，计算器为空）、`figures`（样例手算常数 `{ key, value }`，原 `expected` 改为此形状）、`trial`（该沙盒公司当月调整后试算借贷合计；计算器样例为 `null`）（D856：步骤只取编号与说明，试算为调整后阶段的十进制字符串，仅限沙盒公司；D880） | 步骤 ≤ 30；`figures` ≤ 20 |
| FAMA-03 `cvp` | `interpret` | 同 AI-04 | 五个输入（单价、单位变动成本、固定成本、目标利润、实际销量）与计算结果；“从本月实际取数”时只发汇总后的这五个数，不发发票或科目明细 | 1 组 |
| FAMA-04 `statements`（扩） | `interpret` | 同 AI-04 | AI-04 行 + 现金流量三类的流入、流出合计与未能分类的凭证数 | 同 AI-04 |
| FAMA-06 `segment` | `interpret` | 同 AI-04 | 维度代码；每列（启用值 ∪ 当月有发生额的已停用值，D862）的代码、名称、`active` 与收入、费用、利润合计；“未分配”列合计 | 维度值 ≤ 50 |
| FAMA-07 `variance` | `interpret` | 同 AI-04 | 产量、标准成本卡、实际数、四项差异与有利 / 不利 / 持平；**不发**科目与公司名（D863） | 1 组 |
| FAMA-08 预算起草 | `budget-draft`（新模式） | 原文 ≤ 500 字（如“收入增长 10%”） | 目标月份；可预算科目（启用、非备抵的收入、费用类科目，D861）每科目一行：代码、名称、报表分组、上月已过账净发生额（按科目汇总为一个数）、目标月现有预算（如有）。**不发**凭证、往来单位、维度值 | ≤ 200 行；超过时返回 `invalid` 并提示选科目组缩小范围 |
| FAMA-08 `budget` | `interpret` | 同 AI-04 | 每科目：代码、名称、预算、实际、差异、差异率（预算为 0 时 `null`）、有利 / 不利 / 持平 | ≤ 200 行 |
| AI-06 `ageing` | `interpret` | 同 AI-04 | 月份与账龄日；`side`（AP / AR，可空 = 两边）；按币种的合计（会计币种在前）：`invoiceGross`、五个账龄桶、`creditGross`、`advanceGross`、`accGross`（十进制字符串，不跨币种相加）；逾期项（只含币种、未结金额、到期日、逾期天数、账龄桶）。**不发**往来单位、单号、`itemId`（D864） | 币种 ≤ 10；逾期项 ≤ 10（逾期天数降序，再按 `itemId`） |
| AI-06 `reconciliation` | `interpret` | 同 AI-04 | 月份与截止日；每个控制科目一行：科目代码、名称、会计币种代码与 7 个带符号金额（`subledger`、`tradeGl`、`openingGl`、`otherSource`、`gl`、`tradeDifference`、`difference`；各由报表端点对应的 `…Minor` 整数按公司会计币种小数位转为十进制字符串，负号在前，无千分位，如 `"-12.50"`、`"0.00"`）。**不发**凭证、往来单位（D864） | 科目 ≤ 50 |
| AI-06 `tradeItem` | `interpret` | 同 AI-04 | 单个未结项：类型（发票 / 贷项 / 预收付 / 期初）、`side`、币种、单据日、到期日、现金折扣日、原额与未结额（含税、不含税、税）、所选月份的账龄桶与逾期天数、核销笔数与已核销合计；是发票时另加行数与税码清单。**不发**往来单位、单号、商品名、凭证号（D864） | 1 项 |
| AI-07 意图（扩） | `intent` | 同 AI-02 | 与 AI-02 行**完全相同**，不加键（D865） | 同 AI-02 |
| AI-08 核销建议 | `match`（新模式） | 可选补充说明 ≤ 500 字；界面语言 | 公司；`side`；往来单位代码；币种；核销日期；本次金额；未结项（只取该 `side`，`itemId`、单号 `externalNo`、单据日、到期日、现金折扣日、未结含税额）。**不发**往来单位名称、其他往来单位、发票明细（D866） | 未结项 ≤ 50（到期日升序，再按 `itemId`） |
| AI-09 `close` | `interpret` | 同 AI-04 | 月份与期间状态；确定性清单（`priorPeriods`、`drafts`、`queue` 三项的计数，`priorPeriods` 另带最早阻断前期月份，与计数同一条件，D867）。**不发**深链、凭证、队列内容（D867） | 3 行 |
| AI-12 `taxStatement` | `interpret` | 同 AI-04 | 税期与状态（未结算 / 已结算）；会计币种代码与以下十进制字符串（公司小数位）：`outputTax`、`inputTax`、`amount`（= 销项 − 进项，负数为留抵）、`creditOffset`（本次消耗的留抵）、`payableAfter`（结算后应缴）；按科目分组：科目代码、名称、净额、明细数；更早未结税期（升序前 12 个与总数）；旧账税明细的数与净额；当前头寸：应缴、留抵批数与留抵合计；上一张未取消的结算单 `{ taxPeriod, amount }` 或 `null`。**不发**指纹、凭证行、维度、事件 ID、发票与往来单位（D893） | 科目组 ≤ 50 |
| AI-12 `fxRevaluation` | `interpret` | 同 AI-04 | 单次已记录运行：范围（条目 / 现金 / 总账）、重估日、会计日期、是否冲销运行及其冲销的重估日、是否已被冲销；`objectCount`、`gain`、`loss`（与运行列表同一口径，D877）；按币种：币种、行数、汇率（`rateE8`、`factor`、`validFrom`、`version`）、收益、损失；同一范围上一次未冲销原运行的 `{ revaluationDate, gain, loss }` 或 `null`。**不发**对象 ID、未结项、往来单位、凭证（D893） | 币种 ≤ 20 |
| AI-13 意图（扩） | `intent` | 同 AI-02 | 与 AI-02 行**完全相同**，不加键；模型看不到未结项，核销分配由服务端确定性完成（D906） | 同 AI-02 |
| FAMA-11 `statements`（扩） | `interpret` | 同 AI-04 | FAMA-04 行 + `cashFlow.indirect`：`basisStage`、`netIncome`、`nonOperatingPnl`、`nonCashAdjustments`、按报表分组的营运资本变化 `{ reportGroup, change }`、`operating`、`directOperating`、`difference`。**不发**科目代码与名称、凭证、往来单位（D902） | 营运资本行受报表分组上限（≤ 30） |
| FAMA-12 `flexibleBudget` | `interpret` | 同 AI-04 | 14 项输入（请求只含输入，结果字段 400）；服务端按同一核心函数重算的弹性预算对比表（7 行 × 5 列，含有利 / 不利）与四项制造费用差异。**不发**公司名称、科目、凭证（D903） | 1 组 |
| FAMA-13 `capitalBudget` | `interpret` | 同 AI-04 | 初始投资、折现率、各年净现金流量；服务端重算的回收期、折现回收期、净现值、现值指数、内含报酬率（`value`，或 `notApplicable` 与原因）与逐年表。**不发**公司名称、科目、凭证（D904） | 年数 ≤ 30；31 年 `invalid`，不截断 |
| AI-14 `journalEntry` | `interpret` | 同 AI-04 | 单张已过账凭证：会计币种；凭证头（日期、类型、角色、模块、借贷合计、行数）；按科目汇总（代码、名称、类别、正常方向、备抵对象、借、贷，代码升序）与 `omittedAccounts`；凭证链（操作、日期）与 `chainTotal`；`hasBusinessEvent`。**不发**来源号 `sourceRef`（可为外部单号或含派生 id）、摘要、维度、外币明细、往来单位与任何 id（D981） | 科目 ≤ 40、凭证链 ≤ 10，超出截断并报数量 |
| AI-15 `inventoryItem` | `interpret` | 同 AI-04 | 一项存货：会计币种、计价方法 `FIFO`、查询日；结存（数量、金额、平均成本）；截至查询日按收发类型汇总（类型、笔数、数量、金额）与总笔数；当前剩余成本层（序号、入库日、原始与剩余的数量和成本）与 `omittedLayers`、`exhaustedLayers`、`layersAreCurrent`。**不发**产品代码与名称、单据 id、外部单号、盘点号、往来单位、存货科目与逐笔收发（D995） | 成本层 ≤ 10，超出截断并报数量 |
| AI-16 `tradeOrder` | `interpret` | 同 AI-04 | 一张订单：类型（采购 / 销售）、币种、订单日期、单价是否含税、舍入方式、是否由 AI 起草；不含税 / 税额 / 含税合计、开票状态、总行数；前 10 行的行号、数量、单价、折扣、金额与已开票（扣除贷项后）、已贷项、未开票数量；`omittedLines`。顶层、`totals` 与行的键均为严格白名单。**不发**订单号、行 id、往来单位、产品、税码、发票与贷项的 id 和单号（D1008） | 行 ≤ 10，超出截断并报数量 |
| AI-17 `tradeQuote` | `interpret` | 同 AI-04 | 一张报价：币种、报价日期、有效期至、判断所用营业日（一次请求只取一次时钟）、状态 `open`/`expired`/`converted` 与 `daysToExpiry`、单价是否含税、舍入方式、`aiFilled`；合计 `{net, tax, gross}`、`lineCount`、按行号至多 10 行（行号、数量、单价、折扣、净额、税额、含税额）与 `omittedLines`。**不发**报价号、客户、产品代码与名称、税码、行 id、命令哈希、记录时间与转成的订单号（D1012） | 行 ≤ 10，超出截断并报数量 |
| AI-18 `tradeInvoiceList` | `interpret` | 同 AI-04 | 当前已应用筛选下的聚合（一条 SQL 语句）：营业日（一次请求只取一次时钟）、`filter`（方向、起止日、`partyFiltered` 布尔）、总张数；按方向 × 币种的组：张数、AI 起草张数、含税合计、按状态的张数与已冲销含税合计、未结余额及其五段逾期分布。单张组的聚合如实发送并在面板披露。**不发**单据号、各类 id、往来单位代码与名称（含请求里的 `party`）、产品、税码、逐张金额与日期（D1021） | 币种（含本位币）≤ 10，超出走既有行数上限提示，不截断 |
| AI-19 `tradeOrderList` | `interpret` | 同 AI-04 | 当前已应用筛选下的聚合（一条 SQL 语句）：`filter`（方向、起止日、开票状态、`partyFiltered` 布尔）、总张数；按方向 × 币种的组：张数、AI 起草张数、行数、净额 / 税额 / 价税合计、未开票 / 部分开票 / 全部开票的张数与价税合计。不读营业日。单张组的聚合如实发送并在面板披露。**不发**订单号、行 id、往来单位代码与名称（含请求里的 `party`）、产品、税码、命令哈希、记录时间与逐张金额和日期（D1026） | 币种（含本位币）≤ 10，超出走既有行数上限提示，不截断 |
| AI-20 `tradeQuoteList` | `interpret` | 同 AI-04 | 公司全部报价的聚合（一条 SQL 语句，不受列表分页影响）：营业日（一次请求只取一次时钟，状态按它判定）、总张数；按币种的组：张数、AI 起草张数、行数、净额 / 税额 / 价税合计、有效 / 已过期 / 已转订单的张数与价税合计。范围不接受任何参数。单张组的聚合如实发送并在面板披露。**不发**报价号、订单号、客户代码与名称、报价日期与有效期、产品、税码、行明细、命令哈希、记录时间与逐张金额（D1032） | 币种（含本位币）≤ 10，超出走既有行数上限提示，不截断 |
| AI-21 `tradeInvoice` | `interpret` | 同 AI-04 | 一张已过账发票：方向、币种、记账 / 单据日期、到期日、现金折扣截止日与折扣率（无折扣为 `null`）、营业日（一次请求只取一次时钟）、未结项状态 `open`/`settled`/`cancelled` 与 `overdueDays`（非 `open` 为 `null`）、`poMatch`、`fromOrder`、`aiFilled`；`totals` 与 `remaining` 各 `{net, tax, gross}`；`settlements` `{count, gross, cash, discount}`（只计分配给本发票的那条分配）；`actions` 固定五键 `advance`/`credit`/`apply`/`cancel`/`reverse` 各 `{count, gross}`，`apply`、`reverse` 只取回执 `changes` 中本发票未结项的恢复额；`lineCount`、按行号至多 10 行（行号、数量、单价、折扣、税率、净额、税额、含税额）与 `omittedLines`。**不发**发票 id 与单号、往来单位、订单号、`exceptionReason` 原文、产品、科目、税码、维度、行 id、凭证 id、收付款与动作 id、未结项 id、汇率与本位币金额（D1038） | 行 ≤ 10，超出截断并报数量 |

## 3. 界面原则（D837、D838）

- 在现有界面上小步加，不重写：用现有共用件（`Badge`、`MessageBar`、`PageHeader`、`TeachingTip`），AI 元素统一用“✦”标识与中性强调色，红绿两套主题都只用主题变量。
- AI 界面一律懒加载；首屏增量按各切片的预算，未写明的 chunk ±0（D695、D815）。
- AI 输出区固定三态外加两个：空、候选、无效（带问题列表）、不可用（503/超时/忙）、演示（AI-01 的徽标）。
- 键盘可用：全局入口 `Ctrl+K`（macOS `⌘K`），`Esc` 关闭，焦点回到触发处；候选卡片按 Tab 顺序可达。
- 中英双语，标签放在 `web/src/ui/ai-labels.ts`。
- R3 截图矩阵（D838）：zh-red 1440、en-green 1440、zh-red 390；涉及解读的页面另加教学模式关闭一张；每个新 AI 区域拍空、候选、无效、不可用、演示五态中适用的状态。

## 4. 切片总表（按优先级）

| 切片 | 内容 | 迁移 | 前置 | 可并行 / 冲突 |
| --- | --- | --- | --- | --- |
| **AI-01** | 演示适配器 `AI_PROVIDER=demo` + `GET /api/v1/ai/status` + AI 面板显示状态 | 无 | 无 | **现在可派**；与 FX-08b/08c 不相交 |
| **AI-02** | 意图后端 `POST /api/v1/ai/intent` + 最小命令栏（应用栏按钮与 `Ctrl+K`、候选卡片；凭证候选“填入凭证（不保存）”） | 无 | 无（**AI-01 合并后再合并**） | **现在可派**；与 FX-08b 不相交（FX-08c 已合并，`App.tsx` 空出） |
| AI-03 | 发票候选“填入发票表单（不保存）” | 无 | AI-02、**FX-08b 合并** | 改发票录入文件 |
| AI-04 | “AI 解读”框架 `POST /api/v1/ai/interpret` + 首个范围：试算与报表 | 无 | AI-01（**AI-02 合并后再合并**） | 与 AI-02 共用注册文件，串行合并 |
| AI-05 | 首页“需要关注”：确定性 `GET /api/v1/insights` + 深链 + 问 AI | 无 | AI-04 | 改 `App.tsx` Overview（AI-02 之后） |
| AI-LAZY | 凭证页 `AiPanel` 改为懒加载，把 AI-02 的凭证页超支（D851 ⑨）收回预算内 | 无 | **AI-02 合并** | 改 `journals/company-journals.tsx` 与入口 `AiPanel.tsx`；**FAMA-02c 须在其后合并** |
| **AI-06** | 解读扩展：账龄、对账、未结项详情（结账预览移到 AI-09，D864） | 无 | AI-04、FX-13a（均已合并） | **可派**；改贸易报表页；与 AI-09 共用解读注册（只追加，后合并者 rebase） |
| **AI-07** | 意图扩展：订单（AP / AR）、报价（AR）；付款收款、盘点返回带去向的 `unsupported`（D865） | 无 | AI-03（已合并） | **可派**；改意图与交接、订单与报价录入 |
| **AI-08** | AI 核销建议（新模式 `match`），放入核销页由用户确认（D866） | 无 | AI-04（已合并） | **可派**；改核销页与 AI 模式共用文件 |
| **AI-09** | 结账清单：确定性清单 + 深链 + `close` 解读（D867） | 无 | AI-04（已合并） | **可派**；改结账页；与 AI-06 共用解读注册 |
| AI-10 | 已保存单据的 AI 来源标记（D870） | 034 | AI-03；033 的迁移 R3 跑完；AI-09 合并并跑完 R3；没有别的迁移在途（D685） | 改四类单据的契约、存储与录入页；不与贸易单据或凭证存储的切片并行 |
| AI-11 | 意图扩展：盘点表候选“填入盘点（不提交）”，提交与审批仍由用户在盘点页完成（D881） | 无 | AI-07（已合并） | 改意图与交接、盘点录入；与 FAMA-09、AI-12 只共用演示脚本表（只追加） |
| AI-12 | 解读扩展：税结算单（`taxStatement`）与已记录的外币重估运行（`fxRevaluation`），只读（D893、D894） | 无 | AI-04（已合并）、FX-13b（已合并，共用运行合计口径） | 改税页结算区与重估页历史区；与 AI-11、FAMA-10 只共用演示脚本表与解读注册（只追加） |
| AI-13 | 意图扩展：付款、收款 → 核销候选“填入核销（不保存）”，服务端按到期日确定性分配（D906） | 无 | AI-08、AI-11（均已合并） | 改意图与交接、核销页接收；与 FAMA-11..13 只共用演示脚本表（只追加） |
| AI-14 | 解读扩展：已过账凭证（`journalEntry`），只读（D981） | 无 | AI-04（已合并）；S44 的 SPLIT-S44（共用解读文件腾行）先合并 | 改凭证详情标题行；与 FAMA-22、FAMA-23 只共用解读注册、范围枚举与演示脚本表（只追加） |
| AI-15 | 解读扩展：库存台账存货明细（`inventoryItem`），只读（D995） | 无 | AI-04（已合并）；S45 的 AI-LEN-01 先合并 | 改存货明细对话框标题行；与 FAMA-24、FAMA-25 只共用解读注册、范围枚举、演示脚本表与长度表（只追加） |
| AI-16 | 解读扩展：订单详情（`tradeOrder`），只读（D1008） | 无 | AI-04（已合并）；S46 的 CHECK-BOUND-01 先合并 | 改订单详情顶部操作区；未开票数量公式移到 `contracts/trade-documents` 供订单页与范围共用；与同期切片只共用解读注册、范围枚举、演示脚本表与长度表（只追加） |
| AI-17 | 解读扩展：销售报价详情（`tradeQuote`），只读（D1012） | 无 | AI-04（已合并）；AI-16 先合并（共用解读入口的非追加改动，D1013） | 改报价详情标题行；与 AI-16、FAMA-26 只共用解读注册、范围枚举、契约、演示分派、长度表、文案与分片权重（只追加） |
| AI-18 | 解读扩展：发票列表（`tradeInvoiceList`），只发聚合，只读（D1021） | 无 | AI-17（已合并，复用时钟接线） | 改发票列表卡片头；列表与聚合共用筛选条件构造函数；与 FAMA-27 只共用解读注册、范围枚举、契约、演示分派、长度表、文案与分片权重（只追加） |
| AI-19 | 解读扩展：订单列表（`tradeOrderList`），只发聚合，只读（D1026） | 无 | AI-18（已合并，复用列表聚合写法） | 改订单列表 FastTab 内容区首行；列表与聚合共用筛选条件构造函数；与 FAMA-28 只共用解读注册、范围枚举、契约、演示分派、长度表、文案与分片权重（只追加，D1027） |
| AI-20 | 解读扩展：报价列表（`tradeQuoteList`），只发聚合，只读（D1032） | 无 | AI-19（已合并，复用列表聚合写法与读取计数） | 改报价列表 FastTab 内容区首行；列表与聚合共用每报价查询片段（列表语句逐字不变）；与 FAMA-28、FAMA-29 只共用解读注册、范围枚举、契约、演示分派、长度表、文案与分片权重（只追加，D1027） |
| AI-21 | 解读扩展：发票详情（`tradeInvoice`），只读（D1038） | 无 | SPLIT-INVD-01（已合并，详情已拆分）；AI-17（已合并，复用解读时钟） | 改发票详情顶部标题行；`TradeDocumentService.detail` 的读取体提为 `readInvoiceDetail`，读端点与范围共用；与 FAMA-29 只共用解读注册、范围枚举、契约、演示分派、长度表、文案、分片权重与文档（只追加） |
| AI-22 | 解读扩展：成本运行详情（`costingRun`），三种来源通用，只读（D1067） | 无 | GL-COST-01～03（已合并） | 改成本运行详情标题行；`costingPosting` 的上下文拆为共用部件，两个范围同一白名单，`costingRun` 另加 `reversed`；只共用解读注册、范围枚举、契约、演示分派、长度表、文案、分片权重与文档（只追加） |
| AI-23 | 解读扩展：付款 / 收款核销预览（`tradeSettlement`），只读，服务端带指纹重算预览（D1072、D1073，[任务书](AI-23-trade-settlement-interpret.md)） | 无 | AI-08（已合并） | 改核销结果页签（懒加载 ✦）与共用解读面板的过期提示；与 FAMA-36 只共用解读注册、范围枚举、契约、演示分派、长度表、文案、分片权重与文档（只追加） |
| AI-24 | 解读扩展：预付 / 贷项 / 冲抵 / 取消 / 反向的调整预览（`tradeAction`），只读，服务端带指纹重算预览；核销与调整 ✦ 的真实浏览器慢测（D1079、D1080，[任务书](AI-24-trade-action-interpret.md)） | 无 | AI-23（已合并） | 改调整结果页签（懒加载 ✦）与共用解读面板的过期提示；`action-commands.ts` 只加预览目标记录；与 FAMA-37 只共用解读注册、范围枚举、契约、演示分派、长度表、文案、分片权重与文档（只追加） |
| AI-25 | 解读扩展：明细账（`ledgerAccount`），只读，按页面快照（水位 + 科目配置版本）在一次读取内重读，只送前 3 行（D1088，[任务书](AI-25-ledger-interpret.md)） | 无 | AI-04（已合并） | 改明细账页（✦ 只绑定成功渲染的快照，披露懒加载）；core 加只读的 `readLedger`，复用 `ledgerPage`，明细账 DTO 不变；与 FAMA-38 只共用解读注册、范围枚举、契约、演示分派、长度表、文案、分片权重与文档（只追加） |

**合并顺序（共用文件）**：AI-01 → AI-02 → AI-04，依次 rebase 在前一个之上。三者共用 `infra/src/main.ts`、`ai-composition.ts`、`copilot-ai-session.ts`、`demo-ai.ts` 与 `demo-ai-scripts.ts`（脚本表）、`ui/ai-labels.ts`；AI-02 与 AI-04 另共用注册文件 `infra/src/http/index.ts`、`infra/src/use-cases.ts`、`infra/src/workers/entry.ts`。三者可以并行开发，但合并严格按此顺序；FAMA-01 在 AI-01 之后合并。

**谁消费哪一片**：
- AI-02 的意图端点 → AI-03（发票候选）、AI-07（订单、报价）、FAMA-05（命令栏生成样例赊购发票）。
- AI-02 的 `web/src/ai-handoff.ts`（跨页交接，D835）→ AI-03、FAMA-06（分摊凭证候选）、FAMA-07（差异分录候选）。
- AI-04 的解读框架与共用面板 → AI-05、AI-06（`ageing`、`reconciliation`、`tradeItem`）、AI-09（`close`）、AI-12（`taxStatement`、`fxRevaluation`）、FAMA-02（`scenario`，FAMA-09 扩到全部 7 个样例）、FAMA-03（`cvp`）、FAMA-04（`statements` 扩）、FAMA-06（`segment`）、FAMA-07（`variance`）、FAMA-08（`budget`）。每个消费者各自加一个范围文件并在 §2.1 已有一行白名单。
- AI-08 的核销建议是新模式 `match`，自带端点，与 `budget-draft` 一样共用 AI 调用槽；候选只放入**同一页**的核销选择，不用交接模块。
- FAMA-08 的预算起草是新模式 `budget-draft`，自带端点；候选只在**同一页**的预算表格里填入（组件内状态，不跨页，所以不用交接模块），用户保存前不入库。它需要 AI-04（共用面板、注册文件之后合并）与 FAMA-04 的迁移已合并。

## 5. 切片详述

### AI-01 演示适配器与 AI 状态（现在可派）

**设计**：新增 `AI_PROVIDER=demo`，不需要 `AI_MODEL`，不访问网络，没有数据离开本机。演示适配器实现与 Copilot 适配器相同的 `AiPort`：按模式与提示词中的关键词匹配一组固定脚本，返回确定的输出；匹配不到时返回一条固定的“演示模式只支持以下示例：…”说明（draft 模式下为 `invalid`，带示例列表）。默认仍为关闭，`.env.example` 不改默认值，只加注释说明 `demo`。Demo 脚本与 R3 脚本显式设置 `AI_PROVIDER=demo`。

新增 `GET /api/v1/ai/status` → `{ provider: "off" | "copilot" | "demo", modes: string[] }`，只读、无需 AI 调用；`health` 不改，以保持首屏 ±0。AI 面板加载时读状态：`off` 时显示“AI 未配置”的说明与配置指引链接（不再只在点按后看到 503）；`demo` 时在面板标题旁常驻徽标“演示 AI · 脚本输出，非模型”（en：“Demo AI · scripted, not a model”），输出区每条结果也带同一徽标。

**数据范围**：演示适配器不读业务数据，只读请求中的提示词与模式；上下文参数被忽略。

**冲突域**：新文件 `packages/infra/src/demo-ai.ts`（脚本表可拆到 `demo-ai-scripts.ts`）；`infra/src/main.ts`（选择适配器）；`infra/src/http/ai-assistant.ts`（状态路由）；`core/src/contracts/ai-assistant.ts`（状态 schema，走现有 AI 契约，不进 barrel 以外的新位置）及 OpenAPI；`web/src/ai-panel/*`；`web/src/ui/ai-labels.ts`；`.env.example`；`docs/` 中 AI 配置一节；Demo 与 slot 脚本中设置环境变量的位置。与 FX-08b（发票录入）、FX-08c（重估页、`App.tsx`、`labels.ts`）不相交。

**验收标准**
1. `AI_PROVIDER=demo` 且 `AI_MODEL` 为空时，`/ai/draft` 对脚本示例“用现金支付本月房租 3,000 元”返回 `candidate`，经现有只读 `preview` 校验通过；对未知提示返回 `invalid` 并列出可用示例。同一输入两次输出逐字节相同。
2. `/ai/explain` 在演示模式下返回固定文字；教学模式关闭时仍按 D563 隐藏。
3. `GET /api/v1/ai/status` 在三种配置下分别返回 `off`、`copilot`、`demo`；`AI_PROVIDER` 为其他值时启动失败并给出清楚的错误（与现有校验一致）。
4. 演示模式下不创建 Copilot 客户端（测试以假工厂计数为 0 证明）。
5. 面板在 `off` 状态显示说明而不是按钮失效；`demo` 状态徽标常驻且在 zh/en 下文字完整。
6. 演示适配器同样遵守单调用并发规则（第二个并发请求 409）。
7. Demo 与 R3 脚本默认带 `AI_PROVIDER=demo`；生产默认不变（`.env.example` 中 `AI_PROVIDER` 仍为空）。
8. 现有 `draft`、`explain` 交给适配器的载荷与 §2.1 前两行逐键比较的测试（补现状的白名单测试，不改载荷）；演示模式与 Copilot 模式下零写入测试各一条（按 §2 第 5 条做内容快照与变更计数比对）；`snapshotCompanyDb` 测试工具在本片引入，自测：原地改一个金额后哈希必须变化。

**性能与打包**：`/ai/status` 热读 p95 ≤ 50 ms（无 I/O 以外的工作；4 预热 + 24 样本，本机记录即可）。首屏 ±0；AI 面板 chunk ≤ +600 B masked gzip-9；其余 ±0。按 D815 取证。
**R3 截图**：凭证页 AI 面板 off、demo（候选）、demo（无效）三态 × D838 矩阵。

### AI-02 意图端点与最小命令栏（现在可派）

**设计（后端）**：新端点 `POST /api/v1/ai/intent`，请求 `{company, month, prompt ≤ 4000}`，返回三种结果之一：
- `candidate`：`{ kind: "journal" | "invoice", target: { page, side? }, command, preview, explanation }`。`command` 是现有命令 schema 的实例（`journalDraftSchema`，或 `tradeInvoiceCommandSchema` 的 AP/AR 发票），`preview` 是现有只读预览的结果。
- `invalid`：`{ kind, issues[] }`，`issues` 每项 `{ path, code }`。来源两种，都**逐字段保留**，不合并成一条笼统问题：模型输出的严格解析问题（`code` 为 `required`、`unexpected`、`invalid` 之一，`path` 指到字段，如 `party`、`lines.0.product`）；预览返回 `INVALID_INPUT` 或 `CONFLICT` 时沿用预览的路径与代码。另有载荷超限的 `{ path: [], code: "scope_too_large" }`（见验收 6）。
- `unsupported`：`{ reason }`。请求的单据类型本切片尚不支持（例如“报价”）时返回。

**模型输出与服务端补全**：模型只输出窄结构，其余字段由 `core/src/domain/ai-intent.ts` 确定性补全，模型不能填：
- 凭证：`{ kind: "journal", memo, lines: [{ account, side, amount, dimensions? }] }`，补成 `journalDraftSchema`；日期规则同 D849 ②（取上下文所选期间）。
- 发票：`{ kind: "invoice", side: "AP" | "AR", party, lines: [{ product, quantity, unitPrice }] }`（1–20 行）。服务端补成 `tradeInvoiceCommandSchema`：`company` 取请求；`documentId` 新 UUID；`externalInvoice` 空串；`currency` 为公司本位币；`accountingDate`、`documentDate`、`taxDate` 同凭证日期规则；`orderId` `null`；`priceIncludesTax` `false`；`rounding` `"document"`；`headerDimensions` `{}`；`matchingException` `null`；每行 `lineId` 为 `"1"`、`"2"`…，`discountPercent` 与 `taxableCharge` `"0"`，`orderLineId` `null`，`dimensions` `{}`，`taxCode` 取该商品在上下文中的默认税码（见下）。是否允许该往来单位、税码、日期，交给预览判定（验收 2）。

**上下文的资格规则**（服务端算好，模型与演示脚本都只用上下文里的值；日期为上一段的凭证日期）：
- 往来单位的侧别：`active`，有效期覆盖日期；`role` 为 `vendor` 或 `both` 且 `apProfile` 非空 → 可作 AP；`role` 为 `customer` 或 `both` 且 `arProfile` 非空 → 可作 AR。上下文每个往来单位带 `sides`（`["AP"]`、`["AR"]` 或两者），没有侧别的不进上下文。
- 商品的侧别：`active`，有效期覆盖日期；AP 需 `expenseAccount` 非空（`stock` 类改为 `inventoryAccount` 非空）；AR 需 `revenueAccount` 非空。同样带 `sides`。
- 商品默认税码：`allowedTaxCodes` 按代码升序，取第一个 `active`、有效期与某个税率区间都覆盖日期的税码；没有则为 `null`（发票契约允许，预览再判）。
- 预筛：名称出现在提示中的优先，其余按代码升序补足，各 ≤ 20。

**模式与调用槽**：使用单独的模式 `intent`，不复用 draft 模式的系统指令。建在 AI-01 之上（D849）：`infra/src/ai-composition.ts` 的 `composeAiAssistant` 用**同一个适配器实例**（同一个 `AiPort`，`copilot` 或 `demo`）构造草稿 / 讲解服务与意图服务，三种模式共用适配器里的单个调用槽；任一模式进行中时另一模式（含混合，如草稿进行中发意图）返回 409 `AI_BUSY`。意图上下文在 worker 的 AI 读取里加一项 `intent`（扩展 `executorAiReads` 的 `aiContext`），内容严格按 §2.1 AI-02 行。不加环境变量。

**状态接口**：`core/src/contracts/ai-assistant.ts` 的 `aiStatusSchema.modes` 改为 `z.array(z.enum(["draft", "explain", "intent"])).max(3)`；`infra/src/http/ai-assistant.ts` 的状态路由：`provider` 为 `copilot` 或 `demo` 时返回 `modes: ["draft", "explain", "intent"]`，`off` 时 `{ provider: "off", modes: [] }`，与 AI-01 相同。命令栏以 `modes` 含 `intent` 判断是否可用。意图路由在 `off` 时 503。

**演示脚本**（`infra/src/demo-ai-scripts.ts`，与 D849 同一套规则）：`DemoAiAdapter.complete` 对 `mode: "intent"` 查新表 `demoIntentScripts`，按提示正则取第一条命中的脚本，输出只取决于提示与上下文（逐字节一致）：
- 凭证：复用房租、服务收入两条脚本的科目与金额（模板科目 1000、4000、5000）。
- AP 发票（如“向供应商赊购 10 件，单价 20”）、AR 发票（如“赊销给客户 5 件，单价 30”）：`party` 取上下文中 `sides` 含该侧的往来单位里名称出现在提示中的那一个，否则按代码升序第一个；`product` 同理（`sides` 含该侧）；数量、单价写在脚本里。找不到符合的往来单位时输出 `"party": null`，找不到符合的商品时输出该行 `"product": null`；严格解析分别得到 `invalid` 的 `{ path: ["party"], code: "required" }` 与 `{ path: ["lines", 0, "product"], code: "required" }`，两者都缺时两条都列。界面按路径显示“演示公司还没有可用的供应商 / 客户 / 商品，请先建一个”。
- 未命中任何脚本：返回 `unsupported`，原因列出意图演示示例。示例常量 `aiIntentDemoExamples` 放在 `core/src/contracts/ai-intent.ts`（子路径），不进首屏。
所以 **AI-02 在 AI-01 合并后再合并**，并 rebase 在其上。

**设计（界面，最小可用）**：应用栏右侧加按钮“✦ 问 AI”（en “Ask AI”），快捷键 `Ctrl+K`（macOS `⌘K`）；点开懒加载的模态框：一行输入、三条示例提示、数据范围说明（按 §2.1 的 AI-02 行），提交后显示候选卡片（单据类型、往来单位、金额、税额、预览结果摘要）。
- 凭证候选：主按钮“填入凭证（不保存）”。候选放进内存模块 `web/src/ai-handoff.ts`（单次取用，取后即清；带 `company`，目标页的公司与之不同则丢弃并提示；不写 localStorage、sessionStorage 或地址栏），再导航到凭证页；凭证页新开一张未保存的录入并填入，离开守卫生效，顶部 `MessageBar` 写“这些内容由 AI 填写，请核对后保存”。
- 发票候选：卡片只读显示，主按钮在 AI-03 合并前不出现，卡片写“发票填表在下一版提供”。
- `invalid` 逐条列出问题并提供“改写提示”；`unsupported` 说明支持的类型。

**状态与文案（沿用 D849 ③）**：模态框打开时取一次 `GET /api/v1/ai/status`。`demo` 时标题旁显示徽标“✦ 演示 AI · 脚本输出，非模型”，示例改为意图演示示例，数据范围说明换成演示说明，提交按钮为“生成演示”；`off`（或 `modes` 不含 `intent`）时只显示整句“AI 未配置 · 配置指引”（链接同 AI-01 的 `aiGuideUrl`），输入框禁用；按钮本身始终可见。首屏只放应用栏按钮的两条文案（加进 `ui/ai-labels.ts`）；命令栏其余文案放懒加载的 `web/src/ai-command/ai-command-labels.ts`，状态文案从 `ai-panel/ai-status-labels.ts` 导入，不复制。

**数据范围**：见 [§2.1](#21-发出载荷白名单d832) AI-02 行（往来单位、商品各带 `sides`，商品的“默认税码”按上面的规则）。

**冲突域**：后端新文件 `core/src/contracts/ai-intent.ts`（子路径导出，不进 barrel，D814）、`core/src/domain/ai-intent.ts`、`core/src/application/ai-intent.ts`、`infra/src/http/ai-intent.ts`；`core/src/contracts/ai-assistant.ts`（`aiStatusSchema.modes`）与 `infra/src/http/ai-assistant.ts`（状态路由的 `modes`）；注册：`infra/src/http/index.ts`、`infra/src/use-cases.ts`、`infra/src/workers/entry.ts`（必要时 `executor.ts`、`protocol.ts`）；`infra/src/copilot-ai-session.ts`（intent 系统指令）；`infra/src/ai-composition.ts`（共用适配器实例、`executorAiReads` 加 `intent`）；`infra/src/main.ts`；`infra/src/demo-ai.ts`（`intent` 分支）与 `demo-ai-scripts.ts`（`demoIntentScripts`）；OpenAPI；测试支撑 `infra/test/support/ai-http.ts`、`trade-gui/harness.ts`（如需起演示服务）。界面：`web/src/App.tsx`（应用栏按钮与快捷键）、新目录 `web/src/ai-command/*`（含 `ai-command-labels.ts`）、新文件 `web/src/ai-handoff.ts`、`web/src/journals/*` 的录入入口（读取交接）、`ui/ai-labels.ts`（只加按钮两条文案）。不碰发票录入（AI-03 再改）。

**验收标准**
1. 假适配器给出合法的 AP、AR 发票窄结构时各返回 `candidate`，`command` 通过 `tradeInvoiceCommandSchema` 严格解析，补全字段与上文逐项相等。
2. 预览报 `INVALID_INPUT`、`CONFLICT` 时返回 `invalid`，问题路径与代码与预览一致（例：往来单位不允许该税码）。
3. 模型输出非 JSON、多余字段、缺字段、未知 `kind` 时返回 `invalid`，每个字段一条 `{ path, code }`（如缺 `party` 与缺 `lines.0.product` 同时出现时两条都在），不抛 500，不合并为一条。
4. 请求报价、订单等时返回 `unsupported`。
5. **载荷全等**：截取交给假适配器的 `{ mode, prompt, context }`，与按 §2.1 AI-02 行手写的期望对象**整体深度相等**（全部嵌套键与值，不只比较键集合）；另一家公司的往来单位、商品不出现（同库两公司）；没有侧别的往来单位、商品不出现；预筛顺序符合上文规则。在 `demo`、`copilot` 两种模式各跑一次。
6. **载荷超限**：构造序列化后 > 64 KB 的上下文（例如 500 个科目、名称各 120 字），返回 `invalid`（`scope_too_large`），**适配器调用次数为 0**。
7. **零写入与保存分开断言**（同进程测试，用 AI-01 的 `trackSqliteConnections`、`snapshotCompanyDb`、`writesBetween`）：意图调用前取快照 A；意图调用返回后**立即**取快照 B，A 与 B 的内容哈希相等且端点连接的 `total_changes()` 不变；之后另起一步把 `command` 原样提交给发票保存接口并成功，再取快照 C，断言 B 与 C 不同。两组断言分开命名，失败时能分辨是意图写了库还是保存失败。`demo`、`copilot` 两种模式各一次。
8. **演示模式**：三条意图示例各得到 `candidate`，同一提示与上下文两次调用的适配器输出逐字节一致；凭证日期为所选期间；未命中示例返回 `unsupported` 且原因列出示例；以下各得到对应的 `invalid`：没有 AP 侧往来单位的公司输入 AP 示例（`party`），没有 AR 侧往来单位的公司输入 AR 示例（`party`），有往来单位但没有该侧商品（`lines.0.product`）。
9. **状态与调用槽**：`demo`、`copilot` 时 `/ai/status` 返回 `modes: ["draft","explain","intent"]`，`off` 时 `modes: []`，均通过 `aiStatusSchema`；`off` 时意图端点 503。假适配器挂起一次草稿调用时发意图返回 409 `AI_BUSY`，挂起意图时发讲解同样 409；释放后均可再调用。
10. 往来单位与商品预筛最多各 20 个；预筛对 10,000 个往来单位、10,000 个商品的账套热读 p95 ≤ 1,000 ms（4 预热 + 24 样本，进 Bench）。
11. 界面：任一页面按 `Ctrl+K` 打开命令栏，`Esc` 关闭并把焦点还给触发处；`off` 时只显示配置指引且输入框禁用，`demo` 时显示演示徽标与演示示例；演示模式下输入凭证示例，点“填入凭证”后凭证页新录入已填好、状态未保存、离开时守卫提示；刷新后交接内容不再存在；发票候选只读显示。
12. 用户保存时走原有校验与预览；AI 填写的维度为空时不自动补。

**打包**：首屏 ≤ +400 B masked gzip-9（按钮、快捷键注册与懒加载入口；理由：全局入口必须常驻）；命令栏 chunk ≤ 6,144 B；凭证页路由 ≤ +256 B；其余 ±0。
**R3**：命令栏空、凭证候选、发票候选（只读）、无效（逐条问题）、不可用、演示、未配置；凭证页“由 AI 填写”状态 × D838 矩阵。
### AI-03 发票候选填入表单

**设计**：在 AI-02 的命令栏里为发票候选打开主按钮“填入发票（不保存）”，经同一交接模块导航到 AP 或 AR 发票页；发票页新开未保存录入并填入（含 FX-08b 加的币种与汇率行），离开守卫与 `MessageBar` 同凭证页。不新增端点与模式；意图窄结构的发票加可选 `currency`，须为公司启用币种，省略取本位币（D853）。

**冲突域**：`web/src/trade-invoices/use-invoice-entry.ts`、`invoice-entry.tsx`（读取交接，**FX-08b 合并后**）；`web/src/ai-command/*` 中发票卡片的按钮；`ui/ai-labels.ts`。

**验收标准**
1. 演示模式下输入 AP、AR 发票脚本示例，点“填入发票”后到对应发票页，新录入已填好、状态未保存、离开时守卫提示。
2. 交接内容的公司与当前公司不同时丢弃并提示；刷新后不再存在。
3. 外币候选填入后币种与汇率行按 FX-08b 的规则显示；用户保存走原有校验与预览。

**打包**：发票页路由 ≤ +256 B；其余 ±0。**R3**：发票页“由 AI 填写”状态（本币、外币各一）× D838 矩阵。
### AI-04 “AI 解读”框架与首个范围（试算与报表）

**设计**：新端点 `POST /api/v1/ai/interpret`，请求 `{ company, month, scope: { kind, ...参数 }, question? ≤ 500 }`。服务端按 `kind` 从登记表取一个只读上下文构造器（每种范围一个文件，列明字段），模型只返回纯文字（≤ 1,200 字），不返回任何命令。首个范围 `statements`：试算阶段、各报表分组（`reportGroup`）的期初、本期、期末合计，利润与上月对比；不含明细行与往来单位名称。

“AI 解读”是业务功能，**教学模式关闭时仍可用**；教学模式开启时回答多一段“会计原理”（D836）。凭证面板原有“解释”仍按 D563。页面上：报表页标题栏加“✦ AI 解读”按钮，结果显示在右侧可折叠面板，带数据范围说明与“问追问”输入。

以后的范围（`insight`、`scenario`、管理会计结果等）由 AI-05、AI-06 与 [FAMA](FAMA-teaching-scenarios.md) 各切片各加一个范围文件登记，各自列字段清单。

**冲突域**：新文件 `core/src/contracts/ai-interpret.ts`（子路径）、`core/src/application/ai-interpret.ts`、`core/src/application/ai-interpret-scopes/statements.ts`、`infra/src/http/ai-interpret.ts`；注册文件同 AI-02（**AI-02 合并后再合并**）；`copilot-ai-session.ts`、`demo-ai.ts`；web：新目录 `web/src/ai-interpret/*`（共用面板）、`web/src/reports/trial-report.tsx`（挂按钮）。

**验收标准**
1. `statements` 上下文与 §2.1 AI-04 行逐键比较（含追问与教学模式标志）。
2. 教学模式开、关下都可用；开启时提示词含原理段落要求，关闭时不含（测试检查发给假适配器的指令）。
3. 端点零写入；未知 `kind` 返回 400。
4. 上下文构造对 D797 规模账套热读 p95 ≤ 1,000 ms（Bench，4 预热 + 24 样本）。
5. 演示模式下返回固定解读，带演示徽标。

**打包**：首屏 ±0；共用解读面板 chunk ≤ 4,096 B；报表路由 ≤ +200 B。**R3**：报表页解读面板候选、不可用、演示，教学模式开 / 关各一张。

### AI-05 首页“需要关注”

**设计**：确定性端点 `GET /api/v1/insights?company&month` 计算（不调用 AI，D839）：逾期应收、逾期应付（按到期日与金额前 5）、草稿与待处理队列数、结账预览的阻断数、库存负数或零成本警告数、外币敞口（按币种的未结余额，FX-08a 已有数据）。每项带深链（现有地址参数）。首页总览加一张懒加载卡片“需要关注”，每项一行，右侧“✦ 问 AI”调用 AI-04 的 `insight` 范围（只发送该项的数字与类别）。计算在读取时完成，无迁移。

**冲突域**：`web/src/App.tsx` Overview（AI-02 合并后）、新目录 `web/src/home-insights/*`；新文件 `core/src/application/insights.ts`、`core/src/contracts/insights.ts`（子路径）、`infra/src/http/insights.ts`、只读查询文件 `infra/src/storage/insights-reads.ts`；注册文件；`ai-interpret-scopes/insight.ts`。

**验收标准**：每类洞见各一条测试（造数 → 端点 → 深链参数正确）；空账套显示“目前没有需要关注的事项”；热读 p95 ≤ 1,000 ms（D797 规模，Bench）；问 AI 的上下文只含该项数字。
**打包**：首屏 ≤ +200 B（卡片懒加载入口）；卡片 chunk ≤ 4,096 B。**R3**：首页有洞见、无洞见、问 AI 结果三态。

### AI-LAZY 凭证页 AiPanel 懒加载

**来由**：AI-02（#600）的凭证页路由闭包比 base `4035649` 增加 +1,677 B masked gzip-9，超出 ≤ +256 B 的预算，协调者按 D851 ⑨ 一次性接受（bundle-measure run 46839434535）。增量来自新共享 chunk `ai-handoff`（+1,022 B：AI-01 的助手合约、状态文案与状态条，加交接）、`use-invoice-leave-guard`（+525 B）与 `leave-guard-history`。本切片把这笔超支收回，不新增功能。

**设计**：#600 中凭证页是在 `web/src/journals/company-journals.tsx:4` 静态导入入口 `web/src/AiPanel.tsx`（不在 `ai-panel/` 目录里），它再导入 `ai-panel/*`、AI 助手合约 `@erp/core/contracts/ai-assistant` 与状态条。本切片把这一处改为动态导入，让 `src/AiPanel.tsx` 成为 manifest 里的动态入口（`isDynamicEntry`），面板及其专属依赖随它离开凭证页的静态闭包。凭证页首次渲染只保留读取交接所需的最小部分（交接读取与离开守卫，AI-02 AC11）。不用 `manualChunks`，不改文案、不改行为，不新增端点。如果只改这一处导入仍达不到预算，可以把交接模块里首次渲染用不到的部分（状态文案、状态条）也移进懒加载闭包；仍超出就停下来报 PO，不再申请例外。

- **加载中**：面板位置显示占位，占位的尺寸与加载后的面板容器一致（容器设固定或最小高度，面板内容在容器内滚动），使凭证编辑区和列表的位置在加载前后不变。
- **加载失败与重试**：显示“AI 面板加载失败 · 重试”，凭证录入、保存不受影响。点“重试”必须让浏览器对面板 chunk **真正再发一次请求**并在成功后显示面板。注意：重新挂载同一个 `React.lazy` 组件不会重试（它缓存失败的结果），而新建 `React.lazy` 或对同一 URL 再调用一次 `import()` 也**不保证**会再发请求（浏览器可能缓存失败的模块加载）；采用哪种机制由开发决定，以验收 5 在生产构建上实测到第二次请求为准。不得整页刷新，不得重新挂载凭证页：用户未保存的录入值必须保留。如果在支持的浏览器里做不到，停下来报 PO，不申请例外。

**冲突域**：`web/src/journals/company-journals.tsx`（与 FAMA-02c 的公司选择框改动同文件；**合并门槛：AI-LAZY 先合并**，FAMA-02c 在其后 rebase，已写入 FAMA-02c 的前置）；`web/src/AiPanel.tsx`（实际的面板入口，#600 后为凭证页唯一的导入处）；`web/src/ai-panel/*`；`web/src/ai-handoff.ts`（只在需要拆分时动；AI-03 也改它的读取方，AI-03 若先合并则 rebase）；相关测试。不碰后端与 `ui/ai-labels.ts` 的文案。AI-04 的报表解读面板（`web/src/ai-interpret/*`）是另一个组件，与本切片不相交；AI-02 → AI-04 的串行合并只因共用运行时与注册文件，不在 AI-04 与 AI-LAZY 之间加依赖。

**验收标准**
1. **闭包检查**：head 的构建 manifest 中 `src/AiPanel.tsx` 是动态入口，且不在 `src/Journals.tsx` 的静态导入闭包或首屏闭包中。**模块检查**：对 head 跑一次 `vite build --manifest --sourcemap`（只为检查，不改仓库的构建配置），列出 `src/Journals.tsx` 静态闭包内每个 chunk 的 sourcemap `sources`，其中不得出现 `src/AiPanel.tsx`、`src/ai-panel/*` 和 `contracts/ai-assistant`；PR 贴出这份列表。单看报告里多了一个 chunk 不算证据。
2. **行为不变**：`copilot`、`demo`、`off` 三种状态下面板的徽标、“AI 未配置 · 配置指引”、起草、讲解与“采纳为新草稿（仅填入）”与 AI-01、M0-14 一致；现有面板测试只允许把同步查询改为等待加载（`findBy…`），不删断言。
3. 从命令栏“填入凭证”进入凭证页：新录入已填好、未保存、离开守卫提示，与 AI-02 AC11 相同，不必等面板加载完成。
4. **不偏移**（慢 GUI 测试，生产构建）：用 Playwright 的 `page.route` 把面板 chunk 的响应延迟 2 秒；占位出现时记下凭证编辑区和凭证列表的 `getBoundingClientRect().top` 与面板容器的高度，面板加载完成后再记一次，两次之差都 ≤ 1 px。在 1280×800 与 390×844 两种视口各测一次。
5. **重试**（慢 GUI 测试，生产构建，按真实界面顺序）：① 先用 `page.route` 注册面板 chunk 的拦截，让第一次请求失败（`route.abort()`）、之后放行，并记录请求次数；② 打开凭证页的新录入（面板随页面立即挂载，触发第一次请求）；③ 断言出现“AI 面板加载失败 · 重试”，此时请求次数为 1；④ 在凭证编辑区填入摘要和两行分录（不保存）；⑤ 点“重试”（键盘触发同样有效）；⑥ 断言拦截记录到第二次真实请求、面板正常出现、摘要与两行分录的值与重试前逐字段相同、页面没有导航或刷新（重试前在 `window` 上设的标记仍在）。不能用单元测试里模拟的导入器代替。
6. **键盘**：面板加载后 Tab 顺序与改动前相同；`Ctrl+K` 命令栏不受影响；“重试”按钮可用键盘触发。

**打包（门槛，均为 masked gzip-9，口径为 `scripts/measure` 的 D432“路由新增”）**：记 R(x) 为提交 x 上 `src/Journals.tsx` 的路由新增字节，F(x) 为首屏闭包，base 为 AI-LAZY PR 的 base，head 为 PR head。
- **历史门槛**：R(head) − R(`4035649`) ≤ +256 B。达到后 D851 ⑨ 例外失效。
- **节省量**：S = R(base) − R(head)，须 S > 0。
- **懒加载闭包**：L = head 上 `src/AiPanel.tsx` 动态入口的静态导入闭包，减去 F(head) 与 head 上 `src/Journals.tsx` 静态闭包里已有的 chunk（只算打开面板时**新增**下载的字节，含共享依赖，不只算入口文件）。须 L ≤ S + 1,312 B（原为 S + 512 B，按 D855 ⑤ 修订：代码拆出失去 gzip 上下文约 +707 B 与懒加载槽本身约 +399 B 两项固定开销，另加无 URL 时“保存后刷新”提示的文案 81 B 与逻辑 26 B；实测 L − S = 1,293，另加余量）。
- **其余**：F(head) − F(base) = 0；命令栏 chunk 不变；其余路由 ±0（共享 index chunk 导出名波动 ±32 B 以内一并接受）。
- PR 贴 bundle-measure run 编号与 R(`4035649`)、R(base)、R(head)、S、L 五个数，以及闭包检查与模块检查的输出。

**迁移**：不加。**Bench**：不涉及（纯前端拆包）。
**R3**：凭证页面板加载后（`demo`、`off` 各一张）× D838 矩阵；加载中的占位一张；加载失败的重试提示一张；命令栏“填入凭证”后的凭证页一张。

### AI-06..AI-09 共同规则（D864–D867）

- **零写入证据按夹具分**，沿用 D863：进程内的 `aiHttpFixture`（HTTP 测试）可用 `snapshotCompanyDb` 全表哈希 + 被跟踪连接的 `total_changes()`；跑在 SqliteExecutor Worker 上的夹具（生产服务器 GUI 慢测、`startTextbookApiAt`）一律用全表哈希 + **另一条单独持有的连接**读 `PRAGMA data_version`，并做正对照（同一测试里随后一次真实保存后哈希与 `data_version` 都变）。每条 AC 写明用哪个夹具。
- **载荷**：每个新范围或模式一条测试，截取交给假适配器的 `{mode, prompt, context}`，与 §2.1 对应行逐键、含嵌套比较，并检查行数上限；超过 64 KB 返回 `invalid`（“范围过大”）。
- **演示**：`AI_PROVIDER=demo` 下每个新范围或模式各有一段确定性回答，引用上下文里的数字（由上下文计算，不写死在模板外），带演示徽标；中英两份。
- **界面**：用 AI-04 的共用 `InterpretPanel` 与 `InterpretButton`，按钮文字“✦ AI 解读” / “✦ Interpret”；标签放 `web/src/ai-interpret/interpret-labels.ts` 或 `ui/ai-labels.ts`（只追加）；键盘可达，`Esc` 关闭面板且焦点回到按钮；红绿主题只用主题变量。
- **性能**：上下文构造经生产 Worker（标为“Worker 边界”）在 D797 账套（FX-10a 夹具 + F4 的 100,000 条 USD AR）热读，4 预热 + 24 样本，假适配器，不调模型；各切片的门槛见其 AC。达不到且需要索引或迁移时停下报 PO，不自行加迁移（同 D862 ④）。
- **打包**：首屏 ±0；共用解读面板 chunk ±0（D852 上限不变）；被改路由 ≤ +200 B（AI-08 另见本节）；其余 ±0。按 D815 取证，PR 贴 bundle-measure run 编号。
- **R3**：按 D838 矩阵；每个新 AI 区域拍候选、不可用、演示三态，涉及解读的另加教学模式关闭一张。
- **共用注册文件**（AI-06、AI-09，只追加，后合并者 rebase）：`core/src/contracts/ai-interpret.ts`（`aiInterpretScopeSchema`）、`core/src/application/ai-interpret-scopes/index.ts`（登记表）、`core/src/application/ai-interpret.ts`（`baseInstructions` 的范围说明）、`web/src/ai-interpret/interpret-labels.ts`、`infra/src/demo-ai-scripts.ts`（`interpretScripts`）。

### AI-06 解读扩展：账龄、对账、未结项详情（现在可派）

**设计（D864）**：在 AI-04 的登记表加三个范围，都只读，不加端点。
- `ageing`：`{ kind: "ageing", side?: "AP" | "AR" }`。日期与过滤沿用贸易报表：`tradeReportDates(month, now)` 取截止日与账龄日，合计用 `ageingTotals`（会计币种在前，不跨币种相加）；另取逾期项（逾期天数 > 0）按逾期天数降序、再按 `itemId` 取前 10。
- `reconciliation`：`{ kind: "reconciliation" }`。用 `repo.tradeReconciliation(company, cutoff)`，与 `GET /api/v1/trade/reports/reconciliation` 同一读取与同一换算。
- `tradeItem`：`{ kind: "tradeItem", itemId }`。用 `TradeDocumentService.itemDetail` 同一组 repo 读取（`tradeReportItem`、`openItem`、`itemSettlements`，发票另读 `tradeDocument`），只取 §2.1 列出的字段。`itemId` 不存在或不属于该公司返回 404（与详情端点相同的错误，原样透传）。
- 结账预览原列在本切片，移到 AI-09。
- 页面：贸易报表页 `?view=ageing` 与 `?view=reconciliation` 的标题栏各一个解读按钮；`?view=openItems` 不加（账龄已覆盖）。未结项详情（`trade-reports/item-detail.tsx`）加一个按钮，范围 `tradeItem`。解读请求需要 `month`：页面没选月份时按钮禁用，悬停与无障碍说明“选择月份后可解读” / “Pick a month to interpret”。

**冲突域**：新文件 `core/src/application/ai-interpret-scopes/ageing.ts`、`reconciliation.ts`、`trade-item.ts`；共用注册文件（见上）；web：`web/src/TradeReports.tsx`、`trade-reports/report-toolbar.tsx` 或 `open-items-view.tsx`、`reconciliation-view.tsx`、`item-detail.tsx`。生产环境复用现有通用 `interpret` Worker 绑定（`aiContext.interpret`），**不改** Worker `entry.ts`/`executor.ts` 与 `ai-composition.ts`。不碰意图、交接、AI 模式枚举与 `App.tsx`。

**手算夹具**（测试自建公司，会计币种 CNY，2 位小数；不读真实旧账）：AR 发票 X 含税 1,130.00，单据日 2026-01-05，到期日 2026-01-10；AR 发票 Y 含税 2,260.00，单据日 2026-02-13，到期日 2026-03-15；两张都已过账、未核销。取 `month = 2026-02`（账龄日 2026-02-28）。

**验收标准**
1. **载荷**（`aiHttpFixture`）：三个范围各一条逐键比较；`ageing` 逾期项超过 10 条时只发前 10 条（造 12 条逾期项验证排序与截断）；`reconciliation` 超过 50 个科目返回 `invalid`（“范围过大”）。
2. **手算常数**（`aiHttpFixture`，上面的夹具）：`ageing` 的 CNY 合计 `invoiceGross` = 3,390.00，`overdue31_60` = 1,130.00（X 逾期 49 天），`notDue` = 2,260.00，其余三个桶为 0；逾期项只有 1 条（1,130.00，49 天）。`reconciliation` 的 AR 控制科目行 `subledger` = `gl` = 3,390.00，`difference` = 0。`tradeItem`（X）未结额 1,130.00、账龄桶 `overdue31_60`、逾期 49 天、核销 0 笔。
3. **与报表端点一致**（`aiHttpFixture`）：同一公司与月份，`ageing` 的每个币种合计与 `GET /api/v1/trade/reports/open-items?company&month` 的 totals 逐项相等；`reconciliation` 每行与 `GET …/reconciliation` 相等；`tradeItem` 的数字与 `GET …/open-items/:itemId` 相等。另造一张 USD 发票，证明 USD 合计单独一组、不加进 CNY。
4. **演示**：`AI_PROVIDER=demo` 下 `ageing` 回答含“1,130.00”“33.33%”（逾期占比 = 1,130.00 / 3,390.00）与“31–60 天”；`reconciliation` 回答含“差异为 0”；`tradeItem` 回答含“逾期 49 天”。英文同义。
5. **零写入**：HTTP 测试三个范围各一次（`aiHttpFixture`，哈希 + `total_changes()`）；GUI 慢测在生产服务器上打开账龄解读一次（哈希 + 单独连接的 `data_version`，随后保存一张发票作正对照）。
6. **月份**：未选月份时按钮禁用并显示说明；选月份后可用；切换月份后已打开的面板清空旧回答（与 AI-04 相同）。
7. **错误**：未知 `kind` 400；`tradeItem` 的 `itemId` 不存在 404，原样透传；忙时 409 `busy`。
8. **键盘与双语**：三个按钮 Tab 可达、`Enter` 打开、`Esc` 关闭后焦点回按钮；中英文案齐全（缺键测试）。
9. **性能**，相对门槛，见 D864 ⑥：三个范围的上下文构造各进 Bench。`ageing`、`reconciliation` 与对应报表读取在**同一边界、同一范围**上比：
   - **边界**：都经生产 Worker（Worker 边界，不含路由、序列化与客户端解析）。报表侧调用 `open-items` 与 `reconciliation` 背后的同一服务方法；另按 PG-05 记报表端点的 HTTP 边界（热的本机回环、读完整个响应体并用客户端 schema 解析），单独标注，只作记录、不作门槛。
   - **范围**：同一 D797 账套、同一公司、`month = 2026-06`、`side` 空（两边）；报表侧 `open-items` 取第一页 `limit = 100`、无游标。上下文与报表在同一进程中交替采样，负载相同，各 4 预热 + 24 样本。
   - **参照**：报表参照 p95 取自**同一次运行**中未改动的 base 构建（PR 的 base 提交，单独构建，同一夹具与负载），不取 head 上的报表，所以报表本身变慢不会放宽门槛。
   - **门槛**：head 上下文 p95 ≤ base 报表参照 p95 × 1.1 + 100 ms；另要求 head 报表 p95 ≤ base 报表 p95 × 1.1 + 100 ms（本切片不得拖慢报表）。PR 贴六个原始 p95（base 报表、head 报表、head 上下文，`ageing` 与 `reconciliation` 各一组）与 HTTP 边界的记录值。
   - `tradeItem` 为绝对门槛 p95 ≤ 1,000 ms（Worker 边界）。D860 的 2.1–2.7 s 只是贸易报表投影的背景数，不作对账参照；账龄缓存仍归 PERF-AGE（P3）。

**打包**：贸易报表路由 ≤ +200 B；首屏与共用解读面板 ±0；其余 ±0。**迁移**：不加。**R3**：账龄、对账、未结项详情三处各拍候选、演示；账龄另拍不可用与教学模式关闭；未选月份时的禁用按钮一张。

### AI-07 意图扩展：订单与报价（现在可派）

**设计（D865）**：AI-02 的意图端点加两类候选，载荷与 AI-02 完全相同（§2.1）。
- `order`：`side` 为 AP 或 AR。模型给往来单位、商品、数量、单价（税码取商品默认税码，与 AI-02 发票相同）。服务端补齐命令：`orderDate` = 意图日期，`priceIncludesTax: false`、`rounding: "line"`（与订单录入新草稿的默认值相同，`order-draft.ts`）；走现有 `previewOrder`（只读，错误原样经 `previewIssue` 映射）。
- `quote`：只有 AR。`quoteDate` = 意图日期，`validUntil` = 意图日期 + 30 天，`priceIncludesTax: false`、`rounding: "line"`（同 `quote-draft.ts`）；走现有 `previewQuote`。
- **预览单号**，见 D865 ②：服务端每次用 `tools.id()` 生成真实 UUID v4（与 AI-02 发票候选相同的来源，不用固定字面量、不加前缀）。订单与报价单号的契约是 `companyCodeSchema`（大写），所以写入命令时取该 UUID 的大写形式，仍是合法 UUID v4 文本。候选响应带 `previewCommand`（预览实际用的完整命令）与单独字段 `previewOnly: ["orderId"]`（报价为 `["quoteId"]`），标明该单号只供预览；交接与填入表单时不带这个单号，单号留空由用户填写。
- 交接：`web/src/ai-handoff.ts` 的页面加 `tradeOrders`、`tradeQuotes`。候选卡片按钮“填入订单（不保存）” / “填入报价（不保存）”；填入后单号留空由用户填写，表单处于未保存状态，离开守卫提示（与 AI-02 AC11 相同）。不自动保存、不自动预览。
- 付款、收款、盘点类提示返回 `unsupported`，原因分别为：“付款与收款请在核销页使用 ✦ AI 建议核销”（指向 AI-08）；“盘点需走提交与审批流程，AI 暂不起草”。盘点意图记入待办（S38 已排为 AI-11，见 D881；AI-11 合并后盘点提示改为候选，本条只余付款、收款）。
- 演示脚本（追加到 `demoIntentScripts`，放在现有通用 `赊购`、`赊销` 之前，用整句以外更窄的关键词）：`采购订单|purchase order` → AP 订单 10 × 20；`销售订单|sales order` → AR 订单 5 × 30；`报价|quotation|\bquote\b` → AR 报价 5 × 30、有效期 30 天；`付款|收款|\bpay(ment)?\b|\breceipt\b` → `unsupported`（核销页）；`盘点|stocktake` → `unsupported`（流程）。

**冲突域**：`core/src/domain/ai-intent.ts`、`core/src/application/ai-intent.ts`（`AiIntentReads` 加 `orderPreview`、`quotePreview`）、`core/src/contracts/` 意图契约；**生产接线** `infra/src/ai-composition.ts` 的 `executorAiReads`（`intent` 加 `orderPreview: services.tradeDocs.previewOrder`、`quotePreview: services.tradeQuotes.previewQuote`，`main.ts` 与 GUI 测试服务器 `test/support/trade-gui/harness.ts` 经它共用；复用 Worker `executor.ts` 已有的 `tradeDocs.previewOrder`、`tradeQuotes.previewQuote` 绑定，**不改** `entry.ts`/`executor.ts`）；测试夹具提供方 `infra/test/support/ai-http.ts`（同样接上两个预览）；`infra/src/demo-ai-scripts.ts`（脚本表，只追加）、`web/src/ai-command/*`、`web/src/ai-handoff.ts`、`web/src/trade-orders/use-order-entry.ts` 与 `order-draft.ts`、`web/src/trade-quotes/use-quote-entry.ts` 与 `quote-draft.ts`。不碰解读注册、AI 模式枚举、核销页。

**手算夹具**（测试自建公司，CNY，2 位小数；不读真实旧账）：税码 `V13` 税率 13%；商品 P 默认税码 `V13`，AP 与 AR 都可用；供应商 S（AP）、客户 C（AR）。

**验收标准**
1. **载荷不变**（`aiHttpFixture`）：订单、报价各一条，交给假适配器的上下文与 §2.1 AI-02 行逐键相等。
2. **候选与手算常数**（`aiHttpFixture`，演示适配器，上面的夹具）：
   - “下一张采购订单”→ AP 订单，1 行，P × 10，单价 20.00，税码 `V13`，`priceIncludesTax: false`、`rounding: "line"`：不含税 200.00、税额 26.00、含税 226.00。
   - “给客户报价”→ AR 报价，1 行，P × 5，单价 30.00，税码 `V13`，同上：不含税 150.00、税额 19.50、含税 169.50；`validUntil` = 意图日期 + 30 天。
   - 以上常数是独立断言，不由预览结果推出；另把响应里的 `previewCommand`（含同一个预览单号）原样发给 `POST /api/v1/trade/orders/preview` / `POST /api/v1/trade/quotes/preview`，结果与候选里的预览逐字段相等。
   - 预览单号是合法 UUID v4（大写），两次相同请求得到不同单号；`previewOnly` 字段存在。AP 报价请求返回 `invalid`（报价只有 AR）。
3. **预览错误原样**：往来单位不可用于该侧、商品停用时，问题列表的原因码与直接预览相同。
4. **不支持**：付款、收款、盘点各一条测试，返回 `unsupported` 与上面的原因文字（中英）；不调用任何预览。（AI-11 起盘点各条移到 `ai-intent-count-issues.test.ts`，改断言为盘点候选，见 D889。）
5. **交接**（GUI 慢测，生产服务器）：命令栏 → “填入订单（不保存）”→ 订单页新录入已填好往来单位、商品、数量、单价、税码，单号为空（不带预览单号）；离开时守卫提示；报价同理。零写入：填入前后全表哈希 + 单独连接的 `data_version` 相等，随后手动保存一张订单作正对照。
6. **零写入**（`aiHttpFixture`）：订单、报价意图各一次，哈希 + `total_changes()` 相等。
7. **键盘与双语**：候选卡片按钮 Tab 可达；中英文案齐全。
8. **性能**：意图上下文不变，沿用 AI-02 的 Bench（10,000 个往来单位、10,000 个商品）；订单、报价意图端到端（生产 Worker 接线、假适配器，含预览）各进同一 Bench，p95 ≤ 1,000 ms。
9. **生产接线**：`executorAiReads` 一条测试证明 `intent.orderPreview`、`intent.quotePreview` 绑定到 Worker 的 `tradeDocs.previewOrder`、`tradeQuotes.previewQuote`；GUI 慢测（AC5）在生产服务器上走通，即证明 `main.ts` 路径可用。

**打包**：命令栏 chunk ≤ +400 B；订单、报价路由各 ≤ +200 B；首屏 ±0；其余 ±0。**迁移**：不加。**R3**：订单候选、报价候选、`unsupported`（付款）三张 × D838 矩阵；订单页“由 AI 填写”状态一张。

### AI-08 AI 核销建议（现在可派）

**设计（D866）**：新模式 `match`，新端点 `POST /api/v1/ai/settlement-suggest`，请求 `{ company, side, party, currency, date, amount, prompt? ≤ 500, language }`（`amount` 为十进制字符串，> 0）。
1. **第一次读**：取该 `side`、该往来单位、该币种、`status=open` 的未结项（先按这四个条件过滤，再排序截取），按到期日升序、再按 `itemId` 取前 50 项（字段见 §2.1）；记下每项的 `revision`。没有未结项返回 `invalid`（“没有可核销的未结项”）。
2. **模型**返回 `{ items: [{ itemId, gross }], explanation }`。
3. **服务端校验**（不信任模型）：每个 `itemId` 必须在第一次读取的上下文里、不重复、`0 < gross ≤` 未结含税额，合计 ≤ `amount`，至少 1 项；`takeDiscount` 一律 false；`revision` 取自上下文，不取自模型。原因码：`unknown_item`、`duplicate_item`、`exceeds_remaining`、`exceeds_amount`、`empty`。
4. **第二次读**：用补齐后的核销命令调现有 `previewSettlement`；`paymentId` 由服务端用 `tools.id()` 生成真实 UUID v4（契约要求 `z.uuidv4()`，不用字面量、不加前缀），错误（含 `stale`）原样透传为问题列表。两次读之间是模型调用，所以不合并成一次读。
5. 返回 `{ status: "candidate", items: [{ itemId, externalNo, revision, gross }], explanation, preview, previewCommand, previewOnly: ["paymentId"] }`（`previewCommand` 为预览实际用的完整命令，`previewOnly` 标明 `paymentId` 只供预览；“放入核销选择”不带这个 `paymentId`） 或 `{ status: "invalid", issues }`。
- `aiStatusSchema.modes` 枚举加 `match`，上限改为 6；`match` 与其他模式共用同一个 AI 调用槽，进行中再来任何模式请求返回 409 `busy`。
- 演示：按到期日先到先核（FIFO），逐项取 `min(未结额, 剩余金额)`，直到金额用完。
- 页面：核销页（`TradeSettlements.tsx`）在选好往来单位与币种后显示“✦ AI 建议核销”；点开后一个小表单（金额、日期默认核销日期、可选补充说明）。候选卡片列出单号、到期日、建议核销额与合计，按钮“放入核销选择”。当前选择为空时直接放入；不为空时先确认“替换当前选择？”。放入后与手动勾选完全相同（同一草稿状态，写入 sessionStorage `erp.tradeSettlements.v1.<company>`，离开守卫生效），页面顶部 `MessageBar` 显示“由 AI 建议，请核对后再预览和保存”。不自动预览、不自动保存。

**冲突域**：新文件 `core/src/contracts/ai-settlement-suggest.ts`（子路径）、`core/src/domain/ai-settlement-suggest.ts`（校验纯函数）、`core/src/application/ai-settlement-suggest.ts`、`infra/src/http/ai-settlement-suggest.ts`；注册文件 `infra/src/http/index.ts`、`application/use-cases.ts`、Worker `entry.ts`/`executor.ts`；AI 模式共用文件 `contracts/ai-assistant.ts`（枚举）、`ai-composition.ts`、`copilot-ai-session.ts`（系统指令）、`demo-ai.ts`（新文件 `demo-ai-match.ts` 放演示逻辑）；web：`web/src/TradeSettlements.tsx`、`web/src/trade-settlements/*`（新组件懒加载）。不碰解读注册与意图。与 FAMA-07 共用 Worker `entry.ts`/`executor.ts`（只追加，后合并者 rebase）。

**手算夹具**（测试自建公司，CNY）：同一客户 AR 未结项 A 1,130.00 到期 2026-01-10、B 2,260.00 到期 2026-01-20、C 565.00 到期 2026-02-05；核销日期 2026-02-20。

**验收标准**
1. **载荷**（`aiHttpFixture`）：逐键比较 §2.1 AI-08 行；造 55 个 AR 未结项，只发到期最早的 50 个，顺序为到期日升序再按 `itemId`；另一个客户与另一个币种的未结项不出现；**同一往来单位、同一币种的 AP 未结项**（该往来单位同时是供应商，到期日早于全部 AR 项，若不按 `side` 过滤会排进前 50）不出现，且第 50 个 AR 项仍在载荷中。
2. **演示常数**：金额 3,000.00 → A 1,130.00 + B 1,870.00，合计 3,000.00，C 不选；金额 5,000.00 → A、B、C 全额，合计 3,955.00；把响应里的 `previewCommand`（含同一个 UUID v4 `paymentId`）原样发给 `POST /api/v1/trade/settlements/preview`，结果与候选里的预览逐字段相等；两次相同请求得到不同的 `paymentId`。
3. **校验**（假适配器返回构造的输出）：不在上下文的 `itemId`、重复、`gross` 超未结额、合计超 `amount`、空列表，各一条，返回对应原因码，且不调用预览。
4. **陈旧**：第一次读后另一请求改动 B（核销一部分），预览返回的 `stale` 原样透传。
5. **零写入**（`aiHttpFixture`，哈希 + `total_changes()`）：候选与 `invalid` 各一次。GUI 慢测（生产服务器，哈希 + 单独连接的 `data_version`）：放入选择后、手动保存前快照相等；随后手动保存作正对照。
6. **并发与状态**：`GET /api/v1/ai/status` 的 `modes` 含 `match`；`match` 进行中时 `interpret` 请求得 409 `busy`，反之亦然。
7. **界面**：放入后选择与手动勾选得到的草稿逐字段相同；当前有选择时出现替换确认，取消则不变；`MessageBar` 出现；刷新页面后选择仍在（sessionStorage）。
8. **键盘与双语**：按钮、表单、卡片、替换确认都可用键盘完成，`Esc` 关闭且焦点回按钮；中英文案齐全。
9. **性能**：第一次读（50 项上下文）与校验 + 预览各进 Bench，D797 账套、单个往来单位 10,000 个未结项时热读 p95 各 ≤ 1,000 ms。

**打包**：核销页路由 ≤ +256 B（懒加载入口）；新 AI 建议 chunk ≤ 3,072 B；首屏 ±0；其余 ±0。**迁移**：不加。**R3**：核销页候选、`invalid`、不可用、演示四态 × D838 矩阵；放入后的 `MessageBar` 一张；替换确认一张。

### AI-09 结账清单（现在可派）

**设计（D867）**：
- **最早阻断前期**，见 D867 ①：`priorPeriods` 的计数与深链目标月份来自**同一条件**。`closeState`（`infra/src/storage/period-close.ts`）在现有计数的同一条 SQL、同一 WHERE 里另取 `min(month)` 作 `earliestPrior`（没有时为 `null`），不另写判断。该条件是：月份早于本月，且（状态为 `open`，或月份早于判定起点且状态不是 `closed`）；判定起点月结为本月，年结为本会计年度一月。所以年结时上一会计年度及更早的 `frozen`（已冻结、未结账）月份也算阻断，深链指向其中最早的一个。
- **确定性清单**：纯函数 `closeChecklist(state, company, month)`（新文件 `core/src/domain/close-checklist.ts`），输入 `repo.closeState(company, month, annual)` 的计数与 `earliestPrior`，按 `priorPeriods` → `drafts` → `queue` 的固定顺序输出计数 > 0 的项，每项带深链，深链用 `insights.ts` 已导出的 `insightHref`：`priorPeriods` → `/period-close?company&month=<earliestPrior>`；`drafts` → `/journals?company`；`queue` → `/events?company&view=queue`。只读端点 `GET /api/v1/periods/close-checklist?company&month`（轻量，一次 `store.read`）。
- **解读范围** `close`：`{ kind: "close" }`，用请求的 `month`；上下文为期间状态与同一份清单（只有键、计数与 `earliestPrior`，**不含深链**）。模型只解释顺序与原因，链接只来自确定性清单，模型从不生成链接。
- **页面**：结账预览（`period-close/close-preview.tsx`）在现有阻断 `MessageBar` 上方显示“结账清单”，每项一行（计数 + 链接，中英文案），右上“✦ AI 解读”（范围 `close`）。清单为空时显示“没有阻断，可以结账”。`PeriodClose` 已读 `month` 地址参数，不用改选择逻辑。不自动处理任何阻断。

**冲突域**：新文件 `core/src/domain/close-checklist.ts`、`core/src/application/ai-interpret-scopes/close.ts`；`core/src/application/period-close.ts`（加清单读取；`PeriodCloseRepository.closeState` 返回类型加 `earliestPrior`）、`infra/src/storage/period-close.ts`（同一 SQL 加 `min(month)`）、`core/src/contracts/` 期间契约（清单 DTO）、`infra/src/http/` 期间路由；注册文件 `http/index.ts`、`application/use-cases.ts`、Worker `entry.ts`/`executor.ts`；共用解读注册（与 AI-06 只追加）；web：`period-close/close-preview.tsx`、新组件 `period-close/close-checklist.tsx`。不碰意图、交接、AI 模式枚举、`App.tsx`。

**手算夹具**（测试自建公司；造数方式沿用 `closeState` 现有测试）：
- 月结公司 M：2026-01 为 `open`（未结账）；2026-02 有 2 张凭证草稿、1 条待处理队列事件。
- 年结公司 Y（本会计年度 2026）：2025-10 `closed`、2025-11 `frozen`、2025-12 `closed`、2026-03 `open`、2026-05 `frozen`，其余月份 `closed`；本月 2026-12。

**验收标准**
1. **清单**（单元 + HTTP，`aiHttpFixture`）：公司 M 预览 2026-02 → `[priorPeriods 1（2026-01）, drafts 2, queue 1]`，顺序固定；深链分别为 `/period-close?company=M&month=2026-01`、`/journals?company=M`、`/events?company=M&view=queue`；处理掉草稿后 `drafts` 一项消失、其余不变。
   - **年结**：公司 Y 预览 2026-12 → `priorPeriods` 计数 2（2025-11 `frozen` 与 2026-03 `open`；2026-05 `frozen` 在本年度内，不算），`earliestPrior = 2025-11`，深链 `/period-close?company=Y&month=2025-11`。
   - **与结账预览一致**：同一状态下调 `POST /api/v1/periods/:month/close-preview`（`:month` 为路径里的月份，请求体按 `closePreviewRequestSchema` 带 `commandId` 与 `revision`），清单的**键集合**与响应 `blockers` 的键集合相等（比较键，不比较计数，预览不返回计数）；M 与 Y 各一次。
2. **载荷**（`aiHttpFixture`）：逐键比较 §2.1 AI-09 行；上下文 ≤ 3 行，**不含任何 `href`**（测试断言序列化载荷中没有 `/journals`、`/events`、`/period-close`）。
3. **链接来源**：演示或假适配器返回的文字中即使含链接或 Markdown 链接，页面也只把它渲染为纯文字；可点击的链接只有清单里的三个。
4. **演示**：回答按“先结 2026-01，再处理 2 张草稿，最后处理 1 条队列事件”的顺序引用计数；英文同义。
5. **零写入**：清单端点与 `close` 解读各一次（`aiHttpFixture`，哈希 + `total_changes()`）；GUI 慢测（生产服务器，哈希 + 单独连接的 `data_version`）打开清单与解读后快照相等，随后保存一张凭证作正对照。
6. **同一条件**：存储层一条测试，在 M、Y 两种夹具上断言 `earliestPrior` 等于把 `priorPeriods` 计数的同一 WHERE 下的月份逐一列出后取最小值（`frozen` 的前一年度月份包含在内）。
7. **键盘与双语**：清单链接与解读按钮 Tab 可达，`Enter` 跟随链接；中英文案齐全。
8. **性能**：清单端点与 `close` 上下文构造进 Bench，D797 账套热读 p95 ≤ 1,000 ms（与 AI-05 同一 `closeState` 读取；AI-05 的总清单另含贸易投影，不作参照）。

**打包**：结账页路由 ≤ +200 B；首屏与共用解读面板 ±0；其余 ±0。**迁移**：不加。**R3**：结账页有阻断（三项）、无阻断、解读候选、演示、不可用 × D838 矩阵，教学模式关闭一张。

### AI-10 AI 来源标记（P3，迁移 034）

**目标**：用户从 AI 候选“填入（不保存）”开始、核对后保存的单据，保存后仍能看出是“AI 起草”。现有“由 AI 填写”提示（`packages/web/src/ai-fill.tsx`）只在未保存且有改动时显示，保存后就消失，事后无从查证。这是**用户一侧自报的来源标签**，不是审计证据：服务端不核对它是否真的来自某次 AI 调用（单用户、无登录；按 D832，AI 端点零业务写入，没有可对照的调用记录），文案与用户文档都这样说明。

**范围**：四类有交接的录入。
- 凭证（含草稿）：命令栏候选、FAMA-06 分摊候选、FAMA-07 差异候选都经凭证交接，一并覆盖。
- AP / AR 发票。
- AP / AR 订单。
- AR 报价。

**不在范围**：
- AI-08 核销建议：核销收据是一次性证据，另议。
- FAMA-08 预算：按月整体替换，没有单据身份。
- 反向、更正、业务事件转凭证、旧账导入、教学样例生成的单据：一律为否。

**设计**，见 D870：
- **语义**：一张录入在接收交接时记为“AI 起草”，直到这张录入保存、放弃、新建或切换公司为止。用户中途修改不清除，标签的含义就是“AI 起草、用户核对后保存”。现有的未保存提示（要求有改动）不变。
- **存储（迁移 034）**：
  - 新表 `ai_document_origins(company_id, document_kind, document_id, created_at)`，主键 `(company_id, document_kind, document_id)`；`document_kind` 用 CHECK 限定为 `journal`、`tradeInvoice`、`tradeOrder`、`tradeQuote`。
  - 新表只插入，加 no-update / no-delete 触发器。被标的四类单据所在的表本来就只插入（`004`/`014` 的 `journal_entries`、`010` 的 `trade_orders` 与 `trade_documents`、`022` 的 `trade_quotes` 都有 no-update 触发器），所以不改这些表，不重建表。
  - `journal_drafts`（可改可删）加列 `ai_filled INTEGER NOT NULL DEFAULT 0 CHECK (ai_filled IN (0,1))`。
  - 写入与单据写入在同一事务。没有外键（多态），由写入路径保证；存储测试断言每一行都指向存在的单据。
- **契约**：`aiFilled` 放在命令**之外**，不进命令哈希、指纹与幂等身份。
  - 凭证：先把预览与保存的 schema 拆开。现在 `journalPreviewRequestSchema` 直接别名 `journalSaveSchema`；改为各自独立的 strict 对象，预览仍为 `{company, draft}`，不接受 `aiFilled`。
  - 凭证保存：`journalSaveSchema` 加可选 `aiFilled: boolean`，新建 `POST /api/v1/journals/drafts` 与改存 `/api/v1/journals/drafts/:id` 都用它。`true` 把草稿置为 1；省略或 `false` 不清除已有的 1。
  - 凭证过账：`journalConfirmSchema` 不变。草稿为 1 时，过账在同一事务插入一行 `journal`。
  - 发票：只有过账请求 `tradeInvoiceConfirmSchema` 的外层加可选 `aiFilled`。预览请求仍是 strict 的 `tradeInvoiceCommandSchema`，不接受 `aiFilled`。
  - 订单、报价：现在请求体就是命令本身（`tradeOrderCommandSchema`、`tradeQuoteCommandSchema`，都是 strict）。新增保存请求 schema = 命令 + 可选 `aiFilled`；路由先拆出 `aiFilled`，再用原命令算 `command_hash`。预览端点不变。
  - 幂等重放（同一幂等键，或同一单号同一命令）返回原收据，不补也不删标记：标记只看第一次写入。
  - 读：`journalEntrySchema`、`journalDetailSchema`（含草稿）、`tradeInvoiceDetailSchema` 与 `tradeInvoicePageSchema` 的行、订单列表行与详情、`tradeQuoteSchema` 与 `tradeQuotePageSchema` 的行都加必填 `aiFilled: boolean`。重新生成 OpenAPI。
- **页面**：
  - 各录入页在接收交接时记下 `aiOrigin`，保存时随请求发送。
  - 详情与只读视图在标题旁显示徽标“✦ AI 起草” / “✦ AI drafted”，提示文字“由 AI 候选填入，经你核对后保存” / “Filled from an AI candidate and saved after your review”。
  - 列表在单号单元格内显示同一个 ✦，带 `aria-label`；不加列，不加筛选。
  - 徽标与 AI 是否已配置、教学模式开关无关，一律显示；颜色只用主题变量。

**冲突域**：
- 迁移 `034-ai-document-origins.sql`。
- infra 存储：凭证草稿与过账、`trade-document-invoice-posting.ts` 与 `trade-document-invoices.ts`、`trade-document-orders.ts`、`trade-quotes.ts`、列表读取（`trade-document-order-page.ts`、`trade-document-rows.ts` 与凭证分页、报价分页）。
- core：契约 `journals.ts`、`trade-documents.ts`、`trade-quotes.ts`；凭证、发票、订单、报价的保存用例。
- http：`journals.ts`、`trade-document-invoices.ts`、`trade-document-orders.ts`、`trade-document-quotes.ts`；OpenAPI 生成物。
- web：`ai-fill.tsx`、`ui/ai-labels.ts`（只追加），以及凭证、发票、订单、报价的录入、列表与详情。
- bench：`journals.ts`（加存草稿计时）、`trade-http.ts`（发票过账样本带标记）、`trade-invoice-list.ts` 与 `trade-order-list.ts` 的种子；不改计时边界与样本数。
- 不碰意图、解读、AI 模式、Worker 接线、`App.tsx`。
- 它几乎碰到所有贸易单据与凭证的存储和契约，所以不与任何改这些文件的切片并行。

**派发条件**：
- 033（FAMA-08）合并后的迁移 R3 已跑完（D685、D847）。AI-09 的界面 R3 不能代替它；派工时在 PR 正文贴 033 R3 的完成记录。
- AI-09 已合并并跑完 R3。
- 没有别的迁移在途（D685）。PERF-AGE 也要加迁移，两者串行，PERF-AGE 按实际前序取号。
- 贸易单据与凭证存储没有在途切片。

**验收标准**
1. **凭证**（`aiHttpFixture` + GUI 慢测）：
   - 演示模式下，命令栏凭证候选 → “填入凭证（不保存）” → 改一行金额 → 存草稿，草稿 `aiFilled: true`；过账后，凭证详情与列表行都是 `aiFilled: true`。
   - 同一草稿再存一次、请求不带 `aiFilled`，仍为 true。
   - 手工新建的凭证为 false。
   - 经 FAMA-06 分摊候选与 FAMA-07 差异候选交接后保存的凭证，各一条，都为 true。
2. **派生单据**：对 AI 起草的凭证做反向或更正，新生成的凭证 `aiFilled: false`，原凭证仍为 true。
3. **发票**：AP、AR 各一张。
   - 交接填入后过账，详情与列表行为 true。
   - 用同一 `idempotencyKey` 重放、第二次带 `aiFilled: false`：返回原收据，标记仍为 true。
   - 反过来，先 false 后带 true 重放：仍为 false。
4. **订单、报价**：交接填入并保存，为 true。同一单号、同一命令、不同 `aiFilled` 重放：返回原收据，标记不变；存储里的 `command_hash` 与不带 `aiFilled` 保存时相同（测试直接比较存储的哈希）。
5. **预览契约与指纹**：
   - 发票：预览请求带 `aiFilled` 返回 400（预览契约不变）。用合法预览得到的指纹 F，分别在两份相同状态的库上以 `aiFilled: true` 与 `false` 过账，都被接受，两份收据除 `aiFilled` 读值外相同。
   - 凭证：预览请求带 `aiFilled` 返回 400。指纹的哈希含草稿 ID 与 `revision`，所以夹具固定两者：两份相同状态的库，各有一张 ID 相同（固定 UUID）、`revision` 相同、内容相同的草稿，一份 `ai_filled = 1`、一份为 0；两份预览指纹相同，各自用该指纹过账都被接受。另加一份对照：只改 `revision` 或草稿 ID，指纹不同（证明夹具确实固定了这两项）。
6. **页面状态**：
   - 交接后点“新建”或切换公司，再保存，为 false。
   - 交接后放弃，不写任何行。
   - 刷新后交接已丢（D835），再保存，为 false。
7. **迁移**，按 D657 走两条带数据的升级路径（做法同 #616）。两条路径的夹具与基线分开：全链只管“起点数据能一路升上来”，逐值对照只在紧邻路径做（022 还没有预算表，中间迁移也可能改动单据表，不能拿 022 的哈希或 DTO 当 034 的基线）。
   - **全链**：起点数据为带数据的 022 库（四类单据所在的表在 022 都已存在），含凭证、草稿、AP/AR 发票、AP/AR 订单、AR 报价各至少一张，逐个经过 023–033 升到 034。断言：每次升级成功；各单据表的行数与主键集合与 022 起点相同；034 上每张单据的读 DTO 可读且 `aiFilled: false`；`journal_drafts.ai_filled` 全为 0，`ai_document_origins` 为空。不比较全表哈希与 DTO 逐值。
   - **紧邻**：起点为带数据的 033 库，夹具同上，另含 033 的预算行。基线在升级前、在同一夹具上取：用 AI-10 的 base 提交（033 代码）读出每张单据的读 DTO，并记录 `journal_entries`、`journal_lines`、`journal_drafts`（不含新列）、`trade_documents`、`trade_orders`、`trade_quotes`、`open_items`、`ma_budget_months`、`ma_budget_lines` 的全表哈希，存为测试基线。升到 034 后：全表哈希与基线相同；每张单据的读 DTO 与基线相同，只多出 `aiFilled: false`；`journal_drafts.ai_filled` 全为 0，`ai_document_origins` 为空。
   - 附加对照：空库全新安装的结构指纹与两条升级路径的终点相同。
   - 对 `ai_document_origins` 的 UPDATE 与 DELETE 被触发器拒绝。
8. **其他来源**：旧账导入（`legacy-import.ts`）与教学样例生成的单据全部为 false。
9. **显示与键盘**：四类单据的详情徽标与列表 ✦ 都有中英文案；屏幕阅读器名称为“AI 起草” / “AI drafted”；Tab 可聚焦徽标并显示提示文字；红绿主题只用主题变量。
10. **零写入不变**：AI 端点（意图、解读、核销建议）照旧零写入；标记只在用户保存时写入。

**Bench**：同一次运行里先跑未改动的 base 构建，再跑 head（取 base 的做法同 AI-06，D864）。新增的相对门槛一律为 head p95 ≤ base p95 × 1.1 + 20 ms；原有绝对门槛照旧，不放宽也不收紧。

| 基准与场景 | 计量边界与样本 | 原有绝对门槛 | 新增相对门槛 | 标记 |
| --- | --- | --- | --- | --- |
| `journals.ts` 预览、过账 | HTTP，10 次预热 + 100 个样本 | p95 ≤ 2,000 ms | 有 | 一半草稿 `aiFilled: true` |
| `journals.ts` 存草稿 `POST /api/v1/journals/drafts`（新增计时，现在不计） | 同上 | 无 | 有 | 同上 |
| `journals.ts` 分页列表 | HTTP，10 + 100 | p95 ≤ 1,000 ms | 有 | 种子一半带标记 |
| `trade-http.ts` 的 `ap-invoice-confirm-100`、`ar-invoice-confirm-100` | HTTP，同现有 | p95 ≤ 2,000 ms | 有 | 偶数样本 `aiFilled: true` |
| `trade-invoice-list.ts` 全部场景 | 同现有（10 + 60） | p95 ≤ 1,000 ms | 有 | 种子一半带标记 |
| `trade-order-list.ts` 全部场景 | 同现有（10 + 60） | p95 ≤ 1,000 ms | 有 | 种子一半带标记 |

只做功能验证、不设 bench 门槛的三项：订单保存、报价保存、报价分页。理由：现在没有这三项的基准；标记写入只是同一事务里多一次主键插入，读取只是每行一次主键查找，开销与单据大小无关。替代证据：一条存储测试对每个读取改动跑 `EXPLAIN QUERY PLAN`，断言 `ai_document_origins` 只以 `SEARCH … USING PRIMARY KEY` 出现，没有 `SCAN`。

PR 正文贴表中每一项 base 与 head 的原始 p95。

**打包**：首屏 ±0；凭证、发票、订单、报价四个路由各 ≤ +200 B（徽标、文案与随请求发送的字段）；`ai-fill` 所在的共用块 ≤ +120 B；其余 ±0。按 D815 取证，PR 贴 bundle-measure run 编号。

**R3**：四类单据的详情徽标与列表 ✦，按 D838 矩阵（zh-red 1440、en-green 1440、zh-red 390）拍有徽标与无徽标两种状态。迁移合并后按 D685 跑 R3。

### AI-11 意图扩展：盘点（S38）

**来由**：AI-07 对盘点类提示返回 `unsupported`（“盘点需走提交与审批流程，AI 暂不起草”），记入待办。盘点已完整交付（INV-14..INV-19），AI 可以只起草盘点表、仍由用户提交与审批。见 [S38](S38.md) 第 3 项（D876）。

**设计**，见 D881：
- **新候选 `count`**：AI-02 的意图端点加一类候选，载荷与 AI-02 完全相同（§2.1 AI-02 行不变：上下文的商品已带 `type`）。模型只给 `lines: [{ product, countedQuantity }]`（1–20 行，即上下文商品上限）与说明；不给盘点日、不给盈余成本、不给盘点 ID。
- **服务端补齐与检查**：盘点日 = 意图日期（`context.period.date`），备注为空。候选经新的只读方法 `InventoryCountService.previewDraft({ company, countDate, lines })` 检查：从 `submitCount` 抽出共用的检查函数（行数与重复、商品存在且为库存商品且在盘点日有效、数量格式与范围、当日账面数），`submit` 与 `previewDraft` 都调用它，所以两者的原因码与路径完全相同；`previewDraft` 不取编号、不写库。错误经现有 `previewIssue` 映射为问题列表，原因码原样（含 `INVENTORY_COUNT_PRODUCT_INVALID` 的 `productState`）。
- **候选响应**：`{ status: "candidate", kind: "count", target: { page: "inventoryCounts" }, draft: { countDate, lines }, preview, explanation }`。`preview` 每行给 `product`、`bookQuantityMicros`、`countedQuantityMicros`、`differenceMicros`，另给盘亏、盘盈行数；盘盈行标 `needsSurplusCost: true`（盈余成本按 §16.5 由用户填写，AI 不给）。不带盘点 ID：填入时由盘点页按现有 `newDraft` 生成新的 UUID。`invalid` 的 `kind` 枚举加 `count`。
- **`unsupported` 调整**：`aiIntentRedirects` 删去 `stocktake` 一项，付款与收款一项不变。提交、审批、取消、驳回类提示（“提交盘点”“审批盘点单”等）返回 `unsupported`，原因“盘点的提交与审批请在库存页的盘点中操作，AI 不代办”（中英），新增 `aiIntentRedirects.countWorkflow`。
- **交接**：`web/src/ai-handoff.ts` 加页面 `inventoryCounts`：`{ company, page: "inventoryCounts", countDate, lines }`。候选卡片按钮“填入盘点（不提交）”，转到 `#/inventory?company=…&view=counts`，盘点页取走交接，用 `newDraft(countDate, lines)` 打开录入，并按页面已有的读取补上商品名称与账面数。
  - 当前公司已有保存在 sessionStorage 的盘点草稿时，先弹确认“用 AI 候选替换当前盘点草稿？”；取消则保留原草稿，交接丢弃。
  - 填入后显示现有的“由 AI 填写”提示（`ai-fill.tsx`），离开守卫与 AI-02 AC11 相同；不自动提交。
  - 盘点不在 AI-10 来源标记范围内（D870 只覆盖凭证、发票、订单、报价），本任务不加迁移，不加标记。
- **候选卡片**：表格列出商品、账面数、实盘数、差异（盘亏、盘盈用现有语义色并带文字“盘亏”“盘盈”，不只靠颜色）；有盘盈行时卡片提示“盘盈行需在盘点页填写盈余成本”。
- **演示脚本**（`demoIntentScripts` 只追加，放在通用脚本之前）：`盘点|stocktake|\bcount\b` 且不含提交、审批类词 → `count` 候选：上下文中第一个库存商品，`countedQuantity` 取语句中第一个数字（无数字时为 0）；`提交盘点|审批盘点|approve.*count|submit.*count` → `unsupported`（`countWorkflow`）。`aiIntentDemoExamples` 中英各加一条“盘点：实盘 8 件” / “Stocktake: 8 units counted”。

**冲突域**：
- core：`domain/ai-intent.ts`（输出加 `count`）、`application/ai-intent.ts`（`AiIntentReads` 加 `countPreview`，只追加盘点分支）、`application/ai-intent-candidates.ts`（只追加）、`contracts/ai-intent.ts`（结果联合与 `aiIntentRedirects`、示例）、`application/inventory-count-submit.ts`（抽出共用检查）、`application/inventory-counts.ts`（加 `previewDraft`）；
- infra：`infra/src/ai-composition.ts` 的 `executorAiReads`（`intent.countPreview: services.inventoryCounts.previewDraft`）、`infra/src/workers/executor.ts`（`inventoryCounts` 只追加 `previewDraft` 绑定）、`infra/test/support/ai-http.ts`（接上同一预览）、`infra/src/demo-ai-scripts.ts`（只追加）；
- web：`web/src/ai-command/*`（候选卡片与按钮）、`web/src/ai-handoff.ts`、`web/src/inventory/counts/counts-view.tsx`、`count-entry.tsx`、`count-draft.ts`（只加接收交接）、`ui/ai-labels.ts` 或盘点标签（只追加）；
- 不碰：盘点提交、审批、取消的写路径与契约，迁移，解读注册。与 FAMA-09、AI-12 只可能共用 `demo-ai-scripts.ts` 与权重表（只追加，后合并者 rebase）。

**手算夹具**（测试自建公司，CNY，2 位小数；不读真实旧账）：库存商品 P（AP 可用）、Q；1 月 5 日 P 入库 10 件、Q 入库 4 件（经现有采购发票与入库路径）；服务商品 S（非库存）。意图日期 1 月 31 日。

**验收标准**
1. **载荷不变**（`aiHttpFixture`）：盘点意图交给假适配器的上下文与 §2.1 AI-02 行逐键相等。
2. **候选与手算常数**（`aiHttpFixture`，演示适配器）：
   - “盘点：P 实盘 8 件” → `count` 候选：盘点日 1 月 31 日，1 行 P，账面 10、实盘 8、差异 −2（micros 为 10,000,000、8,000,000、−2,000,000），盘亏 1 行、盘盈 0 行；
   - 假适配器给 P = 8、Q = 6 → 2 行，Q 差异 +2，`needsSurplusCost: true`，盘亏、盘盈各 1 行；
   - 以上常数是独立断言，不由预览结果推出；另用候选直接 `POST /api/v1/inventory/counts` 提交，请求体须满足严格的提交契约 `inventoryCountSubmitSchema`：`{ company, countId: 新 UUID, countDate: draft.countDate, note: "", lines: draft.lines }`（候选不带公司、编号与备注，测试补齐这三项，不加别的键），保存的每行账面数、实盘数与候选预览逐字段相等（正对照，提交后有写入）。
3. **检查与提交一致**：S（非库存）、停用商品、未知商品、同一商品两行、数量格式错误五种输入，候选返回 `invalid`，每个问题的路径与原因码与把同样的行直接提交得到的错误相同（逐例对比）。模型给 21 行属于输出解析错误（提交上限为 2,000 行，不作对比），按 AI-02 现有的模型输出无效路径返回，不调用预览。
4. **工作流不代办**：“提交盘点”“审批盘点单”中英各一条返回 `unsupported` 与 `countWorkflow` 原因；不调用任何预览；付款、收款提示的 `unsupported` 不变（AI-07 验收 4 的付款与收款部分仍通过；其盘点部分改由本条与验收 2 覆盖，在 PR 中注明）。
5. **交接**（GUI 慢测，生产服务器，`AI_PROVIDER=demo`）：命令栏 → “填入盘点（不提交）” → 库存页盘点录入已有 P 一行、实盘 8、账面 10，“由 AI 填写”提示可见，盘点日 1 月 31 日；已有草稿时出现替换确认，取消后原草稿不变；离开时守卫提示。零写入：从提交语句到填入完成，全表哈希 + 单独连接读取的 `data_version` 不变（生产 Worker 夹具不能用 `total_changes()`）；随后由测试点“提交”作正对照（两者都变化）。
6. **零写入**（`aiHttpFixture`）：候选、`invalid`、`unsupported` 各一次，全表哈希 + 受跟踪连接的 `total_changes()` 不变。
7. **键盘、双语、主题**：候选卡片表格与按钮 Tab 可达、Enter 触发；中英文案齐全；盘亏、盘盈在红绿主题下用现有语义色且带文字。
8. **性能**：沿用 AI-02 的意图 Bench（10,000 个往来单位、10,000 个商品），另加 20 个库存商品各有 50 条出入库记录的盘点意图场景（生产 Worker 接线、假适配器，含 `previewDraft`）：p95 ≤ 1,000 ms；`inventory-counts` 现有提交基准 head ≤ 同次 base × 1.1 + 50 ms（抽出共用检查不得使提交变慢）。
9. **生产接线**：`executorAiReads` 一条测试证明 `intent.countPreview` 绑定到 Worker 的 `inventoryCounts.previewDraft`；验收 5 在生产服务器上走通。

**测试**：core 单元测试（意图解析 `count`、共用检查函数）；`aiHttpFixture` HTTP 测试（验收 1–4、6，加在现有意图测试旁）；GUI 慢测一个用例（验收 5，≤ 60 s，权重只叠加新键，D821）；Bench 场景（验收 8）。

**打包**：命令栏 chunk ≤ +600 B（新卡片表格）；库存路由 ≤ +400 B；首屏 ±0（D454）；其余 ±0。**迁移**：不加。**R3**：需要（界面）：中、英各一张盘点候选卡（含盘盈提示）、一张已填入的盘点录入（“由 AI 填写”）、一张 `countWorkflow` 的 `unsupported`；红绿主题各一张候选卡。

### AI-12 解读扩展：税结算与外币重估（S38）

**来由**：§1 把汇率与税排除在 AI 入口之外，理由是“以确定性规则为准”。这条仍成立：税额与重估差额只由确定性规则算出。但用户看到结算单与重估运行时，同样需要“这个数怎么来的、和上期比怎样”，这正是 AI-04 解读的用途。D876 ② 放宽 §1、§6：只加只读解读，不起草、不改规则、不改设置。见 [S38](S38.md) 第 4 项。

**设计**，见 D893、D894：在 AI-04 的登记表加两个范围，都只读，不加端点、不加模式。

- **`taxStatement`**：`{ kind: "taxStatement" }`，请求的 `month` 即税期（`taxPeriod`）。
  - 新文件 `core/src/application/ai-interpret-scopes/tax-statement.ts`。从 `planStatement`（`tax-settlement-actions.ts`）抽出纯读取部分供两者共用：未结税明细（`repo.taxUnsettledDetails`）、按科目分组与检查（`checkedPlan`）、更早未结税期、旧账税明细、以及抵减与结算后应缴的计算（`statementOutcome`/`taxLedgerState`）。抽出后 `planStatement` 调用它再规划凭证，行为与结果不变；解读只调用读取部分，不规划凭证、不算指纹。
  - 会计日期取税期末日（与页面预览默认值相同）。税设置缺失等错误原样透传（与预览端点同一错误码）。
  - 上下文见 §2.1 行；`groups` 超过 50 个科目返回 `invalid`（“范围过大”），不截断；更早未结税期只发升序前 12 个加总数。
  - 页面：`web/src/tax/statement-section.tsx` 合计区旁一个 ✦ 按钮，目标为所选税期；未选税期时禁用，说明“选择税期后可解读” / “Pick a tax period to interpret”。
- **`fxRevaluation`**：`{ kind: "fxRevaluation", runId }`，只解读**已记录的运行**（含冲销运行）；预览不解读（预览按页取、范围大，留待以后）。
  - 新文件 `core/src/application/ai-interpret-scopes/fx-revaluation.ts`。请求的 `month` 必须等于该运行重估日所在月份，否则 `INVALID_INPUT`；`runId` 不存在或不属于该公司返回 404（与 `/:run/lines` 相同的错误）。
  - 新增两个 repo 只读方法（SQL 放 `infra/src/storage/fx-revaluation*.ts`）：
    1. 单个运行的合计：与 FX-13b 列表同一 CTE（D877）取 `objectCount`、`gainMinor`、`lossMinor`，冲销运行为原运行的相反数；
    2. 按币种汇总该运行的行：`GROUP BY currency`，给行数、所用汇率（`rateE8`、`factor`、`validFrom`、`version`）、收益合计与损失合计。差额按借方为正存放（`revaluationDelta`：目标 − 现账面，正数借记控制科目），收益 = 正差额之和、损失 = 负差额之和的绝对值，与 `domain/fx-revaluation.ts` 打包凭证时的 `gainMinor`/`lossMinor` 同一规则，所以各币种之和等于运行合计；模型与模板只读带名字的收益、损失，不自己判断正负号。
  - **冲销运行**：冲销不存对象行（`planCancel` 的 `lines: []`），所以上面两个读取对冲销运行都取被冲销的原运行（`cancels` 指向的运行，与 D877 的 `coalesce(cancels, run_id)` 一致）：
    - 币种行沿用原运行的币种与汇率；
    - 收益、损失各取原值的相反数，不互换；
    - `objectCount` 与各币种行数不取反，等于原运行。
  - 另读同一范围（条目 / 现金 / 总账）上一次未冲销的原运行：`{ revaluationDate, gain, loss }`，没有时为 `null`。
  - 币种超过 20 个返回 `invalid`（“范围过大”）。
  - 页面：`web/src/fx-revaluation/` 历史区展开某次运行时（`run-row.tsx` 或 `run-lines.tsx`）一个 ✦ 按钮，目标为该运行。
- **系统指令**：`baseInstructions` 追加两个范围的说明，并明确“税额与重估差额由确定性规则算出，解读只说明构成与变化，不建议改税率、汇率或设置，不给出申报或会计处理以外的结论”。
- **演示**：新文件 `infra/src/demo-ai-tax-fx.ts`，接入 `demoInterpretAnswer` 的链（只追加一环）。`taxStatement` 引用销项、进项、本期应缴、上期留抵抵减、结算后应缴与上一张结算单；`fxRevaluation` 引用对象数、收益、损失、每个币种的汇率与收益、损失，冲销运行说明“冲销某日的运行”。中英两份，带演示声明。
- 生产环境复用通用 `aiContext.interpret` Worker 绑定，**不改** `workers/entry.ts`、`ai-composition.ts`；新 repo 方法经现有存储组合接入。

**冲突域**：
- core：新文件 `ai-interpret-scopes/tax-statement.ts`、`fx-revaluation.ts`；`application/tax-settlement-actions.ts`（只抽出读取，不改行为）；FX 重估 repo 接口（只追加两个读方法）；共用注册文件（§AI-06..09 共同规则，只追加）与 OpenAPI `contracts/openapi/ai-assistant.ts`（只追加）；
- infra：`infra/src/storage/fx-revaluation*.ts`（只追加读取）、`infra/src/demo-ai-tax-fx.ts`（新）、`demo-ai-scripts.ts`（只追加一环）、`test/support/ai-http.ts`（与 AI-11 共享的夹具，AI-11 [#639](https://github.com/lingshf/ai-native-erp/pull/639) 已在其中绑定盘点预览：本任务只追加接线，不改既有绑定，后合并者 rebase）、`bench/` 两个场景（见验收 8）、`scripts/test-shard-weights.json`（D821）；
- web：`web/src/tax/statement-section.tsx`、`web/src/fx-revaluation/run-row.tsx` 或 `run-lines.tsx`、`ai-interpret/interpret-labels.ts`（只追加）；
- 不碰：税与重估的写路径、契约中的预览与确认、迁移、AI 模式枚举、`App.tsx`。与 FAMA-10、AI-11 只共用 `demo-ai-scripts.ts` 与权重表，与 AI-11 另共用 `test/support/ai-http.ts`（都只追加，后合并者 rebase）；与 FX-14 不相交。

**手算夹具**（测试自建公司，会计币种 CNY，2 位小数，增值税 13%；不读真实旧账）：
- 税：2025-12 只有一张 AP 发票，不含税 5,000.00、进项 650.00；结算 2025-12 得留抵 650.00。2026-01 有 AR 发票不含税 10,000.00（销项 1,300.00）与 AP 发票不含税 4,000.00（进项 520.00）：本期应缴 780.00，抵减 650.00，结算后应缴 130.00；上一张结算单为 2025-12（金额 −650.00，即留抵）。
- 重估：会计币种 CNY；USD AR 发票 1,000.00 USD（入账汇率 7.10）与 USD AP 发票 400.00 USD（入账汇率 7.10），重估日 2026-01-31 汇率 7.20，范围“条目”：AR 差额 +100.00（借记应收）→ 收益 100.00；AP 负债增加，差额 −40.00（贷记应付）→ 损失 40.00；运行合计对象数 2、收益 100.00、损失 40.00。随后冲销这次运行：冲销运行收益 −100.00、损失 −40.00（与 FX-13b 列表相同）。

**验收标准**
1. **载荷**（`aiHttpFixture`）：两个范围各一条，交给假适配器的上下文与 §2.1 对应行逐键、含嵌套比较；`taxStatement` 51 个科目组返回 `invalid`（“范围过大”）；更早未结税期 14 个时只发前 12 个、总数为 14；`fxRevaluation` 21 个币种返回 `invalid`。载荷中没有指纹、凭证行、维度、事件 ID、对象 ID、往来单位（逐键比较已覆盖，另断言序列化文本不含夹具里的往来单位代码）。
2. **手算常数**（`aiHttpFixture`，上面的夹具，常数写在测试里，不由被测代码算出）：`taxStatement`（2026-01）`outputTax` = 1,300.00、`inputTax` = 520.00、`amount` = 780.00、`creditOffset` = 650.00、`payableAfter` = 130.00、`previousStatement` = `{ taxPeriod: "2025-12", amount: "-650.00" }`；`fxRevaluation`（原运行）`objectCount` = 2、`gain` = 100.00、`loss` = 40.00，USD 一行：行数 2、汇率 7.20、收益 100.00、损失 40.00（AP 的正负号写错时这里会变成收益 140.00、损失 0.00，测试据此防回归）；冲销运行 `objectCount` = 2、`gain` = −100.00、`loss` = −40.00、`reversal` 为真且指向原运行的重估日，USD 一行：行数 2、汇率 7.20、收益 −100.00、损失 −40.00（收益与损失没有互换）。
3. **与确定性端点一致**（`aiHttpFixture`）：`taxStatement` 的金额与符号逐项等于同一公司、同一税期、会计日期 = 税期末日的 `POST /api/v1/tax-settlements/preview`（预览不写库）；`fxRevaluation` 的 `objectCount`、`gain`、`loss` 逐项等于 `GET /api/v1/companies/:company/fx-revaluations` 列表中该运行的值，币种行的行数之和等于 `/:run/lines` 的总行数；冲销运行自己的 `/:run/lines` 为空，它的币种行数之和与**原运行**的 `/:run/lines` 总行数比较，`gain`、`loss` 等于列表中冲销运行的值（原运行的相反数）。
4. **月份与错误**：`fxRevaluation` 的 `month` 与重估日月份不符 → `INVALID_INPUT`；`runId` 不存在 → 404；税设置缺失时 `taxStatement` 的错误码与预览端点相同；未知 `kind` 400；忙时 409 `busy`。
5. **演示**：`AI_PROVIDER=demo` 下 `taxStatement` 回答含“780.00”“650.00”“130.00”；`fxRevaluation` 回答含“100.00”“40.00”“7.20”，冲销运行回答说明是冲销；中英各一次；教学模式关闭时没有“会计原理”一节。
6. **零写入**：`aiHttpFixture` 两个范围各一次，全表哈希 + 受跟踪连接的 `total_changes()` 不变。GUI 慢测（生产服务器，`AI_PROVIDER=demo`）在税页与重估页各打开一次解读：全表哈希 + 单独连接读取的 `data_version` 不变；随后在同一测试里确认一张税结算单作正对照（两者都变化）。
7. **界面、键盘、双语、主题**：税页未选税期时按钮禁用并有说明；切换税期或展开另一运行后，已打开的面板清空旧回答；两个按钮 Tab 可达、Enter 打开、Esc 关闭后焦点回按钮；中英文案齐全（缺键测试）；红绿主题只用主题变量。
8. **性能**：Worker 边界，D797 账套，4 预热 + 24 样本，假适配器，不调模型：
   - `taxStatement`：在 `bench/tax.ts` 的 10,000 条明细税期（与 `T3a-statement-preview-10000` 同一夹具）上，上下文构造 p95 ≤ 1,000 ms；同次记录 `T3a` 预览的 p95 作对照，不设门槛。现有 `T1`..`T6` 门槛不变（抽出读取不得改变它们）。
   - `fxRevaluation`：在 F4 的 100,000 条 USD AR 条目重估运行（`fx-revaluation-totals-bench.ts` 同一夹具）上，上下文构造 p95 ≤ 1,000 ms；`F4-revaluation-runs-first-page-56` 等现有场景门槛不变。
   - 达不到且需要索引或迁移时停下报 PO（同 AI-06..09 共同规则）。
9. **生产接线**：验收 6 的 GUI 慢测在生产服务器上走通两个范围（证明 Worker 上的 repo 方法已接入）。

**测试**：core 单元测试（抽出的税读取与 `planStatement` 结果相同、两个上下文构造）；`aiHttpFixture` HTTP 测试（验收 1–6，新文件 `infra/test/http/ai-interpret-tax-fx.test.ts`，≤ 20 s）；GUI 慢测一个用例（验收 6，≤ 60 s，权重只叠加新键，D821）；Bench 两个场景（验收 8）。

**打包**：税路由、重估路由各 ≤ +200 B；首屏与共用解读面板 ±0（D454、D815）；其余 ±0。**迁移**：不加。**R3**：需要（界面，D838）：税页与重估页各拍候选、演示、不可用；各加教学模式关闭一张；税页未选税期的禁用按钮一张。

### AI-13 意图扩展：付款与收款（S39）

**来由**：AI-07 对付款、收款提示返回 `unsupported`（`aiIntentRedirects.settlement`，指向核销页的 ✦ AI 建议核销）；用户仍要先进核销页、选往来单位与金额才能用 AI。AI-08（核销建议）与 AI-11（同一意图端点的候选扩展）都已合并，可以让命令栏一句话起草核销单，仍由用户在核销页预览与保存。见 [S39](S39.md) 第 4 项（D901）。

**设计**，见 D906：
- **新候选 `settlement`**：载荷与 AI-02 **完全相同**（§2.1 AI-13 行），模型看不到未结项与余额。模型只给 `side`（付款 → AP、收款 → AR）、`party`（上下文中的往来单位代码）、`currency`（可空 = 公司会计币种）、`amount`（正数，十进制字符串）与可选的单号 `refs`（`externalNo`，≤ 10 个，按模型给出的顺序；11 个按 AI-02 现有的“模型输出无效”路径返回，不读库）；不给日期、汇率、`itemId`、折扣。
- **服务端确定性分配**（规则唯一，无模式开关）：
  - 读未结项：复用 `tradeDocs.openItems(company, { side, party, currency, status: "open", limit: 51 })`（`application/trade-documents.ts:1202`，内部即 AI-08 `readSettlementMatchContext` 所用的 `openItemPage`，同一排序：到期日升序，再按 `itemId`），一次读取，与该往来单位的未结项总数无关。
  - **读库前校验**（任一失败即返回，不读未结项、不调用预览）：
    - `refs` 去重规则：**重复即拒绝**，不静默去重——同一单号出现两次 → `invalid`（路径为第二次出现的 `refs[j]`，“单号重复”）；
    - `amount` 必须 > 0（0 或负数 → `invalid`，路径 `amount`）；小数位不超过币种小数位（币种取 `currency` 或公司会计币种的现有币种定义；超出 → `invalid`，路径 `amount`，“金额精度超过币种小数位”），用 `parseMinor` 解析，不做舍入。
  - **给了 `refs`**：核销行按 `refs` 的给出顺序（不是到期日顺序）。每个单号须恰好对应读到的前 50 项中的一个未结项：读取不足 51 项（已读全）而找不到 → `invalid`（`refs[i]`，“不是该往来单位的未结单据”）；读到第 51 项（未读全）而前 50 项中找不到 → `invalid`（`refs[i]`，“该单据不在前 50 个未结项中，请在核销页用 ✦ AI 建议核销”）；同一单号对应多个未结项 → `invalid`（`refs[i]`，“单号对应多个未结项”）。**所选单据合计不足**：金额 > 所选单据未结合计 → `invalid`（`amount`，“金额超过所选单据的未结合计 X”），**不用未选单据凑金额**。
  - **未给 `refs`**：按读取顺序（到期日升序，再按 `itemId`）。
  - 依次全额核销，最后一项可部分核销，`takeDiscount: false`。
  - **超限拒绝，不截断**（D900）：只在**分配需要第 51 项**时拒绝——前 50 项合计 < 金额且读取有第 51 项 → `invalid`（路径 `amount`，“范围过大，请在核销页用 ✦ AI 建议核销”）；有 51 个以上未结项但前 50 项已够金额时正常给候选。金额 > 全部未结合计（读取不足 51 项）→ `invalid`（路径 `amount`，“金额超过该往来单位的未结合计”）；没有未结项 → `invalid`（路径 `party`）。
  - 以上读库后的拒绝都**不调用预览**。
  - 日期：`accountingDate`、`documentDate`、`taxDate` 都取意图日期（与 AI-03 发票候选相同）；汇率不由 AI 给：外币候选按现有预览取当日汇率，缺汇率时预览的原因码原样进入问题列表。
  - 用服务端 `tools.id()` 生成的预览用 `paymentId` 调用现有只读 `previewSettlement`（与 AI-08 同一绑定），错误经 `previewIssue` 原样映射；候选响应带 `previewOnly: ["paymentId"]`，交接时不带。
- **候选响应**：`{ status: "candidate", kind: "settlement", target: { page: "tradeSettlements" }, command（不含 paymentId）, preview, explanation }`；候选卡片表格列出单号、到期日、未结额、本次核销额（部分核销标“部分”文字），合计与金额一行。
- **`unsupported` 调整**：`aiIntentRedirects` 删去 `settlement` 一项（D889 先例），新增 `settlementWorkflow`：冲销、取消、过账、保存类提示（“冲销这笔收款”“保存核销”等）返回 `unsupported`，原因“核销的保存与冲销请在核销页操作，AI 不代办”（中英）。
- **交接**：`web/src/ai-handoff.ts` 加页面 `tradeSettlements`：`{ company, page: "tradeSettlements", command: Omit<TradeSettlementCommandDto, "paymentId"> }`。候选卡片按钮“填入核销（不保存）”，转到核销页。核销页只在有待取的交接时懒加载新块 `trade-settlements/settlement-ai-fill.tsx`：生成新的 `paymentId`（UUID），按现有 `use-settlement-draft` 打开录入，显示“由 AI 填写”提示；当前草稿已有核销行时先确认“用 AI 候选替换当前核销草稿？”，取消则保留原草稿、丢弃交接。不自动预览、不自动保存；离开守卫同 AI-02 AC11。
- **不改** `contracts/trade-documents.ts`（共享块 `_trade-documents.js` 被 14 个模块加载，D899）；交接类型在 `ai-handoff.ts` 中由现有 DTO 类型派生（只用类型，不增运行时代码）。不加 AI-10 来源标记（核销不在 D870 范围），不加迁移。
- **演示脚本**（`demoIntentScripts` 只追加，放在 AI-07 的付款、收款 `unsupported` 规则所在位置并替换它）：`冲销|撤销|保存核销|reverse|cancel` 且含付款、收款词 → `unsupported`（`settlementWorkflow`）；`收款|receipt|receive` → AR、上下文第一个 AR 往来单位、语句中第一个数字为金额、语句中 `INV-\S+` 形式的词为 `refs`；`付款|pay(ment)?` → AP 同理。`aiIntentDemoExamples` 中英各加一条“收到客户 C 货款 2,000” / “Received 2,000 from customer C”。

**工具输入边界**（D900）：意图请求不变（`prompt` 1–4,000 字）。模型输出：`refs` 0–10 个、不得重复；`amount` > 0、小数位 ≤ 币种小数位、≤ 所选（或全部已读）未结合计。服务端读取上限 50 项 + 1 项探测，只在需要第 51 项时**拒绝**，不截断。每条上下限的 N / N+1 见验收 3。发送：与 AI-02 相同；不发送：未结项、余额、单据金额。

**冲突域**：
- core：`domain/ai-intent.ts`（输出加 `settlement`）、`application/ai-intent.ts`（`AiIntentReads` 加 `settlementItems`、`settlementPreview`，只追加分支）、`application/ai-intent-candidates.ts`（只追加）、新 `application/ai-intent-settlement.ts`（分配函数）、`contracts/ai-intent.ts`（结果联合、`aiIntentRedirects`、示例）；
- infra：`ai-composition.ts` 的 `executorAiReads`（`intent.settlementItems`、`intent.settlementPreview`，复用 Worker 已有的 `tradeDocs.openItems`、`tradeDocs.previewSettlement` 绑定（`workers/executor.ts`），**不改** `entry.ts`/`executor.ts`）、`infra/test/support/ai-http.ts`（接上同一读取）、`demo-ai-scripts.ts`（只追加 / 替换 AI-07 的付款收款一条）；
- web：`web/src/ai-command/*`（候选卡片）、`web/src/ai-handoff.ts`、`web/src/TradeSettlements.tsx`（只加交接检查与懒加载）、新 `trade-settlements/settlement-ai-fill.tsx`、`ui/ai-labels.ts`（只追加）；
- 不碰：核销保存、冲销的写路径与契约，`contracts/trade-documents.ts`，AI-08 的 `match` 模式，解读注册，迁移。与 FAMA-11..13 只共用 `demo-ai-scripts.ts` 与权重表（只追加，后合并者 rebase）。

**手算夹具**（测试自建公司，CNY，2 位小数；不读真实旧账）：客户 C（AR）；发票 INV-1 含税 1,130.00 到期 1 月 10 日、INV-2 2,260.00 到期 1 月 20 日、INV-3 565.00 到期 2 月 5 日；意图日期 1 月 31 日。

**验收标准**
1. **载荷不变**（`aiHttpFixture`）：付款、收款意图交给假适配器的上下文与 §2.1 AI-02 行逐键相等，不含任何未结项字段。
2. **分配与手算常数**（演示适配器）：
   - “收到客户 C 货款 2,000” → INV-1 1,130.00（全额）、INV-2 870.00（部分），合计 2,000.00，日期都为 1 月 31 日，`takeDiscount: false`；
   - 假适配器给 `refs: ["INV-3", "INV-1"]`、金额 1,000 → INV-3 565.00、INV-1 435.00（部分），按 `refs` 顺序而非到期日；
   - 常数是独立断言，不由预览推出。
   - **正对照：业务字段逐字段等同**（D908）：把候选 `command` 补上一个新 UUID v4 `paymentId`（与候选内部预览所用的不同，模拟交接后核销页的行为）后直接 `POST /api/v1/trade/settlements/preview`。新预览与候选预览比较以下业务字段，逐字段相等：
     - 金额：`gross`、`cash`、`discount`；
     - 所核销单据及其分配：`allocations[]` 逐行的 `itemId`、`revision`、`gross`、`net`、`tax`、`discount`、`cash`、`discountAvailable`、`discountDate`、`settledGross`、`remainingGross`、`remainingNet`、`remainingTax` 与 `segments`；
     - 凭证计划：`journal` 的 `company`、`currency`、`scale`、`date`、`documentDate`、`taxDate`、`memo`（含对方往来单位）、`operation`、`originalId`，以及 `journals[]` 逐张的 `kind`、`role`、`debit`、`credit` 和 `lines[]` 逐行的科目、借方、贷方、维度（含对方）、外币字段等全部行字段；
     - 外币：有 `fx` 时整体相等（本例 CNY，两边都没有 `fx`）。
   - **排除在比较之外**：由 `paymentId` 派生的 `fingerprint`、`journal.draftId`（凭证 ID）、`journal.sourceRef`。另用一条断言验证它们绑定新的 `paymentId`：`journal.draftId` 等于新 `paymentId`，`journal.sourceRef` 等于 `TRADE-PAY:<新 paymentId>`，`fingerprint` 与候选预览不同（随 `paymentId` 变化）。比较用“删去这三项后的整体对象深相等”实现，不逐个挑选字段，以免漏比新增的业务字段。
   - 交接继续由核销页生成新 UUID，不复用预览用的 `paymentId`；不改核销核心（`previewSettlement`、`settlementDraft`、指纹算法）。
3. **边界**（每条一对 N / N+1，`aiHttpFixture` 记录读取与预览调用次数；“不读库”= 未结项读取 0 次，“不预览”= 预览 0 次）：
   - `refs` 个数：10 个（各不相同，都在前 50 项）→ 候选 10 行，按 `refs` 顺序；11 个 → 模型输出无效路径，不读库、不预览。
   - `refs` 重复：`["INV-1", "INV-2"]` → 候选；`["INV-1", "INV-1"]` → `invalid`（`refs[1]`，单号重复），不读库、不预览。
   - 所选单据合计：`refs: ["INV-3"]`，金额 565.00 → 候选只有 INV-3 565.00；565.01 → `invalid`（`amount`，超过所选单据未结合计 565.00），不用 INV-1、INV-2 凑，不预览。
   - 金额下限：0.01 → 候选（INV-1 部分 0.01）；0 与 −1 → `invalid`（`amount`），不读库、不预览。
   - 币种精度：CNY 2 位，`1.00` → 候选；`1.001` → `invalid`（`amount`，精度超限），不读库、不预览；另以 0 位小数币种（夹具加一个 JPY 往来单位）`1` / `1.5` 各一条。
   - 金额上限：3,955.00 → 三张全额；3,955.01 → `invalid`（`amount`，超过未结合计 3,955.00），不预览。
   - 读取上限：50 张发票、金额等于全部合计 → 候选 50 行；51 张、金额需要第 51 张 → `invalid`（范围过大），不返回部分候选、不预览；51 张、前 50 张已够金额 → 正常候选（不误伤）。
   - `refs` 指向第 51 张 → `invalid`（`refs[0]`，不在前 50 项）；指向已核销完的单号（读取不足 51 项）→ `invalid`（`refs[0]`，不是未结单据）。
4. **预览错误原样**：往来单位不可用于该侧、外币缺当日汇率两例，问题列表原因码与直接预览相同。
5. **不代办**：“冲销这笔收款”“保存核销”中英各一条返回 `unsupported`（`settlementWorkflow`），不调用读取与预览；AI-07 验收 4 的付款、收款部分改由本条与验收 2 覆盖（D889 先例，在 PR 中注明并更新原测试断言）。
6. **交接**（GUI 慢测，生产服务器，`AI_PROVIDER=demo`）：命令栏 → “填入核销（不保存）” → 核销页录入已有 C、AR、两行与金额，“由 AI 填写”可见，`paymentId` 为新值；已有带行草稿时出现替换确认，取消后原草稿不变；正常进入核销页（无交接）时网络记录中**没有** `settlement-ai-fill` 块。零写入：从提交语句到填入完成，全表哈希 + 单独连接的 `data_version` 不变；随后由测试点“过账”作正对照。
7. **零写入**（`aiHttpFixture`）：候选、`invalid`、`unsupported` 各一次，全表哈希 + `total_changes()` 不变。
8. **键盘、双语、主题**：候选卡片表格与按钮 Tab 可达、Enter 触发；“部分”用文字标出；中英、红绿。
9. **性能**：AI-02 意图 Bench 加一个场景：一个往来单位 10,000 个未结项（生产 Worker 接线、假适配器，含读取与预览），p95 ≤ 1,000 ms；`previewSettlement` 现有基准 head ≤ 同次 base × 1.1 + 50 ms。
10. **生产接线**：`executorAiReads` 一条测试证明两个新读取绑定到 Worker；验收 6 在生产服务器上走通。

**测试**：core 单元测试（分配函数：全额、部分、`refs` 顺序、重复、所选合计不足、精度、边界 50/51 与“51 项但前 50 项已够”、超额）；`aiHttpFixture` HTTP 测试（验收 1–5、7）；GUI 慢测一个用例（≤ 60 s，权重只叠加新键，D821）；Bench 场景（验收 9）。

**预期 bundle 增长**（base `99e0fdd`，本地 masked gzip-9；Linux 为准）：

| 项 | 预算 |
| --- | --- |
| 首屏 | ±0 |
| 受影响路由 | 命令栏块 ≤ +700 B（base 19,039 B；新卡片表格；D916 修订为 ≤ +900 B）；`src/TradeSettlements.tsx` ≤ +500 B（base 26,441 B；首次静态引入 `_ai-handoff.js` 188 B 与交接检查） |
| 共用解读面板与 `InterpretButton` | 不适用（不用解读） |
| 共享契约块 | 不改 `contracts/trade-documents.ts`，`_trade-documents.js` ±0；`_ai-handoff.js` 被 5 个模块加载（`_ai-fill`、命令栏、盘点、Segments、Variance），只加类型时应为 0，若变化每个 ≤ +80 B，超出停下报 TL |
| 自动加载的闭包 | 新懒块 `settlement-ai-fill` ≤ 2,048 B，只在有待取交接时加载；正常进入核销页不下载（验收 6） |

**迁移**：不加。**R3**：需要（界面）：中、英各一张核销候选卡（含部分核销）、一张已填入的核销录入（“由 AI 填写”）、一张 `settlementWorkflow` 的 `unsupported`、一张“范围过大”的 `invalid`；红绿主题各一张候选卡。

### AI-14 解读扩展：已过账凭证（S44）

完整设计、上下文白名单、验收与预算见 [AI-14 任务书](AI-14-journal-entry-interpret.md)（D981）。只读；不改凭证、不起草冲销；入口为已过账凭证详情标题行的 ✦ 按钮。

### AI-15 解读扩展：库存台账存货明细（S45）

完整设计、上下文白名单、验收与预算见 [AI-15 任务书](AI-15-inventory-item-interpret.md)（D995）。只读；不改库存、不起草调整；入口为存货明细对话框标题行的 ✦ 按钮；成本层是当前状态，不按查询日回溯。

### AI-16 解读扩展：订单详情（S46）

完整设计、上下文白名单、验收与预算见 [AI-16 任务书](AI-16-trade-order-interpret.md)（D1008）。只读；不开票、不改订单；入口为订单详情顶部操作区的 ✦ 按钮（查找结果与保存后的工作区两处）；未开票数量与订单页共用同一函数。

### AI-17 解读扩展：销售报价详情（S47）

完整设计、上下文白名单、验收与预算见 [AI-17 任务书](AI-17-trade-quote-interpret.md)（D1012）。只读；不改报价、不起草订单；入口为报价详情标题行关闭按钮前的 ✦ 按钮；状态与营业日沿用既有 `quoteStatus`、`businessDay`，时钟可注入且一次请求只读一次。

### AI-18 解读扩展：发票列表（S47）

完整设计、上下文白名单、验收与预算见 [AI-18 任务书](AI-18-trade-invoice-list-interpret.md)（D1021）。只读；入口为发票列表卡片头标题后的 ✦ 按钮，请求只带已应用的筛选；AI 只收到按方向 × 币种的聚合，由一条 SQL 语句算出，逾期分段复用账龄的既有片段；单张组的金额如实发送并在面板披露。

### AI-19 解读扩展：订单列表（S48）

完整设计、上下文白名单、验收与预算见 [AI-19 任务书](AI-19-trade-order-list-interpret.md)（D1026）。只读；入口为订单列表 FastTab 内容区首行、筛选栏之上的 ✦ 按钮，请求只带已应用的筛选（含开票状态）；AI 只收到按方向 × 币种的聚合（张数、AI 起草张数、行数、净额 / 税额 / 价税合计与三种开票状态的张数和价税合计），由与列表同源条件的一条 SQL 语句算出；不读营业日；单张组的金额如实发送并在面板披露。

### AI-20 解读扩展：报价列表（S48）

完整设计、上下文白名单、验收与预算见 [AI-20 任务书](AI-20-trade-quote-list-interpret.md)（D1032）。只读；入口为报价列表 FastTab 内容区首行、表格之上的 ✦ 按钮，请求只有 `{ kind: "tradeQuoteList" }`；AI 只收到公司全部报价按币种的聚合（张数、AI 起草张数、行数、净额 / 税额 / 价税合计与有效、已过期、已转订单的张数和价税合计），由与列表同源的一条 SQL 语句按营业日推导状态后算出；单张组的金额如实发送并在面板披露。

### AI-21 解读扩展：发票详情（S48）

完整设计、上下文白名单、验收与预算见 [AI-21 任务书](AI-21-trade-invoice-interpret.md)（D1038）。只读；不收付款、不调整发票；入口为发票详情标题行关闭按钮前的 ✦ 按钮，详情读取成功后才出现；读端点与范围共用 `readInvoiceDetail`，逾期天数为具名纯函数 `overdueDays`，时钟一次请求只读一次。

## 6. 不在范围

- AI 直接保存、过账、确认任何业务数据；AI 调用外部工具或 MCP。
- 主数据、迁移的 AI 入口；汇率与税的起草、改设置或改规则。AI-12 只给税结算单与已记录的外币重估运行加只读解读（D876、D893），重估预览不解读。
- 多模型选择、流式输出、对话历史持久化。

## 7. 设计自查

- 简单一致：所有 AI 区域共用一个解读面板与一个候选卡片；入口只有命令栏、解读按钮、首页卡片三类。
- 功能归属清楚：意图（候选单据）、解读（文字）、洞见（确定性数字）三条线各有端点，互不混用。
- 性能先于实现：每个上下文构造与洞见查询都有 p95 预算与 Bench 规模；AI 调用本身用假适配器排除在预算之外。
- 未决问题：无。演示脚本的具体示例句由 AI-01 开发者按本书示例补全，PR 中列出。
