# FX-01 外币：纯函数

- Sprint：S37 及以后（[外币设计](../fx-design.md)；[S36 计划](S36.md#s36-期间决定) D684）　依赖：FX-DES 合并（可与 FX-02 并行）　建议分支：`fx-01-fx-domain`
- 冲突域（逐个列文件）：
  - 新增：`packages/core/src/domain/fx.ts`；在 `packages/core/src/domain/index.ts` 追加一行导出；
  - 新增测试：`packages/core/test/domain/fx.test.ts`；`scripts/test-shard-weights.json` 追加一行（与其他改权重的切片按合并顺序串行）；
  - **不涉及**：存储、迁移、应用层、HTTP、页面。
- 类型：领域纯函数　优先级：P2

## 现状（main `15c7a5b`）

- 没有外币代码；`TradeCalculationInput` 校验原币 = 会计币（`packages/core/src/domain/trade-calculation-input.ts:35-40`），本切片不改它（FX-05 放开）。
- 领域模块统一在 `packages/core/src/domain/index.ts:1-9` 导出。

## 设计决定（产品负责人）

按 [外币设计](../fx-design.md) 落实，不新增决定：
- 换算公式与舍入 [§5.1](../fx-design.md#5-单据与过账问题-3)（D734）：`acc = round(txn × rate_e8 × 10^accScale ÷ (factor × 10^8 × 10^txnScale))`，半数远离零；逐行、逐构成换算，合计 = 各行之和；
- 取数选择 [§4.2](../fx-design.md#42-汇率表)（D732）：同类型、同原币，生效日 ≤ 业务日的最近一天、该天最高版本；
- 部分结算份额 [§6.2](../fx-design.md#62-部分结算的已实现差额d736)（D736）：H 累计配额、U 按剩余比例，尾次吃尽；
- 重估增量 [§7.2](../fx-design.md#72-计算连续增量标准方法)：增量 = 目标 − 当前；多段按原币剩余份额分摊，尾差给最大段。

## 用户可见变化

无。

## 范围

导出以下纯函数（名称可微调，语义不变）：

| 函数 | 输入 | 输出 |
| --- | --- | --- |
| `parseRate` | 十进制文本 | `rate_e8`（bigint）或问题：非正数、> 8 位小数、非数字 |
| `convertToAccounting` | 原币 minor、原币精度、会计币精度、`rate_e8`、`factor` | 会计币 minor；精度不在 0–4 或因子不在 {1,10,100,1000,10000} 时报问题 |
| `convertLines` | 行 × 构成（净额、可抵扣税、进费用税） | 每行各构成会计币与合计 |
| `selectRate` | 候选汇率列表、类型、原币、业务日 | 选中版本或 `missing` |
| `settlementShares` | G、H₀、A₀、a、U₀、R₀、P | H 份额、U 份额、已实现差额 |
| `revaluationDelta` | 原币余额、期末汇率、当前会计币基准、各段原币剩余 | 目标、增量、各段分摊 |

## 入口参数与异常

- 金额一律 `bigint`；结果为可辨识联合（`{ ok: true, … } | { ok: false, issue }`），不抛错。
- 溢出（结果超出 `±9007199254740991`，同 `004-journals.sql:49-50`）返回 `overflow` 问题。

## 不在范围

存储与 HTTP（FX-02）；单据、结算、重估流程（FX-05..07）；报告币（FX-09）。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 例 1：1,000.00 与 200.00 USD、0.91234567、因子 1 → 91235、18247，合计 109482（直接换算合计得 109481，测试同时断言二者不同） | 单元测试 | Linux CI | FX-AC-1 |
| 2 | 例 2：10,000 JPY（精度 0）、0.61234567、因子 100 → 6123 | 单元测试 | Linux CI | FX-AC-1 |
| 3 | 负数对称：`convert(-x) = -convert(x)`；半数远离零 | 单元测试 | Linux CI | FX-AC-1 |
| 4 | 拒绝：9 位小数、0 或负汇率、因子 3、精度 5 | 单元测试 | Linux CI | FX-AC-1 |
| 5 | 取数：§4.4 例两个业务日分别选版本 1、2；业务日早于所有生效日 → `missing`；类型不同不被选中 | 单元测试 | Linux CI | FX-AC-2 |
| 6 | 例 3：第一次收款 H 36000、U 800、已实现 1200；第二次 H 54000、U 3000、已实现 3000；结清后 H、U 剩余 0 | 单元测试 | Linux CI | FX-AC-7 |
| 7 | 例 3 重估：剩余 600.00 USD、0.95、当前 55200 → 目标 57000、增量 1800；连续两次同汇率增量 0 | 单元测试 | Linux CI | FX-AC-11 |
| 8 | 三段分摊：增量 100、剩余 1:1:1 → 33、33、34 给最大段（并列取第一段）；合计等于增量 | 单元测试 | Linux CI | FX-AC-11 |
| 9 | 溢出返回问题，不抛错 | 单元测试 | Linux CI | 本切片 |

## 性能考虑

- 每次换算 O(1)；分摊 O(段数)。整体预算由 FX-10 覆盖。

## 可读性

- 按[路线图 §5](../roadmap.md#5-团队流程) ①–⑥；新写的函数 ≤ 80 行、嵌套 ≤ 3 层。
- 换算与舍入只放在 `packages/core/src/domain/fx.ts`；其他切片只调用，不复制公式。
- 汇率精度（`10^8`）、允许的因子、币种精度上限用具名常量，不写魔法数。
- 热点文件（三个 `trade-documents.ts`）不改。
- 本切片：新文件 ≤ 250 行。

## 设计阶段质量项

- **UI**：`not_applicable`。只加 core 纯函数。
- **功能边界**：`applicable`。只计算，不读写。
- **性能计划**：`not_applicable`。由 FX-10 端到端覆盖。
- **类型**：`applicable`。金额与汇率 `bigint`；结果为可辨识联合。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| 1–9 | `npx vitest run packages/core/test/domain/fx.test.ts` | 本机 + CI | QA |
| 门禁 | `npm run typecheck`、`npx biome ci .`、`npm run check:boundaries` | 本机 + CI | Reviewer |

## 设计自查

- [x] 1 事实断言有来源（见“现状”，按 `15c7a5b`；开工时在实际 base 上重核行号）
- [x] 2 无进行中的冲突 PR（只新增文件；`domain/index.ts` 与 TAX-01 各加一行，按合并顺序处理）
- [x] 3 依赖与 [§15](../fx-design.md#15-切片问题-12des-4d747) 一致
- [x] 4 公式与例子与 §5.1、§6.2、§7.2 同值
- [x] 5 验收与 FX-AC 编号对应
- [x] 6 共享单文件已列入冲突域
- [x] 7 “可读性”一节列出热点与净增
- [x] 8 设计阶段质量项四项已填
- [x] 9 证据要求逐条写明
- [x] 10 无钉版本；只用虚构数据
