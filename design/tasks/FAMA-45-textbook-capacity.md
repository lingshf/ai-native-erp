# FAMA-45 教材样例容量：上限 40 → 60、去掉写死样例数、拆分 FA 走查慢测

- S60 第 ① 项（[S60](S60.md#有序-backlogd1132)），设计决定 D1134（PO 提议，待评审）。
- 基线：main `181f40c`。下面凡描述现有代码的句子都附该提交上核对过的 `path:line`（规则 18）；开工时与本文不符，停下报 PO。
- 不加样例、不加页面、不加迁移、不改产品行为。独立 QA：**不需要**（没有用户可见变化；评审核对测试覆盖的样例集合不变）。代码评审需要。
- **最先合并**：FAMA-46、FAMA-47 在本项合并后 rebase。

## 现状（main `181f40c`）

- 教材目录响应契约：`packages/core/src/contracts/demo-textbook.ts:99` `samples: z.array(textbookSampleSchema).max(40)`；第 95–97 行的注释记录 FAMA-24（D992）把原上限 20 改为 40，只列到 FA-13（D1046）。样例已有 40 个（FA-1..22、MA-18 为最后一个）。
- 不受影响的上限：`sampleId` 允许编号到 99；`textbookHostSchema.samples.max(20)`（第 91 行）与一键生成 3 家公司只约束过账样例，计算器样例不占。
- 写死的样例数（`git grep -n -E "\b40\b"` 在测试与手册中筛出）：
  1. `packages/infra/test/http/demo-textbook.test.ts:148` `expect(catalogue.samples).toHaveLength(40)`；
  2. `packages/web/test/ledger-ratio-analysis-page.test.tsx:105` 教材链接 `toHaveLength(40)`；
  3. `packages/infra/test/http/companies-textbook-gui.slow.test.ts:152` 教材表行数 `1 + 40`；
  4. `docs/user/teaching-samples.md:66` “FAMA-44 起样例共 40 个（教材契约上限）”。
- 走查慢测：
  - FA：`packages/infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts` 共 50 行；第 19 行一条用例，先 FA-1 起草、再 FA-3..22、最后 FA-2 填入（`fillFa2`，第 48 行），期限 `90_000`（第 50 行）。CI 实测 **46.7 s**（Full 48705406311 browser shard 6，job 149715139800），平均约 2.1 s / 样例。
  - MA：`textbook-walkthrough-ma-gui.slow.test.ts:140` 一条用例走完 MA-1..18，期限在第 166 行；同一 job 实测 **14.3 s**。按同样速度，MA 到 60 个样例前不会接近期限，**本项不拆 MA**。
- 分片权重：`scripts/test-shard-weights.json` 中 FA 走查 14,245，MA 走查 6,082。

## 范围

1. **上限**：`demo-textbook.ts:99` 的 `.max(40)` 改为 `.max(60)`。第 95–97 行注释改为两句：这是响应体大小的防护，不是产品规则；到 60 时重新评估教材页是否按 FA / MA 与章节分组（D1134）。其他上限不动。
2. **写死的样例数**：
   - 第 2、3 处改为与目录本身的长度比较（`textbookCatalogue.length`，与 `demo-answer-cases-ledger.ts`、`demo-ai-answer-limit.test.ts` 已有的导入方式一致），断言意义不变：比率页列出全部样例链接、教材表行数为表头 + 全部样例。
   - 只在**一处**保留显式数字 40：第 1 处 `demo-textbook.test.ts:148`（`packages/core/test/` 下没有目录单元测试，`git ls-files packages/core/test` 无 `catalogue` / `textbook` 命中，不为此新建文件），旁边注释“新增样例时只改这里与手册样例数行”。
   - `docs/user/teaching-samples.md:66` 的样例数行保留（面向读者），追加一句“FAMA-45 起教材契约上限为 60”。之后的样例项仍需同步这一行。
   - 开工时重跑 `git grep -n -E "\b40\b|toHaveLength\(40\)|40 个样例|40 samples"`，把全部与样例数有关的命中列进 PR 正文；发现本文未列的，同样改为单一来源并报 PO（规则 18）。
3. **FA 走查拆分**：
   - 拆成两条用例，按现有顺序切一刀：第一条 FA-1 起草、FA-3..FA-11；第二条 FA-12..FA-22、FA-2 填入。两条用例各自 `teachingOn`、`expectTheme` 并保留只读守卫（`suite.guard()`），其余步骤与参数不变。切点可按实测耗时前后挪动一两个样例，使两段大致均分；PR 写明理由。
   - 测试名列出所含样例，沿用现有写法（“financial accounting with the keyboard only: …”）。
   - 后续 FA 样例只加到第二条用例末尾（FA-2 之前）；某条用例实测超过 60 s 时，下一个样例项先再切一刀。
   - 文件仍 ≤ 250 行；不新建文件。
4. **分片权重**：不新建、不改名测试文件，所以 `scripts/test-shard-weights.json` 不变；仍跑 `node scripts/ci.ts weights-check` 确认。

## 冲突域

- **专属**：上面四处样例数、`demo-textbook.ts:95–99`、FA 走查慢测文件。
- **教材共享面（最先合并）**：与 FAMA-46、FAMA-47 相交。
- **不改**：`scripts/test-shard-weights.json`；产品代码中除上限数字与注释外的任何内容；MA 走查慢测；`vitest.config.ts`；CI。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 契约上限为 60：60 个样例的目录通过校验，61 个失败 | 契约单元测试 |
| 2 | 除 `demo-textbook.test.ts` 的一处外，测试中不再写死样例数；PR 附开工与完成时两次 grep 输出 | PR 正文 |
| 3 | 拆分前后 FA 走查覆盖的样例与核对的数字完全相同（22 个，FA-2 仍为填入）；MA 走查不变 | diff + 测试名对照 |
| 4 | 两条 FA 用例在 CI 上的实测耗时都记入 PR（run 与 job 链接），各自都在 90 s 期限内；期限不改 | CI 日志 |
| 5 | 首屏、全部路由与 chunk ±0 | bundle-measure |
| 6 | 最终 head 的 exact-head Full 全绿（D1133 口径：改了测试） | Full run 链接 |
| 7 | [S60 DoD](S60.md#dod三份任务书共用逐条勾选后才能请求合并) 逐条勾选（不适用项写理由） | PR 正文 |

## 不在范围

教材页分组、筛选或分页；MA 走查拆分；放宽或收紧任何测试期限；新样例。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1134 | FAMA-45 教材样例容量：<br>① 教材目录响应契约的样例上限 40 → 60，注释写明它是响应体大小的防护、到 60 时重新评估教材页分组；其他上限不动；<br>② 测试中写死的样例数改为与目录长度比较，只在 `demo-textbook.test.ts` 一处保留显式样例数；手册样例数行保留并由样例项同步；<br>③ 只拆 FA 走查慢测（CI 46.7 s / 22 个样例），按现有顺序切成两条用例并大致均分，期限 90 s 不变；MA（14.3 s）不拆；某条用例超过 60 s 时下一个样例项先再切；<br>④ 首屏与全部 chunk ±0；独立 QA 不需要，评审核对覆盖不变；<br>⑤ 本项最先合并，FAMA-46、FAMA-47 在其后 rebase | 设计（PO 提议） | 本文；S60 D1132；S59 已知缺口第 7 条；D992；D1041 |
