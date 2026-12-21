# S76 ③：PR CI 的 Affected tests 超时（Backlog 26）

- **来源**：[S76](S76.md) 有序 Backlog ③（D1297），即 [S75](S75.md) 登记的 Backlog 26（`S75.md:103`）。设计决定 **D1306**。合并后 D1291 按其第 ④ 条失效。
- **写法说明**：D1297 ⑤ 原定由版本管理按 CI 实测写任务书。两个开发位空出后，TL 要求补齐可开工的任务书，本书改由 PO 按 CI 实测写（实测见“来由”）；评审仍需非作者评审。
- **冲突域**：
  - 改：`scripts/ci.ts`（`selectPrTests` 与 `plan` 分支）、`.github/workflows/ci.yml`（`plan` job 与顶部注释）、`packages/infra/test/tooling/ci.test.ts`（既有测试文件，只加用例）。
  - 不改：`verify` 的判定（`verifyProblems`）、分片算法与分片数（`VERIFY_SHARD_COUNT = 5`）、`checks` 与 `shards` 两个 job 的步骤、`full.yml`、`scripts/test-shard-weights.json`、任何产品代码与 `docs/demo/**`。
  - 不新增测试文件，因此**不改**权重文件。
  - 与 S76 其他项：② FA-37 已合并（#1160，`4817efd`），没有改上述 3 个文件（`git --no-pager diff --stat 03852f8 4817efd -- scripts/ci.ts .github/workflows/ci.yml packages/infra/test/tooling/ci.test.ts` 输出为空，所以下文行号在 `4817efd` 上同样成立）；⑥ Backlog 17（[任务书](S76-companies-css-duplicates.md)）只改 `companies.css`；⑦ Backlog 29（[任务书](S76-shard-weights-recalibration.md)）只改权重文件。文件不相交。
- **基线**：main `03852f8`（#1162 合并后）。下文 `path:line` 均在 `03852f8` 上核对过（规则 18）；**开工与 rebase 时在实际 base 上重核**，不符时停下报 PO。
- **PR 正文第一行**（开工前写好）：“任务书：`design/tasks/S76-affected-tests-timeout.md` @ `<main 上的提交>`”（规则 22）。
- **适用规则**：规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并)，以及 S76“防止打回”新增的两条（验收命令先在基线上跑；字节预算先做原型实测）。本步不进 bundle，字节预算不适用；基线命令 PO 已跑，见下文。
- **本地测试**：只用 `npm run test:local` 或 `test:changed`。Demo 窗口内不在本地跑任何 Vitest，包括 `vitest list`（规则 16）；验收 3 需要本地 `vitest list`，窗口内改为请 TL 安排在窗口外跑。
- **独立 QA**：**不需要**（D1297：CI 本身是证据）。
- **开工顺序**：S76 位 ③；可由开发位或版本管理承担（TL 定）。先 plan 模式。

## 来由

`checks` job 的 `Affected tests` 步骤（`.github/workflows/ci.yml:91`–`:96`）用 `--changed "origin/$BASE_REF"` 在一个 job 内串行跑全部受影响的测试，job 上限 `timeout-minutes: 10`（`ci.yml:50`）。只有 `selectPrTests`（`scripts/ci.ts:19`–`:35`）判出 `all=true` 时才改走 5 个并行分片（`ci.yml:116`–`:151`，D1200）；而 `selectPrTests` 只看配置类文件（`package.json`、`vitest.config.ts`、`tsconfig*`、CI 文件与权重文件）。新功能 PR 通常加测试文件、会改权重文件，因此走分片；**不加测试文件但改到被广泛依赖的模块**的 PR 留在串行路径上，受影响文件一多就超时。

### CI 实测（`ci.yml` 最近 100 次 PR 运行，PO 于 `03852f8` 时取）

命令：`gh run list --workflow ci.yml --event pull_request -L 100`，逐个 `gh run view <id> --json jobs` 取 `checks` job 中 `Affected tests` 步骤的起止时间；受影响文件数取该步日志的 “Affected N of M test files” 行（`gh run view <id> --log --job <checks job id>`）。

| run | PR | 改动 | 受影响文件 | 步骤耗时 | 秒/文件 | 结果 |
| --- | --- | --- | --- | --- | --- | --- |
| 50759319258 | #1159 B25 | core/src 2、web 10 等 14 个 | 914 / 1052 | 541 s | 0.59 | 通过，距 job 上限不到 1 分钟 |
| 50228408785 | #1137 S75 ⑤ | core/src 2、web 12 等 16 个 | 未输出（被取消） | 545 s 后取消 | — | **job 超时**（job 617 s） |
| 50221830440 | #1136 FAMA-70 | core/src 8 等 20 个 | 946 / 1011 | 449 s | 0.47 | 8 个用例真失败（非超时） |
| 50658970586 | #1143 UI-23a | web 等 6 个 | 355 / 1038 | 349 s | 0.98 | 通过 |
| 50662983661 | #1145 UI-23b | web 等 7 个 | 356 / 1038 | 349 s | 0.98 | 通过 |
| 50666084695 | #1148 UI-23c | 2 个 | 356 / 1038 | 202 s | 0.57 | 通过 |
| 50187098822 | #1120 | web、scripts 等 12 个 | 344 / 1011 | 250 s | 0.73 | 通过 |
| 50203780985 | #1126 | web 22 等 25 个 | 343 / 1011 | 154 s | 0.45 | 通过 |
| 50191145815 | #1122 | web 9 个 | 343 / 1011 | 151 s | 0.44 | 通过 |

- 只改文档的 PR：0 个受影响文件，7–13 s。
- 受影响文件数呈两簇：改到 core 源码的约 914–946 个（占 90% 以上），其余约 343–356 个。
- 秒/文件差别大：0.44–0.98。UI-23a、23b 只改 web 与图标，356 个文件已用 349 s（job 上限的 58%）。
- `checks` job 中测试以外的步骤合计约 60 s（run 50759319258：检出 13 s、安装 11 s、Chromium 冒烟 9 s、Biome 3 s、类型检查 7 s、preflight 4 s 等）。
- 分片路径：上表同期 46 次 `all=true` 的运行中，单个分片 job 最长 316 s；首个 job 开始到 `verify` 结束 288–404 s（run 50742057776、50806019825）。`vitest list` 约 1 s，带缓存的 `npm ci` 约 7–12 s。

### 修法比较

| 修法 | 结论 |
| --- | --- |
| (a) 受影响文件数超过阈值时改走分片 | **采用**。分片路径已有 46 次运行、最长分片 316 s，余量充足；计数用 `checks` 同一个 `--changed` 选择器，不另维护路径名单 |
| (a′) 按路径判定（如改到 `packages/core/src/**` 即分片） | 不采用：UI-23a、23b 只改 web 就已到 349 s，路径名单兜不住，且要随依赖关系手工维护 |
| (b) 调大 timeout 或调整顺序 | 不采用：串行总时长不因顺序而变；调大上限只是推迟，914 个文件串行约 9 分钟，比分片慢约一倍，且随测试增长继续变长 |

## 要求

1. **计数**：`plan` 先列出受影响的测试文件，再判定 `all`。
   - 在 `scripts/ci.ts` 的 `plan` 分支（`:498`–`:516`）中，于 `selectPrTests` 之前运行 `npx vitest list --changed "origin/<base>" --filesOnly --json=artifacts/ci/affected.json`，读取其中的条目数作为受影响数。条目口径须与 `checks` 日志 “Affected N of M” 的 N 相同（同为 `CI_TEST_LAYER=pr`，见 `ci.yml:15`–`:16`），验收 3 核对。
   - 受影响数为 0 时须正常得到 0（只改文档的 PR）；`vitest list` 失败时 `plan` 失败，不得按 0 处理（`verify` 会因 `plan` 失败而失败，`ci.ts:352`）。
2. **判定**：`selectPrTests(files: string[], affected = 0)` 返回 `{ all }`，`all` 为“现有配置类规则为真”或“`affected > AFFECTED_SHARD_THRESHOLD`”。返回形状不变，`verify` 与下游 job 不改。
   - 新增导出常量 `AFFECTED_SHARD_THRESHOLD = 380`，放在 `VERIFY_SHARD_COUNT`（`ci.ts:261`–`:262`）旁，注释写出下面的推导与 D1306。
   - **阈值推导**：job 上限 600 s − 测试外步骤约 60 s = 540 s；留 30% 余量得 378 s；按实测最慢 0.98 s/文件，约 386 个文件；向下取整为 **380**。现有只改 web 的 PR（343–356 个）仍走增量；改到 core 源码的 PR（914–946 个）走分片。
3. **`plan` job**（`ci.yml:25`–`:45`）：
   - `setup-node` 加 `cache: npm`（同 `checks`，`ci.yml:55`–`:58`）；
   - 在 “Check public npm registry”（`:39`–`:40`）之后、“Select tests”（`:41`–`:45`）之前加 `npm ci --no-audit --no-fund`。注册表检查仍在任何安装之前，`:38` 的注释相应改为包括 `plan` 自身的安装；
   - `timeout-minutes: 10`（`:27`）不变。
4. **摘要**：`plan` 的步骤摘要（`ci.ts:515`）在 “all tests” 之外写出“受影响 N 个文件，阈值 380”；控制台 JSON（`:516`）加 `affected` 字段。
5. **顶部注释**（`ci.yml:18`–`:23`）：写明 `all=true` 的两种来源（配置类改动；受影响文件数 > 380，D1306），并加回归阈值：`all=false` 的 PR 中 `Affected tests` 步骤超过 420 s（job 上限的 70%）时，开 issue 并通知 PO 与 TL，附 run 链接、受影响数与耗时，由 PO 按该 run 的秒/文件重算阈值。原有的 AC7（`all=true` 超过 9 分钟）保留。
6. **不改**：`checks` 的 `Affected tests` 步骤仍是 `all=false` 时的执行者（`ci.yml:91`–`:96`），`all=true` 时照旧跳过它、改由分片执行；分片数、权重、`verify` 不变。

## 测试

在 `packages/infra/test/tooling/ci.test.ts` 的 “CI selection and reporting”（`:33` 起）中加用例，不新建文件：

1. 只改组件时，受影响 380 个仍为增量，381 个为 `all: true`（如 `selectPrTests(["packages/web/src/App.tsx"], 380)` 与 `381`）。
2. 配置类改动在受影响 0 个时仍为 `all: true`（沿用 `:40`–`:56` 的循环，不改原断言，加一行 `affected = 0` 的调用即可）。
3. `AFFECTED_SHARD_THRESHOLD` 为正整数，且小于 `ci.yml` 中 `checks` 的 `timeout-minutes` 秒数除以 0.98（读 `ci.yml` 文本解析，防止日后调小上限而忘记阈值）。
4. 若把计数解析写成独立函数（例如读 `affected.json`），加 0 条与 2 条两种输入的用例；不写独立函数则不加。

用例 1、3 在基线上必然失败（`selectPrTests` 不接受计数，常量不存在）。

## 基线命令（PO 已在 `03852f8` 上跑过）

```powershell
node --input-type=module -e "import {selectPrTests} from './scripts/ci.ts'; console.log(JSON.stringify(selectPrTests(['packages/core/src/domain/signed-input.ts','packages/web/src/x.ts'])))"
```

基线输出 `{"all":false}`：改到 core 源码的 PR 留在串行路径上，与 #1137 的超时一致。改后带计数调用（第二个参数 914）应输出 `{"all":true}`。

## 验收

1. 测试 1–3（及 4，若适用）通过；既有 `ci.test.ts` 用例不改且全部通过。
2. 本 PR 自身的 CI：`plan` 摘要写出受影响数与阈值（本 PR 改 `scripts/ci.ts`，按配置类规则走分片）；`verify` 通过。PR 正文附 run 链接与摘要原文。
3. **计数口径**（在 Demo 窗口外、本地）：在 `7c08f07`（#1159 的合并提交，父提交 `cf6ccda`）上运行 `CI_TEST_LAYER=pr npx vitest list --changed cf6ccda --filesOnly --json=<临时文件>`，条目数应为 914（run 50759319258 的 “Affected 914 of 1052”，该 run 的 head `b9d849e` 即 #1159 的最终 head）。不一致时停下报 PO，不调整阈值去凑。再在干净工作树上以 `--changed HEAD` 运行一次，确认 0 条时正常退出。PR 正文附两次的命令与条目数。
4. `scripts/ci.ts`、`ci.yml`、`ci.test.ts` 之外无改动；`git diff --stat` 附在 PR 正文。
5. **合并后观察**（不作合并条件）：合并后第一个改到 core 源码、且不改配置类文件的 PR，其 `plan` 摘要应为 `all tests: true`，并在 AC7 的 9 分钟内完成。版本管理把 run 链接记入 S76“进展”。

## 首屏与 bundle

不进 bundle，首屏与各路由 ±0；不需要测量。

## AI 能力在界面上的体现

**不适用**：本步只改 PR CI 的测试选择，不改任何页面、✦ 入口、AI 请求、scope 或回答。间接作用是让改动 AI 契约（如 `contracts/ai-interpret.ts`）的 PR 不再因超时卡住合并，但不是界面上的能力。

## 可读性

本步不改界面，以下各条都是代码。

1. **函数长度**：`selectPrTests` 增加不超过 3 行；`plan` 分支增加不超过 15 行。超出则把计数抽成一个小函数（如 `affectedCount(json)`），并按测试 4 加用例。
2. **重复**：阈值只在 `AFFECTED_SHARD_THRESHOLD` 一处定义；`ci.yml` 注释引用常量名与 D1306，不写第二份数字；`--changed` 的基准写法与 `checks`（`ci.yml:96`）一致。
3. **命名**：常量名写明含义（受影响数超过即分片）；摘要用词与 `checks` 日志的 “Affected” 一致。
4. **注释**：常量旁的注释写出“540 s × 0.7 ÷ 0.98 s/文件 ≈ 386 → 380”的推导与数据来源（本书“来由”），便于日后重算。

## 防止打回

1. 不改分片数、权重与 `verify`；任何“顺带”的 CI 改动都不做。
2. 计数失败不得当 0；只改文档的 PR 仍须 0 个、几秒内通过。
3. 验收 3 的计数与 914 不一致时，停下报 PO，不改阈值去凑数。
4. 开工与 rebase 时重核上文所有 `path:line`，并重跑“基线命令”。
5. 合并后 D1291 失效：TL 的合并记录写明“D1291 随本 PR 失效”，PO 在 S76 Backlog 状态表同步。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1306 | S76 ③ PR CI 的 Affected tests 超时（Backlog 26）：① 采用修法 (a)：`plan` 在判定前用与 `checks` 相同的 `--changed` 选择器列出受影响的测试文件，**受影响数 > 380** 时 `all=true`，改走现有 5 个分片；配置类规则不变；② 阈值按 CI 实测推导：job 上限 600 s − 测试外步骤约 60 s，留 30% 余量，按实测最慢 0.98 s/文件，约 386 → 380；只改 web 的 PR（343–356 个）仍走增量，改到 core 源码的 PR（914–946 个）走分片；③ 不采用按路径判定（UI-23a、23b 只改 web 已到 349 s）与调大 timeout（只推迟，且比分片慢约一倍）；④ `plan` job 增加带缓存的 `npm ci`（约 7–12 s）；`vitest list` 失败时 `plan` 失败，不当 0；⑤ 新回归阈值：`all=false` 的 PR 中 `Affected tests` 超过 420 s 时开 issue 并通知 PO 与 TL，按该 run 重算阈值；AC7 保留；⑥ 不新增测试文件、不改权重；不需要独立 QA；⑦ 合并后 D1291 失效；⑧ 任务书由 PO 按 CI 实测写（原定版本管理，D1297 ⑤），开工者由 TL 定 | CI、流程 | 本书“来由”；[S75](S75.md) Backlog 26、D1291；D1200；D1297 ⑤；TL 分配 D1306 起 |
