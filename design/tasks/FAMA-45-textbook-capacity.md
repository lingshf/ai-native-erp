# FAMA-45 教材样例容量：上限 40 → 60、去掉写死样例数、拆分走查慢测（S60 候选，草稿）

- 草稿，PO 提议；决定号待 S60 规划编号。背景与取舍见 [S60-candidates.md §1](S60-candidates.md#1-样例上限-40-之后的处理先于任何新样例)。
- 基线：S59 全部合并后的 main（预计样例 40）。开工时实测，与本文不符时停下报 PO（规则 18）。
- 不加样例、不加页面、不加迁移、不改产品行为。独立 QA：**不需要**（无用户可见变化）；代码评审需要。

## 范围

1. `packages/core/src/contracts/demo-textbook.ts`：`textbookCatalogueSchema.samples` 的 `.max(40)` 改为 `.max(60)`。注释改为说明这是响应体大小的防护，并写明到 60 时重新评估教材页分组。其他上限（`hosts` 200、每家公司 20、生成 3 家）不动。
2. 写死的样例数：
   - `git grep -n -E "toHaveLength\((38|39|40)\)|\b40 个样例|40 samples"` 等，开工时列出全部命中，写进 PR。
   - 测试改为与 `textbookCatalogue.length` 比较；只在目录单元测试里留一处显式数字（当前 40），新增样例时只改这一处。
   - `docs/user/teaching-samples.md` 的样例数行保留，后续样例项仍需同步。
3. 走查慢测拆分：
   - `textbook-walkthrough-fa-gui.slow.test.ts` 与 `textbook-walkthrough-ma-gui.slow.test.ts` 各拆成两条用例，按编号区间划分；拆分点由实测耗时决定，两段大致均分。
   - 走查辅助函数与步骤不变，只改分组。
   - 测试名列出所含样例，与现有写法一致。
   - 两个文件都遵守 ≤ 250 行；超出时把共用部分移到 `infra/test/support/`。
4. 分片权重：新增或改名的测试文件要同步 `scripts/test-shard-weights.json`（`node scripts/ci.ts weights-check`）。

## 冲突域

教材契约 `demo-textbook.ts`、教材相关测试（`demo-textbook.test.ts`、FA/MA 走查慢测与辅助函数）、分片权重。与 FAMA-46/47 的教材共享面相交，所以**本项先合并**，两个样例项在其后 rebase。

## 验收

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 契约上限为 60；构造 61 个样例的响应时，校验失败 | 契约单元测试 |
| 2 | 除目录单元测试的一处外，仓内测试不再写死样例数（附 grep 结果） | PR 附 grep 输出 |
| 3 | 走查慢测拆分前后覆盖的样例集合相同（FA 22 个、MA 18 个，每个样例仍被打开并核对） | 慢测名单对照 |
| 4 | 拆分后每条走查用例在 CI 上实测耗时都低于现有 90 s 上限；PR 记录各用例耗时与所在 run 链接 | CI 日志 |
| 5 | `weights-check`、`biome ci`、预检与 Full 通过 | CI |
