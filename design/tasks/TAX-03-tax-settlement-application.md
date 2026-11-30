# TAX-03 月度税结算：应用服务、契约与 HTTP

- Sprint：S37 及以后（[税设计](../tax-design.md)）　依赖：TAX-01、TAX-02　建议分支：`tax-03-tax-settlement-application`
- 冲突域（逐个列文件）：
  - 新增：`packages/core/src/application/tax-settlement.ts`（服务）、`packages/core/src/application/tax-settlement-errors.ts`、`packages/core/src/contracts/tax-settlement.ts`、`packages/infra/src/http/tax-settlement.ts`；
  - 修改：`packages/core/src/application/use-cases.ts`（`ApplicationServices` 加 `tax`）、`packages/core/src/application/index.ts`、`packages/core/src/contracts/index.ts`、`packages/infra/src/http/index.ts`（`CreateApiOptions` 与注册，`:45`、`:147` 旁）、`packages/infra/src/workers/entry.ts`（`:45` 旁）；
  - 新增测试：`packages/core/test/application/tax-settlement.test.ts`、`packages/infra/test/http/tax-settlement.test.ts`；
  - **不涉及**：页面、期间关闭（`application/period-close.ts`）、准入页、`trade-documents.ts` 三个热点。
- 类型：应用 + HTTP　优先级：P2

## 现状（main `3b6e512`）

- 服务注册：`packages/infra/src/workers/entry.ts:40-52`；路由注册：`packages/infra/src/http/index.ts:138-148`。
- 过账经 `JournalService.adapter(module)` 的 `plan`/`confirm`（`packages/core/src/application/journals.ts:85-100`）。
- 期间准入检查写法：`packages/core/src/application/trade-action-journal.ts:37-43`。

## 设计决定（产品负责人）

端点（全部在 `/api/tax-settlements` 下，公司参数沿用现有路由写法）：

| 端点 | 作用 | 规则 |
| --- | --- | --- |
| `GET /settings`、`POST /settings` | 读、存设置 | R5 |
| `GET /position` | 应缴、留抵批次、最后有效事件 | R9 |
| `POST /preview` `{taxPeriod, accountingDate}` | 分组、合计、提醒、未纳入、指纹；无明细时 `status: "unchanged"` | R2–R8、R11、R12 |
| `POST /confirm` `{…, fingerprint, idempotencyKey}` | 写结算单与凭证；无明细时不写 | R6、R8、R11 |
| `POST /payments/preview`、`/payments/confirm` | 支付 | R10 |
| `POST /events/{id}/cancel/preview`、`/confirm` | 取消最后事件 | R13 |
| `GET /events?cursor=` | 历史，每页 100 | — |
| `GET /reconciliation` | §6 | D719 |

- 结算与取消的会计日期规则按 R6；冲回凭证用 `operation: "reverse"`，`tax_date` 同原凭证。
- 错误码：`TAX_SETTLEMENT_ACCOUNT_MISSING`、`TAX_SETTLEMENT_ACCOUNT_INVALID`、`TAX_SETTLEMENT_SETTINGS_LOCKED`、`TAX_SETTLEMENT_DATE`、`TAX_SETTLEMENT_TOO_LARGE`、`TAX_SETTLEMENT_STALE`、`TAX_PAYMENT_EXCEEDS`、`TAX_POSITION_NOT_LATEST`、`TAX_POSITION_SETTINGS_BOUNDARY`；期间问题沿用现有期间错误。
- 所有组净额为 0 时确认生成零额结算单（不过账，只写事件、分组、明细、认领）；其取消不过账（R6、R13）。保存设置时记边界序号（R5）。
- 幂等沿用 `receipts`：同一 `idempotencyKey` 重放返回原结果，不重复写。

用户可见变化：新增 HTTP 端点（页面在 TAX-04）。

## 导航与历史

不适用：无页面。

## R3 对话框

不适用。

## 夹具时间与 ID

集成测试用注入时钟与 ID 生成器（同 `journalTools` 写法），固定为 `2026-10-01T00:00:00.000Z` 起；单号 `TS-`、`TP-`、`TC-` 加 6 位按公司顺序。

## 范围

服务、契约、HTTP、注册点。

## 入口参数与异常

| 参数 | 边界 | 结果 |
| --- | --- | --- |
| `taxPeriod` | 缺省、非 `YYYY-MM`、月份 00 或 13 | 400 契约错误 |
| `accountingDate` | 缺省、非法日期、早于税期末日 | 400 / `TAX_SETTLEMENT_DATE` |
| `amount`（支付） | ≤ 0、非整数、超过应缴 | 400 / `TAX_PAYMENT_EXCEEDS` |
| `fingerprint` | 缺省、长度不对、过期 | 400 / `TAX_SETTLEMENT_STALE` |
| `id`（取消） | 不存在、非最后事件、已取消、在最近一次改设置之前 | 404 / `TAX_POSITION_NOT_LATEST` / `TAX_POSITION_SETTINGS_BOUNDARY` |

每个边界一条 HTTP 测试（验收 9）。

## 不在范围

页面、bench、期间关闭改动、旧账期初留抵（D724）。

## 验收标准

来源文件：`packages/core/test/application/tax-settlement.test.ts`（下称 I）、`packages/infra/test/http/tax-settlement.test.ts`（下称 H）。

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1（TAX-AC-3） | 7 月销项 1,200、进项 800：结算凭证分组与方向按 §5，结算科目贷 400，`tax_date` 2026-07-31，模块 `TAX`；应缴 400 | 集成 | 全平台 | I `settle payable` |
| 2（TAX-AC-4） | §4 例 8、9 月：留抵批次（2026-08，600），9 月后应缴 300 | 集成 | 全平台 | I `carry forward` |
| 3（TAX-AC-5、6） | 迟到更正：8 月开放时可用 8 月日期；8 月关闭后只能用之后的开放日期，`tax_date` 仍为 2026-08-31 | 集成 | 全平台 | I `late correction` |
| 4（TAX-AC-7） | 无未认领明细：预览 `unchanged`，确认后各表行数不变 | 集成 | 全平台 | I `unchanged` |
| 5（TAX-AC-8、9、10） | 缺设置、设置非法、设置锁定、日期过早、未准入 `tax`、超 500 行、指纹过期，各自报码且无写入 | 集成 | 全平台 | I `rejections` |
| 6（TAX-AC-11） | 支付成功与超额拒绝 | 集成 | 全平台 | I `payment` |
| 7（TAX-AC-12、13） | 取消非最后事件被拒并返回最后事件；取消最后事件后明细重新可结算；更早税期提醒 | 集成 | 全平台 | I `cancel latest`、`earlier periods` |
| 7a（TAX-AC-21） | 净额为零：同组例生成零额结算单（无凭证、2 条明细被认领），重跑“无变化”，取消释放认领、无凭证；跨组例凭证 2 行、无结算科目行；核对差额为 0 | 集成 | 全平台 | I `zero settlement` |
| 7b（TAX-AC-22） | 改设置边界：A 结算 400 → 支付 400 → 改为 B → 取消旧支付报 `TAX_POSITION_SETTINGS_BOUNDARY` 且无写入 → B 上结算、支付成功；核对 A、B 差额均为 0 | 集成 | 全平台 | I `settings boundary` |
| 7c（TAX-AC-1、4） | 应缴 400 后结算 −600：应缴 0、批次 200（只建超出部分）；凭证与核对一致 | 集成 | 全平台 | I `negative against payable` |
| 8（TAX-AC-14、15） | 每步后核对差额 0；税码改用结算科目后核对列出差额；期间关闭不因未结算被阻止 | 集成 | 全平台 | I `reconciliation`、`close independent` |
| 9（TAX-AC-17） | 每个端点成功一条、每个错误码一条、入口参数表每个边界一条；幂等重放返回原结果 | HTTP 测试 | 全平台 | H |

## 性能考虑

- 预览只读一个税期的未认领明细（TAX-02 的索引查询），确认在一个事务内写入；读端点每页 100。预算见 TAX-05。

## 可读性

- 按[路线图 §5](../roadmap.md#5-团队流程) ①–⑥；新写的函数 ≤ 80 行、嵌套 ≤ 3 层。
- 结算计算放在 `domain/` 的纯函数中（TAX-01），其他切片只调用，不复制公式。
- 热点文件（`packages/core/src/application/trade-documents.ts` 等三个 `trade-documents.ts`）不改；若必须改，每个 PR 净增 ≤ 100 行并预先说明。
- 本切片：`http/index.ts` ≤ +5；`entry.ts`（97）≤ +3；`use-cases.ts` ≤ +3；服务文件 ≤ 300 行，超出按动作拆文件。

## 设计阶段质量项

- **UI**：`not_applicable`。页面在 TAX-04。
- **功能边界**：`applicable`。校验与编排在应用层；计算调用 TAX-01；存取调用 TAX-02。
- **性能计划**：`applicable`。由 TAX-05 T1–T6 计时。
- **类型**：`applicable`。契约用现有 schema 写法，前后端共用。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| 1–8 | `npx vitest run packages/core/test/application/tax-settlement.test.ts` | 本机 + CI | QA |
| 9 | `npx vitest run packages/infra/test/http/tax-settlement.test.ts` | 本机 + CI | QA |
| 门禁 | `npm run typecheck`、`npx biome ci .`、`npm run check:boundaries` | 本机 + CI | Reviewer |

## 设计自查

- [x] 1 事实断言有来源（见“现状”，按 `3b6e512`；开工时在实际 base 上重核行号）
- [x] 2 无进行中的冲突 PR（写入域见冲突域；与 INV-B、INV-C 切片不相交，迁移按 D685 串行）
- [x] 3 依赖与 [§11](../tax-design.md#11-切片d723) 一致
- [x] 4 规则、错误码与 [§4](../tax-design.md#4-规则表) 同名
- [x] 5 验收与 TAX-AC 编号对应
- [x] 6 共享单文件已列入冲突域
- [x] 7 “可读性”一节列出热点与净增
- [x] 8 设计阶段质量项四项已填
- [x] 9 证据要求逐条写明
- [x] 10 无钉版本；只用虚构数据
