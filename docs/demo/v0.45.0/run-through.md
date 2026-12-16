# v0.45.0 Demo 窗口 run-through（证据）

> 本页记录 2026-12-15 正式 Demo 窗口（门 2 第 4 次运行）的运行绑定、结果与已知缺口。**不是 tag 或发布记录**：tag 与 Release 须用户授权；tag 目标按 D1237 / D1022③ 为本证据 PR 的合并提交，此处不定。✦ 输出均为脚本化演示数据。

## 1 SHA 角色

| 角色 | 提交 |
|---|---|
| 应用树（被演示） | `f1b29d5cb902b2e40a26b6c94cdd0e19f7e00aa7`（D1237 起的 v0.45.0 产品树） |
| 工具树（Demo 脚本） | `5ab82bf2526ed2bb5403d9544b852ba31fc4bad4`（#1062 合并提交；其 `packages/` 树与应用树相同，`git diff --name-only f1b29d5 5ab82bf -- packages` 为空） |

运行前后应用树 HEAD 均为 `f1b29d5…`，运行后 `status=[]`（`logs/runner-slot-start-rev.txt`、`runner-slot-end-rev.txt`、`slot-run-summary.log` 的 `runner done` 行）。

## 2 授权与端口

协调者按规则 16 独占授权窗口（含 fetch-deps、门 1 全套与本次门 2）。端口 4410（非 4173、4392、4393）。窗口 17:04:22 开始，17:48:58 结束（PT，2026-12-15）。

## 3 门 2 迭代（须披露）

v0.45.0 门 2 共运行 4 次，前 3 次失败，均已前向修复；输出目录为临时目录，不入库，仅作披露。

| 运行 | 结果与原因 | 修复 |
|---|---|---|
| 1 | 场景 91e：脚本竞态（POST/冲销先于应用导航） | #1054（等待哈希路由变化，不削弱截图检查） |
| 2 | 场景 99：FA-30 债权人单元格被裁切——应用缺陷 | #1058 → #1060 |
| 3 | 目录行数 56，脚本期望 54（D1237 扩大范围） | #1062 |
| **4** | **通过**（正式运行） | — |

## 4 窗口命令与结果

命令：`pwsh -NoProfile -File <tool>\docs\demo\v0.45.0\scripts\window-commands.ps1 -AppRoot <app> -ToolRoot <tool> -OutDir <evidence> -Port 4410`

脚本 sha256（按提交 blob 字节）：capture `d9a2cbf1596b00cb107739b61bfe758aa40d3d3b73fb14df644073ff5a9ef7ba`；run `10542d79f1a0c49451f84688ac94197e7021c7171994e8cbda598e22ae2aaf36`；window-commands `96d8066241d7d8441c63597656659c4263b910dfedded015ceece501431ea570`（与窗口日志 `entry-sha256` 一致）。

| 步骤 | 结束时间（PT） | exit |
|---|---|---|
| build | 17:04:27 | 0 |
| browser-dry | 17:26:52 | 0 |
| slot-run | 17:48:58 | 0 |
| snapshot-outer | 17:48:58 | 0 |

窗口结尾 `failed=none nodeSnapshotBefore=ok`（`logs/window.log`）；步骤 1 前外来 Node 0 个。

- slot 阶段 gate-snapshot：`snapshots=22 rows=126 errors=0 timedOut=false exit=0`（`logs/gate-snapshot.stdout.log`）。
- 回执（各 10 行，原始字节 sha256）：dry `55c80b4258028bad6f3a8e2772b0853568b0abc5ba6f52f7ab51a4cb728a2078`，slot `8c0460da82eca6b8bca24016ab11bbf26fadcbd4cd32ea99bbf572ede02731b6`；两个账套均 `exists=False`，端口 4410 未监听（`logs/window-cleanup-evidence.txt`）。
- **截图张数**：真 Chrome 正式阶段 **286 张 PNG 加 1 个 `capture-log.json`**（`shots/`），`capture done shots=286`（`logs/runner-slot.out.log`）；dry 阶段同为 286 张（仅 slot 阶段入库）。假浏览器自测为 284 张；差 2 张的来源：真 Chrome 中有 `74c`、`74d` 两张 en-green 滚动截图（`*-scrolled.png`），目前未逐项核对假浏览器为何不产生它们。
- 本版新增场景均有截图（zh-red 与 en-green 各一张）：100d–100j（UI-18 第二步：FA-15、FA-16、FA-17、FA-18、FA-19、FA-12、FA-13 七个财务页）、101 / 101b（MA-25 信用政策，含旧答案仍在的失效态）、102 / 102b（MA-26 最佳现金余额，含失效态）；`01-catalogue-56-*` 为目录 56 行。

## 5 已知缺口与未提交项

- 演示 AI 为脚本化输出，不代表真实模型质量。
- **场景覆盖缺口**：沿用 v0.44.0 的缺口（应计作废；教学模式关闭的变体；FG32-A 摊销计划的逐步场景；除场景 96 外的 NAV-01 侧栏场景；场景 92 只截界面拒绝，未截 409 响应；NAV-01e、FAMA-57、FAMA-58 无专属场景）。
- 选择器、标签与 ✦ 答案文案由门 2 证明脚本通过；本窗口为我自己的运行证据，尚无 QA 对截图的目检抽查；**未做对全部 286 张的视觉验收**。
- 首屏包体数字（#1044 +68 → 152,795；#1052 +68 → 152,863；#1059 +84 → 152,947；上限 154,700 B）取自各 PR 正文，本次未重新测量。
- 门 2 共 3 次失败（第 3 节），均已修复并有后续运行证明。
- slot 阶段被排除的外来进程明细（含命令行与路径）不入库，已从 `slot-run-summary.log` 删除，可核对的只有 `counted-after=0`。
- 未提交：`snapshot.tsv`、`excluded`/`processes` 明细、gate-snapshot 原始 tsv、原始 `slot-summary.log`。文本日志已脱敏（`<app>`、`<tool>`、`<evidence>`、`%TEMP%`），哈希见 `evidence-sha256.txt`（按提交字节）。
- tag 目标未定；v0.40.0 至 v0.44.0 均未打 tag。
