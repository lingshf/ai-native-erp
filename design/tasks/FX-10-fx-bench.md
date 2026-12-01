# FX-10 外币：bench F1–F5（分两步：FX-10a、FX-10b）

- Sprint：S37 及以后（[外币设计 §12](../fx-design.md#12-性能问题-11d745)、[§15](../fx-design.md#15-切片问题-12des-4d747)；[S36 计划](S36.md#s36-期间决定) D745、D794）　建议分支：`fx-10a-fx-bench`、`fx-10b-fx-bench`
- **分步（D794，产品负责人）**：§15 只写了“F4 依赖 FX-07；F1 可在 FX-02 后先做”。现在 FX-02、FX-05 已合并，FX-06 在途，FX-07 等 FX-06。所以拆成两个 PR：
  - **FX-10a**：F1、F2、F5。依赖 FX-02、FX-04、FX-05，**全部已合并，现在可以派**。
  - **FX-10b**：F3、F4。依赖 FX-06（F3）与 FX-07（F4）**合并**；在同一个 `bench/fx.ts` 上追加场景。
- **迁移**：无，不占 D685 槽。
- 冲突域（逐个列文件）：
  - 新增：`packages/infra/bench/fx.ts`（场景与计时）、`packages/infra/bench/fx-fixture.ts`（夹具扩展）；
  - 修改：`.github/workflows/bench.yml`，照 `tax` 作业（`:169-200`）加一个 `fx` 作业（FX-10a 加作业，FX-10b 只改 `fx.ts`，不再动工作流）；
  - **不涉及**：产品代码；`trade-fixture.ts`、`trade-http.ts`（只读引用其导出）；`packages/web/`。
- 与在途工作的冲突：无。INV-15、FX-06、DEP-390 都不碰 `bench/`；DEP-390 若改 `bench.yml` 里的 action 版本，后合并的一方解冲突即可（只改不同行）。
- D695：不涉及网页打包。
- 类型：bench　优先级：P2

## 现状（main `21046cb`）

- 预算依据：热读 p95 ≤ 1 秒；≤ 100 行预览、确认各 p95 ≤ 2 秒（`design/product-guidelines.md:39-40`）。容量 100 万行 GL（`:41`）。
- 容量夹具：1,000 伙伴、100,000 未结项、100 行发票（`packages/infra/bench/trade-fixture.ts:9-14`）。
- 计时与生产 HTTP：4 次预热 + 24 个样本（`packages/infra/bench/trade-http.ts:35-36`），`startProduction`（`:118`）。
- 现有核对与账龄基准：`trade-http.ts:333`（`aging-current-100`）、`:380`（`gl-reconciliation`）；旧账核对基准 `bench/reconciliation.ts:56`。
- 写法范本：TAX-05 的 `bench/tax.ts`（`budget: null` 的记录方式、计时外复位）、`bench/tax-fixture.ts`（在 trade 夹具上用 SQL 直接写种子行，固定 ID 与时间）。
- 外币路由：`packages/infra/src/http/fx.ts`（`fx-rates` `:83`、`fx-rates/effective` `:101`、`fx-settings` `:114`）；外币发票走现有发票端点（FX-05）。

## 设计决定（产品负责人）

1. **夹具**（`fx-fixture.ts`）：在 trade 夹具之上，计时外用生产服务建 10 个虚构原币（`USD`、`JPY` 等），并写入每个原币 365 天的 `spot` 与 12 个月末的 `closing` 汇率，共 3,770 行；建 `fx_settings` 一版，以及一个外币现金科目（`USD`）。种子行用固定 `recorded_at`（`2026-01-01T00:00:00.000Z`）与 `bench-fx-<序号>` ID。形状校验断言币种数、汇率行数与设置版本。
2. **FX-10a 场景**：
   - **F1**：汇率页首屏读（`GET fx-rates` 首页 + 币种列表），以及单次 `GET fx-rates/effective`。p95 ≤ 1,000 ms。
   - **F2**：100 行 `USD` 销售发票的预览与确认。p95 各 ≤ 2,000 ms。每个确认样本用新的幂等键；确认后在计时外取消该发票，使下一个样本的状态相同。
   - **F5**：不另写场景。FX-10a 的 PR 在自己的 head 上手动触发一次 Bench 工作流，贴出 `trade-http`（`aging-current-100`、`gl-reconciliation`）、`bench`（报表）与 `reconciliation` 的结果，证明现有预算全部不变（FX-04 的空旁表 LEFT JOIN 已在 main 上）。
3. **FX-10b 场景**：
   - **F3**：在一张 100 行 `USD` 发票上做部分收款的预览与确认（夹具里先确认一张，计时外）。p95 各 ≤ 2,000 ms。每个确认样本之后在计时外取消该收款。
   - **F4**：用 SQL 直接写 100,000 条 `USD` 外币应收未结项，以及对应的 `fx_item_amounts`（与夹具发票对应），然后测 `items` 范围的重估预览与确认。`budget: null`，只记录数字。每个样本 i 用递增的期末日 Dᵢ（夹具预先写好对应 `closing` 汇率），确认后在计时外按 C = Dᵢ 取消，这样不会碰到 `FX_REVALUATION_DUPLICATE` 或 `FX_REVALUATION_NOT_LATEST`。
4. **成功断言**（计时外，每个样本）：HTTP 2xx 且契约解析通过。
   - F1：首页行数等于页长；`effective` 返回期望版本。
   - F2：100 行，凭证平衡，`journal_line_currency` 行数 = 原币行数。
   - F3：H 与已实现金额等于夹具的预期值。
   - F4：对象数 100,000，凭证张数 = ⌈控制行与对方行 / 500⌉ 的计划值，取消后各 U 桶恢复。
   - 任何一个失败，整个 bench 失败。
5. **预算**：F1 ≤ 1,000 ms；F2、F3 ≤ 2,000 ms；F4 `budget: null`。F4 若超过 2 秒，交 TL 决定预算（§12 `fx-design.md:399`），不由本片设阈值。

用户可见变化：无。

## 范围

FX-10a：夹具、F1、F2、`fx` 作业、F5 证据。FX-10b：F3、F4 场景，以及 F4 的未结项种子。

## 入口参数与异常

不适用：bench 无参数。

## 不在范围

产品代码与 trade 夹具本身的改动；报告币（FX-09）；网页打包。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1（FX-10a） | F1 p95 ≤ 1,000 ms；F2 预览、确认各 p95 ≤ 2,000 ms | bench JSON | Linux CI | FX-AC-21 |
| 2（FX-10a） | F5：本 PR head 上手动 Bench 运行中，`trade-http`、`bench`、`reconciliation` 各作业通过，预算与 main 相同（工作流里的预算常量无改动） | Bench 运行链接 | Linux CI | FX-AC-21 |
| 3（FX-10b） | F3 预览、确认各 p95 ≤ 2,000 ms | bench JSON | Linux CI | FX-AC-21 |
| 4（FX-10b） | F4 预览、确认分开报告，全部样本成功、统计值有限、`budget: null` | bench JSON | Linux CI | FX-AC-21 |
| 5 | 夹具形状断言与每样本成功断言执行且通过；场景结束后余额、U 桶回到场景开始前的值 | bench 运行 | Linux CI | bench 输出 |

## 性能考虑

本切片就是性能证据。F4 的数字交 TL 决定是否设预算（§12）。

## 可读性

- 按[路线图 §5](../roadmap.md#5-团队流程) ①–⑥；新写的函数 ≤ 80 行、嵌套 ≤ 3 层。
- `bench/fx.ts` ≤ 300 行，`bench/fx-fixture.ts` ≤ 250 行；“计时外准备 + 成功断言”每种动作一个共用函数；计时与统计复用 `trade-http.ts` 与 `tax.ts` 的导出，不复制。

## 设计阶段质量项

- **UI**：`not_applicable`。
- **功能边界**：`applicable`。只测，不改产品代码。
- **性能计划**：`applicable`。F1–F5。
- **类型**：`applicable`。用 FX 契约 schema 解析响应。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| 1、3–5 | `node packages/infra/bench/fx.ts`（Bench 工作流 `fx` 作业，`workflow_dispatch` 指定 PR head） | Linux CI | QA |
| 2 | 同一次 Bench 运行的 `trade-http`、`bench`、`reconciliation` 作业 | Linux CI | QA |

## 设计自查

- [x] 1 事实断言有来源（见“现状”，按 `21046cb`；开工时在实际 base 上重核行号）
- [x] 2 无迁移；无进行中的冲突 PR
- [x] 3 依赖与 [§15](../fx-design.md#15-切片问题-12des-4d747) 一致，分步见 D794
- [x] 4 预算与 §12 一致；F4 不设阈值
- [x] 5 验收与 FX-AC-21 对应
- [x] 6 共享单文件（`bench.yml`）已列入冲突域
- [x] 7 “可读性”一节列出行数上限
- [x] 8 设计阶段质量项已填
- [x] 9 证据要求逐条写明
- [x] 10 无钉版本；只用虚构数据
