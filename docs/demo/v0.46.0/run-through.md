# v0.46.0 Demo 窗口 run-through（证据）

> 本页记录 2026-12-16 正式 Demo 窗口（门 2 第 3 次运行）的运行绑定、结果与已知缺口。**不是 tag 或发布记录**：tag 与 Release 须用户授权；tag 目标按 D1022③ 为本证据 PR 的合并提交，此处不定。✦ 输出均为脚本化演示数据。

## 1 SHA 角色

| 角色 | 提交 |
|---|---|
| 应用树（被演示） | `c62ed8ef77764b09a56f3a7eb1c66a758604a018`（#1078，main Full 49819344278 绿） |
| 工具树（Demo 脚本） | `23bc8f5c35050486d4377302b891bdd51e6d9401`（分支 `rm/v0.46.0-demo-scripts`，随本 PR 入库；其 `packages/` 不在内） |

运行前后应用树 HEAD 均为 `c62ed8e…`，运行后 `status=[]`（`logs/runner-slot-start-rev.txt`、`runner-slot-end-rev.txt`、`slot-run-summary.log` 的 `runner done` 行）。本 PR 相对 `c62ed8e` 不改 `packages/`（`git diff --name-only c62ed8e <head> -- packages` 为空，见 PR 正文）。

## 2 授权与端口

协调者按规则 16 授权窗口（门 1 与门 2 连续使用，后又在同一窗口内重跑门 2）。端口 4410（非 4173、4392、4393）。最终运行窗口 07:38:46 开始，08:26:47 结束（PT，2026-12-16）。

## 3 门 2 迭代（须披露）

门 2 共运行 3 次，前 2 次失败，均为本版新写场景脚本的缺陷（不是应用缺陷），已前向修复；输出目录为临时目录，不入库，仅作披露。

| 运行 | 工具树 | 结果与原因 | 修复 |
|---|---|---|---|
| 1 | `9ee9b4d` | 场景 103（FA-31）：锚点取了整个结果块（784 px 高），放不进窗口 | `0aec02b`：锚点改为结果表 |
| 2 | `0aec02b` | 场景 104（FA-32）：净利润在表下一行文字里，不在表中 | `23bc8f5`：表内核对期末未分配利润，净利润由结果块文字检查覆盖 |
| **3** | `23bc8f5` | **通过**（正式运行） | — |

## 4 窗口命令与结果

命令：`pwsh -NoProfile -File <tool>\docs\demo\v0.46.0\scripts\window-commands.ps1 -AppRoot <app> -ToolRoot <tool> -OutDir <evidence> -Port 4410`

脚本 sha256（按提交 blob 字节）：capture `e11740fe51b4a34c2b86280e6117645f92fee58b9b475bba11c3c198bf31fb6b`；run `5bc7956b7cd661dc7855bb8aaf15472d3829ad1c3290757ff961d864ea18d4e6`；window-commands `4980161e891409a4cb0a6da8e79248fc793af9e2e7e3334bf021e0197159eea5`（与窗口日志 `entry-sha256` 一致）。

| 步骤 | 结束时间（PT） | exit |
|---|---|---|
| build | 07:38:50 | 0 |
| browser-dry | 08:01:33 | 0 |
| slot-run | 08:26:46 | 0 |
| snapshot-outer | 08:26:46 | 0 |

窗口结尾 `failed=none nodeSnapshotBefore=ok`（`logs/window.log`）。

- slot 阶段 gate-snapshot：`snapshots=25 rows=144 errors=0 timedOut=false exit=0`（`logs/gate-snapshot.stdout.log`）。
- 回执（各 10 行，原始字节 sha256）：dry `2c0cb6bdbaf922826925315c563f657fb01bf2442424602633dec7f8fa311fb4`，slot `b4e2fe53b9818ffdf69d40f96223e2f5e66232afca69564c2840ac412192c2d5`；两个账套均 `exists=False`，端口 4410 未监听（`logs/window-cleanup-evidence.txt`）。
- **截图张数**：真 Chrome 正式阶段 **314 张 PNG 加 1 个 `capture-log.json`**（`shots/`），`capture done shots=314`（`logs/runner-slot.out.log`）；dry 阶段同为 314 张（仅 slot 阶段入库）。假浏览器自测为 312 张；差 2 张是真 Chrome 中的 `74c`、`74d` 两张 en-green 滚动截图（`*-scrolled.png`，沿用 v0.45.0 的同一差异，仍未逐项核对假浏览器为何不产生它们）。
- 本版新增场景均有截图（zh-red 与 en-green 各一张）：103/103b（FA-31）、104/104b（FA-32）、105/105b（FA-33）、106/106b（MA-27），含旧答案仍在的失效态；107/107b（UI-18 第 3 步：租赁负债、利润分配 ✦ 阻断）、108/108b（UI-18 第 4 步：递延所得税税损、坏账准备 ✦ 阻断）、109（UI-19：A→B→A 往返后 ✦ 仍阻断）、110（UI-20：教材样例分组）；`01-catalogue-60-*` 为目录 60 行。

## 5 已知缺口与未提交项

- 演示 AI 为脚本化输出，不代表真实模型质量。
- **整套门 1 未在最终工具树 `23bc8f5` 上重跑（TL 裁定豁免）**：门 1 的 112/112 selftest 与桩演练在 `9ee9b4d` 上通过；其后两次修复只改 `capture-v0.46.0.mjs`，之后仅重跑 `capture.selftest.mjs`（exit 0）。TL 的理由：门 2 第 3 次实跑已在 `23bc8f5` 上通过，且改动只落在 capture.selftest 所测的文件里。
- **场景覆盖缺口**：沿用 v0.45.0 的缺口（应计作废；教学模式关闭的变体；FG32-A 摊销计划的逐步场景；除场景 96 外的 NAV-01 侧栏场景；场景 92 只截界面拒绝，未截 409 响应）。
- 选择器、标签与 ✦ 答案文案由门 2 证明脚本通过；本窗口为我自己的运行证据，尚无 QA 对截图的目检抽查；**未做对全部 314 张的视觉验收**。
- slot 阶段被排除的外来进程明细（含命令行与路径）不入库，已从 `slot-run-summary.log` 删除，可核对的只有 `counted-after=0`。
- 未提交：`snapshot.tsv`、`excluded`/`processes` 明细、gate-snapshot 原始 tsv、原始 `slot-summary.log`。文本日志已脱敏（`<app>`、`<tool>`、`<evidence>`、`%TEMP%`），哈希见 `evidence-sha256.txt`（按提交字节）。
- tag 目标未定；v0.40.0 至 v0.45.0 均未打 tag。
