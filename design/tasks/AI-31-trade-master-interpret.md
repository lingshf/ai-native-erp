# AI-31 贸易主数据解读（`/trade` 行内 ✦）

- S63 第 ③ 项（[S63](S63.md#有序-backlogd1163)），设计决定 D1167（PO 提议，待评审）。
- 基线：main `9be9f4f`（解读范围 66：`git show 9be9f4f:packages/core/src/contracts/ai-interpret.ts | grep -c 'kind: z.literal('`）。与 [AUDIT-13](AUDIT-13-d990-claim-preserving-search.md)、[FAMA-51](FAMA-51-high-low.md) 无合并顺序，合并前 rebase 到最新 main。凡描述现有代码的句子都附基线上核对过的 `path:line`（规则 18）；开工与 rebase 时都重核，不符时停下报 PO。
- 只读，不加迁移，不改仓储、SQL、过账与校验；实现中发现需要，停下报 PO 与 TL（D685）。独立 QA：**需要**（新增解读范围与界面入口）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/AI-31-trade-master-interpret.md` @ `<main 上的提交>`”（规则 22）。

## 来由

TL 要求 S63 继续检查 AI 能力是否在界面上体现。PO 在 `9be9f4f` 核对导航：`/trade`（贸易主数据：伙伴、产品、过账配置、付款条件、税码）是除两个旧账数据页（`/reports/trial`、`/migration`，等用户隐私口径决定）外唯一还没有 ✦ 的导航入口（[S63 AI 可见性](S63.md#ai-能力在界面上的体现)）。学员在这里最常问的是“这个付款条件怎么算到期日和折扣”“这个税码为什么让采购成本变高”“这个伙伴为什么既是供应商又是客户”。这些规则只在开票与核销时才体现出来，页面列表只显示编码、名称与启用状态。

## 现状（main `9be9f4f`）

- **页面**：`web/src/TradeMaster.tsx`（342 行）。`TradeMaster`（`:72`）用类别下拉框 `#trade-kind`（`:135–137`）在五类之间切换；`TradePane`（`:206`）以 `key = 公司:类别`（`:167`）挂载，`useInfiniteQuery` 按游标分页（`:223`），超过 100 行时用自己的 `useVirtualizer`（`:237–243`，行高 44、overscan 5）；每行有编码、名称、启用、“编辑”（`:287` 起，行键 `row.code`）；编辑器 `key = code:revision`（`:331`）。
- **类别**（`core/src/domain/trade-master.ts:31–37`）：`tradeParty`、`tradeProduct`、`tradeProfile`、`tradeTerms`、`taxCode`。
- **契约**（`core/src/contracts/trade-master.ts`）：各类都有 `name`（≤ 160 字符）、`from`、`to`，共有 `code`、`active`、`revision`（`:66–70`）。
  - 伙伴（`:17–25`）：`role` vendor / customer / both、`apProfile`、`arProfile`、`terms`、`allowedTaxCodes` ≤ 100、`defaultDimensions` ≤ 32 键；
  - 产品（`:26–38`）：`type` expense / service / stock，收入、费用、存货、销货成本、盘亏、盘盈六个科目（可空），`allowedTaxCodes`、`defaultDimensions`；
  - 过账配置（`:39–46`）：`side` AP / AR，控制、预付 / 预收、现金、折扣四个科目；
  - 付款条件（`:47–53`）：`dueDays`、`discountDays`（0–3650）、`discountPercent`、`allowPartialDiscount`；
  - 税码（`:54–64`）：`mode` ordinary / zero / exempt，`rates` 1–100 段 `{ id, from, to, ratePercent }`，`deductiblePercent`，`inputAccount`、`outputAccount`。
- **校验**（`core/src/domain/trade-master-validation.ts`）：`role ≠ customer` ⇔ 有 `apProfile`，`role ≠ vendor` ⇔ 有 `arProfile`（`:18–19`）；`discountDays ≤ dueDays`（`:37`）；非 ordinary 税码的每段税率必须为 0（`:61–65`）；进项与销项科目同有同无，ordinary 必须有（`:67–71`）。
- **过账语义**：
  - 到期日 = 单据日 + `dueDays`，折扣截止日 = 单据日 + `discountDays`（`core/src/application/trade-documents.ts:998–999`）；
  - 核销时可享折扣的条件：发票、记账日在 [单据日, 折扣截止日] 内、折扣率 > 0，且允许部分折扣或本次一次结清全额（`core/src/application/trade-settlement-allocation.ts:98–103`）；折扣按**不含税**金额计算（`:106–108`）；
  - 不可抵扣税额只在采购方（AP）产生，并计入费用：`expense = net + nonDeductibleTax`（`core/src/domain/trade-calculation-amounts.ts:37`、`:44`）；
  - 发票行维度默认值：伙伴的 `defaultDimensions` 与产品的合并，**产品覆盖伙伴**（`core/src/application/trade-invoice-journal.ts:108`）。
- **读取**：`infra/src/storage/trade-master.ts:169–181` 的 `tradeConfig(company, kind, code)` 按主键读一行（不传 `at` 时读当前表）。
- **共用行面板**：`web/src/ai-interpret/use-row-panel.ts:35` 的 `usePinnedRowPanel(company, rows)`（含 `ui/pinned-window.ts:32` 的 `usePinnedWindow`，44 px、overscan 5、超过 100 行才虚拟），已用于科目页（`Accounts.tsx:185`）与维度页（`dimensions/dimension-pane.tsx:46`）。

## 设计（D1167）

### 1. 请求

新范围 `tradeConfig`：`{ kind: "tradeConfig", configKind, code, revision }`，外层仍带公司。`configKind` 为五类之一（`tradeKindSchema`）；`code` 用 `companyCodeSchema`。格式不符 → 400，不调 AI。`core/src/contracts/ai-interpret.ts` 在 `dimensionConfig`（`:256`）条目之后追加。

### 2. 服务端（一次只读事务）

- 新只读应用函数，与 AI-29 `dimension-config.ts` 同形：在**一次**读事务内先读公司，再用 `repo.tradeConfig(company, configKind, code)` 读该行。**不读被引用的对象**（伙伴的过账配置、付款条件、税码；产品与过账配置的科目）：引用只发编码。这比 AI-29“至多再读一个关联对象”更窄，因为伙伴一行最多引用 2 个过账配置、1 个付款条件和 100 个税码，逐个读取不再有界。
- 公司不存在 → 404；该行不存在 → 404；版次 ≠ 请求的 `revision` → 409；均不调 AI。
- **主键读次数（含公司检查）**：成功 2；公司不存在 1；该行不存在或版次不符 2；格式错误 0。

### 3. 上下文（白名单，按类别逐键断言）

| 类别 | 键 |
| --- | --- |
| 共有 | `configKind`、`code`、`name`、`active`、`from`、`to` |
| `tradeParty` | `role`、`apProfile`、`arProfile`、`terms`；`allowedTaxCodes` 前 20 个 + `omittedTaxCodes`；`defaultDimensions` 前 20 键（按键排序）+ `omittedDimensions` |
| `tradeProduct` | `type`、六个科目编码（可为 `null`）；`allowedTaxCodes`、`defaultDimensions` 同上 |
| `tradeProfile` | `side`、四个科目编码 |
| `tradeTerms` | `dueDays`、`discountDays`、`discountPercent`、`allowPartialDiscount` |
| `taxCode` | `mode`、`deductiblePercent`、`inputAccount`、`outputAccount`；`rates` 前 20 段（按 `from` 排序）+ `omittedRates` |

- **不发**：`revision`、公司名称、被引用对象的名称或状态、任何余额、单据或未结项数据。页面隐私文字与面板披露逐字一致（规则 2），披露逐项列出“这一行的编码、名称、日期区间与规则内容；引用的编码（不含其名称）”。

### 4. 演示回答与论断清单（规则 7、23、31）

回答顺序：先说这一行是什么，再说开票与核销时起什么作用，最后说日期区间与状态（S58 可读性）。数量只说个数（“允许 23 个税码，列出前 20 个”），不逐一列出全部编码，以满足 D990。

| 论断 | 成立条件 | 反例（测试输入） |
| --- | --- | --- |
| “到期日 = 单据日 + N 天” | `tradeTerms` | — |
| “按此条件，**发票**在单据日起 M 天内（含第 M 天）核销时，可选择按本次核销部分的不含税金额享 P% 折扣；贷项等其他单据不享” | `tradeTerms` 且 `discountPercent > 0`（只描述配置；是否真的可享还取决于下行的部分核销条件与核销日期，不说“任何发票都可享”） | `discountPercent = 0`：只说“没有现金折扣”，不出现“天内”“享” |
| true：“发票部分核销时，本次核销部分也可享折扣”；false：“只有**此前未核销过**的发票在**一次核销中结清全额**时才可享折扣；先部分付款、之后再结清余额的，余额核销不享折扣” | `allowPartialDiscount` 为 true / false，且折扣率 > 0 | 折扣率 0 时两句都不出现；false 时不得出现“付清即享”“结清余额也享”一类说法（见下方此前部分核销反例） |
| “这是零税率 / 免税税码，各段税率都是 0” | `mode` 为 `zero` / `exempt` | `ordinary` 不出现 |
| “采购时只有 D% 可抵扣，其余计入费用（采购成本）” | `taxCode` 且 `deductiblePercent < 100` | `= 100` 时说“全额可抵扣”；不得说“销售也有不可抵扣部分” |
| “该伙伴可作供应商 / 客户 / 两者，对应的过账配置为…” | `tradeParty`，按 `role` 只提存在的配置 | `role = vendor` 时不提 AR 配置 |
| “开票时产品的默认维度覆盖伙伴的同名默认维度” | `tradeParty` 或 `tradeProduct`，且 `defaultDimensions` 非空 | 为空时不出现 |
| “已停用” | `active = false` | 启用行不出现 |
| “目前生效 / 已失效”“引用的 X 存在 / 已启用 / 名称为…” | **不允许**（上下文不含当前日期，也不读被引用对象）；只说“日期区间 from 至 to”“引用编码 X” | 任一行 |
| “库存产品出库时按…计价” | **不允许**（不在本行数据中） | `type = stock` |

- **单一判定**：上表各取值由一个函数 `tradeConfigClaims(context)` 判定，放在新文件 `core/src/application/ai-interpret-scopes/trade-config-claims.ts`（实现时与本文原写的 `trade-config.ts` 有出入：新文件不得超过 250 行，故拆出；它仍是唯一判定点，规则 18，#931），演示回答、教学原则段与 Copilot `claims?(context)` 都调用它（页面不显示论断文案，故不需要 contracts 子路径）。PR 正文附 `git grep -n "tradeConfigClaims("` 的命令与输出（规则 30）。
- **反例测试**：每个取值的反例输入下，断言完整的教学模式回答（中英）与记录下来的 Copilot 外发指令只出现该取值的说法（规则 31）。
- **折扣条件依据与此前部分核销反例**：上两行按 `core/src/application/trade-settlement-allocation.ts:98–103` 的判定（`kind === "invoice"`、核销日在单据日与折扣截止日之间、折扣率 > 0、且 `allowPartialDiscount` 或“剩余含税额 = 原含税额且本次核销额 = 原含税额”）与 `:106–108`（按本次核销部分的不含税金额计算）。反例：付款条件 `discountPercent = 2`、`allowPartialDiscount = false`，一张 1,000.00 的发票先核销 400.00、在折扣期内再核销剩余 600.00 —— 第二次 `takeDiscount` 会被拒绝（`reference` 错误）。演示回答（中英 × 教学开关）与外发指令都必须说明“先部分付款后结清余额不享折扣”，且不得出现“结清即可享折扣”“只要一次付清余额”等说法；该反例以 `allowPartialDiscount = false` 的付款条件上下文与上述说明的断言写进演示测试，并在外发指令测试中断言同一限定句存在。

### 5. 入口、状态与键盘（规则 5、11、13、14、24）

- 每行在“编辑”旁一个 `InterpretButton`（`ariaLabel`“解读 <编码>”，英文 “Explain <code>”），`key = 公司 + 类别 + code`（不含版次）。
- `TradePane` 改用 `usePinnedRowPanel(company.code, rows)`，**删除**自己的 `useVirtualizer` 段（`:237–249`），不再保留第二份虚拟窗口（照 D1123）。表格列由 4 列变 5 列时，`colSpan={4}`（`:281` 起两处）同步。
- 状态表照 [AI-29 §5](AI-29-dimension-interpret.md#5-状态转换规则-5)：同时至多一个面板，其他行 `blocked`“先收起当前解读”；解读中该行 `aria-disabled`；编辑器保存后版次变化标“配置已更新，请重新解读”；切换类别（`TradePane` 以 `公司:类别` 为 key 重挂）即收起并中止在途请求；载入更多与刷新不影响已打开的面板。
- **异步事件表**照 AI-29 §6 a1–i 逐行一个组件测试，替换为本页事件：a1 解读在途时保存同一行；a2 收起 X 后解读 Y，X 先回；a3 解读在途时切换类别（注意：编辑器打开时 `#trade-kind` 禁用，测试须先关编辑器）；b–i 同 AI-29。
- **规则 14**：真实 Chrome 慢测，在 150 行的伙伴列表中打开第 3 行面板，滚到第 120 行再滚回，断言与 AI-29 验收 5 的四项相同（列表 `scrollHeight` 不变、`scrollTop` 与 `clientHeight` 不受面板影响、第 3 行 ✦ 回到列表视口、仍是同一抽屉且回答仍在），PR 附实测数值。
- **规则 24**：本项没有新的状态改变操作（只读）；PR 正文写明。

### 6. D990 最宽输入（规则 33）

- 在 `infra/test/demo-ai-answer-limit.test.ts`（`:85` 用例表之后）登记：五类各一个样例上下文，以及五类各一个**最宽上下文**：名称 160 字符（中文全角），全部编码取 `companyCodeSchema` / `accountCodeSchema` 最大长度；伙伴 100 个税码与 32 个维度（发出 20 + 省略数）；税码 100 段税率、`deductiblePercent` 为 6 位小数；付款条件 3650 / 3650 天与 6 位小数折扣率，`allowPartialDiscount` 两种。中英 × 教学开关都 ≤ 1200，且保留论断清单的全部区分。
- 本范围的上下文不是由输入重算，AUDIT-13 的搜索框架不适用；改为在本范围的演示测试中加**种子随机记录**测试：固定种子，随机生成 500 个合法行（各字段在 schema 范围内取随机长度与取值，五类均匀），四种组合都 ≤ 1200；失败时打印种子与上下文。
- PR 正文附每类最长句型组合的**结构上界**（固定文字 + 名称 160 + 编码最大长度 + 数字最大位数）。

## 冲突域

- **专属**：`web/src/TradeMaster.tsx`（及为满足可读性拆出的 `web/src/trade-master/**` 新文件）、`ai-interpret-scopes/trade-config.ts`、新只读应用函数、演示回答 `infra/src/demo-ai-trade-config.ts` 与披露文件、D990 用例文件 `demo-answer-cases-trade-config.ts`。
- **共用（只追加）**：`ai-interpret.ts`、`registry.ts`（`:96` 与 `:279` 之后）、`demo-ai-interpret.ts`、`demo-ai-answer-limit.test.ts`、`scripts/test-shard-weights.json`、`docs/user/ai.md`、`ui/labels.ts`。与 FAMA-51 都追加 `ai-interpret.ts` 与 `registry.ts`：后合并者 rebase 并更新 `ai.md` 范围总数（S63 共用文件规则）。
- **不改**：`web/src/ai-interpret/` 共用代码（`use-row-panel.ts`、`pinned-window.ts` 只调用）；仓储、SQL、`core/src/domain/trade-*.ts`；科目页、维度页；教材共享面。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 五类各一例（另含：伙伴 25 个税码与 25 个维度、税码 25 段税率各截为 20 + 5）：上下文逐键等于白名单；序列化上下文不出现 `revision`、公司名称与被引用对象的名称 | 服务端单测 |
| 2 | 公司不存在 404；行不存在 404；版次不符 409；格式错误 400；均不调 AI；主键读次数 2 / 1 / 2 / 0 | 服务端单测（计数仓储） |
| 3 | 论断清单逐条由数据判定，只在 `tradeConfigClaims` 一处；每个反例输入下完整回答（中英）与 Copilot 外发指令都不出现对应句子；任何回答不出现“目前生效”“已失效”与被引用对象的状态；`allowPartialDiscount = false` 的此前部分核销反例（§4）在演示回答（中英 × 教学开关）与外发指令中都出现“先部分付款后结清余额不享折扣”的限定，且不出现“结清即可享”类说法 | 演示测试 + 适配器测试 |
| 4 | 规则 32：新增出站指令后在 `packages/infra/test/http` 检索 `tradeConfig` 精确期望，本地跑 `npx vitest run packages/infra/test/http`，贴命令、计数与运行摘要 | PR 正文 |
| 5 | D990：样例与最宽上下文、500 个种子随机上下文在中英 × 教学开关都 ≤ 1200；PR 附结构上界 | 长度测试 + PR 正文 |
| 6 | 状态表与异步事件表 a1–i 每行一个组件测试；同时至多一个面板；隐私文字与面板披露一致 | 组件测试 |
| 7 | 规则 14 真实 Chrome 慢测四项断言，附实测数值；1440 px 下的面板布局断言用 `expectFrameClear`；`TradeMaster.tsx` 中不再有 `useVirtualizer` | 慢测 + `git grep` |
| 8 | 中英双语、红绿主题、键盘（Tab 到 ✦、Enter 打开、Esc 关闭后焦点回到该行 ✦）；390 px 真实 Chrome：编码与按钮不跨行、页面无横向溢出，布局断言用 `expectOverlay` + `expectNoOverflow` + `expectWordsWhole`（规则 28；实现时由原写的 `expectFrameClear` 改出，后者移到 AC7 的 1440 px，规则 18，#931） | 真实浏览器慢测 |
| 9 | bundle：首屏 ≤ +4 B（入口只允许 mapDeps 变化：`TradeMaster` 预加载 +2 项与下标顺移；同时屏蔽下标与依赖表后其余文本完全相同，且其他路由的依赖按名称逐项不变，D1169；附入口 diff）；`TradeMaster` chunk ≤ +1,180 B（允许缩小，用 `--chunk TradeMaster=+0` 配 `--route` 表达；该上限只计路由自身 chunk，D1168 起路由总增量按“自身 chunk + 共用 chunk 明细”分列计量）；面板 ≤ +450 B；其余 ±0；请求评审时附最终 head 的 Linux bundle 原始数据（规则 8），超出按规则 17 报 TL | bundle-measure + PR 正文 |
| 10 | 合并前在最终 head 手动触发 Full 并全绿 | Full run 链接 |
| 11 | 独立 QA 在 Demo 窗口外、真实 Windows Chrome 走查一个两用伙伴、一个有折扣的付款条件与一个部分可抵扣税码，读中英回答 | QA 回执 |
| 12 | [S63 DoD](S63.md#dod开发任务书共用逐条勾选后才能请求合并) 逐条勾选 | PR 正文 |

## 性能、可读性、R3

- 一次只读事务，2 次主键读；解读请求服务端 < 50 ms（不含 AI）。
- **预算组成（规则 9）**：`TradeMaster` chunk = 行内 ✦ 与唯一面板接线 ≈ 450 B、隐私文字（中英）≈ 350 B、“已更新”提示 ≈ 200 B、文案键 ≈ 120 B，余量 60 B；删除自有虚拟窗口约 −200 B 不计入余量。面板 = 懒加载披露 ≈ 390 B + 余量 60 B。
- **可读性**：`TradeMaster.tsx` 已 342 行，超过 250 行上限：本项新增代码放进 `web/src/trade-master/` 下的新文件，`TradeMaster.tsx` 净增 ≤ 0 行；具名函数各 ≤ 80 行、嵌套 ≤ 3；PR 列出最长的三个文件与三个函数（D940）。
- R3：需要。迁移：无。

## 不在范围

读取并解释被引用对象（过账配置、付款条件、税码、科目）的内容与状态；按某张发票解释税额与到期日；历史版次（`at`）的解读；编辑器内的 ✦；改主数据规则或校验。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1167 | AI-31 设计：`/trade` 五类主数据每行加 ✦，新范围 `tradeConfig`。<br>① 请求 `{ configKind, code, revision }`，一次只读事务只读公司与该行（2 次），不读被引用对象；404 / 409 / 400 不调 AI；<br>② 白名单按类别逐键，税码列表、维度与税率段各发前 20 项 + 省略数，不发 `revision` 与公司名称；<br>③ 论断按基线过账语义（到期日与折扣截止日、可享折扣条件（只限发票；不允许部分折扣时只限此前未核销、一次结清全额的发票）与按本次核销部分的不含税金额计算、不可抵扣税只在采购方计入费用、产品默认维度覆盖伙伴）由 `tradeConfigClaims` 唯一判定；不允许“目前生效”与被引用对象状态的说法；<br>④ `TradePane` 改用共用 `usePinnedRowPanel`，删除自有虚拟窗口；状态与异步事件照 AI-29；规则 14 真实 Chrome 慢测；<br>⑤ D990：五类最宽上下文 + 500 个种子随机上下文，附结构上界；<br>⑥ 预算：首屏 ≤ +4 B，`TradeMaster` chunk ≤ +1,180 B，面板 ≤ +450 B；`TradeMaster.tsx` 净增 ≤ 0 行 | 设计（PO 提议） | 本文；D1121；D1123；D990；D1164 |
| D1168 | AI-31 `TradeMaster` 路由合计 +2,520 B 接受：路由自身 chunk +577 B，在 D1167 ⑥ 的 ≤ +1,180 B 之内；其余来自 D1167 ④ 要求改用的共用 chunk（`_use-row-panel` 1,277 B、`_interpret-button` 666 B），任务书未单列。以后同类情况按“路由自身 chunk + 共用 chunk 明细”分列计量，各自设上限；S63 首屏与 bundle 表同步 | 设计（TL 裁定，PO 补记） | [#931](https://github.com/lingshf/ai-native-erp/pull/931)；D1167 |
| D1169 | AI-31 入口 mapDeps 接受：`TradeMaster` 预加载 +2 项，其后下标顺移与依赖表调整；比较时同时屏蔽下标与依赖表后入口其余文本完全相同，且除 `TradeMaster` 外其他路由的依赖按名称逐项不变。取代 AC9 与 S63 首屏表原写的“仅限一个下标” | 设计（TL 裁定，PO 补记） | [#931](https://github.com/lingshf/ai-native-erp/pull/931)；D1167 |
