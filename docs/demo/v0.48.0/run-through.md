# v0.48.0 Demo 窗口 run-through（证据）

> 本页记录 2026-12-17 正式 Demo 窗口（门 2 最终一次运行）的运行绑定、结果与已知缺口。**不是 tag 或发布记录**：tag 与 Release 须用户授权；tag 目标按 D1022③ 为本 release-docs PR 的合并提交，此处不定。✦ 输出均为脚本化演示数据。

## 1 SHA 角色

| 角色 | 提交 |
|---|---|
| 应用树（被演示） | `7a6a741214114ae98b42f601cad15ca44e76c131`（#1115，RC 树终点；main Full 50009535078 绿，日志行 “Tested commit 7a6a741214114ae98b42f601cad15ca44e76c131 (requested 7a6a741214114ae98b42f601cad15ca44e76c131)” 已核对） |
| 工具树（Demo 脚本） | 本 PR 入库的 `docs/demo/v0.48.0/scripts/`；运行时这些脚本在工作树中，字节与本 PR 入库内容相同（入口 `window-commands.ps1` 的 sha256 与窗口日志 `entry-sha256` 一致，见第 4 节） |

运行前后应用树 HEAD 均为 `7a6a741…`，运行后 `status=[]`（`logs/runner-slot-start-rev.txt`、`runner-slot-end-rev.txt`、`slot-run-summary.log` 的 `runner done` 行）。本 PR 相对 `7a6a741` 不改 `packages/`（`git diff --name-only 7a6a741 <head> -- packages` 为空，见 PR 正文）。

## 2 授权与端口

协调者按规则 16 授权 Node 与 Chrome 窗口。端口 4410（非 4173）。最终运行窗口 12:53:52 开始，14:05:08 结束（PT，2026-12-17）。窗口期间机器与其他项目共用，期间协调者协调了安静时段；slot 阶段预检 `counted=0` 连续 6 次后才开始，结束时 `counted-after=0`。未修改 slot 守卫，也未终止任何不属于本次运行的进程。

## 3 门 2 迭代（须披露）

产品行为自 v0.47.0 起有变化，脚本与假浏览器按真页面调整，**未改产品代码**。门 2 多次运行失败，原因分两类；输出目录为临时目录，不入库。

| 类别 | 现象与原因 | 处理 |
|---|---|---|
| 脚本与真页面不符 | 场景 57b、67、77：输入无效时已开的 ✦ 面板自行关闭（D1273 ②），旧脚本要点“收起” | 改为等面板数为 0 且 ✦ `aria-disabled=true`；假浏览器同步 |
| | 场景 01（en 目录 64 行）、116（FA-36 en 结果块 794 px）、120（最后一列滚动）视口或滚动不够 | 视口加高、`revealTop`、`keepScroll` |
| | `generate()` 返回后 ✦ 入口尚未可用 | 轮询入口可用，最多约 120 s |
| 机器负载 | 其他项目的浏览器与脚本使 CPU 长时间 100%，若干场景随机超时；一次 slot 运行被守卫以“外来计数进程”中止 | `WAIT_MS` 30 s → 90 s；等协调者确认安静时段后重跑 |
| **最终** | **dry 与 slot 均通过（384/384）** | — |

## 4 窗口命令与结果

命令：`pwsh -NoProfile -File <tool>\docs\demo\v0.48.0\scripts\window-commands.ps1 -AppRoot <app> -ToolRoot <tool> -OutDir <evidence> -Port 4410`

脚本 sha256（按提交 blob 字节，LF）：capture `ec08dc28c8b8dde9f8dac4da38c8724b8101fa48589b86ff1c91685b30522314`；run `9c75e3dde0b79ef5f65b5c9a4832b2ae6463f449fa03283ccd6c43829aa8f876`；window-commands `e00bb005ff55e2c09c5dd0ace925380a36c4d0057607cd4d06a8f8d1ef86cdf3`（与窗口日志 `entry-sha256` 一致）。

| 步骤 | 结束时间（PT） | exit |
|---|---|---|
| build | 12:53:58 | 0 |
| browser-dry | 13:33:55 | 0 |
| slot-run | 14:05:07 | 0 |
| snapshot-outer | 14:05:08 | 0 |

窗口结尾 `failed=none nodeSnapshotBefore=ok`（`logs/window.log`）。

- slot 阶段 gate-snapshot：`snapshots=32 rows=436 errors=0 timedOut=false exit=0`（`logs/gate-snapshot.stdout.log`）。
- 回执（各 10 行，原始字节 sha256）：dry `b0181a3005bdfb9a4765b43bed20d6f5717a98a5718fd0bb0360b25e8961e415`，slot `f6336b0ea3d12a9bf1b9c007c327676e2349ecda79f348e145ae2ec99de06239`；两个账套均 `exists=False`，端口 4410 未监听（`logs/window-cleanup-evidence.txt`）。
- **截图张数**：真 Chrome 正式阶段 **384 张 PNG 加 1 个 `capture-log.json`**（`shots/`），`capture done shots=384`（`logs/runner-slot.out.log`）；dry 阶段同为 384 张（仅 slot 阶段入库）。= 358 基线 + 场景 116–120 的 13 个截图 × 2 种语言。74c、74d 已不再拍（假浏览器与真页面一致）。
- 本版新增场景均有截图：116/116b/116c/116d（FA-36 样例、失效态、未来适用法、✦ 阻断）、117（面板标题固定）、118/118b（UI-18 第 7 步两页 ✦ 阻断）、119（输入无效即关面板）、120/120a–d（公司页、顶栏、FA-26 英文 6 列、投资中心）；`01-catalogue-64-*` 为目录 64 行。
- 运行日志无意外的浏览器退出；slot 日志中守卫只有对其他项目 `msedge`/`chrome` 的“排除”记录。

## 5 已知缺口与未提交项

- 演示 AI 为脚本化输出，不代表真实模型质量。
- 现金预测例外（D1273 ⑨，面板开着且字段无错时 ✦ 保持可用）不在 Demo 中拍摄，由单元测试覆盖。
- 门 1（假浏览器自测整套 155 个场景、各 selftest、桩演练）在门 2 前通过；门 2 期间脚本又有小改（见第 3 节），自测随最终脚本字节运行的结论以 CI 与评审为准，此处不另声明。
- 场景覆盖缺口沿用 v0.45.0（应计作废；教学模式关闭的变体；FG32-A 摊销计划的逐步场景；除场景 96 外的 NAV-01 侧栏场景；场景 92 只截界面拒绝）。
- 目检由评审负责，不在此自评。
- slot 阶段被排除的外来进程明细（含命令行与路径）不入库，已从 `slot-run-summary.log` 删除，可核对的只有 `counted-after=0`。
- 未提交：`snapshot.tsv`、`excluded`/`processes` 明细、gate-snapshot 原始 tsv、原始 `slot-summary.log`。文本日志已脱敏（`<app>`、`<tool>`、`<evidence>`、`%TEMP%`），哈希见 `evidence-sha256.txt`（按提交字节）。
- tag 目标未定；v0.40.0 至 v0.47.0 均未打 tag。
