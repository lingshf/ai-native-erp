# TAX-05 月度税结算：bench

- Sprint：S37 及以后（[税设计 §8](../tax-design.md#8-性能d722)）　依赖：TAX-03（可与 TAX-04 并行）　建议分支：`tax-05-tax-settlement-bench`
- 冲突域（逐个列文件）：
  - 新增：`packages/infra/bench/tax.ts`；
  - 修改：`.github/workflows/bench.yml`（照 `inventory` 作业 `:137-168` 加一个作业）；
  - **不涉及**：`trade-fixture.ts`、`trade-http.ts`（只读引用其导出）。
- 类型：bench　优先级：P2

## 现状（main `3b6e512`）

- 容量夹具 100 万行 GL（`packages/infra/bench/trade-fixture.ts:9-13`），税科目 2150、2160（`:119-120`），期间准入 `trade`、`tax`（`:112`）。
- 计时与生产 HTTP：`packages/infra/bench/trade-http.ts:35-36`（4 次预热 + 24 个样本）、`:118`（`startProduction`）。
- 指南：热读 p95 ≤ 1 秒；≤ 100 行预览、确认各 p95 ≤ 2 秒（`design/product-guidelines.md:39-40`）。

## 设计决定（产品负责人）

1. 夹具：在 trade 夹具上，计时外用生产服务存设置（新建虚构结算科目 `2170` 负债、控制 `TAX`、`taxLiabilities`；支付科目用夹具现有现金科目），再用 SQL 直接写入两个税期的税明细：税期 A 1,000 条、税期 B 10,000 条，按 100 个维度组分布，来源模块 `TRADE`（写对应 `receipts`）。形状校验断言条数与组数。
2. 场景：T1 预览 A；T2 确认 A；T3 预览、确认 B；T4 页首读（头寸 + 历史首 100）；T5 核对读；T6 支付预览、确认。
3. 复位：T2、T3 每个确认样本之后在计时外取消该结算单（只取消最后事件），明细被释放，下一样本状态相同；T6 每个支付确认之后在计时外取消。
4. 成功断言（计时外，每个样本）：HTTP 2xx 且契约解析通过；T1 组数 100、明细数 1,000；T2 事件类型 `statement`、凭证行 101；T6 应缴按金额变化；任何一个失败则整个 bench 失败。
5. 预算：T4、T5 p95 ≤ 1,000 ms；T6 各 p95 ≤ 2,000 ms；T1–T3 `budget: null`，记录数字。

用户可见变化：无。

## 导航与历史

不适用。

## R3 对话框

不适用。

## 夹具时间与 ID

种子行用固定 `recorded_at`（`2026-01-01T00:00:00.000Z`）与 `bench-tax-<序号>` ID；被测请求用生产时钟。

## 范围

夹具扩展、六个场景、作业。

## 入口参数与异常

不适用：bench 无参数。

## 不在范围

trade 夹具本身的改动。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1（TAX-AC-20） | T4、T5 p95 ≤ 1,000 ms；T6 预览、确认各 p95 ≤ 2,000 ms | bench JSON | Linux CI | bench 输出 |
| 2（TAX-AC-20） | T1–T3 全部样本成功、统计值有限、`budget: null` | bench JSON | Linux CI | bench 输出 |
| 3 | 夹具形状断言与每样本成功断言执行且通过；场景结束后头寸回到场景开始前的值 | bench 运行 | Linux CI | bench 输出 |

## 性能考虑

- 本切片就是性能证据；T1–T3 的数字交 TL 决定是否定预算（[§8](../tax-design.md#8-性能d722)）。

## 可读性

- 按[路线图 §5](../roadmap.md#5-团队流程) ①–⑥；新写的函数 ≤ 80 行、嵌套 ≤ 3 层。
- 结算计算放在 `domain/` 的纯函数中（TAX-01），其他切片只调用，不复制公式。
- 热点文件（`packages/core/src/application/trade-documents.ts` 等三个 `trade-documents.ts`）不改；若必须改，每个 PR 净增 ≤ 100 行并预先说明。
- 本切片：`bench/tax.ts` ≤ 300 行；每个场景函数 ≤ 80 行；“计时外准备 + 成功断言”每种动作一个共用函数。

## 设计阶段质量项

- **UI**：`not_applicable`。
- **功能边界**：`applicable`。只测，不改产品代码。
- **性能计划**：`applicable`。T1–T6。
- **类型**：`applicable`。用 TAX-03 契约 schema 解析响应。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| 1–3 | `node packages/infra/bench/tax.ts`（Bench 工作流新作业） | Linux CI | QA |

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
