# TAXORDER-01 税务结算单测试依赖执行顺序（S43）

- Sprint：[S43](S43.md) 第 3 项（D954，P2 测试稳定性）。来源：#688（FLAKE-14）PR 正文“已知问题”一节；候选登记在 [S42 候选](S42.md)。
- 基线：main `bffa684`。不加迁移；只改测试与测试支持文件。若根因在产品代码，停下报 PO，按产品缺陷另定范围。

## 问题

`packages/core/test/application/tax-statement-outcome.test.ts` 的结果依赖执行顺序：

- 在 `5ad0913` 的分片组成下，本地 `shuffle:2` 跑 6 次有 2 次出现 19 条失败（哈希不符；9 条 FOREIGN KEY；1 条 TaxSettlementError）。
- 单进程跑整个 `core/test/application` 目录时有 18 条失败。
- 默认顺序与默认分片下通过，所以 Full 通常是绿的；但任何改变执行顺序或分片成员的 PR 都可能踩到。

**待证假设**（修复前须先用验收 1 证实或排除，不得直接按假设改）：
- 该文件用模块级计数器模拟 `randomUUID`（第 21–25 行），`beforeEach` 把计数器重置为 1,000,000（第 27–29 行），注释说明“模板占用最前面的 id，每个用例从同一点继续”。若模板（`useTaxSettlementApp`）的建立时机随顺序变化，或同一进程中别的文件先消耗了计数器、共享了模板，则 id 会与基准夹具 `fixtures/tax-06-base.json` 记录的不一致，或与已有行冲突。
- 同目录其他文件可能共享同一 SQLite 模板或模块状态（`infra/test/support/tax-settlement-app.ts`）。

## 设计（D961）

- **先复现、再定位**：在本 PR 实际 base 上用固定 seed 复现（验收 1），并找出最小的“前置文件或用例 + 本文件”组合。
- **修复方向**：让每个用例的 id 序列与数据库状态只取决于该用例自身，不取决于之前执行了什么。具体做法由开发按定位结果选定，例如每个用例从全新模板副本开始、在模板建立后再固定计数器起点、或把夹具比较改为与 id 无关的口径。
- **约束**：
  - 不放宽断言、不删用例、不改基准夹具里的业务数值；若必须重新生成夹具（例如只因 id 口径改变），PR 写明生成命令，并逐项说明业务字段（金额、科目、期间）不变。
  - 不加超时、不加重试（D11）。
  - 不靠调整分片权重或固定执行顺序来“修好”。

## 冲突域

- core 测试：`core/test/application/tax-statement-outcome.test.ts`、同目录 `tax-statement-cases.ts`、`tax-base-rows.ts`、`fixtures/tax-06-base.json`。
- infra 测试支持：`infra/test/support/tax-settlement-app.ts`（只在定位结果需要时改；改动须保持其他调用方的行为，并在 PR 中列出调用方与各自的通过结果）。
- 不碰：产品代码、迁移、`scripts/test-shard-weights.json`（除非新增测试文件，此时只追加）。
- 与 FAMA-20/21、TBLINK-01、FLAKE-16 无交集，可并行。

## 验收标准

| 编号 | 验收 | 证据 |
| --- | --- | --- |
| 1 | 修复前：在本 PR 实际 base 上，以 `--sequence.shuffle --sequence.seed=<N>` 或单进程跑整个目录复现失败，记录 seed、命令、失败条数与前三条错误；给出最小组合 | PR 正文原文 |
| 2 | 修复后：同一命令、同一 seed 全部通过；另跑 seed 1–10 各一次，全部通过 | PR 正文原文 |
| 3 | 单进程跑整个 `core/test/application` 目录：0 条失败（修复前为 18 条） | PR 正文原文 |
| 4 | 默认配置下该文件单独跑与在默认分片中跑都通过；断言数与用例数不减少（列出修复前后的用例数） | PR 正文 + CI |
| 5 | 若改了 `tax-settlement-app.ts`：所有调用方测试通过，列出文件名 | CI |
| 6 | 若重新生成夹具：写明生成命令；diff 中业务字段不变，只有 id 类字段变化 | PR 正文 |
| 7 | 可读性常设门槛（D940），PR 列出改动文件中最长的三个文件与三个函数 | PR |

## 不在范围

- 税务结算的产品行为；其他测试文件的顺序依赖（如发现，登记为候选，不在本项修）。
