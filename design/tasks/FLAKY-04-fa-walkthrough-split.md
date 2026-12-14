# FLAKY-04：FA 键盘走查第一条用例再拆（D1134）

- 来源：观察项 FLAKY-04 复发，跟踪 issue [#980](https://github.com/lingshf/ai-native-erp/issues/980)（按 S63 约定开设）。S63 首次记录：`56e9ac8` 首跑 browser shard 6 的 FA 键盘走查（中文、红）90 s 超时（[S63 已知缺口第 2 条](S63.md#已知缺口)）。当时约定“再出现一次即开 issue 并在当 Sprint 排查，不加重试”。第二次：FAMA-56 合并后的 main `ddaa545`，[Full 49203374970](https://github.com/lingshf/ai-native-erp/actions/runs/49203374970) 第 1 次尝试，browser shard 5（job 151365874597），`textbook-walkthrough-fa-gui.slow.test.ts` 的 “FA-1…FA-13 (zh, red)” 用例在 90,000 ms 处 `TestTimeoutError`。只重跑失败 job 后通过（job 151367912313）；第 2 次尝试的 `vitest.json`（artifact `vitest-shard-browser-5-49203374970-2`）中这条用例用时 26.46 s。根因未知。
- 处置（TL 指定）：按 D1134 ③ 拆这条用例，做法与 FAMA-56（D1195）拆 MA 走查相同。这是测试可靠性小项：无迁移、不改产品代码，可作为并行项随时派发。本项沿用 D1134，不新增设计决定。
- 基线：main `ddaa545`。开工时若行号已变，以新 main 为准，并在 PR 正文写明（规则 18）。

## 来由

D1134 ③ 规定：走查按现有顺序切分，期限 90 s 不变，某条用例超过 60 s 就先再切（[FAMA-45 任务书](FAMA-45-textbook-capacity.md)；文件头注释 `packages/infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts:5–6`）。FA 走查此后又拆过三次，都在第二条及以后的用例（D1135、D1141、D1149，见同文件 `:7–9`）。第一条用例 `walkthrough-fa-1` 自 FAMA-45 起没再拆过（`:42–63`），现在有 12 个样例：FA-1、FA-3…FA-13。两次 90 s 超时都出在这条用例上，都是首跑超时、重跑通过；目前没有证据说明它持续接近 90 s。拆分的目的是缩小单条用例覆盖的样例数，降低单条用例超时的风险。

CI 控制台只打印文件级总时长；逐用例时长在 Full 上传的 `vitest.json` artifact 里。本项以本地逐用例实测为主要证据（与 FAMA-56 的做法一致），exact-head Full 的 `vitest.json` 作补充。

## 改动

只改 `packages/infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts`：

1. 把 `walkthrough-fa-1` 在 **FA-7 / FA-8** 处切成两条，前后各 6 个样例：
   - `walkthrough-fa-1`，标题 “FA-1, FA-3, FA-4, FA-5, FA-6, FA-7”：`draftFa1`、`expectTheme(page, "red")`、`interpretFa3`、`interpretFa4`、`walkFa5`…`walkFa7`，原样保留。
   - 新用例 `walkthrough-fa-1b`，标题 “FA-8, FA-9, FA-10, FA-11, FA-12, FA-13”：`walkFa8`…`walkFa13`，仍在 FA-2 的主机上（`onFa2Host`）。第一个样例后调用一次 `expectTheme(page, "red")`，与其后各条用例相同。
   - 用 `-1b` 而不是顺延编号，是为了不改动其余 4 条用例的名称（名称经 `suite.options` 传给 `runCase`，用于该用例的诊断输出）。
   - 如果实测前一半仍明显更重，可把切点前移一位（FA-6 / FA-7），在 PR 正文给出两边时长。切点只能落在 FA-4 之后，不改样例顺序。
2. 文件头注释追加一行：`// FLAKY-04 (D1134): the first case timed out at 90 s twice in CI (56e9ac8, ddaa545), so it splits at FA-7 / FA-8.`（如切点前移，按实际切点写）。
3. 不改期限（90 s）、不加重试、不放宽任何断言，不改 `walkthroughCase`、样例函数与 support 文件。
4. 不新增测试文件，所以 `scripts/test-shard-weights.json` 不动。

## 验收

| 编号 | 验收标准 | 证据 |
| --- | --- | --- |
| AC1 | 原第一条用例的 12 个样例全部仍被调用，顺序不变；每个样例只调用一次；其余 4 条用例的样例与顺序不变 | PR diff 逐个调用对比（调用、参数与顺序）；`git grep -c -e "walkFa" -e "draftFa1(" -e "interpretFa" -- packages/infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts` 前后计数相同只作辅助 |
| AC2 | 拆分后两条用例本地各自 ≤ 60 s；PR 正文列出两条（及其余各条）用例的本地时长与机器说明 | `npx vitest run packages/infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts --reporter=verbose` 的原始输出；exact-head Full 该 browser shard 的 `vitest.json` 逐用例时长作补充 |
| AC3 | 新用例有 `expectTheme(page, "red")`；文件头注释写明 FLAKY-04 与切点 | PR diff |
| AC4 | exact-head Full 通过，含该文件所在的 browser shard | PR 的 Full 运行 |
| AC5 | 只改上述一个测试文件；首屏与全部 chunk ±0；无迁移 | `git diff --stat`；不改 `packages/web/**`，Bundle 不需另测 |

- 独立 QA 不需要；评审核对覆盖不变（D1134 ④ 的口径）。
- 关闭：合并后 main push Full 的 browser shard 连续 30 次无 FA 走查超时，由 TL 在 Sprint 评审时关闭 FLAKY-04 与 [#980](https://github.com/lingshf/ai-native-erp/issues/980)；期间再出现同类超时，先附逐用例时长再判断，不加重试。

## 冲突域

- 与 FG32-A（迁移 038，摊销计划）不相交。
- 与任何新增 FA 教材样例的任务冲突：新 FA 样例都追加在第五条用例末尾、FA-2 之前，会改同一文件的头注释与第五条用例。若同时开发，后合并者 rebase 一次，只追加注释行。
