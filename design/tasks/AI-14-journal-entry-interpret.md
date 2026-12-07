# AI-14 解读扩展：已过账凭证（S44）

- Sprint：[S44](S44.md) 第 3 项（D976、D977）。史诗：[AI-NATIVE](AI-NATIVE-epic.md)，§1 差距表“凭证”行与 §2.1 白名单 AI-14 行（D981）。
- 基线：main `55bc75e`。打包基线：Linux bundle-measure run [47777307914](https://github.com/lingshf/ai-native-erp/actions/runs/47777307914)（base = head = `55bc75e`，masked gzip-9）：首屏 153,001 B；凭证页路由 `src/Journals.tsx` 25,414 B；共用解读面板路由 17,089 B；`_interpret-button.js` 583 B。
- 类型：AI 在界面可见（D891、D892）；只读，零写入。优先级 P1。不加迁移；实现中发现需要迁移，停下报 PO 与 TL（D685）。

## 来由

凭证是学员看得最多的页面，已过账凭证却没有任何 AI 入口：凭证页只有起草（M0-14、AI-02），解读框架（AI-04）已覆盖报表、往来、税、外币与全部计算器，唯独不覆盖凭证本身（`contracts/ai-interpret.ts` 的范围枚举里没有凭证）。学员打开一张凭证时最常问的是“这笔分录在讲什么、为什么这个科目在借方”，现在只能翻教材。

## 现状（main `55bc75e`）

- 详情：`PostedJournalDetail`（`web/src/journals/journal-detail.tsx:82`）。标题行 `<header>` 是“来源号 · 日期”，AI 起草的凭证另有“由 AI 起草”标记（`:86–95`）；正文依次是摘要、模块、单据日期与税务日期、分录行、操作、凭证链。
- 数据：`GET /api/v1/journals/:id?company=` 由 `JournalApplication.entry`（`core/src/application/journals.ts:136`）读取，返回 `journalDetailSchema`（`core/src/contracts/journals.ts:136`）= `{ entry, chain[], businessEventId }`。
  - `entry`：`kind`（`normal` / `adjusting` / `closing`）、`role`（`normal` / `reversal` / `reclassification`）、2–2,000 行（科目、借贷、维度、行角色、可选外币）、借贷合计、`sourceRef`、`date`、`documentDate`、`taxDate`、`module`、`memo`（≤ 200）、`postedAt`、`aiFilled`。
  - 未知 id 或其他公司的 id：`required(...)` 抛 `NOT_FOUND`，端点返回 404。
- 科目主数据有 `category`（ASSET / LIABILITY / EQUITY / REVENUE / EXPENSE）、`normalSide`（DEBIT / CREDIT）与 `contraOf`（`contracts/master-data.ts`）。
- 先例：AI-06 `tradeItem`（`core/src/application/ai-interpret-scopes/trade-item.ts`）用 `checkedJournalId` 校验 id，未知项沿用详情端点的 `NOT_FOUND`。

## 设计（D981）

- **新范围** `{ kind: "journalEntry", journalId }`：`journalId` 用 `checkedJournalId` 校验（最长 36）。请求仍带共用的 `month`（schema 必填），本范围不读、不发送 `month`，以凭证自身日期为准。
- **入口**：`PostedJournalDetail` 标题行（“由 AI 起草”标记之后）加一个 `InterpretButton`（“✦ AI 解读”）。草稿、队列中与回执区域不加。键盘可达：Tab 到按钮，Enter 打开共用面板，Esc 关闭后焦点回到按钮（共用面板既有行为）。
- **上下文**（新文件 `core/src/application/ai-interpret-scopes/journal-entry.ts`，接口 `JournalEntryContext`）由服务端读取，浏览器不传任何凭证内容：

  | 键 | 内容 |
  | --- | --- |
  | `scope`、`teaching`、`language` | 同其他范围 |
  | `currency` | 公司会计币种代码 |
  | `entry` | `date`、`kind`、`role`、`module`（可空）、`debit`、`credit`（会计币种十进制字符串，公司小数位，无千分位）、`lineCount` |
  | `accounts` | 按科目汇总：`code`、`name`、`category`、`normalSide`、`contraOf`（可空）、`debit`、`credit`（该科目在本凭证中的借贷合计）；按科目代码升序；**至多 40 个** |
  | `omittedAccounts` | 超出 40 个而未列出的科目数（未超出为 0） |
  | `chain` | 凭证链：`operation`、`date`，至多 10 条（按日期，再按链的原顺序）；另加 `chainTotal` |
  | `hasBusinessEvent` | `businessEventId` 是否非空（只发布尔值） |

  - **不发送**：来源号 `sourceRef`（可打印文本最长 100 字符，手工录入可为任意外部单号，系统生成的如 `TRADE-PAY:<paymentId>` 含派生 id；来源只以既有 `module` 表达）、摘要 `memo`（用户自由文字）、维度、行角色、外币明细与汇率、`postedAt`、`aiFilled`、凭证链与业务事件的 id、往来单位与单据号。
  - 科目汇总用同一读事务内的科目主数据；凭证行引用的科目一定存在（过账约束），不另设缺失分支。
  - 范围过大不适用：汇总后至多 40 个科目、10 条链，载荷有上界（一张凭证至多 2,000 行）。
- **演示回答**（`infra/src/demo-ai-journal-entry.ts`，演示脚本表只追加一环）：
  - 引用凭证借贷合计与金额最大的两个科目（代码、名称、金额），说明“借记 / 贷记了什么”。
  - 教学模式开启时，按科目类别与正常方向解释借贷：资产、费用增加记借方，负债、权益、收入增加记贷方；`contraOf` 非空的备抵科目按其正常方向解释（如累计折旧增加记贷方）。`kind` 为 `adjusting` 时加一句“期末调整分录”，`role` 为 `reversal` 时加一句“冲销原凭证”。
  - `omittedAccounts` > 0 时说明“另有 N 个科目未列出”。
  - 教学模式关闭时不出现“会计原理”。
- **面板文案**：范围标题与“本次发送给 AI 的数据”一行放 SPLIT-S44 搬移后的解读文案文件（只追加），所列项目与上表一致（史诗 §2 第 4 条）。

## 冲突域

- core：`contracts/ai-interpret.ts`（范围枚举只追加 `journalEntry`）、OpenAPI（只追加）；新 `ai-interpret-scopes/journal-entry.ts`；解读登记（SPLIT-S44 搬移后的登记文件，只追加）。不改 `contracts/journals.ts`、`application/journals.ts`。
- infra：新 `demo-ai-journal-entry.ts`，演示脚本表只追加一环；新 `infra/test/http/ai-interpret-journal-entry.test.ts`；新慢测 `infra/test/http/journal-interpret-gui.slow.test.ts`；Bench 追加一项。
- web：`journals/journal-detail.tsx`（只在标题行加按钮与一个 import）；解读文案（只追加）。
- 新测试文件在 `scripts/test-shard-weights.json` 追加权重（只追加，D821）。
- 不碰：`App.tsx`、`ui/labels.ts`、凭证录入与起草（`AiPanel`、`company-journals.tsx`）、`ai-interpret.css` 与面板组件、迁移。
  - 例外（D983，TL 裁定）：`company-journals.tsx` 可把教学偏好 prop 透传给凭证详情，只透传、不加逻辑。
- 与 FAMA-22、FAMA-23 只共用解读登记、范围枚举、OpenAPI、演示脚本表与解读文案（只追加，后合并者 rebase）。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | FA-1 样例公司第 A2 步（设备折旧 200.00）的凭证：服务端上下文与下列常量逐键、逐值相等：`currency` `"CNY"`；`entry` 的 `date` `"2026-01-31"`、`kind` `"adjusting"`、`role` `"normal"`、`debit` 与 `credit` 均为 `"200.00"`、`lineCount` 2；`accounts` 依次为 `{code "1610", name "累计折旧 / Accumulated depreciation", category "ASSET", normalSide "CREDIT", contraOf "1600", debit "0.00", credit "200.00"}` 与 `{code "5300", name "管理费用 / Administrative expense", category "EXPENSE", normalSide "DEBIT", contraOf null, debit "200.00", credit "0.00"}`；`omittedAccounts` 0；`chain` 为空、`chainTotal` 0；`hasBusinessEvent` false。若样例生成的 `module`、链或业务事件与此不同，停下报 PO 改常量，不在测试里放宽 | HTTP 测试（`aiHttpFixture`） | Linux CI | 新增 `ai-interpret-journal-entry.test.ts` |
| 2 | 截断：45 个科目、每科目一借一贷的夹具凭证 → `accounts` 恰为代码最小的 40 个且升序，`omittedAccounts` 5，`lineCount` 90；同一科目多行汇总为一行；冲销凭证的 `role` 为 `"reversal"` 且 `chain` 含原凭证的操作；链 12 条时 `chain` 10 条、`chainTotal` 12 | HTTP 测试 | Linux CI | 同 1 |
| 3 | 载荷白名单：交给假适配器的 `{mode, prompt, context}` 与史诗 §2.1 AI-14 行逐键（含嵌套）比较，多一个、少一个都失败；另用两张夹具凭证——手工凭证 `sourceRef` 为可识别的外部单号（如 `"EXT-INV-7Q3Z-0042"`），以及一张核销生成的付款凭证（`sourceRef` 为 `TRADE-PAY:<paymentId>`）——把交给适配器的**完整载荷**序列化后断言不含该 `sourceRef`、`paymentId`、凭证 id、凭证链与业务事件 id，也不含夹具的摘要、维度值与外币明细字符串 | HTTP 测试 | Linux CI | 同 1 |
| 4 | 输入：未知 id、其他公司的 id → 404（与详情端点相同）；`journalId` 37 个字符或格式不合 → 400；多余字段 → 400；草稿 id（未过账）→ 404 | HTTP 测试 | Linux CI | 同 1 |
| 5 | 零写入：解读一次，全表哈希与 `total_changes()` 不变（`snapshotCompanyDb`） | HTTP 测试 | Linux CI | 同 1 |
| 6 | 演示回答：FA-1 A2 凭证下引用“200.00”“1610”“5300”（中英各一）；教学模式开启时解释“累计折旧增加记贷方”与“期末调整分录”，关闭时无“会计原理”；`omittedAccounts` 5 时说明另有 5 个科目 | 单元测试 | Linux CI | 新增 |
| 7 | 页面：已过账凭证标题行有 ✦ 按钮；草稿与回执没有；按钮在“由 AI 起草”标记之后；中英、红绿；缺键测试；Esc 关闭后焦点回到按钮 | 组件测试 | Linux CI | 新增 `web/test/journal-interpret.test.tsx` |
| 8 | 走查（E2E）：真实 Chrome 新慢测 `journal-interpret-gui.slow.test.ts`：生成 FA-1 样例公司 → 凭证页打开 A2 凭证 → 只用键盘 Tab 到 ✦ 并按 Enter → 面板显示演示回答，引用“200.00”，满足 PANEL-01 统一判据；1440 与 390 px 各一次，页面无横溢；用例 ≤ 90 s；文件 ≤ 250 行 | 慢测 | Linux CI | 新增 |
| 9 | 性能：`journalEntry` 上下文构造进 Bench：D797 规模账套中一张 2,000 行、40 个以上科目的凭证，热读 p95 ≤ 1,000 ms（4 预热 + 24 样本，Worker 边界） | Bench | Linux CI | 新增 |
| 10 | 打包：按下表，单项按本 PR 实际 base → head；首屏须满足 D454 四条（第四条允许 masked gzip ±10 B）；并在 rebase 到最新 main 的待合并结果上实测首屏绝对值 ≤ 153,429 B，超出不合并（D977） | bundle-measure | Linux CI | PR |

## 性能考虑

- 一次读事务：凭证（已有 `journalEntry`）、凭证链、业务事件 id、所涉科目的主数据；科目汇总在内存中按代码归并，O(行数)。
- 不读余额、不读报表投影，不随账套规模增长；最大成本是 2,000 行的单张凭证，由验收 9 覆盖。

## 预期 bundle 增长（基线取自 run 47777307914）

| 项 | 预算 |
| --- | --- |
| 首屏（153,001 B） | ±0（D454 四条全部通过） |
| 凭证页路由 `src/Journals.tsx`（25,414 B） | ≤ +512 B（按钮与静态引入 `_interpret-button.js`；若该块已被凭证页加载，应远低于此） |
| 共用解读面板（路由 17,089 B） | ≤ +400 B（范围标题与发送说明） |
| `_interpret-button.js`（583 B） | ±0 |
| 其余路由 | ±0 |

实测与裁定（D983）：首屏满足 D454 四条；不在首屏的三处增量按 D454 接受——`journal-ai-fill` +73 B、懒加载按钮路由 `src/journals/journal-interpret-button.tsx`（新块）800 B、独立 chunk +217 B。

## 可读性

- 按钮紧跟标题，不挤占分录行；390 px 下标题行换行而不横溢。
- 面板“本次发送给 AI 的数据”一行覆盖实际发送的全部类型：会计币种；凭证日期、类型、角色、模块、借贷合计与行数；按科目汇总（代码、名称、类别、正常方向、备抵对象、借贷，至多 40 个，另报未列出数）；凭证链操作与日期（至多 10 条，另报总数）；是否有业务事件。并写明不发送来源号、摘要、维度、外币明细与任何 id。组件测试断言这一行逐项与上表一致。
- 演示回答先一句话总结（“这张凭证记录了……，借贷各 200.00”），再逐科目说明；金额沿用公司小数位，不加千分位，与面板其他范围一致。

## R3 与迁移

**R3**：需要（界面）。证据：中、英各一张 A2 凭证的解读面板（教学开）；教学关一张；红绿主题各一张；390 px 一张。

**迁移**：不加。

## 不在范围

- 草稿凭证的解读（草稿可改，解读归起草与讲解 `explain`）；从解读直接冲销、改凭证或生成新凭证。
- 发送摘要、维度、外币明细；跨凭证比较或“同类凭证”检索。
- 主数据、汇率、迁移、业务事件页面的 AI 入口（史诗 §6 不变）。

## 设计自查

- 简单：一个新范围、一个按钮，复用共用面板与 `InterpretButton`；不加端点、不加写路径。
- 一致：id 校验与 404 沿用 `tradeItem`；上下文只发汇总与类别，与 AI-06“不发往来单位与单号”同一取向。
- 性能先于实现：上下文只读一张凭证，Bench 覆盖 2,000 行上限；打包预算按 run 47777307914 定好。
