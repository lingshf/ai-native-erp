# v0.52.0 Demo 运行记录（正式运行通过；前一次探针前失败 1 次）

## 1. SHA 角色

| 角色 | SHA |
| --- | --- |
| 应用树（被演示的产品） | `c7a6b765080bbb81c7bc48637f40d7c4751377c9`（RC #1188 合并提交，即 v0.52.0 的 tag 目标） |
| 工具树（脚本与 slot 门禁，运行时） | 同一提交 `c7a6b765`（应用树与工具树是两个不同的 worktree，SLOT-04） |
| 产品终点 | `87af2e4e`（#1187） |

`packages/` 核对：`git diff --stat 87af2e4e c7a6b765 -- packages` 只有 [#1190](https://github.com/lingshf/ai-native-erp/pull/1190)（`dd82044e`）的重构：`packages/core/src/contracts/short-term-financing-calc.ts` 与 `-claims.ts` 里的 `ONE`、`DAYS_IN_YEAR` 改为只定义一次并导出（+4/−5），没有行为变化。Demo 演示的就是含此重构的 `c7a6b765`，所以与 RC 的产品终点 `87af2e4e` 相比多了这一处；其余 `packages/` 相同。

runner 日志：`runner start head=c7a6b765… status=[]`、`tooling head=c7a6b765…`、`base head=c7a6b765… status=[]`（见 `logs/slot-run-summary.log`）。

## 2. 授权与端口

- 在 Team Leader 授予的规则 16 窗口内进行；演示端口 4412，演示账套是临时账套，位于 `%TEMP%`，运行后删除（`exists=False`）。
- 不连 4173 账套，不碰真实旧账与 `.bak`；4195/4400/4411/4413 未动。
- 正式运行没有设置 `ERP_CAPTURE_SURVEY`，也没有设置 `ERP_CAPTURE_SCENES`。
- 本机 4393 是本角色的本地部署。第 1 次运行开始时它已不在监听，没有进程可停；第 1 次结束后我按原方式（`dep-main-10d22fa8` 构建、同一环境变量与数据库）把它拉起，随后为第 2 次运行的 slot 门禁暂停（SR-C2 把它计为 1 个 node 进程），结束后同样重启，HTTP 200 已确认。

## 3. 必须披露的失败（第 1 次运行）

| 次 | 窗口（PST） | 结果 | 原因 |
| --- | --- | --- | --- |
| 1 | 14:18–14:42 | dry 失败（`ma14TransferPricing`，MA-14，en-green-1440；已拍 256 张），未进入 slot | 页面空白：`generate()` 等“Generate a teaching-sample company”按钮 90 s 超时。失败诊断记录了 `pageErrors`：`TypeError: Failed to fetch dynamically imported module: …/assets/sandbox-banner-….js`，和 `consoleTail`：`Failed to load resource: net::ERR_NO_BUFFER_SPACE`。这是 Windows 的网络缓冲空间一时耗尽（本机资源），不是脚本选择器问题，也不是产品缺陷；该场景是 v0.51.0 之前就有的旧场景 |
| 探针 | 14:43 | 单场景 `ma14TransferPricing`（`ERP_CAPTURE_SURVEY=1`、`ERP_CAPTURE_SCENES=ma14TransferPricing`，仅探针） | 4 张全部通过，无法复现 |
| 2 | 14:45–16:05 | **通过** | 本记录 |

没有改过产品代码，也没有改过脚本；第 2 次是同一提交、同一脚本的完整重跑，在 TL 的同一窗口授权内进行。

## 4. 第 2 次（正式）运行

- 窗口：2026-12-22 14:45:05 至 16:05:12（PST），`window end … failed=none`。
- 命令：`pwsh -NoProfile -File <tool>\docs\demo\v0.52.0\scripts\window-commands.ps1 -AppRoot <app> -ToolRoot <tool> -OutDir <evidence> -Port 4412`
- 入口脚本 sha256：`576ee97092a6534188d46a68d7211a9473611df96b123f61968b5e1ceec23bad`（`logs/window.log`）。
- 步骤前 node 进程数：0（`logs/node-processes-before.tsv`）。

| 步骤 | 退出码 | 结束时间 |
| --- | --- | --- |
| build | 0 | 14:45:10 |
| browser-dry | 0 | 15:24:27 |
| slot-run | 0 | 16:05:11 |
| snapshot-outer | 0 | 16:05:12 |

- 门禁快照：`snapshots=41 rows=240 errors=0 timedOut=false exit=0`（`logs/gate-snapshot.stdout.log`）；slot 步骤 `counted-after=0`。
- preflight（head 与 base）均退出 0，新增键 0、减少键 0；tsc 错误 0，TDZ 发现 0。
- 账套收据 sha256：dry `d043eb1f…`，slot `914eadc7…`（完整值见 `logs/window.log`）（`logs/account-receipt-*.txt`；与 `logs/window.log` 一致）。
- 截图：`shots/` **456 张** PNG + `capture-log.json`（每张记 sha256，已逐张核对：不符 0，`FAILED-*` 0）。dry 阶段同样是 456 张，不提交。456 与假浏览器自测的预期一致（182 个场景函数，两种语言各 228 张）。
- 目录行数 76（`capture-log.json` 的 `catalogue rows`）。
- 新场景 133–137b（MA-34 租赁或购买、MA-35 期权价值评估、MA-36 可持续增长率、FA-39 企业合并、MA-37 短期筹资，及各自的阻断态）全部在真实浏览器里通过；此前未经证明的选择器与字段 id（`#lb-leaseTerm`、`#ov-riskFreeRate`、`#sg-profitMargin`、`#bcm-consideration`、`#stf-creditDays`）因此得到证明。我抽查了 133（MA-34 租赁或购买，zh-red）和 136b（FA-39 缺字段阻断，zh-red）的桌面截图：133 的“计算结果”标题与“解读租赁或购买决策”按钮在视口内，AI 解读面板显示演示输出；136b 显示缺字段提示且不出结果。

## 5. 已知缺口与未提交项

- 日志中的绝对路径已换成 `<app>`、`<tool>`、`<evidence>`、`%TEMP%`、`<worktrees>`、`<home>`（含正斜杠形式）；`slot-run-summary.log` 去掉了 `excluded pid=` 行（含他人进程的命令行），并把 `PSModulePath=` 的值替换为 `<redacted>`（v0.51.0 的 N1 教训）。
- 未提交：`snapshot.tsv`、`excluded.tsv`、`processes.tsv`、原始 gate-snapshot tsv，以及 dry 阶段截图和 `dry/shots/capture-log.json`、第 1 次失败运行的原始目录。
- 目检由评审负责；演示 AI 为脚本化输出。我只抽查了上面两张桌面截图。
- 个别高于视口的结果块只保证标题和第一行数据在视口内，截图不是整页。
- 原始证据只在本机的运行目录里，仓库中的副本即为可审计版本；`evidence-sha256.txt` 覆盖 `logs/`、`shots/` 与本文件。

## 6. 自测

`capture.selftest.mjs` 的结果见 [#1188](https://github.com/lingshf/ai-native-erp/pull/1188)：规则 16 窗口内的全量运行第一次因场景 110 的目录计数失败（假浏览器的旧计数），修复后只重跑了其中 10 个用例（0 失败），评审在本机复现了修复。本次没有再跑全量 selftest。
