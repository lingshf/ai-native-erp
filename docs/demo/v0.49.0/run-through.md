# v0.49.0 Demo 运行记录（第 7 次运行通过）

## 1. SHA 角色

| 角色 | SHA |
| --- | --- |
| 应用树（被演示的产品） | `35306010dcd01c44c6b1d1b2d6f1ad7e6ae0a875`（RC #1134 合并提交；`packages/` 自 `ec52483` 起无改动） |
| 工具树（脚本与 slot 门禁） | `df36927f6318fc58969a152e6cf10547f9b5bc29`（#1155 的 `clickExplain` 提交） |

runner 日志：`runner start head=35306010…`、`tooling head=df36927f…`、`base head=df36927f… status=[]`（见 `logs/slot-run-summary.log`）。

## 2. 授权与端口

- 每次运行均在 Team Leader 授予的规则 16 窗口内进行；LearnCraft 优先。
- 演示端口 4412，演示账套是临时账套，位于 `%TEMP%`，运行后删除（`exists=False`）。
- 不连 4173 账套，不碰真实旧账与 `.bak`；4195/4400/4411/4413 未动。
- 本机 4393 部署是本角色的本地部署；第 5 次之后的运行只在 TL 批准下暂停它，并在运行结束后用同一构建、同一环境变量和同一数据库重启（200 已确认）。

## 3. 必须披露的迭代（第 3–7 次）

| 次 | 结果 | 原因与处理 |
| --- | --- | --- |
| 3 | 失败 | 场景 110：`generate()` 之后 ✦ 状态未就绪；修复为 `3719c775` |
| 4 | slot 预检 15 分钟超时（退出 3） | 门禁规则 SR-C2 计入了 2 个 node 进程，其一是本角色的 4393 部署 |
| 5 | 同样超时 | 计入 PID 42800（4393 部署）与 41560（本角色遗留的调试脚本）；LearnCraft 的 vite preview 进程未计入 |
| 6 | 失败（退出 1），约 31 分钟后 | `ui21StarColumn`：✦ 开关 `aria-disabled`。根因是工具竞态：`generate()` 返回后公司列表重新取数，目录退回“公司 TBxxx 不在已加载的页面”（设计如此，D966），裸 `.click()` 等待 90 秒；不是产品缺陷。修复：`navigation.mjs` 新增 `clickExplain`（循环点“载入更多”并带期限重试），`ui-scenes.mjs` 的 UI-20/UI-21 三处改用；单场景在 600 家公司的新账套上通过；自测 86/86 |
| 7 | **通过** | 本记录 |

第 7 次的 dry 与 slot 各一次；`FAILED-*` 截图为 0。

## 4. 第 7 次运行

- 窗口：2026-12-20 22:03:58 至 23:04:52（PST），`window end … failed=none`。
- 命令：`pwsh -NoProfile -File <tool>\docs\demo\v0.49.0\scripts\window-commands.ps1 -AppRoot <app> -ToolRoot <tool> -OutDir <evidence> -Port 4412`
- 入口脚本 sha256（git 对象字节，LF）：`e36212f4ce99420c9903e67a525c3e0c7701202cf1a637dc915dbdbfbe38f4ec`（`logs/window.log`）。

| 步骤 | 退出码 | 结束时间 |
| --- | --- | --- |
| build | 0 | 22:04:04 |
| browser-dry | 0 | 22:33:37 |
| slot-run | 0 | 23:04:52 |
| snapshot-outer | 0 | 23:04:52 |

- 步骤前 node 进程数：80（`logs/node-processes-before.tsv`，只含 PID 与时间）。
- 门禁快照：`snapshots=32 rows=5300 errors=0 timedOut=false exit=0`（`logs/gate-snapshot.stdout.log`）；slot 步骤 `counted-after=0`。
- preflight（head 与 base）均退出 0，新增键 0、减少键 0。
- 账套收据 sha256：dry `c542ee9e…99bd`，slot `44903cbe…91b5`（`logs/account-receipt-*.txt`）。
- 截图：`shots/` 402 张 PNG + `capture-log.json`（每张记 sha256；`capture-log.json` sha256 `bd4b6ab7…a104`）。402 = v0.48.0 的 384 + 9 × 2。只提交 slot 阶段的截图，dry 阶段的截图不提交。
- 场景 121–124 全部在真实浏览器中通过。
- 自测：`capture.selftest.mjs` 在工具树上 86/86，用时约 20.9 分钟，日志 sha256 `00D86475…A77D`（日志不入库）。

## 5. 已知缺口与未提交项

- 日志中的绝对路径已换成 `<app>`、`<tool>`、`<evidence>`、`%TEMP%`。
- 未提交：`snapshot.tsv`、`excluded.tsv`、`processes.tsv`、原始 gate-snapshot tsv，以及 `slot-summary.log` 里的 `excluded pid=` 行（含他人进程的命令行）；已提交的 `logs/slot-run-summary.log` 已去掉这些行。
- 目检由评审负责；演示 AI 为脚本化输出。
- 原始证据只在本机的运行目录里，仓库中的副本即为可审计版本。
