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
| 凭证 | 从业务描述起草分录（已有） | 有，仅此一页 | 保留；AI-01 让它在 Demo 中可见 |
| 发票（AP/AR） | “收到 A 公司 3 台显示器的发票，含税 5,650 元” → 候选发票 | 只能手填 | AI-02（命令栏里的候选卡片）、AI-03（填入发票表单） |
| 报价、订单、付款与收款、盘点 | 同上，自然语言 → 候选单据 | 只能手填 | AI-07 |
| 付款与收款（核销） | AI 建议这笔收款对应哪些未结项，用户确认后放入核销页 | 只能手选 | AI-08 |
| 贸易报表（账龄、对账） | “这个数为什么是这样、比上月变了什么、有什么风险” | 无 | AI-06（框架来自 AI-04） |
| 发票详情 | 解读这张单据的过账、税额、未结状态 | 无 | AI-06 |
| 试算与报表 | 解读利润、资产负债的构成与变化 | 无 | AI-04（首个范围） |
| 期末结账 | AI 结账清单：按预览结果说明阻断项与建议顺序 | 结账预览只有确定性列表 | AI-09 |
| 主数据、汇率、税、迁移、业务事件 | 本期不做 AI 入口：主数据与迁移是低频配置，错误代价高；汇率与税以确定性规则为准 | 无 | 不在本史诗；需要时另立 |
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
| FAMA-02 `scenario` | `interpret` | 同 AI-04 | 样例编号、自编步骤说明、手算预期数字；该沙盒公司当期试算借贷合计（D856：步骤只取编号与说明，试算为调整后阶段的十进制字符串，仅限沙盒公司） | 步骤 ≤ 30 |
| FAMA-03 `cvp` | `interpret` | 同 AI-04 | 五个输入（单价、单位变动成本、固定成本、目标利润、实际销量）与计算结果；“从本月实际取数”时只发汇总后的这五个数，不发发票或科目明细 | 1 组 |
| FAMA-04 `statements`（扩） | `interpret` | 同 AI-04 | AI-04 行 + 现金流量三类的流入、流出合计与未能分类的凭证数 | 同 AI-04 |
| FAMA-06 `segment` | `interpret` | 同 AI-04 | 维度代码；每列（启用值 ∪ 当月有发生额的已停用值，D862）的代码、名称、`active` 与收入、费用、利润合计；“未分配”列合计 | 维度值 ≤ 50 |
| FAMA-07 `variance` | `interpret` | 同 AI-04 | 产量、标准成本卡、实际数、四项差异与有利 / 不利 / 持平；**不发**科目与公司名（D863） | 1 组 |
| FAMA-08 预算起草 | `budget-draft`（新模式） | 原文 ≤ 500 字（如“收入增长 10%”） | 目标月份；可预算科目（启用、非备抵的收入、费用类科目，D861）每科目一行：代码、名称、报表分组、上月已过账净发生额（按科目汇总为一个数）、目标月现有预算（如有）。**不发**凭证、往来单位、维度值 | ≤ 200 行；超过时返回 `invalid` 并提示选科目组缩小范围 |
| FAMA-08 `budget` | `interpret` | 同 AI-04 | 每科目：代码、名称、预算、实际、差异、差异率（预算为 0 时 `null`）、有利 / 不利 / 持平 | ≤ 200 行 |
| AI-06..AI-09 | — | 待定 | 待定（开工前补行；补齐前不得派发） | — |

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
| AI-06 | 解读扩展到账龄、对账、发票详情、结账预览 | 无 | AI-04、FX-13a 合并 | 改贸易报表页 |
| AI-07 | 意图扩展：报价、订单、付款与收款、盘点 | 无 | AI-03 | 各单据录入页 |
| AI-08 | AI 核销建议，放入核销页由用户确认 | 无 | AI-04 | 结算页 |
| AI-09 | AI 结账清单 | 无 | AI-04 | 结账页 |
| AI-10 | 已保存单据的 AI 来源标记（P3 待办） | 需要 | AI-03 | 不排期 |

**合并顺序（共用文件）**：AI-01 → AI-02 → AI-04，依次 rebase 在前一个之上。三者共用 `infra/src/main.ts`、`ai-composition.ts`、`copilot-ai-session.ts`、`demo-ai.ts` 与 `demo-ai-scripts.ts`（脚本表）、`ui/ai-labels.ts`；AI-02 与 AI-04 另共用注册文件 `infra/src/http/index.ts`、`infra/src/use-cases.ts`、`infra/src/workers/entry.ts`。三者可以并行开发，但合并严格按此顺序；FAMA-01 在 AI-01 之后合并。

**谁消费哪一片**：
- AI-02 的意图端点 → AI-03（发票候选）、AI-07（更多单据）、FAMA-05（命令栏生成样例赊购发票）。
- AI-02 的 `web/src/ai-handoff.ts`（跨页交接，D835）→ AI-03、FAMA-06（分摊凭证候选）、FAMA-07（差异分录候选）。
- AI-04 的解读框架与共用面板 → AI-05、AI-06、AI-08、AI-09、FAMA-02（`scenario`）、FAMA-03（`cvp`）、FAMA-04（`statements` 扩）、FAMA-06（`segment`）、FAMA-07（`variance`）、FAMA-08（`budget`）。每个消费者各自加一个范围文件并在 §2.1 已有一行白名单。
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

### AI-06..AI-10（排在后面，开工前由 PO 按本书格式补全验收）

- **AI-06 解读扩展**：范围 `ageing`、`reconciliation`、`invoice`、`closePreview`；每个范围一份字段清单。须在 FX-13a 合并后（共用 `web/src/trade-reports/*`）。
- **AI-07 意图扩展**：报价、订单、付款与收款、盘点四类候选，各自过现有预览；每类一条演示脚本。
- **AI-08 核销建议**：输入一笔付款或收款，AI 在用户可见的未结项（最多 50 项，含金额、到期日、单号）中给出建议组合；建议放入核销页的选择，用户确认；规则校验沿用核销预览。
- **AI-09 结账清单**：基于结账预览的确定性阻断列表，AI 给出处理顺序与说明，每条带深链；不自动处理任何阻断。
- **AI-10 AI 来源标记**（P3，待办）：保存的单据记录“由 AI 填写”，需要迁移，按 D685 排队，不排期。

## 6. 不在范围

- AI 直接保存、过账、确认任何业务数据；AI 调用外部工具或 MCP。
- 主数据、迁移、汇率、税的 AI 入口。
- 多模型选择、流式输出、对话历史持久化。

## 7. 设计自查

- 简单一致：所有 AI 区域共用一个解读面板与一个候选卡片；入口只有命令栏、解读按钮、首页卡片三类。
- 功能归属清楚：意图（候选单据）、解读（文字）、洞见（确定性数字）三条线各有端点，互不混用。
- 性能先于实现：每个上下文构造与洞见查询都有 p95 预算与 Bench 规模；AI 调用本身用假适配器排除在预算之外。
- 未决问题：无。演示脚本的具体示例句由 AI-01 开发者按本书示例补全，PR 中列出。
