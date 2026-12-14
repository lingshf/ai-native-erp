# CI-06：PR verify 全量测试接近 10 分钟上限（Backlog 候选）

- 来源：TL 登记请求（#984 FG32-A 的 verify 因超时被取消，没有断言失败）。
- 优先级：**高**。理由：
  - 每个新增测试文件的 PR 都要在 verify 中跑全量（见“现状”#3），而全量已贴近上限；
  - 一次超时浪费约 10 分钟 runner 时间，并推迟合并；重跑可能通过，但不能保证；
  - 不改业务代码、无迁移，可与功能任务并行。
- 状态：候选，待 TL 排入 Sprint 并分配决定号；本文不自拟决定号。

## 证据（只陈述事实）

`timeout-minutes: 10` 的超时注记为 “The job has exceeded the maximum execution time of 10m0s”（各 job 的 check-run annotations）。三次都在 `Affected tests` 步骤中被取消，此前没有失败断言：

| run / 尝试 | head | job 起止（UTC） | `Affected tests` 起止 | 结论 |
| --- | --- | --- | --- | --- |
| [49210947048](https://github.com/lingshf/ai-native-erp/actions/runs/49210947048) | `ed69abd` | 04:15:10–04:25:24 | 04:15:55–04:25:22（9 分 27 秒） | 超时取消 |
| [49213654288](https://github.com/lingshf/ai-native-erp/actions/runs/49213654288) | `cc21886` | 04:37:59–04:48:14 | 04:38:38–04:48:12（9 分 34 秒） | 超时取消 |
| [49215465296](https://github.com/lingshf/ai-native-erp/actions/runs/49215465296) 第 1 次 | `8262fb9` | 04:53:55–05:04:12 | 04:54:46–05:04:08（9 分 22 秒） | 超时取消 |
| 49215465296 第 2 次 | `8262fb9` | 05:05:28–05:12:42 | 05:05:59–05:12:38（6 分 39 秒） | 通过 |

同一 head 两次尝试的测试步骤用时相差约 2 分 43 秒，原因未查明。

参照：最近 60 次 CI run（`gh run list --workflow CI --limit 60`）中，用时超过 6 分钟的成功 run 为 6.8–9.6 分钟（run 创建到结束）；其中 [49076815409](https://github.com/lingshf/ai-native-erp/actions/runs/49076815409)（`b27ad97`，FAMA-55）用时 9 分 32 秒，测试步骤 8 分 42 秒，通过。

## 现状

| # | 事实 | 来源 |
| --- | --- | --- |
| 1 | verify 是单个 job，`timeout-minutes: 10`；测试设 `CI_TEST_LAYER: pr`，排除 `*.slow.test.*` | `.github/workflows/ci.yml:10–17`；`vitest.config.ts:11` |
| 2 | `Select tests` 的输出 `all=true` 时跑 `npm run test:ci`（全部非慢测），否则只跑 `--changed` | `ci.yml:60–75` |
| 3 | 改动 `scripts/ci.ts`、`scripts/test-shard-weights.json`、`.github/workflows/full.yml`、任一 `package.json` / `package-lock.json` / `vitest.config.ts` / `tsconfig*` 时，`all=true`。新增测试文件必须登记分片权重，因此这类 PR 都跑全量。#984 改了 `scripts/test-shard-weights.json` 与 `packages/core/package.json` | `scripts/ci.ts:12–25`；#984 文件列表 |
| 4 | 分片权重守护已无条件运行，不依赖 `all=true` | `ci.yml:56–59` |
| 5 | Full 的单元泳道已按权重分 6 片，每片 `timeout-minutes: 8` | `.github/workflows/full.yml:25–30,118–121` |
| 6 | 预算：PR CI ≤ 10 分钟（墙钟，含安装） | `design/roadmap.md:60` |
| 7 | 仓库现为公开库（`gh repo view` 为 `PUBLIC`）；路线图 :60 写的“私有库，每月 2000 分钟”已不是约束 | — |

## 方案与产品负责人的取舍

| 方案 | 效果 | 问题 |
| --- | --- | --- |
| A：只把 `timeout-minutes` 调到 15 | 立刻不再因超时取消 | 墙钟仍 6–10 分钟并会随测试增长；违背现状 #6 的预算，需要改路线图 |
| B：`all=true` 时，把 verify 的测试拆成按权重的并行分片 job（复用 Full 单元泳道的分片方式） | 墙钟下降，预算可守；公开库不计分钟 | 需要一个汇总 job 保持名为 `verify` 的检查，现有合并流程按它判断 |
| C：从 `all` 的触发条件中去掉 `scripts/test-shard-weights.json` | 只新增测试文件的 PR 不再跑全量 | 只减少频率；改 `package.json` 等的 PR 仍跑全量。须先确认 #64 加入它的理由仍然成立 |

**决定（提议）**：先做 B，不做 A；C 作为 B 内的可选项，有证据时一并做。

- 理由：A 只推迟问题，且与预算冲突。B 从结构上守住 ≤ 10 分钟。C 收益大但依据未查，不能单独作为修复。

## 范围

- 修改：`.github/workflows/ci.yml`；必要时 `scripts/ci.ts`（plan 输出分片数或分片清单）及其测试 `packages/infra/test/tooling/ci.test.ts`。
- 不改：业务代码、测试内容、`full.yml` 的分片与超时、`CI_TEST_LAYER` 的排除规则。

## 验收

| AC | 内容 | 证据 |
| --- | --- | --- |
| AC1 | `all=true` 时，测试在 ≥ 2 个并行 job 中按权重分片运行；所有分片合起来恰好覆盖原先 `npm run test:ci` 收集的文件，不重不漏 | `ci.test.ts` 新用例；PR 附一次真实 run 中各分片的文件数，其合计等于未分片时的数量 |
| AC2 | 仍有一个名为 `verify` 的检查：任一分片失败、取消或超时，它都为失败；全部分片通过时它才通过。Biome、类型检查、preflight、边界、权重守护与构建仍在 verify 中运行 | 一次故意失败的分片 run（可在草稿分支）与一次全部通过的 run 的链接 |
| AC3 | `all=false`（只跑 `--changed`）的 PR 行为与用时不变 | 一次 `all=false` run 的链接与用时 |
| AC4 | 在本 PR 的最终 head 上（该 PR 改 `scripts/ci.ts` 或 `ci.yml`，必为 `all=true`），整个工作流墙钟（首个 job 开始到 `verify` 结束）≤ 7 分钟，任一分片 job ≤ 6 分钟；每个 job 保留 `timeout-minutes: 10` | run 链接与各 job 起止时间 |
| AC5 | 若做 C：PR 写明 #64 加入该触发条件的原因，以及去掉后由哪一步保证同一目的；`ci.test.ts` 的 `selectPrTests` 用例相应更新 | PR 正文；测试 diff |
| AC6 | 同一 PR 的 concurrency 取消规则（`cancel-in-progress`）对所有新 job 生效 | `ci.yml` diff；一次被新推送取消的 run |

## 冲突域与派发

- 冲突域：`bench/CI`（`ci.yml`、`scripts/ci.ts`、`ci.test.ts`）。与在途 FG32-A、NAV-01 不相交；改 `scripts/test-shard-weights.json` 的其他 PR 不受影响。
- 无迁移；无 UI，UI 检查不适用；无 bundle 影响。
- 若 AC4 无法达到，先停下报 PO 与 TL，并附各分片实测用时，不要改用方案 A 绕过。
- 实施前请 TL 分配决定号；`design/roadmap.md:60` 中“私有库”一句由合并本任务的 PR 一并更正。
