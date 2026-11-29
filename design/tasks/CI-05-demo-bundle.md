# CI-05 Demo 锁定依赖包

- Sprint：S35（[计划](S35.md#ci-05-demo-锁定依赖包)）　依赖：S35 计划（[#504](https://github.com/lingshf/ai-native-erp/pull/504)，已合并为 `1fb06d3`）；CI-04（同一泳道，先完成）　基于 main `1fb06d3`　建议分支：`ci-05-demo-bundle`
- 冲突域（逐个列文件，不加迁移）：
  - 新增：
    - `.github/workflows/demo-deps-windows.yml`：手动触发的 Windows 打包工作流；
    - `scripts/demo/pack-deps.mjs`：在 CI 上生成清单与归档（只用 Node 内置模块与系统 `tar`）；
    - `scripts/demo/fetch-deps.ps1`：本机取包、核对成员、展开、核对、重建链接、加载原生模块；
    - `scripts/demo/selftest-fetch-deps.mjs`：生成构造的恶意归档并驱动 `fetch-deps.ps1` 的拒绝路径（验收 4f），只用 Node 内置模块。
  - 改写（现行规则，同 PR）：`docs/demo/TEMPLATE.md` 第 12、17、19、20、22 条（`:19,24,26,27,29`）与检查清单 `:244`；`docs/release/README.md` 检查清单 `:104`、`:107` 第 (1) 项、`:111`。处理方式见决定 10。
  - 受影响的 e2e 断言：无。不改产品代码与测试；`scripts/demo/assert-web-dist.ps1`、`selftest-web-dist.ps1` 不改。
  - 受影响的文档：上面两个文件。不改：`docs/demo/v*/`、`docs/release/` 下的版本发布记录（历史记录）。检索：`git grep -n -e "npm ci" -e "先 build" -e "npm run build" -- docs/demo/TEMPLATE.md docs/release/README.md`。
  - **不涉及**：产品代码、迁移、`ci.yml`、`full.yml`（CI-04 改）、`bench.yml`、`legacy-snapshot-windows.yml`、分片权重（不新增 vitest 文件）。
- 类型：工具（发布）
- 优先级：P2（S34 回顾行动“Demo 锁依赖”，D681）

## 现状（main `1fb06d3`）

- v0.23.0 的 Demo 因本机包源装不了锁定依赖，只能用旧依赖（D674 例外）。复制 `node_modules` 时，`robocopy /MIR` 跟随了 `node_modules/@erp/*` 的目录联接，用另一棵工作树的 `packages` 覆盖了本工作树（`docs/demo/v0.23.0/run-through.md:29`）。
- 工作区包链接来自锁文件：`node_modules/@erp/core`、`infra`、`web` 三项为 `"link": true`，`resolved` 指向 `packages/*`（`package-lock.json:760-770`）。根 `package.json` 声明 `workspaces: ["packages/*"]`、`engines.node: "26.x"`，并允许 `better-sqlite3` 运行安装脚本（`package.json:6-14`）；`better-sqlite3` 13.0.3 是原生模块（`packages/infra/package.json:16`）。
- 仓库已有 Windows 工作流的写法：`windows-latest`、`actions/setup-node@v7` 的 `26.x`、`npm ci --no-audit --no-fund`（`.github/workflows/legacy-snapshot-windows.yml:12-24`）。上传工件的先例：`actions/upload-artifact@v7`，`retention-days: 14`（`bench.yml:93,102`）。
- `node_modules/` 与 `dist/` 都被 git 忽略（`.gitignore:8,11`），所以展开到工作树后 `git status --porcelain` 仍应为空。
- Demo 入口 `docs/demo/v0.23.0/scripts/run-main.ps1`：参数 `-Shots`（必填）、`-Port`、`-SkipCapture`（`:2-5`）；先调用 `scripts/demo/assert-web-dist.ps1`，dist 不晚于 HEAD 提交时间即以 `stale` 失败（`docs/demo/TEMPLATE.md:24` 第 17 条）。`-SkipCapture` 以 `--no-shots` 运行 `run-demo.mjs`（`run-main.ps1:27`），后者写完 `demo-log.json` 即退出（`run-demo.mjs:141`），**不启动 Chrome**（启动在 `:144`，`--no-shots` 时到不了）。但它仍迁移临时账套、在本机启动 node 服务并造数（`run-main.ps1:18,21,26`），所以按 S35 计划仍占 D442 时段 2（[S35 时段](S35.md#泳道按冲突域)）。
- `run-main.ps1` 的外层退出码不反映干跑结果：`-SkipCapture` 分支只**打印** `dry-run exit $LASTEXITCODE`（`:27`），不据此抛错。可判定的日志行：就绪 `ready port=<N> pid=… start=…`（`:25`，迁移失败会在此之前以 `migrate` 抛错，`:18`）、`dry-run exit <码>`（`:27`）、端口释放 `port <N> released`（`:37`；未释放打印 `port still listening`）。
- 锁文件包源检查 `scripts/check-lockfile-registry.mjs` 从第一个参数读锁文件路径（`:3`，缺省 `package-lock.json`），可以检查另一棵 checkout 的锁文件。
- 旧提交没有本任务的脚本：例如 `1fb06d3` 上 `git ls-files scripts/demo` 只有两个 `.ps1`，没有 `pack-deps.mjs`。所以打包工具不能取自被打包的提交（决定 2）。
- 真实时段运行 `scripts/slot/slot-run.ps1` 在任何步骤之前无条件本机构建（`npm run build`，`:233-235`，失败即 `ABORT`），再做 dist 检查（`:231`）。
- 现行流程中与取包冲突的条款：模板第 12 条（`:19`）与检查清单 `:244` 要求“先 build”；第 17、19、20、22 条（`:24,26,27,29`）要求本机 `npm ci` 及其输出；发布检查清单 `:104`（两处 `npm ci` 开窗前完成）、`:107` 第 (1) 项（`npm ci` 输出 `Tee-Object`）、`:111`（字节基线贴 `npm ci` 输出）。
- GitHub 只在工作流文件位于默认分支时才能用 `workflow_dispatch` 触发它（[GitHub 文档：workflow_dispatch](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#workflow_dispatch)）。所以 PR 合并前无法用正式触发方式运行新工作流，这决定了下面的两类证据。
- `scripts/demo/` 目前只有 `assert-web-dist.ps1` 与 `selftest-web-dist.ps1`（`git ls-files scripts/demo`）。

## 设计决定（产品负责人）

1. **两类证据，分开判定**：
   - **可行性探针**（合并前，在本 PR 中）：证明打包与取包的做法可行。工作流只能从默认分支手动触发，所以探针在一个**临时提交**里给工作流临时加 `pull_request` 触发，在 PR 上跑出工件（目标提交怎么定见决定 2）；本机用取包脚本做核对、拒绝路径与链接重建（验收 4 的 a–d、4e、4f），不启动应用。临时提交在送合并前撤回，PR 正文附撤回前后工作流文件的 diff，证明只差 `on:` 中的 `pull_request` 与决定 2 的取值步骤中 `pull_request` 分支（等价性见决定 2）。探针证据是**合并门槛**，但不算正式验收。
   - **正式取证**（合并后）：工作流进入 main 后，用 `workflow_dispatch` 以一个 main 上的提交为输入正式运行，再在 D442 时段 2 中按 Demo 实际路径验证（验收 5）。正式取证由 QA 在本 PR 的评论中记录；任务状态只有在正式取证通过后才改为完成。正式取证失败按验收 8 处理，并据此决定是否回改模板。
2. **工具与目标分开 checkout**：工作流在同一个运行器上做两次 checkout，每个步骤只用其中一个。
   - `tools/`：**工具提交**，即工作流自身所在的提交。`workflow_dispatch` 时取 `github.sha`（main）；探针时取 `github.event.pull_request.head.sha`（PR 的真实 head，**不用** `pull_request` 事件默认检出的合并提交）。打包脚本与锁文件检查脚本只从这里运行。
   - `target/`：**目标提交**，即要打包的提交。`workflow_dispatch` 时取输入 `commit`；探针时用一个矩阵跑两项：PR 的真实 head（同上），以及一个**不含打包脚本的旧提交** `1fb06d3`（S35 计划合并提交，只用作探针目标），证明工具不依赖目标。`npm ci`、`npm run build` 只在 `target/` 中运行。
   - 取值集中在第一个步骤 `refs`：它按事件类型输出 `tool` 与 `target` 两个 40 位 SHA，其后所有步骤只读 `steps.refs.outputs.*`，不再读事件上下文。撤回临时触发后，删掉的只有 `on: pull_request`、矩阵中的固定旧提交与 `refs` 中的 `pull_request` 分支；其余步骤逐字不变，所以探针与正式运行的打包逻辑等价。
   - 锁文件检查：`node tools/scripts/check-lockfile-registry.mjs target/package-lock.json`。打包：`node tools/scripts/demo/pack-deps.mjs --target target --tool-commit <tool>`。清单与校验一律绑定目标：`commit` 是 `target/` 的 `git rev-parse HEAD`，`lockSha256` 取自 `target/package-lock.json`，归档成员路径相对 `target/`。
3. **归档格式**：工作流内用系统 `tar`（Windows 自带 bsdtar）生成单个 `.tar.gz`，再交给 `upload-artifact`，不依赖上传动作对链接的处理。打包时排除 `node_modules/@erp`，**排除列表从锁文件 `link: true` 的条目推出**，不写死三个包名。归档成员只允许两类前缀：`node_modules/` 与 `packages/web/dist/`，类型只允许普通文件与目录；打包后用 `tar -tvzf` 逐项核对，出现符号链接、硬链接或其他类型即失败（Windows 上 npm 的 `.bin` 是 `.cmd` 垫片而不是链接，这一点未验证，由探针报告实际结果；若有链接，停下报 TL，不放宽规则）。`tar` 保留文件修改时间，dist 的时间来自 CI 构建，晚于 RC 提交时间。
4. **清单** `demo-deps-manifest.json`（与归档并列上传，不打进归档）：`commit`（目标提交）、`toolCommit`（工具提交）、`event`（`workflow_dispatch` 或 `pull_request`）、`lockSha256`、`node`（完整版本）、`platform`、`arch`、`abi`（`process.versions.modules`）、`packedAt`（ISO 时间）、`files`、`bytes`、`archiveSha256`、`excludedLinks`（相对路径列表）、`workflowRunId`。清单中的路径一律相对。
5. **工件名**：`demo-deps-<40 位提交>`，保留天数用具名常量，取 14（与 `bench.yml:102` 相同）。
6. **取包脚本退出码**（具名常量，失败都先打印原因）：0 通过；2 参数或前置条件（目标不是干净工作树、已有 `node_modules`）；3 下载失败；4 清单不符（提交、锁文件哈希、平台、架构、ABI、归档哈希任一项）；5 归档含不允许的成员（决定 7），或展开后发现重解析点；6 链接重建或指向断言失败；7 工作树被改（`git status --porcelain` 非空或 HEAD 变化）；8 原生模块加载失败。
7. **展开安全**（`fetch-deps.ps1`，在任何写入之前）：
   - 先用 `tar -tvzf` 列出全部成员与类型，逐项检查，任一项不合格即退出 5，**不展开任何内容**：只允许普通文件与目录；名称必须落在 `node_modules/` 或 `packages/web/dist/` 之下；拒绝含 `..` 段、以 `/` 或 `\` 开头、含盘符或 `:`（含备用数据流写法）的名称；拒绝符号链接、硬链接、设备、FIFO 及其他类型；拒绝 `node_modules/@erp/` 下的任何成员。
   - 通过后展开到工作树内的临时目录 `.demo-deps-staging-<guid>`，展开后用 `Get-ChildItem -Recurse -Force -Attributes ReparsePoint` 扫描，出现重解析点（联接、符号链接等）即退出 5；无误才把两个前缀目录移入工作树。临时目录在每条退出路径上删除（`finally`）。
   - `git status --porcelain` 与归档哈希核对不能代替上面的检查：前者看不到被忽略路径与工作树外的写入，后者只证明归档没被换过，不证明其内容安全。
8. **路径中的绝对路径**：归档成员名与清单不得含 CI checkout 路径（`$env:GITHUB_WORKSPACE`），工作流内检索并失败。第三方文件**内容**中出现该路径的，工作流列出命中文件并写入日志，不判失败；它们若影响运行，会在验收 4d 与 5 中暴露。理由：原生模块的构建元数据可能记录构建路径，强制为零会把无害的记录变成阻断。
9. **RC 头移动**：取包脚本要求工件提交等于工作树 HEAD。RC 头又多一个提交时，对新提交重跑工作流取新工件，不在本机 `npm ci` 补齐依赖；本机构建是否进行按决定 10 的边界，不因 RC 头移动而增减。
10. **现行流程条款怎么改**（同 PR 改写，历史记录 `docs/demo/v*/` 与版本发布记录不改）：
    - **“不在本机 build”的边界**（评审 6102264336，TL 决定维持现有门禁）：
      - 只适用于 CI-05 的 `-SkipCapture` 工件预演（验收 5，以及模板第 12、17 条中开窗前的 `-SkipCapture` 无浏览器演练）：dist 来自工件，由 `assert-web-dist.ps1` 断言严格晚于 HEAD 提交时间，不本机构建。
      - 真实 `slot-run` 不变：仍无条件本机构建（`slot-run.ps1:233-235`）并做 dist 检查；取包只替代 `npm ci`，锁定依赖来自工件。窗口内的 capture 干跑与真实运行照现行条款构建。
      - 本任务不改任何既有门禁（`slot-run.ps1`、`assert-web-dist.ps1`、`run-main.ps1`、时段批准与真实运行前门槛）；要改须另行批准。
    - 模板第 12 条（`:19`）与检查清单 `:244`：在上面的边界内，`-SkipCapture` 工件预演不先 build，改为“dist 来自工件并通过新鲜度断言”；其余情形保留“先 build”。两处都保留“断言 dist 新鲜度、失败即中止”。
    - 第 17 条（`:24`）：“两处 `npm ci` 在开窗前完成”改为“两处各取自己提交的工件并核对，开窗前完成”；“干跑前先 build”只对开窗前的 `-SkipCapture` 工件预演豁免（见上面的边界），时段内的 build、capture 干跑与真实 `slot-run` 不变；开窗申请所附的 `npm ci` 退出码改为取包脚本退出码、工作流运行号与清单；保留 lock blob、安装后 `git status --porcelain` 为空、窗口内不安装。RC 头多一个提交时按决定 9 重跑工作流取新工件；原文“窗口内在干跑前重新构建一次”保留（`slot-run` 本来就会构建）。
    - 第 19 条（`:26`）与发布清单 `:111`（字节基线）：两侧依赖各取自己提交的工件，贴取包输出代替 `npm ci` 输出；**保留**两侧用相同的本机构建命令（`npm run build`）、相同 lock 文件与产物 SHA-256。基线工作树只用于测量，本机构建在这里是要求，不与决定 9 冲突。
    - 第 20 条 (c)（`:27`）与发布清单 `:104`：“`npm ci` 在开窗前完成”改为“取包在开窗前完成”，引用第 17 条。
    - 第 22 条（`:29`）与发布清单 `:107` 第 (1) 项：用 `Tee-Object` 保存的对象由 `npm ci` 输出改为取包脚本输出，退出码照旧立即记录。
    - 模板写明：工件不可用（工作流失败、过期）时按决定 6 的退出码停下报 TL，回到本机 `npm ci` 须由 TL 给出 Dxxx 例外。
11. **用户可见变化**：无（只改发布工具与 Demo 流程文档）。

## 导航与历史

不适用：不改界面。

## 范围

1. 工作流 `demo-deps-windows.yml`：`workflow_dispatch`，输入 `commit`（必须是 40 位十六进制，否则第一步失败）；`windows-latest`；步骤 `refs`（决定 2）；checkout 工具提交到 `tools/`、目标提交到 `target/`；setup-node `26.x`；`node tools/scripts/check-lockfile-registry.mjs target/package-lock.json`；在 `target/` 中 `npm ci --no-audit --no-fund` 与 `npm run build`；`node tools/scripts/demo/pack-deps.mjs --target target --tool-commit <tool>`；上传归档与清单。超时用具名的 `timeout-minutes`，按探针实测耗时定，PR 附依据。
2. `pack-deps.mjs --target <目录> --tool-commit <SHA>`：读目标锁文件得出 `link: true` 路径；调用 `tar` 打包并排除它们；用 `tar -tvzf` 列出成员，断言只有两类前缀、只有普通文件与目录、没有 `node_modules/@erp/`、成员名不含 `GITHUB_WORKSPACE`；对内容检索 `GITHUB_WORKSPACE` 并列出命中；写清单。
3. `fetch-deps.ps1 -Worktree <路径>`，另需恰好一个来源：`-Run <运行号>`（从 GitHub 下载）或 `-ArtifactDir <目录>`（已下载或自测构造的归档与清单）。从工具工作树运行，目标工作树由 `-Worktree` 指定；见验收 4。
4. `selftest-fetch-deps.mjs`：在临时目录中按 ustar 格式手写构造归档（Node `zlib` + 512 字节头，不依赖 `tar` 能否生成链接），为每个归档写一份与目标工作树一致的清单（使拒绝发生在成员检查，而不是清单核对），逐个以 `-ArtifactDir` 调用 `fetch-deps.ps1` 并核对退出码与写入情况（验收 4f）。
5. 按决定 10 改写 `docs/demo/TEMPLATE.md` 与 `docs/release/README.md`（验收 6）。

## 入口参数与异常

| 输入 | 处理 |
| --- | --- |
| 工作流 `commit` 非 40 位十六进制，或在仓库中不存在 | 第一步失败，不安装、不打包 |
| `-Run` 与 `-ArtifactDir` 都缺或都给，`-Run` 不是数字，`-ArtifactDir` 不存在；`-Worktree` 不存在、不是 git 工作树 | 退出 2 |
| 目标工作树已有 `node_modules`、`packages/web/dist` 或残留的 `.demo-deps-staging-*`，或 `git status --porcelain` 非空 | 退出 2，不展开（防止覆盖） |
| 归档成员不合格（决定 7） | 退出 5，不展开 |

## 不在范围

- 替换 PR `verify`、Full 或 Bench 的安装方式。
- Linux 或 macOS 工件。
- 自动触发（定时、push）；本工作流只手动触发（探针的临时触发除外，决定 1）。
- 回改 v0.23.0 及更早的 Demo 记录。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 证据类别 |
| --- | --- | --- | --- | --- |
| 1 | 工作流只有 `workflow_dispatch` 触发，输入目标提交；工具与目标分两次 checkout（决定 2），依次运行锁文件包源检查（检查 `target/` 的锁文件）、`target/` 中的 `npm ci` 与 `npm run build`、打包、上传。探针两项：PR 真实 head（日志中 `target` 等于 `github.event.pull_request.head.sha`，不是合并提交），以及不含打包脚本的 `1fb06d3`；两项都成功出工件 | 工作流文件 + 运行日志 | GitHub `windows-latest` | 探针（临时触发）；正式（main 上 `workflow_dispatch`） |
| 2 | 归档不含 `node_modules/@erp/`，成员只有 `node_modules/` 与 `packages/web/dist/` 两类前缀；成员名与清单不含 CI checkout 路径；内容命中按决定 8 列出 | `tar -tzf` 输出、检索输出 | GitHub `windows-latest` | 探针 + 正式 |
| 3 | 清单含决定 4 的全部字段，与运行环境一致；`commit` 等于目标、`toolCommit` 等于工具提交，探针中旧目标一项两者不同 | 清单原文 | GitHub `windows-latest` | 探针 + 正式 |
| 4 | 取包脚本（从工具工作树运行）在一棵**与 CI checkout 路径不同**、新建的干净工作树（目标提交）中：a 核对提交、锁文件哈希、平台、架构、ABI、归档哈希，任一不符非零退出；b 按锁文件 `link: true` 重建 `node_modules/@erp/*` 链接，每条断言解析后指向本工作树的 `packages/*`；c `git status --porcelain` 为空、HEAD 未变；d 在本工作树内加载 `better-sqlite3` 并打开内存库 | 脚本输出与退出码 | Windows 本机（不启动应用，不占 D442 时段，但只在没有时段时运行） | 探针 + 正式 |
| 4e | 失败路径各演示一次：篡改清单中的 `abi` → 退出 4；目标工作树已有 `node_modules` → 退出 2 | 脚本输出与退出码 | Windows 本机 | 探针 |
| 4f | 拒绝构造的归档：`selftest-fetch-deps.mjs` 构造 6 个归档，每个只含一个坏成员——`node_modules/../../escape.txt`、绝对路径 `/escape.txt`、盘符路径 `C:/escape.txt`、指向工作树外的符号链接、指向工作树外的硬链接、前缀外的 `packages/core/x.txt`——每个都退出 5。每个用例前后各列一次哨兵目录（工作树的上一级目录，递归，含隐藏项，记路径与 SHA-256）和工作树（`git status --porcelain --ignored`），前后完全相同：工作树外没有新文件，工作树内没有 `node_modules`、`packages/web/dist` 或残留的 `.demo-deps-staging-*` | 自测输出、两次清单的 diff、退出码 | Windows 本机 | 探针 |
| 5 | 按 Demo 实际路径：在干净的 RC 工作树上用取下的包运行 `run-main.ps1 -SkipCapture -Shots <…> -Port <非 4173>`。外层退出码不足以判定（`dry-run exit` 只打印，`run-main.ps1:27`），日志必须依次含：没有 `web dist check exit`（dist 新鲜度通过，`:13`）、`ready port=<N>`（迁移与启动成功，`:18,25`）、`dry-run exit 0`（`:27`）、`port <N> released`（`:37`），且没有抛出的错误。**不运行 `npm run build`，不改文件时间**（只限本预演，见决定 10 的边界）；记录工件大小与工作流耗时。不启动 Chrome，但会启动 node 服务，所以在 TL 安排的 D442 时段 2 内运行 | 运行日志 | Windows 本机，D442 时段 2 | **仅正式**（需要 main 上的工作流） |
| 6 | 按决定 10 改写（含“不在本机 build”的边界：只限 `-SkipCapture` 工件预演，真实 `slot-run` 仍本机构建，既有门禁不改）模板第 12、17、19、20、22 条与检查清单 `:244`，以及发布清单 `:104`、`:107` (1)、`:111`：开窗申请附应用与 tooling 两处的工作流运行号、清单、取包脚本退出码与 `git status --porcelain` 输出；字节基线两侧各用自己提交的工件、保留本机构建命令与产物 SHA-256；`Tee-Object` 保存取包脚本输出。改后用冲突域中的检索命令复查，命中的每一处要么已改，要么在 PR 正文说明为何保留（例如字节基线的本机构建）；不留下与新做法矛盾的条款 | `git diff` + 检索输出 | — | 本 PR |
| 7 | 两棵工作树按顺序取包：一处结束并记录退出码后再开始另一处；任何时候不在工作树之间复制 `node_modules`（写入模板第 17 条） | `git diff` + 正式取证日志的时间顺序 | — | 本 PR（条款）+ 正式（日志） |
| 8 | 取包或核对失败时停下报 TL，不沿用旧依赖（写入模板第 17 条）；正式取证失败时，任务不标完成，TL 决定修复或回退模板条款 | `git diff` | — | 本 PR |

## 性能考虑

- **规模 / 热点**：一次 `npm ci` + build + 打包，归档体积约为 `node_modules` 压缩后的大小（未知，由探针实测）。
- **读写路径、索引、分页、事务**：不适用。
- **前端开销**：不适用，不改产品包。
- **预算与验证方式**：不预设体积或耗时阈值（无依据）。探针记录归档字节、文件数与工作流耗时，PR 据此定 `timeout-minutes`；正式取证再记录一次。数字一律附原始输出（路线图 §5“数字出现即附证据”）。

## 可读性

- **热点文件**（路线图 §5 ③）：`docs/demo/TEMPLATE.md` 与 `docs/release/README.md` 在 `1fb06d3` 上不足 800 行，不是热点；改写在原条款处进行，不追加新段落；其余文件新增。
- **结构要求**（② ④ ⑤ ⑥）：
  - `pack-deps.mjs` 拆为具名函数：读锁文件得链接列表、打包、列成员并校验、内容检索、写清单；入口只编排。
  - `fetch-deps.ps1` 每个核对步骤一个函数（取得来源、核对清单、校验成员、展开到临时目录并扫描重解析点、移入、重建链接、校验工作树、加载原生模块），失败时 `exit` 对应的具名退出码；主流程不嵌套超过路线图 ② 的层数。
  - `selftest-fetch-deps.mjs` 的 ustar 头写成一个具名函数，6 个用例是一张表（名称、成员、期待退出码），不逐个复制流程。
  - 退出码、保留天数、允许的成员前缀与成员类型都是具名常量；链接列表与清单字段在打包与取包两端各读一次锁文件得出，不在两处手写同一列表（④）。
  - 注释只写“为什么”，例如为什么不跟随链接（引 `run-through.md:29`）。
- **搬移类任务**：不适用。
- **验收**：PR 正文“可读性”一节按路线图 §5 ①–⑥ 填写。

## 设计阶段质量项

- **UI**：not_applicable。只改发布工具与流程文档。
- **功能边界**：applicable。CI 负责打包与清单（工具与目标分开），本机脚本负责成员检查、核对与链接，`run-main.ps1` 不改；失败边界见退出码与验收 8。
- **性能计划**：applicable，见“性能考虑”；阈值待探针实测，不预设。
- **类型**：`.mjs` 与 `.ps1`，不进 TS 检查（与 `scripts/demo/assert-web-dist.ps1` 相同）。

## 证据要求

| 验收 | 类别 | 命令或产物 | 取证位置 | 核对人 |
| --- | --- | --- | --- | --- |
| 1–3 | 探针 | 临时触发的工作流运行链接（两项矩阵）；`refs` 步骤输出与 PR head SHA 的对照；`tar -tvzf` 摘要与检索输出；两份清单原文；撤回前后工作流文件 diff | GitHub `windows-latest`（PR 上） | Reviewer |
| 4、4e、4f | 探针 | `fetch-deps.ps1` 完整输出与退出码（`Tee-Object`），对 PR head 与 `1fb06d3` 两个工件各一次；新建工作树的 `git rev-parse HEAD` 与 `git worktree list` 行（证明路径不同）；`selftest-fetch-deps.mjs` 输出与哨兵清单 diff | Windows 本机，无 D442 时段时 | QA |
| 6–8 | 本 PR | `git diff <base SHA> -- docs/demo/TEMPLATE.md docs/release/README.md`；冲突域检索命令的输出 | PR 正文 | Reviewer |
| 1–4 | 正式 | main 上 `workflow_dispatch` 的运行链接、清单、取包输出 | GitHub + Windows 本机 | QA（PR 评论） |
| 5、7 | 正式 | `run-main.ps1 -SkipCapture` 完整日志（标出验收 5 的四行）；工件大小、工作流耗时；两处取包的时间顺序 | Windows 本机，D442 时段 2 | QA（PR 评论） |

- **合并门槛**：探针证据（验收 1–4、4e、4f）与验收 6–8 的文档改动完整；临时触发已撤回。
- **合并后检查**：正式取证（验收 1–5、7）由 TL 安排 D442 时段 2 后进行，QA 在本 PR 评论记录；通过后 Product/Design 把 CI-05 状态改为完成。模板随本 PR 改为取包；正式取证完成之前若要开 Demo，不得按旧条款本机 `npm ci`，须由 TL 给出 Dxxx 例外。

## 设计自查

- [x] 1 事实有来源（见“现状”，含 GitHub 文档）
- [x] 2 进行中的 PR：无
- [x] 3 依赖与泳道一致（CI-04 先完成，同一开发）
- [x] 4 不新增 CSS
- [x] 5 转述保留限定语（S35 第 4 条“只比 Node 主版本不够”、第 5 条“不另外为过检查改动文件时间”）
- [x] 6 无共享单文件冲突（不改分片权重）
- [x] 7 入口参数异常已列
- [x] 8 旧条款（本机 `npm ci`、“先 build”）在模板与发布清单原处改写（决定 10）
- [x] 9 导航与历史：不适用
- [x] 10 不截图
- [x] 11 无“等价 / 字节”证明；体积数字附原始输出
- [x] 12 受影响的 e2e 断言：无
- [x] 13 热点文件：无
- [x] 14 检索命令已在 `1fb06d3` 上实跑
- [x] 15 无门禁类验收
- [x] 16 不新增 vitest 文件
- [x] 17 不改产品包
- [x] 18 四项质量项已填
- [x] 19 每条验收写了证据类型、平台与证据类别（探针 / 正式）
- [x] 20 合并后检查（正式取证）已列
- [x] 21 PR 正文附“断言 → 来源”（本任务书 PR 附）
- [x] 22 不钉版本
- [x] 23 证据计划逐条写明
- [x] 24 跨文件验收：`docs/demo/TEMPLATE.md` 与 `docs/release/README.md`，按条列出（决定 10、验收 6）
