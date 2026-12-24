# BL-46 / BL-47：慢搜索文件再平衡与 S84–S85 评审 nit 清扫（S86 ③）

- Sprint：S86 ③（`design/tasks/S86.md`，D1351）。照 S82 ④、S83 ③–⑥、S84 ③ 的先例，不另占决定号；文件数与耗时门槛的修订是 D1354–D1356。
- 基线：main `836feb54`（S85 ①②③ 全部合并）。下文的 `path:line` 都在 `836feb54` 上核对（规则 18）；开工时在实际 base 上重核。
- 顺序：**先 47，后 46**，分两个 PR。47 须先于 S86 ①② 往 `splitSearchScopes` 加行的提交合并（见 S86.md“搜索文件”）。
- 两项都只改测试、注释、证据截图与一个合约文件内的死分支；页面行为、✦ 原文、现有断言都不变；不加迁移；首屏 +0。

## Backlog 47：慢搜索文件再平衡

### 背景

- `splitSearchScopes`（`packages/infra/test/support/demo-answer-search-scopes.ts:824`）把慢范围分进 6 个文件：`slowest`、`slower`、`slow1`–`slow4`（`:825`–`:897`）。`slow2` 现有 11 个范围（`:857`–`:871`，末两个是 MA-42、FA-45），`slow3` 有 10 个（`:873`–`:886`，末两个是 FA-44、MA-43）。
- 规则写在 `:841`–`:844`：新范围加入耗时最少的文件；文件超过 12 s 时先报告再加；耗时只用 D1179 的有效样本（`design/tasks/AUDIT-13-d990-claim-preserving-search.md:114`）。设计目标仍是每个文件约 ≤ 10 s（D1176，同文件 `:113`）。
- S85 的观察（#1237 正文“D990”表）：

| run | 说明 | slow-1 | slow-2 | slow-3 | slow-4 |
| --- | --- | ---: | ---: | ---: | ---: |
| [51463767802](https://github.com/lingshf/ai-native-erp/actions/runs/51463767802) | 加入 FA-45 后 | 7,056 | 5,484 | 6,389 | 7,280 |
| [51470995466](https://github.com/lingshf/ai-native-erp/actions/runs/51470995466) | MA-43 最终 CI | 14,928 | 11,282 | 14,535 | 13,339 |
| [51476436706](https://github.com/lingshf/ai-native-erp/actions/runs/51476436706) | FA-45 合并 head `7a7053cf` | 6,229 | 11,858 | 14,470 | 5,940 |

- `slow-3` 两次超过 12 s，`slow-2` 11,858 ms 接近上限；同一文件在不同 run 间可差约 2 倍。#1238 正文另记 MA-43 加入 `slow-3` 后 10,210 ms（加入前 5,994 / 6,681 / 7,296 ms）。
- S86 ①② 还要各加一个范围。不先再平衡，两个新范围找不到 12 s 以内有余量的文件。

### 要做的

1. **先判样本**：按 D1179 判定上表三个 run 与开工时最新的 CI run 是否有效（套件总耗时 ≤ 基线 × 1.3，约 360 s）。PR 正文列出每个 run 的套件总耗时与是否有效；无效 run 不作依据，但照 D1179 记下各文件耗时。
2. **新增两个文件**：`packages/infra/test/demo-ai-answer-search-slow-5.test.ts` 与 `-slow-6.test.ts`（D1354），写法照 `demo-ai-answer-search-slow-3.test.ts:1`–`:5`；`splitSearchScopes` 加 `slow5`、`slow6`，带同样格式的文档注释；`scripts/test-shard-weights.json` 追加新键（追加在末尾），并按实测调整 `slow-1`–`slow-4` 的权重（现为 10200 / 8385 / 9000 / 9000）。
3. **再平衡**：只在 `slow1`–`slow6` 之间搬范围，不动 `slowest`、`slower` 与主文件。目标：在开工后最新的两个有效 CI 样本中，`slow-5`、`slow-6` 两个新文件与 `slow-1`–`slow-4` 各文件都 ≤ 12 s（D1356，取代原定的 ≤ 8 s 与 D1355 的 ≤ 10 s；12 s 报告线不变）。先从 `slow3`、`slow2` 末尾搬出 S84–S85 加入的范围（FA-44、MA-43、MA-42、FA-45）；仍不够再按单范围耗时调整。
4. **更新规则注释**（`:841`–`:844`）：写明文件数变为 6 个，其余规则不变；搬动的范围原有的 `// FAMA-…` 注释跟着范围走，并补一句“Backlog 47 搬入”。
5. **不改**：搜索框架语义、覆盖、每起点每模式轮数、`searchFileOf`、`entriesSearchedIn`（D1170 / D1176：拆分只改变范围在文件间的分布）。覆盖断言（全部文件之并集）照常通过。

### 验收

| # | 标准 | 证据 |
| --- | --- | --- |
| 47-1 | 两个新文件与 `slow5`、`slow6` 列表存在，分片权重键与 Vitest 收集的文件一一对应 | `node scripts/ci.ts weights-check` 在 CI 通过（本地不跑 Vitest） |
| 47-2 | 搬动前后范围集合相同：`splitSearchScopes` 的并集不变，主文件搜索的范围不变 | PR 正文贴 `git diff` 与并集比对结果 |
| 47-3 | 最新两个有效 CI 样本中 `slow-1`–`slow-6` 各文件都 ≤ 12 s（D1356）；无效 run 照 D1179 记录 | PR 正文耗时表，附 run 号与套件总耗时 |
| 47-4 | 规则注释更新；搬动范围的注释跟着走 | diff |
| 47-5 | 页面、合约、✦ 原文 0 改动；首屏 +0 | `git diff --stat` 只含测试支持文件、新测试文件、权重文件 |

## Backlog 46：S84–S85 评审 nit 清扫（P3）

只改注释、测试、证据截图与一处死分支，页面行为不变，首屏 +0。各条来源与处理：

| # | 来源 | 内容 | 处理 |
| --- | --- | --- | --- |
| 46-1 | #1231 N1 | Workspace 文档注释应写“a valid change …” | **已由 BL-45 解决**：注释已在共享 helper 中改正（`packages/web/src/management/calculator-results.tsx:87`）。本项只核对，不改 `VariableConsideration`（`design/tasks/BL-45-interpret-page-skeleton.md:179`） |
| 46-2 | #1228 nit 3 | 测试支持文件 `packages/web/test/working-capital-financing-tables.ts` 照抄页面的行顺序 | 改为按任务书 FAMA-91 的行表断言（行名逐字、顺序以任务书为准），不再从页面模块复制顺序；断言内容不减 |
| 46-3 | #1227 N1 | FA-43 口径英文分条没有渲染断言 | 在 FA-43（`packages/web/src/sale-leaseback/`）的现有组件测试（`packages/web/test/sale-leaseback*.test.tsx` 中断言中文分条的那个文件）中补英文分条的渲染断言（条数与每条文字），中文已有的断言不动 |
| 46-4 | #1238 N1（[评审](https://github.com/lingshf/ai-native-erp/pull/1238#pullrequestreview-6489003116)） | MA-43 证据截图拍于 `6ecbb3a9` 修复之前；`sample-panel-*` 拍的是“AI 未配置”状态 | 在 main 上重拍 `design/tasks/FAMA-93-evidence/` 的全部 PNG（`n3-*`、`sample-*`、`sample-panel-*`、`w-*`、`x1-*`，各中 / 红、英 / 绿），文件名不变；`sample-panel-*` 拍演示 AI 已作答的 ✦ 面板。只换图，不改 `recompute-fama93.*` |
| 46-5 | #1238 N2 | `packages/core/src/contracts/safety-stock-calc.ts:140` 的 `?? optionUnits(units, mean, mean)` 是死分支：`exact` 非空，`lowestIndexOf`（同文件 `:124` 起）返回的下标总在范围内 | 去掉死分支，用类型表达“非空”（例如让 `reorderPoints` 返回非空元组，或直接对非空数组取最小项）；不用非空断言 `!`；结果逐值不变，现有契约测试与性质测试全过 |
| 46-6 | #1237 评审 | FA-45 的 `issuesByField`（`packages/web/src/customer-loyalty-points/customer-loyalty-points-form.ts:80`）实际也做计算，名字不准 | **PO 定：不改名，结案**。同名同模式的函数在 39 个页面的 `*-form.ts` 中（`git --no-pager grep -l "export function issuesByField" 836feb54 -- packages/web/src` 为 39 个文件），只改一页会造成不一致；其文档注释（同文件 `:75`–`:79`）已写明“computed here once per render”。全量改名不值得一个 P3 槽位，以后如抽共享 helper 再一并考虑 |
| 46-7 | #1237 评审 | `FigureTable`（`customer-loyalty-points-result.tsx:39`）的 `className` 用模板字符串拼接再 `trimEnd()`（`:58`） | 改为不拼出多余空格的写法（例如 `["grid", "clp-table", className].filter(Boolean).join(" ")`，或仓内已有的同类写法）；渲染出的 class 逐字不变，390 px 量测不变 |

### 验收

| # | 标准 | 证据 |
| --- | --- | --- |
| 46-A | 46-2、46-3、46-5、46-7 的改动在 CI 通过；现有断言条数不减 | CI run |
| 46-B | 46-4 的截图全部重拍，文件名不变；`sample-panel-*` 显示演示 AI 的回答 | PR 正文贴新旧对比，评审看图 |
| 46-C | 46-1、46-6 在 PR 正文写明“核对 / 结案”及理由，不改代码 | PR 正文 |
| 46-D | 页面行为与 ✦ 原文不变；首屏 +0，FA-45、MA-43、MA-42、FA-43 路由与 chunk 只许缩小 | Bundle run，预算串含 `--route <key>=+0` 与 `--chunk <key>=+0`（读键 run 列出改动的路由） |

## 冲突域

- 47：`demo-answer-search-scopes.ts` 的 `splitSearchScopes`、新测试文件、`scripts/test-shard-weights.json`。S86 ①② 加入搜索文件的那一行须等 47 合并后 rebase 再加。
- 46：`packages/web/test/working-capital-financing-tables.ts`、FA-43 组件测试、`FAMA-93-evidence/*.png`、`safety-stock-calc.ts`、`customer-loyalty-points-result.tsx`。与 S86 ①② 的新页面目录不相交；`scripts/test-shard-weights.json` 如需追加，追加在末尾，后合并者 rebase。
- **rebase 自查**（S84 行动项 1、6）：rebase 解决冲突后，把每个共用文件与 base 做 `git diff <base> -- <file>`，检查接缝处是否丢行；后合并者 `git grep` 所有计数（`toHaveLength`、序号）改为实际值，不信 git 的静默合并。

## 不在范围

- 改 D1170 / D1176 / D1179 的预算与样本口径；搬动 `slowest`、`slower`；Backlog 32 的权重重标。
- 39 个页面的 `issuesByField` 改名。
- 重算 MA-43 的样例或改任务书 FAMA-93。
