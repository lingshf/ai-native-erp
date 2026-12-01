# TAX-06 月度税结算：预览返回冲抵留抵与结算后应缴，并在页面显示

- Sprint：S37 及以后（D785 的后续；[税设计 §7](../tax-design.md#7-界面d721)、[R9](../tax-design.md#4-规则表)）　依赖：**待 TAX-04（#544，尚在评审中）合并后才能开工**；TAX-03 已合并（#532）　建议分支：`tax-06-tax-preview-offset-payable`
- 冲突域（逐个列文件）：
  - 修改（core）：`packages/core/src/contracts/tax-settlement.ts`（`taxStatementPreviewSchema` 加两字段，`:76-98`）、`packages/core/src/application/tax-settlement-actions.ts`（`TaxStatementView` `:55-67`、`planStatement` 组装 `view` `:127-140`）、`packages/core/src/application/tax-settlement-position.ts`（如需加一个“假设再加一个结算单”的帮助函数，紧挨 `checkedPosition` `:44`）；
  - 修改（web，TAX-04 合并后的文件）：`packages/web/src/tax/statement-section.tsx`（合计行，#544 中 `:133-137`）、`packages/web/src/ui/tax-labels.ts`（`tax.preview.totals` 中英两条）；
  - 修改测试：`packages/core/test/application/tax-settlement.test.ts`、`packages/infra/test/http/tax-settlement.test.ts`、`packages/web/test/tax-settlement.test.tsx`、`packages/web/test/tax-settlement-fixtures.ts`（预览夹具补两字段，否则严格 schema 解析失败）；
  - 受影响的文档：`design/tax-design.md` §7（D785 说明改为“已由 TAX-06 补齐”）；
  - **不涉及**：`packages/core/src/domain/tax-settlement.ts`（只调用 `taxPosition`，不改）、存储与迁移、`packages/infra/bench/`（`tax-scenarios.ts` 只用 schema 解析，字段随契约自动生效）、`App.tsx`、`ui/labels.ts`、`package.json` 与锁文件（DEP-390 #489 写入域）。
- 类型：契约 + 应用 + 页面　优先级：P2　需要 D442 本机时段（R3）

## 现状（main `5c49d1b`；web 部分按 #544 head `56869ed`）

- 预览契约只有销项、进项、本次：`taxStatementPreviewSchema`（`packages/core/src/contracts/tax-settlement.ts:76-98`，`inputMinor`、`outputMinor`、`amountMinor` 在 `:92-94`），严格对象（`z.strictObject`）。
- 预览视图在 `planStatement` 中组装（`packages/core/src/application/tax-settlement-actions.ts:103-153`，`view` 在 `:127-140`）；指纹的 `payload` 只是 `plan.groups`（`:153`），其余由请求、设置版本、`lastSequence`、凭证配置戳覆盖（`packages/core/src/application/tax-settlement.ts:157-176`）。
- 头寸按 R9 计算：`taxPosition(events)`（`packages/core/src/domain/tax-settlement.ts:227`）；应用层取边界后的有效事件 `positionEvents(state)`（`packages/core/src/application/tax-settlement-position.ts:55-66`），`checkedPosition` 把溢出转成 `DomainError("OVERFLOW")`（`:44-52`）；`taxLedgerState` 已在每次预览前读出（`tax-settlement.ts:165`），不需要新查询。
- 页面合计行只显示三项（#544 `packages/web/src/tax/statement-section.tsx:133-137`，文案 `tax.preview.totals`，`packages/web/src/ui/tax-labels.ts` 英 `:35`、中 `:108`）；§7 线框为“销项 1,000  进项 100  本次 900  冲抵留抵 600  应缴 300”（`design/tax-design.md:148`），D785 暂缓后两项（`design/tax-design.md:156`、`TAX-04-tax-settlement-ui.md:19`）。

## 设计决定（产品负责人）

1. **两个新字段**（`taxStatementPreviewSchema` 与 `TaxStatementView` 同名，非负整数 minor）：
   - `creditOffsetMinor`：本次结算冲抵掉的留抵 = 结算前留抵批次合计 − 结算后留抵批次合计，小于 0 时取 0。
   - `payableAfterMinor`：确认本次结算后的应缴（预计应缴）。
2. **单一算法**：前后两个头寸都用 `taxPosition`。结算前 = `state.position`（已有）；结算后 = `checkedPosition([...positionEvents(state), { kind: "statement", sequence: state.lastSequence + 1, amountMinor: plan.amountMinor, taxPeriod }])`。不复制 R9 公式，不按 `amount` 正负写分支。由此：
   - `amount` > 0：先冲留抵（`creditOffsetMinor` = 冲掉的部分），余下加到应缴；
   - `amount` < 0：先冲减应缴，超出部分成新批次；留抵合计不减少，`creditOffsetMinor` = 0，`payableAfterMinor` 为冲减后的应缴；
   - `amount` = 0（零额结算单）或 `status: "unchanged"`：`creditOffsetMinor` = 0，`payableAfterMinor` = 当前应缴。
   - 溢出沿用 `checkedPosition`，报 `DomainError("OVERFLOW")`，与确认时一致。
   - **中间值一律用 `bigint`**：头寸返回的各留抵批次 `remainingMinor` 是 `number`（`packages/core/src/domain/tax-settlement.ts:181`），前后两个留抵合计都先逐个 `BigInt(...)` 再求和，`creditOffsetMinor` = max(0n, 前 − 后) 也用 `bigint` 求出，不用现有的 `minorSum`（`tax-settlement-position.ts:97-101`，它对合计本身做安全范围检查，会把合法的差额也判为溢出），最后经 `checkedMinor` 转回 `number`（不在安全整数范围报 `DomainError("OVERFLOW")`）；`payableAfterMinor` 直接取结算后头寸的 `payableMinor`（已由 `checkedPosition` 检查）。原因：`number` 求和超过 2^53 后会丢精度，2^53 + 1 与 2^53 会舍入成同一个 `Number`，相减得 0 而不是 1；单个批次虽然都在安全范围，合计却可能超出。
3. **指纹与重放不变**：两字段只由已被指纹覆盖的状态（设置版本、`lastSequence`）与 `plan.amountMinor` 推出，`payload` 仍为 `plan.groups`，指纹算法与 `"tax-settlement-v1"` 不改；本片前取得的指纹与回执在本片后确认、重放结果相同。
4. **页面**：合计行显示五项，顺序同 §7 线框：销项、进项、本次、冲抵留抵、结算后应缴。“应缴”写作“结算后应缴 / Payable after settlement”，避免与头寸区当前“应缴”混淆。两项总是显示（为 0 也显示），显示条件与 TAX-04 现有合计行相同；金额格式用 TAX-04 现有 `money()`。页面只读字段，不在浏览器计算。
5. 支付预览、取消预览、头寸端点不变。

用户可见变化：税结算预览的合计行多出“冲抵留抵”“结算后应缴”两项；HTTP 结算预览响应多两个字段。**兼容性**：预览响应**不**向后兼容严格解析的旧客户端——`taxStatementPreviewSchema` 是 `z.strictObject`（`packages/core/src/contracts/tax-settlement.ts:76`），旧版解码器遇到多出的两个键会拒绝整个预览；所以网页与服务端必须同版本发布（同一构建，本仓库没有独立发布的客户端）。确认与重放保持兼容：确认请求体、指纹与回执都不变（见第 3 条），本片前取得的指纹与回执在本片后照常确认、重放。

## 导航与历史

不适用：不改路由与查询串。

## R3 对话框

不适用：不新增对话框；R3 只补截图（验收 5）。

## 夹具时间与 ID

沿用 TAX-03 测试的注入时钟与 ID；web 夹具用 TAX-04 `tax-settlement-fixtures.ts` 的固定数据，只补两字段。

## 范围

契约两字段、应用层计算、页面合计行、tax-design §7 同步。

## 入口参数与异常

不新增参数。异常只有溢出（同确认路径）。

## 不在范围

头寸端点、支付与取消预览、bench 预算、按税码拆分。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | §5 正例：7–9 月按 [tax-design §5](../tax-design.md#5-分录) 顺序，9 月结算预览 `amountMinor` 900、`creditOffsetMinor` 600、`payableAfterMinor` 300；8 月更正（50）预览 `creditOffsetMinor` 0、`payableAfterMinor` 350 | 集成测试 | 全平台 | `tax-settlement.test.ts` |
| 2 | 负结算（§5 R9 ② 三例，当前应缴 400）：−200 → 0、200；−400 → 0、0；−600 → 0、0（`creditOffsetMinor`、`payableAfterMinor`）；乱序例（R9 ①）2026-10 的 150 → 150、0 | 集成测试 | 全平台 | 同上 |
| 3 | 零额结算单与 `unchanged`：两字段为 0 与当前应缴；改设置边界之后（TAX-AC-22 场景）只计边界后事件，与头寸端点的 `payableMinor` 一致 | 集成测试 | 全平台 | 同上 |
| 4 | 每个用例：确认后头寸端点 `payableMinor` = 预览的 `payableAfterMinor`，留抵合计减少量 = `creditOffsetMinor`（负结算为 0）；同一状态下预览指纹与本片前（base 上记录的常量）相同；用 base 写下的确认回执重放，响应逐字节相同 | 集成测试 | 全平台 | `tax-settlement.test.ts`、`http/tax-settlement.test.ts` |
| 5（TAX-AC-18） | 页面：合计行按序显示五项，zh/en 文案正确；`creditOffsetMinor` 为 0 时显示 0；切换语言不重新请求；R3 补 zh/en × 红/绿 1440 宽预览截图各一张 | 单元测试 + R3 | 全平台 + Windows（D442 时段） | `tax-settlement.test.tsx`、R3 输出 |
| 6 | bundle：首屏 ±0；税结算路由 chunk 增量 ≤ +150 B 且总量仍在 TAX-04 预算（≤ 6 KB）内（gzip） | R7 | CI（D695） | R7 输出 |
| 7 | 现有 Full 通过；改动的断言只限预览响应形状（逐条列在 PR 中，文件:行），期望值不变 | 现有 Full | CI | push Full |
| 8 | `bigint` 中间值：单元测试用两张负结算单事件 −(2^53 − 1) 与 −2 在空头寸上形成两个留抵批次（每批都在安全整数内，`taxPosition` 允许；合计 2^53 + 1 超出），再预览结算 1，调用预览计算两字段的同一个函数：若用 `number` 求和，前后合计都舍入为 2^53，冲抵得 0；断言实现得 `creditOffsetMinor` 1（中间值用 `bigint`）。合计超出安全范围、最终结果仍在范围内时得到精确值；`creditOffsetMinor` 本身超出安全范围时报 `DomainError("OVERFLOW")`，不返回不精确的数 | 单元测试 | Linux CI | 决定 2 |

## 性能考虑

- 不加查询：结算前头寸来自已读的 `taxLedgerState`，结算后头寸是对边界后事件的一次内存遍历（事件数与头寸端点相同）。TAX-05 的 T1、T3a 仍 `budget: null`，数字与本片前同量级；T4 不变。
- bundle 见验收 6。

## 可读性

- 按[路线图 §5](../roadmap.md#5-团队流程) ①–⑥；新函数 ≤ 80 行、嵌套 ≤ 3 层。
- 头寸公式只在 `domain/tax-settlement.ts`，本片只调用。
- 净增：`tax-settlement-actions.ts`（204）≤ +20；`tax-settlement-position.ts`（115）≤ +15；`contracts/tax-settlement.ts`（244）≤ +3；`statement-section.tsx` ≤ +6；`tax-labels.ts` 每语言改一行。

## 设计阶段质量项

- **UI**：`applicable`。合计行沿用 §7 线框顺序与 TAX-04 样式，只加文案；教学、主题、键盘不变。
- **功能边界**：`applicable`。计算在应用层用领域函数，页面只显示。
- **性能计划**：`applicable`。无新查询，见上。
- **类型**：`applicable`。契约 schema 与视图类型同步。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| 1–4 | `npx vitest run packages/core/test/application/tax-settlement.test.ts packages/infra/test/http/tax-settlement.test.ts` | 本机 + CI | QA |
| 5 | `npx vitest run packages/web/test/tax-settlement.test.tsx`；R3 沿用 TAX-04 的 `design/tasks/TAX-04-evidence/run-tax04.ps1` | 本机 + Windows D442 时段 | QA |
| 6 | CI 的 R7（D695） | CI | QA |
| 7 | push Full | CI | QA |
| 8 | `npx vitest run packages/core/test/application/tax-settlement.test.ts` | 本机 + CI | QA |
| 门禁 | `npm run typecheck`、`npx biome ci .` | 本机 + CI | Reviewer |

## 设计自查

- [x] 1 事实断言有来源（见“现状”；web 行号按 #544 head，开工时在合并后的 main 上重核）
- [x] 2 冲突：依赖 TAX-04 合并后开工；不碰 `App.tsx`、`ui/labels.ts`、依赖清单（DEP-390）
- [x] 3 依赖与 D785 一致
- [x] 4 规则引用 R9，与 [§4](../tax-design.md#4-规则表) 同名
- [x] 5 验收 5 对应 TAX-AC-18
- [x] 6 共享单文件已列入冲突域
- [x] 7 “可读性”一节列出热点与净增
- [x] 8 设计阶段质量项四项已填
- [x] 9 证据要求逐条写明
- [x] 10 无钉版本；只用虚构数据
