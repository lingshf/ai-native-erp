# CI-06：PR verify 全量测试接近 10 分钟上限（D1200，实施中）

- 来源：TL 登记请求（#984 FG32-A 的 verify 因超时被取消，没有断言失败）。
- 优先级：**高**。理由：
  - 每个新增测试文件的 PR 都要在 verify 中跑全量（见“现状”#3），而全量已贴近上限；
  - 一次超时浪费约 10 分钟 runner 时间，并推迟合并；重跑可能通过，但不能保证；
  - 不改业务代码、无迁移，可与功能任务并行。
- 状态：**实施中**（#989）。TL 裁定采用方案 B，决定号 D1200（见文末 [决定](#决定)）。

## 证据（只陈述事实）

`timeout-minutes: 10` 的超时注记为 “The job has exceeded the maximum execution time of 10m0s”（各 job 的 check-run annotations）。三次都在 `Affected tests` 步骤中被取消，此前没有失败断言：

| run / 尝试 | head | job 起止（UTC） | `Affected tests` 起止 | 结论 |
| --- | --- | --- | --- | --- |
| [49210947048](https://github.com/lingshf/ai-native-erp/actions/runs/49210947048) | `ed69abd` | 04:15:10–04:25:24 | 04:15:55–04:25:22（9 分 27 秒） | 超时取消 |
| [49213654288](https://github.com/lingshf/ai-native-erp/actions/runs/49213654288) | `cc21886` | 04:37:59–04:48:14 | 04:38:38–04:48:12（9 分 34 秒） | 超时取消 |
| [49215465296](https://github.com/lingshf/ai-native-erp/actions/runs/49215465296) 第 1 次 | `8262fb9` | 04:53:55–05:04:12 | 04:54:46–05:04:08（9 分 22 秒） | 超时取消 |
| 49215465296 第 2 次 | `8262fb9` | 05:05:28–05:12:42 | 05:05:59–05:12:38（6 分 39 秒） | 通过 |

同一 head 两次尝试的测试步骤相差约 2 分 43 秒；前者是到被取消时已耗时，后者是跑完通过的用时，不是两次完整套件用时之比，原因未查明。

参照：最近 60 次 CI run（`gh run list --workflow CI --limit 60`）中，用时超过 6 分钟的成功 run 为 6.8–9.6 分钟（口径：run 创建到 run 结束）。其中 [49076815409](https://github.com/lingshf/ai-native-erp/actions/runs/49076815409)（`b27ad97`，FAMA-55）通过：run 创建到结束约 9 分 36 秒（06:28:32–06:38:08 UTC），verify job 用时 9 分 32 秒（06:28:35–06:38:07），测试步骤 8 分 42 秒。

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
| B：`all=true` 时，把 verify 的测试拆成按权重的并行分片 job（复用 Full 单元泳道的分片方式） | 预期墙钟下降；公开库不计分钟 | 需要一个汇总 job 保持名为 `verify` 的检查，现有合并流程按它判断；计划 job、排队与汇总会增加关键路径，每个 job 的 10 分钟上限并不限制整个工作流，收益须实测 |
| C：从 `all` 的触发条件中去掉 `scripts/test-shard-weights.json` | 只新增测试文件的 PR 不再跑全量 | 只减少频率；改 `package.json` 等的 PR 仍跑全量。须先确认 #64 加入它的理由仍然成立 |

**决定（D1200，TL 裁定）**：先做 B，不做 A；C 作为 B 内的可选项，有证据时一并做。

- 理由：A 只推迟问题，且与预算冲突。B 让单个 job 的测试量随分片数下降，是守住 ≤ 10 分钟预算的可行方向，但不是结构保证：是否达标以 AC4 的重复实测为准，并由 AC7 的回归阈值持续盯住。C 收益大但依据未查，不能单独作为修复。

## 范围

- 修改：`.github/workflows/ci.yml`；`scripts/ci.ts`（全量触发加入 `ci.yml`，见 AC4；plan 输出分片清单；汇总判定，见 AC2）及其测试 `packages/infra/test/tooling/ci.test.ts`。
- 不改：业务代码、测试内容、`full.yml` 的分片与超时、`CI_TEST_LAYER` 的排除规则。

## 验收

| AC | 内容 | 证据 |
| --- | --- | --- |
| AC1 | `all=true` 时，测试在 ≥ 2 个并行 job 中按权重分片运行。各分片清单的并集按多重集合（项目 + 路径）与同一 head 未分片时 `npm run test:ci` 的选择**逐项相同**：无遗漏、无重复、无多出；PR 层排除不变（不含 `*.slow.test.*`）。只比文件总数不算通过 | `ci.test.ts` 新用例：对分片函数断言多重集合相等、每个文件恰好出现一次；PR 附一次真实 run：各分片输出的清单（日志或 artifact）与同一 head 未分片 `vitest list`（`CI_TEST_LAYER=pr`）的清单做逐项比对，差集为空、无重复 |
| AC2 | 仍有一个名为 `verify` 的必需检查，汇总规则：`all=true` 时，任一分片为失败、取消、超时，或分片未运行/缺失，`verify` 都失败；全部分片成功它才通过。`all=false` 时分片矩阵按设计跳过，这种跳过**不**使 `verify` 失败。Biome、类型检查、preflight、边界、权重守护与构建仍在关键路径上运行，其失败同样使 `verify` 失败 | 汇总判定写成可测函数（或等价的状态矩阵测试），在 `ci.test.ts` 覆盖：全成功、单片 failure、单片 cancelled、单片超时、单片 skipped/缺失（`all=true`）、`all=false` 正常跳过、前置检查失败；另附一次故意失败分片的真实 run（可在草稿分支）与一次全部通过的 run |
| AC3 | `all=false`（只跑 `--changed`）的 PR：仍不启动分片 job；用时不明显变慢。基准：改动前最近 5 次 `all=false` 的成功 verify run 的中位数（口径同 AC4）；改动后至少 3 次 `all=false` run 的中位数不超过基准 + 60 秒（PO 设定的容差，用于吸收新增计划 job 的开销） | 基准 5 个 run 与改动后 3 个 run 的链接、各自用时与中位数 |
| AC4 | **全量触发**：把 `.github/workflows/ci.yml` 加入 `selectPrTests` 的全量触发条件（改 verify 工作流本身应跑全量），并在 `ci.test.ts` 加用例。验收 run 必须在日志中显示该 head 的 `Select tests` 输出 `all=true`，不能仅凭“改了 ci.yml”推定。**计时口径**：从工作流中首个 job 开始（不含首个 job 之前的排队）到汇总 `verify` 结束；另分别报告各 job 的排队（创建到开始）、安装/准备、测试与汇总用时，以及 job 之间的等待。**目标**：在最终 head 上取至少 3 次 `all=true` run（可重跑），每次该口径 ≤ 7 分钟，任一分片 job ≤ 6 分钟；每个 job 保留 `timeout-minutes: 10`。7 分钟是实测验收目标，不是结构保证 | 3 个 run 链接、显示 `all=true` 的日志行、按上述口径的分项用时表 |
| AC5 | 若做 C：PR 写明 #64 加入该触发条件的原因，以及去掉后由哪一步保证同一目的；`ci.test.ts` 的 `selectPrTests` 用例相应更新 | PR 正文；测试 diff |
| AC6 | 同一 PR 的 concurrency 取消规则（`cancel-in-progress`）对所有新 job 生效。区分两种取消：整个 run 因新推送被取代而取消时，该 run 不得产生绿色 `verify`；活跃 run 中单个分片被取消时，按 AC2 判 `verify` 失败 | `ci.yml` diff；一次被新推送取消的 run，显示其中无成功的 `verify` |
| AC7 | 回归阈值（合并后持续）：合并后若任一 `all=true` PR 的 verify 按 AC4 口径超过 9 分钟，或任一分片 job 超时，开 issue 并通知 PO 与 TL，附 run 链接与分项用时 | 本 PR 在任务书或 `ci.yml` 附近注释中写明该阈值；后续 issue |

## 冲突域与派发

- 冲突域：`bench/CI`（`ci.yml`、`scripts/ci.ts`、`ci.test.ts`）。与在途 FG32-A、NAV-01 不相交；改 `scripts/test-shard-weights.json` 的其他 PR 不受影响。
- 无迁移；无 UI，UI 检查不适用；无 bundle 影响。
- 若 AC4 无法达到，先停下报 PO 与 TL，并附各分片实测用时，不要改用方案 A 绕过。
- 决定号 D1200 已由 TL 分配；`design/roadmap.md:60` 中“私有库”一句由合并本任务的 PR 一并更正。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1200 | CI-06 采用方案 B：`all=true` 时把 PR verify 的测试拆成按权重的并行分片 job，由汇总 job 保持 `verify` 检查名；不采用方案 A（只把 `timeout-minutes` 调到 15）；C 作为 B 内的可选项，有证据时一并做。验收按本文 AC1–AC7，未达 AC4 时停下报 PO 与 TL，不改用 A 绕过。实施 PR #989 | CI（TL 裁定） | 本文 [方案](#方案与产品负责人的取舍)；#987 |

<!-- probe: CI-06 AC3 all=false timing (do not merge) -->
