# v0.50.0 Demo 运行记录（完整运行通过）

## 1. SHA 角色

| 角色 | SHA |
| --- | --- |
| 应用树（被演示的产品） | `32192ce6ec9cd142c8238395570ebb93e319d178`（RC #1154 合并提交，即 v0.50.0 的 tag 目标；`packages/` 等于 `3085b5ab`） |
| 工具树（脚本与 slot 门禁，运行时） | `5a5744375b1370b19948295b8894556b7eda947c`（基于 main `14b82da8`；比 `14b82da8` 多 5 个脚本修复提交，见 §3） |
| 工具树（自测与本 PR 终点） | `b7929714c1da018b870959d196e73f5cb8757c36`（只比运行时多一个提交：自测注释，不改行为） |

runner 日志：`runner start head=32192ce6…`、`tooling head=5a574437…`、`base head=5a574437… status=[]`（见 `logs/slot-run-summary.log`）。main 的 `14b82da8` 已含 #1156（MA-32，不属本版）；本次演示的是 `32192ce`，不是 main 最新。

## 2. 授权与端口

- 每次运行均在 Team Leader 授予的规则 16 窗口内进行；LearnCraft 与 QA 优先。
- 演示端口 4412，演示账套是临时账套，位于 `%TEMP%`，运行后删除（`exists=False`）。
- 不连 4173 账套，不碰真实旧账与 `.bak`；4195/4400/4411/4413 未动。
- 本机 4393 部署是本角色的本地部署；仅在 TL 批准下为 slot 门禁暂停，结束后用同一构建、同一环境变量和同一数据库重启（HTTP 200 已确认）。

## 3. 必须披露的迭代（第 1–7 次，含 6b/6c 两次 slot 失败）

本版的所有失败都是脚本/环境问题，没有发现产品缺陷。

| 次 | 结果 | 原因与处理 |
| --- | --- | --- |
| 1 | dry 失败（场景 110） | 脚本仍期望 MA 章节标题为 29 个样例，产品已是 31（MA-30、MA-31）；改 `ui-scenes.mjs`、`fake-browser.mjs` 为 31 |
| 2 | dry 失败（场景 127） | 结果框高 626 px，超出 900 px 视口，`mustBeOnScreen` 失败；改为先 `revealTop` |
| 3 | 单场景运行：127 通过，128 失败 | 断言整个 `nav`（1328 px，超出视口）；改为断言首个图标 `nav a > svg` |
| 4 | 单场景运行：128 通过，129 失败 | 页面尚未渲染；加 `until` 等待模式开关出现 |
| 5 | 单场景 dry 通过；slot 预检失败（退出 4） | 工具树没有 `node_modules`，找不到 `tsc`；用指向应用树 `node_modules` 的联接 |
| 6 | dry 失败（场景 120，FA-26） | 打开样例后公司列表重新取数，页面退回“公司 TBxxx 不在已加载的页面”（D966，与 S74 第 6 次同类）；`navigation.mjs` 新增 `waitLoaded`（循环点“载入更多”并带期限），场景 120 使用 |
| 6b | dry 通过；slot 预检失败（退出 6） | 联接把 `@erp/*` 解析到应用树，基线树 tsc 报 25 个新键；改为工具树自有 `@erp` 联接（`tsc errors=0`） |
| 6c | dry 通过；slot 预检 15 分钟超时（退出 3） | SR-C2 计入 1 个 node 进程：本角色的 4393 部署（PID 95552）；TL 批准后暂停 4393 重跑 |
| 7 | **通过** | 本记录 |

第 7 次的 dry 与 slot 各一次；`FAILED-*` 截图为 0。

## 4. 第 7 次运行

- 窗口：2026-12-21 03:16:43 至 04:22:14（PST），`window end … failed=none`。
- 命令：`pwsh -NoProfile -File <tool>\docs\demo\v0.50.0\scripts\window-commands.ps1 -AppRoot <app> -ToolRoot <tool> -OutDir <evidence> -Port 4412`
- 入口脚本 sha256（git 对象字节，LF）：`3493c93dab27268f7a1f8dc3d46cd26b9926a80911564b01eef31b3b4c1f8b7e`（`logs/window.log`）。

| 步骤 | 退出码 | 结束时间 |
| --- | --- | --- |
| build | 0 | 03:16:50 |
| browser-dry | 0 | 03:48:49 |
| slot-run | 0 | 04:22:14 |
| snapshot-outer | 0 | 04:22:14 |

- 步骤前 node 进程数：80（`logs/node-processes-before.tsv`，只含 PID 与时间）。
- 门禁快照：`snapshots=34 rows=5636 errors=0 timedOut=false exit=0`（`logs/gate-snapshot.stdout.log`）；slot 步骤 `counted-after=0`。
- preflight（head 与 base）均退出 0，新增键 0、减少键 0。
- 账套收据 sha256：dry `606d918a…9e`，slot `416cb47b…e7`（`logs/account-receipt-*.txt`）。
- 截图：`shots/` 424 张 PNG + `capture-log.json`（每张记 sha256）。424 = v0.49.0 的 402 + 11 × 2。只提交 slot 阶段的截图，dry 阶段的截图不提交。
- 场景 125–129 全部在真实浏览器中通过（MA-30/MA-31、FAMA-70 原因句、图标与站点标志、带符号字段键盘）。图标已进 main，所以全部截图重拍。
- 自测：`capture.selftest.mjs` 在工具树 `b7929714` 上 87/87，用时约 20.5 分钟（2026-12-21 04:24–04:44），日志 sha256 `240847C1…4284`（日志不入库）。

## 5. 已知缺口与未提交项

- 日志中的绝对路径已换成 `<app>`、`<tool>`、`<evidence>`、`%TEMP%`、`<worktrees>`。
- 未提交：`snapshot.tsv`、`excluded.tsv`、`processes.tsv`、原始 gate-snapshot tsv，以及 `slot-summary.log` 里的 `excluded pid=` 行（含他人进程的命令行）；已提交的 `logs/slot-run-summary.log` 已去掉这些行。
- 目检由评审负责；演示 AI 为脚本化输出。
- 运行用的工具树 `5a574437` 与本 PR 终点 `b7929714` 之间只差自测注释；`evidence-sha256.txt` 覆盖 `logs/`、`shots/` 与本文件。
- 原始证据只在本机的运行目录里，仓库中的副本即为可审计版本。
