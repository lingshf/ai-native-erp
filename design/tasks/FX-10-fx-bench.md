# FX-10 外币：bench F1–F5（分两步：FX-10a、FX-10b）

- Sprint：S37 及以后（[外币设计 §12](../fx-design.md#12-性能问题-11d745)、[§15](../fx-design.md#15-切片问题-12des-4d747)；[S36 计划](S36.md#s36-期间决定) D745、D794）　建议分支：`fx-10a-fx-bench`、`fx-10b-fx-bench`
- **分步（D794，产品负责人）**：§15 只写了“F4 依赖 FX-07；F1 可在 FX-02 后先做”。现在 FX-02、FX-05 已合并，FX-06 在途，FX-07 等 FX-06。所以拆成两个 PR：
  - **FX-10a**：F1、F2、F5。依赖 FX-02、FX-04、FX-05，**全部已合并，现在可以派**。
  - **FX-10b**：F3（D810 起只交 F3；F4 移到 [FX-11](FX-11-fx-revaluation-performance.md)，下文 F4 的规格留作 FX-11 的依据，不是 FX-10b 的交付）。依赖 **FX-10a 合并**（夹具、`bench/fx.ts`、`fx` 作业都由它落地，FX-10b 只在其上追加），以及 FX-06（F3）与 FX-07（F4）**合并**。三者都合并后才能派；F4 尤其以 FX-10a 为前提。
- **迁移**：无，不占 D685 槽。
- 冲突域（逐个列文件）：
  - 新增：`packages/infra/bench/fx.ts`（场景与计时）、`packages/infra/bench/fx-fixture.ts`（夹具扩展）；
  - 修改：`.github/workflows/bench.yml`，照 `tax` 作业（`:169-199`）加一个 `fx` 作业，两个步骤：`node packages/infra/bench/fx.ts`，以及旧账核对基准 `node packages/infra/bench/reconciliation.ts artifacts/ci/fx-legacy-reconciliation.json`（该文件在 main 上存在但没有任何作业运行它，评审 #552；输出参数见 `reconciliation.ts:118-119`）；上传 `artifacts/ci/fx*.json`；`timeout-minutes: 30`（核对基准先导入 100 万行虚构旧账，再跑三轮、每轮守在 96 秒内，`:96`）。FX-10a 加作业，FX-10b 只改 `fx.ts`、`fx-fixture.ts`，不再动工作流；
  - **不涉及**：产品代码；`trade-fixture.ts`、`trade-http.ts`、`reconciliation.ts`（只读引用或原样运行）；`packages/web/`。
- 与在途工作的冲突：无。INV-15、FX-06、DEP-390 都不碰 `bench/`；DEP-390 若改 `bench.yml` 里的 action 版本，后合并的一方解冲突即可（只改不同行）。
- D695：不涉及网页打包。
- 类型：bench　优先级：P2

## 现状（main `21046cb`）

- 预算依据：热读 p95 ≤ 1 秒；≤ 100 行预览、确认各 p95 ≤ 2 秒（`design/product-guidelines.md:39-40`）。容量 100 万行 GL（`:41`）。
- 容量夹具：1,000 伙伴、100,000 未结项、100 行发票（`packages/infra/bench/trade-fixture.ts:9-14`）。
- 计时与生产 HTTP：4 次预热 + 24 个样本（`packages/infra/bench/trade-http.ts:35-36`），`startProduction`（`:118`）。
- 现有核对与账龄基准：`trade-http.ts:333`（`aging-current-100`）、`:380`（`gl-reconciliation`），在 `trade-http` 作业（`bench.yml:105`）；报表与报表核对在 `bench` 作业（`:27`，`reports.ts` 的 `reports/reconciliation` `:473`）。旧账核对基准 `bench/reconciliation.ts`（用 `checkLegacyReconciliation`，经 trade 报表仓储，`:10`）**不在任何作业里**；工作流现有作业只有 `bench`、`trade-http`、`inventory`、`tax`、`migration-rehearsal`。
- 写法范本：TAX-05 的 `bench/tax.ts`（`budget: null` 的记录方式、计时外复位）、`bench/tax-fixture.ts`（在 trade 夹具上用 SQL 直接写种子行，固定 ID 与时间）。
- 外币路由：`packages/infra/src/http/fx.ts`（`fx-rates` `:83`、`fx-rates/effective` `:101`、`fx-settings` `:114`）；外币发票走现有发票端点（FX-05）。

## 设计决定（产品负责人）

1. **夹具**（`fx-fixture.ts`）：在 trade 夹具之上，计时外用生产服务建 10 个虚构原币（`USD`、`JPY` 等），并写入每个原币 365 天的 `spot` 与 12 个月末的 `closing` 汇率，共 3,770 行（FX-10a）；F4 专用的 28 个 `USD` `closing` 日期由 FX-11 随 F4 加入（见 F4，D810），FX-10b 不加；建 `fx_settings` 一版，以及一个外币现金科目（`USD`）。种子行用固定 `recorded_at`（`2026-01-01T00:00:00.000Z`）与 `bench-fx-<序号>` ID。形状校验断言币种数、汇率行数与设置版本。
2. **FX-10a 场景**：
   - **F1**：汇率页首屏读（`GET fx-rates` 首页 + 币种列表），以及单次 `GET fx-rates/effective`。p95 ≤ 1,000 ms。
   - **F2**：100 行 `USD` 销售发票的预览与确认。p95 各 ≤ 2,000 ms。每个确认样本用新的幂等键；确认后在计时外取消该发票，使下一个样本的状态相同。
   - **F5**：不另写场景。FX-10a 的 PR 在自己的 head 上手动触发一次 Bench 工作流，贴出 `trade-http` 作业（`aging-current-100`、`gl-reconciliation`）、`bench` 作业（报表与 `reports/reconciliation`）的结果，以及新 `fx` 作业里旧账核对基准步骤的结果，证明现有预算全部不变（FX-04 的空旁表 LEFT JOIN 已在 main 上）。没有名为 `reconciliation` 的作业，不得引用。
3. **FX-10b 场景**（F3 由 FX-10b 交付；F4 由 FX-11 交付，D810）：
   - **F3**：在一张 100 行 `USD` 发票上做部分收款的预览与确认（夹具里先确认一张，计时外）。p95 各 ≤ 2,000 ms。每个确认样本之后在计时外取消该收款。
   - **F4**：用 SQL 直接写 100,000 条 `USD` 外币应收未结项，以及对应的 `fx_item_amounts`（与夹具发票对应），然后测 `items` 范围的重估预览与确认。`budget: null`，只记录数字。**F4 日期**：4 次预热 + 24 个样本共 28 次确认，每次用不同的期末日。F4 夹具（FX-11 交付）预先写 28 个严格递增、逐日相连的 `USD` `closing` 汇率 D₁…D₂₈，全部落在夹具最后业务日期之后、同一个对 `trade` 开放的期间内（与 F1 的 12 个月末汇率分开，不复用）。第 i 次（预热在前）预览与确认都用 Dᵢ；确认后在计时外按 C = Dᵢ 取消，下一次用 Dᵢ₊₁ > Dᵢ，所以不会碰到 `FX_REVALUATION_DUPLICATE` 或 `FX_REVALUATION_NOT_LATEST`。形状校验断言 28 个日期互不相同且严格递增。**例外（D816 60 s 分支）**：若 FX-11 试跑中有确认样本会达到每样本 60 s 上限，FX-11 只恢复不确认的 F4 预览（保留 100,000 项基数，不含累积 U 与重估历史），完整 F4 由 FX-12 恢复。
   - **F4 对象构造（D797）**：100,000 个未结项分到 K = 1,000 个不同的维度键（每键 100 个），全部是单段原币余额、同一控制科目，期末汇率高于基准，使每个对象都是同向收益。这样按 D772 的打包器（`domain/fx-revaluation.ts:107-226`）：每个（控制科目，维度键）是一个不拆分的单位，单位行 = 控制行 + 收益对方行（同号不出损失行），共 2 行，且各单位维度键不同、对方行不合并；单位不跨凭证、加入后超过 500 行才另起，所以每张凭证恰好 250 个单位、500 行，共 **4 张**。若夹具给不出 1,000 个合法维度键，取能给的 K，预期张数 ⌈K / 250⌉，构造不变。
4. **成功断言**（计时外，每个样本）：HTTP 2xx 且契约解析通过。
   - F1：首页行数等于页长；`effective` 返回期望版本。
   - F2：100 行，凭证平衡，`journal_line_currency` 行数 = 原币行数。
   - F3：H 与已实现金额等于夹具的预期值。
   - F4（按 D772 的判定，不用 ⌈行数 / 500⌉ 估算）：对象数 100,000；凭证张数等于上面的构造值（K = 1,000 时为 4）；每张凭证 ≤ 500 行且借贷平衡；每个（控制科目，维度键）在本次运行的凭证里恰好出现一次且不跨凭证；控制行增量合计 = 写入的 U 增量合计；收益对方行合计 = 控制行合计、损失对方行不存在；取消后各 U 桶恢复。
   - 任何一个失败，整个 bench 失败。
5. **预算**：F1 ≤ 1,000 ms；F2、F3 ≤ 2,000 ms；F4 `budget: null`。**D810：FX-10b 只交 F3**；F4 本机实测超出（预览 p95 18.6 s，确认超过 60 s），连同代码与判定移到 [FX-11](FX-11-fx-revaluation-performance.md)，在那里先修重估性能、再按本节规格恢复：预览 2,000 ms 由 FX-11 达标；确认在 FX-11 中 `budget: null`、记录 p95，2,000 ms 由 FX-12 达标（D816）。F4 若超过 2 秒，交 TL 决定预算（§12 `fx-design.md:399`），不由本片设阈值。

用户可见变化：无。

## 范围

FX-10a：夹具、F1、F2、`fx` 作业、F5 证据。FX-10b：F3 场景。FX-10b 交接时还须：把本机 F4 分支 `lingshf-fx-10b-f4` 推到 origin（FX-11 合并前不删），在 PR 正文与交接中写明它的精确 SHA、F4 代码所在文件与 D810 那次 F4 运行的原始数字（D810，见 FX-11“F4 代码的来源”）。F4 场景与种子由 FX-11 交付。

## 入口参数与异常

不适用：bench 无参数。

## 不在范围

产品代码与 trade 夹具本身的改动；报告币（FX-09）；网页打包。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1（FX-10a） | F1 p95 ≤ 1,000 ms；F2 预览、确认各 p95 ≤ 2,000 ms | bench JSON | Linux CI | FX-AC-21 |
| 2（FX-10a） | F5：本 PR head 上手动 Bench 运行中，`trade-http`、`bench` 两个作业通过，新 `fx` 作业的旧账核对基准步骤通过（`checkMs` < 96,000），预算与 main 相同（工作流里已有的预算常量无改动） | Bench 运行链接 | Linux CI | FX-AC-21 |
| 3（FX-10b） | F3 预览、确认各 p95 ≤ 2,000 ms | bench JSON | Linux CI | FX-AC-21 |
| 4（FX-11 交付，不属 FX-10b，D810；FX-11 验收 2 加预览预算，确认预算由 FX-12 加；按 D816 60 s 分支，完整 F4 可能改由 FX-12 交付，见上文 F4 例外） | F4 预览、确认分开报告，全部样本成功、统计值有限、`budget: null`；28 个期末日互不相同且严格递增；每次确认的凭证满足 D772 判定（构造值张数、每张 ≤ 500 行且平衡、单位不拆分、增量合计相符） | bench JSON | Linux CI | FX-AC-21、D797 |
| 5 | 夹具形状断言与每样本成功断言执行且通过；场景结束后余额、U 桶回到场景开始前的值 | bench 运行 | Linux CI | bench 输出 |

## 性能考虑

本切片就是性能证据。F4 的数字已交 TL，TL 定预算各 2,000 ms（D810）：预览由 FX-11 达标并恢复 F4，确认由 FX-12 达标（D816）。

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
| 1、3、5（4 由 FX-11 取证，D810） | `node packages/infra/bench/fx.ts`（Bench 工作流 `fx` 作业，`workflow_dispatch` 指定 PR head） | Linux CI | QA |
| 2 | 同一次 Bench 运行的 `trade-http`、`bench` 作业与 `fx` 作业的旧账核对步骤 | Linux CI | QA |

## 设计自查

- [x] 1 事实断言有来源（见“现状”，按 `21046cb`；开工时在实际 base 上重核行号）
- [x] 2 无迁移；无进行中的冲突 PR
- [x] 3 依赖与 [§15](../fx-design.md#15-切片问题-12des-4d747) 一致，分步见 D794
- [x] 4 预算与 §12 一致；F4 移到 FX-11，预算见 D810
- [x] 5 验收与 FX-AC-21 对应
- [x] 6 共享单文件（`bench.yml`）已列入冲突域
- [x] 7 “可读性”一节列出行数上限
- [x] 8 设计阶段质量项已填
- [x] 9 证据要求逐条写明
- [x] 10 无钉版本；只用虚构数据
