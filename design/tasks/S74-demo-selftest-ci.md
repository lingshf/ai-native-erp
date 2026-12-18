# S74 ⑤：Demo 自测进 CI、FA 走查分片权重

- **来源**：[S74](S74.md) 有序 Backlog ⑤（D1274），即 Backlog 16（#1117 评审 N3）与 [S73 Backlog 14](S73.md)（#1102 评审 N5）；设计决定 D1282。
- **负责与验收**：版本管理负责实现（S74.md:64，不占开发位）；评审兼验收，**不需要独立 QA**（CI 运行记录即证据，S74.md:46）。
- **冲突域**：
  - 改：`.github/workflows/ci.yml`；`scripts/ci.ts`；`packages/infra/test/tooling/ci.test.ts`；`scripts/test-shard-weights.json` 中 FA 走查一行。
  - 只读：`docs/demo/*/scripts/`。**不改 `docs/demo/**`**（含 v0.48.0 的自测脚本），不改 `.github/workflows/full.yml`，不改业务代码。
  - 与 S74 其他项：①②④⑥ 已合并；③（#1126）只改两个计算器页面，不相交。`scripts/test-shard-weights.json` 若与他人同时改，后合并者 rebase。
- **基线**：main `311e1de`（#1125 合并后）。凡描述现有代码的句子都附 `311e1de` 上核对过的 `path:line`（规则 18）；开工与 rebase 时在实际 base 上重核，不符时停下报 PO。
- **PR 正文第一行**：“任务书：`design/tasks/S74-demo-selftest-ci.md` @ `<main 上的提交>`”（规则 22）。
- **适用规则**：规则 1–39；先 plan 模式。

## 来由（`311e1de` 上核对）

- **16**：`docs/demo/<版本>/scripts/*.selftest.mjs` 只在门 1 本地运行（`docs/demo/v0.48.0/scripts/README.md:84`–`:85` 的 `node --test …`）；`git grep selftest -- .github` 无结果。门 2 期间改过的脚本是否仍通过自测，只有本地记录可依。
- **14**：`scripts/test-shard-weights.json:287` 的 `textbook-walkthrough-fa-gui.slow.test.ts` 记 94,957 ms；权重机制 `fileWeights`（`scripts/ci.ts:77`–`:102`）取 `vitest.json` 中该 suite 的 `endTime − startTime`，多份报告取平均后四舍五入；按此口径，Full 49966766556（手动触发，Tested commit `06fb771`，只作背景，**不作取值**）的 artifact `vitest-shard-browser-1-49966766556-1` 为 113,873 ms（评审复算）。日志里 reporter 行的 119,237 ms 是另一口径，不用。分片按权重排，权重过低使该分片偏长。
- **现状事实**：
  - 当前最大版本目录 `docs/demo/v0.48.0/scripts/` 有 4 个自测：`capture`、`screen`、`shoot-guard`、`window-commands`。共 64 个 `*.selftest.mjs` 分布在各版本目录中，按目录名字典序 `v0.9.0` 排在 `v0.48.0` 之后。
  - 自测只 import `node:` 内置模块与相对路径（`capture.selftest.mjs:5–11` 等），不需要 `npm ci`。传递依赖越出 `docs/demo/**`：`capture/runner.mjs:7` 引用 `scripts/r3/dialogs.mjs`（无 import），因此改 `scripts/r3/` 也可能使本 job 变红；本 job 的 checkout 不得只取 `docs/demo`。
  - `capture.selftest.mjs:47` 以 `http://127.0.0.1:1` 驱动假浏览器，不起 Chrome、不起服务器。
  - `window-commands.selftest.mjs:81–83` 用 `pwsh` 调 `window-commands.ps1`，后者 `:108` 调 `Get-CimInstance Win32_Process`，**只在 Windows 上可用**；该自测监听 6798（`:247`），不碰 4410 / 4173。
  - CI 结论由 `verify` job 汇总（`ci.yml:153`–`:176`，`needs: [plan, checks, shards]`）；判定在 `scripts/ci.ts:341` `verifyProblems`，各 job 结果经 `ci.ts:525`–`:526` 的环境变量读入。
  - `scripts/ci.ts` 顶层只 import `node:` 模块（`:1`–`:4`），vitest 在 `:152` 惰性 import，因此新子命令在未 `npm ci` 的 runner 上可运行。

## 要求

### 16：当前版本的 Demo 自测进 CI

1. **子命令** `node scripts/ci.ts demo-selftests`：
   - 选出**当前版本**：`docs/demo/` 下按**语义版本**（不是字典序）最大、且 `scripts/` 内有至少一个 `*.selftest.mjs` 的目录。只认名称匹配 `^v\d+\.\d+\.\d+$` 的目录，其余条目（如文件 `TEMPLATE.md`）忽略。选择逻辑写成导出的纯函数（输入目录名与各目录的自测文件列表）。
   - **不跑 `capture.selftest.mjs`**：TL 裁定（D1282 ⑧）。排除名单只有这一个文件名，写成导出常量；选中目录中其余 `*.selftest.mjs` 全跑。
   - 第一行输出 `demo selftests: <版本> (<n> files)`（n 不含被排除的文件），随后逐行列出文件，最后一行 `excluded: capture.selftest.mjs (D1282 ⑧: run locally by release at RC)`。
   - 以 `node --test --test-concurrency=1 --test-reporter=spec <全部文件>` 一次运行（串行、spec 报告，D1282 ⑨），退出码原样传出。
   - 没有任何符合的目录、或选中目录排除后 0 个文件 → 退出非 0，说明原因。
   - **只跑当前版本**。旧版本目录是历史证据，不跑、不维护。`scripts/demo/selftest-*` 不在本项范围。
2. **新 job `demo-selftest`**（`ci.yml`）：
   - `runs-on: windows-latest`。理由：`window-commands.ps1:108` 依赖 Windows CIM；门 1 也在 Windows 上运行，平台一致。
   - 步骤只有 checkout、setup-node（与其他 job 相同的 `26.x`）、运行子命令；**不 `npm ci`、不装浏览器、不起应用**。checkout 取完整仓库（见“现状事实”中的 `scripts/r3/` 依赖）。
   - **没有 `needs`**：不依赖 `plan`，因此总会运行；`skipped` 只可能来自取消或配置错误，一律判失败。
   - `timeout-minutes: 10`（同其他 job）。
   - 每次 CI 都跑，**不加路径过滤**（release 在 Sprint 中新建 `v0.49.0` 目录时自动切换，不用改 CI）。
3. **汇总**：`verify` 的 `needs` 加 `demo-selftest`；`VerifyState.results` 加该 job，要求 `success`；`failure`、`cancelled`、`skipped`、缺失都使 `verify` 失败。
4. **失败即红，不靠放宽变绿**：
   - CI 上某个自测失败、而本地 Windows 门 1 通过：停下报 TL 与 PO，不改 `docs/demo/**`，不跳过该文件。
   - **不设 `ERP_SELFTEST_SCALE`**（`window-commands.selftest.mjs:72`；D1282 ⑧，TL 裁定）。若 `window-commands` 期限超时，停下报 TL，不自行设置。
5. **耗时**：`demo-selftest` 与其他 job 并行，墙钟参照随 `plan` 的 `all` 输出而定：
   - `all=true`（有 shards，如本 PR 自身，因改了 `scripts/ci.ts` 与 `ci.yml`，见 `ci.ts:18`、`:20`）：**不得超过同一次运行中最长的 shard job**；
   - `all=false`（shards 跳过，`ci.yml:119`）：**不得超过同一次运行的 `checks` job**。
   - 超出则停下报 TL（再议路径过滤），不改此判据。

### 14：FA 走查分片权重

6. 只改 `scripts/test-shard-weights.json` 中 `packages/infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts` 一行。
   - **口径（TL 裁定）**：与 `fileWeights` 相同，即该 run 的 `vitest-shard-*` artifact 中 `vitest.json` 里该 suite 的 `endTime − startTime`，四舍五入为整数 ms；不用 reporter 日志行的耗时。
   - **取值 run**：main 上**最近一次推送触发的绿色 Full**（`event` 为 `push`，不是 `workflow_dispatch`）；按日志 “Tested commit” 行核对被测提交。49966766556 是手动触发，不用。
   - **不运行 `node scripts/ci.ts weights`**：它会重写整个文件。
   - PR 正文写 run id、触发事件、Tested commit、artifact 名、`startTime` 与 `endTime` 原值、原权重 94,957 与新值。
7. 同一 Full 中其他 `textbook-walkthrough-*` 键按第 6 项同一口径的实测值与记录值列成表附在 PR 正文，**不改**；如有明显偏差，报 PO 记入 Backlog。

## 测试（`packages/infra/test/tooling/ci.test.ts`，不新增测试文件，因此不新增权重键）

| # | 用例 |
| --- | --- |
| t1 | 版本选择按语义版本：`v0.9.0`、`v0.48.0`、`v0.10.0` → `v0.48.0` |
| t2 | 最大版本目录没有自测时跳过它，选下一个有自测的目录；名称不匹配 `^v\d+\.\d+\.\d+$` 的条目（如 `TEMPLATE.md`、`v1.0`）被忽略 |
| t3 | 没有任何符合的目录 → 报错（子命令退出非 0） |
| t4 | `verifyProblems`：`demo-selftest` 为 `failure`、`cancelled`、`skipped`、缺失时各报一条问题；`success` 时无问题。`all=false` 与 `all=true` 两条路径都覆盖 |
| t5 | 现有 `verifyProblems` 用例更新为含新 job 后仍通过 |
| t6 | 排除（D1282 ⑧）：选中目录含 `capture`、`screen`、`shoot-guard`、`window-commands` 四个自测时，运行列表为后三个；只有 `capture.selftest.mjs` 的目录视为 0 个文件 → 退出非 0 |

## 自查（PR 正文逐条附证据）

- 本地 Windows 运行 `node scripts/ci.ts demo-selftests`，输出首行为 `demo selftests: v0.48.0 (3 files)`、末行为 `excluded: capture.selftest.mjs …`，且 `node --test` 全部通过（约 2 分钟，TL 实测）。
- **不在 Demo 窗口内运行**（规则 16）。窗口期间所有本地 Node 进程都停，证据取 CI。

## 验收

| # | 标准 | 证据 |
| --- | --- | --- |
| v1 | PR 自身的 CI 中 `demo-selftest` 在 `windows-latest` 上成功，日志首行为 `demo selftests: v0.48.0 (3 files)`，列出 `screen`、`shoot-guard`、`window-commands` 并有 `excluded: capture.selftest.mjs` 行，`node --test` 汇总 0 失败；job 环境中无 `ERP_SELFTEST_SCALE` | CI run 链接、`ci.yml` diff |
| v2 | `verify` 的 `needs` 含 `demo-selftest`，t4 通过 | diff、CI |
| v3 | job 步骤无 `npm ci`、无浏览器安装、无应用启动；日志中无 4410 / 4173 监听 | diff、job 日志 |
| v4 | 本 PR（`all=true`）的 run 中 `demo-selftest` 墙钟 ≤ 最长 shard job；两数写进 PR 正文 | CI run |
| v5 | t1–t3、t6 通过（语义版本，非字典序；排除 capture） | CI |
| v6 | 权重文件 diff 只有 FA 走查一行；新值 = 所引推送触发 Full 的 `vitest.json` 中该 suite `round(endTime − startTime)`（`fileWeights` 口径），评审可由 PR 正文的两个时间戳复算；`node scripts/ci.ts weights-check` 在 CI 通过 | diff、Full run 与 artifact 链接 |
| v7 | `docs/demo/**`、`full.yml`、`packages/web/**`、`packages/core/**` 无改动 | `git diff --stat` |
| v8 | 失败即红的证明：t4 的 `failure` 用例，加上子命令退出码原样传出的单测（注入失败的运行结果） | CI |

## 首屏与 bundle

不进 bundle：只改 CI、`scripts/` 与测试。Bundle measure 照常运行，预期 `--first-screen 0`，不需要 `--route` / `--chunk` 参数。

## AI 与界面

不适用：不改界面、文案与 ✦。

## 防止打回

- 当前版本按**语义版本**选，不能用目录名字典序（`v0.9.0` > `v0.48.0`）。
- 不改 `docs/demo/**`；CI 自测失败时停下报告，不跳过、不放宽。排除名单只有 `capture.selftest.mjs`（D1282 ⑧），不得因其他自测失败或变慢而扩大。
- 权重只改一行，不整文件重生成。
- `verify` 对新 job 的 `skipped` 也判失败：此 job 没有 `needs`，不受 `plan` 的 `all` 输出影响，总要运行。
- 权重取 `fileWeights` 口径（`endTime − startTime`），不取 reporter 日志行；取值 run 必须是推送触发。

## 给版本管理

- `docs/demo/v0.48.0/scripts/README.md:84`–`:85` 仍写 `v0.47.0` 路径与“126 个场景”（`capture.selftest.mjs:3` 为 155），是旧版复制遗留；本项不改 `docs/demo/**`，请在 v0.49.0 目录的 README 中更正（评审 N4）。

- v0.49.0 候选新建 `docs/demo/v0.49.0/` 后，CI 自动改跑该目录的自测。若新目录的自测在 CI 上失败，候选 PR 就是红的，须在门 2 前修好。
- 门 1 的“各 selftest 通过”此后可以对 `screen`、`shoot-guard`、`window-commands` 引用 CI 运行记录；本地运行仍作为窗口前检查。
- **`capture.selftest.mjs` 不在 CI**：D1282 ⑧。`v0.48.0` 的这份文件有 85 个用例（36 处 `test(` 加 49 处 `negative(`，后者在 `:370`–`:371` 各登记一个 `test`），每个用例都启动一次 capture 进程。其中多数用 `ERP_CAPTURE_SCENES` 只跑个别场景，`:55` 等少数用例跑全部 155 个场景。TL 本地串行运行 25 分钟仍未结束（S74 期间 TL 的裁定消息，2026-12-17，本机 Windows），超出第 5 项的墙钟判据。它改为 RC 清单的必做项：版本管理在本机运行并把结果写进发布 PR 正文（[发布流程](../../docs/release/README.md#检查清单发布-pr-评审前自查)“capture 自测”一条）。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1282 | S74 ⑤ Demo 自测进 CI、FA 走查分片权重（Backlog 16、14）：<br>① CI 只跑**当前版本**的 Demo 自测，当前版本 = `docs/demo/` 下按语义版本最大、且有 `scripts/*.selftest.mjs` 的目录；由 `node scripts/ci.ts demo-selftests` 选出并以 `node --test` 一次运行，没有可跑的文件即失败；旧版本目录与 `scripts/demo/selftest-*` 不跑；<br>② 新 job `demo-selftest` 运行在 `windows-latest`（`window-commands.ps1:108` 依赖 Windows CIM，与门 1 平台一致），没有 `needs`，不 `npm ci`、不装浏览器、不起应用，每次 CI 都跑、不加路径过滤；只认 `vX.Y.Z` 目录；<br>③ `verify` 要求该 job 为 `success`，其他结果一律失败；<br>④ CI 自测失败时不改 `docs/demo/**`、不跳过；期限超时是否设 `ERP_SELFTEST_SCALE` 由 TL 裁定（已裁定不设，见 ⑧）；<br>⑤ 墙钟：`all=true` 不超过同一 run 最长 shard job，`all=false` 不超过同一 run 的 `checks` job，超出停下报 TL；<br>⑥ 分片权重只改 FA 走查一行，口径与 `fileWeights` 相同（`vitest.json` 中 suite 的 `endTime − startTime` 取整，不用 reporter 行），取 main 最近一次推送触发的绿色 Full（TL 裁定），不整文件重生成；其他走查键只报告不改；<br>⑦ 版本管理负责，评审兼验收，不需要独立 QA；<br>⑧ **追加（TL 裁定）**：`capture.selftest.mjs`（85 个用例：36 处 `test(` 加 49 处 `negative(`，每个用例启动一次 capture 进程，多数用 `ERP_CAPTURE_SCENES` 只跑个别场景，`:55` 等少数跑全部 155 个场景；TL 本地串行 25 分钟未完）不进 CI，`demo-selftest` 只跑 `screen`、`shoot-guard`、`window-commands`（约 2 分钟），排除名单只此一个文件；capture 自测改为 RC 清单必做项，由版本管理在本机运行、结果写进发布 PR 正文；不设 `ERP_SELFTEST_SCALE`；<br>⑨ **追加（TL 裁定，#1128 评审 N1）**：`demo-selftest` 串行运行并用 spec 报告，即 `node --test --test-concurrency=1 --test-reporter=spec`（`scripts/ci.ts:368` 的 `DEMO_SELFTEST_FLAGS`），失败时日志能直接定位到用例 | CI | 本文；S74.md ⑤ 行；#1117 评审 N3；#1102 评审 N5；TL 裁定（负责人与 D 号） |
