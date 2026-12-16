# v0.47.0 Demo 窗口 run-through（证据）

> 本页记录 2026-12-16 正式 Demo 窗口（门 2 第 4 次运行）的运行绑定、结果与已知缺口。**不是 tag 或发布记录**：tag 与 Release 须用户授权；tag 目标按 D1022③ 为本证据 PR 的合并提交，此处不定。✦ 输出均为脚本化演示数据。

## 1 SHA 角色

| 角色 | 提交 |
|---|---|
| 应用树（被演示） | `6c89ae07c3f9a60d4c5aea3d3df2ee50861529b0`（#1092，main Full 49883491709 绿） |
| 工具树（Demo 脚本） | `1a77265`（#1094 合并后的 main）加本 PR 入库的 `docs/demo/v0.47.0/scripts/`；运行时这些脚本在工作树中尚未提交，字节与本 PR 入库内容相同（见下“脚本 sha256”与窗口日志 `entry-sha256`） |

运行前后应用树 HEAD 均为 `6c89ae0…`，运行后 `status=[]`（`logs/runner-slot-start-rev.txt`、`runner-slot-end-rev.txt`、`slot-run-summary.log` 的 `runner done` 行）。本 PR 相对 `6c89ae0` 不改 `packages/`（`git diff --name-only 6c89ae0 <head> -- packages` 为空，见 PR 正文）。

## 2 授权与端口

协调者按规则 16 授权 Node 与 Chrome 窗口（门 1 与门 2 连续使用）。端口 4410（非 4173）。最终运行窗口 14:20:22 开始，15:12:49 结束（PT，2026-12-16）。

## 3 门 2 迭代（须披露）

门 2 共运行 4 次，前 3 次失败，均为环境原因，不是应用或场景缺陷；输出目录为临时目录，不入库，仅作披露。

| 运行 | 结果与原因 | 处理 |
|---|---|---|
| 1 | 预检基线失败：工具树没有 `node_modules` | 在工具树安装依赖 |
| 2 | 场景 81 空白页（环境瞬时故障） | 重跑 |
| 3 | 场景 78 `ERR_NO_BUFFER_SPACE`（回环端口瞬时故障）；浏览器 dry 阶段通过，slot 预检因 `node_modules` 联接指向旧版 `@erp/core` 失败 | 在工具树用 `npm ci --ignore-scripts` 真实安装 |
| **4** | **通过（正式运行）** | — |

## 4 窗口命令与结果

命令：`pwsh -NoProfile -File <tool>\docs\demo\v0.47.0\scripts\window-commands.ps1 -AppRoot <app> -ToolRoot <tool> -OutDir <evidence> -Port 4410`

脚本 sha256（按提交 blob 字节，LF）：capture `ec88488b66f442d2d11b01a5be2c978facffc075e8a7a8b7e81e153ccfec90db`；run `69d422bba2d4181ef0e2a4063e1fed9216d6a284169e2a341326ef1f4597f585`；window-commands `32d34fcd18b2ea11cbc7fb48826b10836c3b607f50bb2f2456543399277ab31b`（与窗口日志 `entry-sha256` 一致）。

| 步骤 | 结束时间（PT） | exit |
|---|---|---|
| build | 14:20:26 | 0 |
| browser-dry | 14:45:53 | 0 |
| slot-run | 15:12:49 | 0 |
| snapshot-outer | 15:12:49 | 0 |

窗口结尾 `failed=none nodeSnapshotBefore=ok`（`logs/window.log`）。

- slot 阶段 gate-snapshot：`snapshots=27 rows=156 errors=0 timedOut=false exit=0`（`logs/gate-snapshot.stdout.log`）。
- 回执（各 10 行，原始字节 sha256）：dry `6dcb9455cffe2a1b664a920382a18d43ffbcde7a3e1d527e142cbdafa5714833`，slot `cfa1ee54eba2ae89321fb413e38ff129284ca72ca9c6a33f152e8805c6302fd4`；两个账套均 `exists=False`，端口 4410 未监听（`logs/window-cleanup-evidence.txt`）。
- **截图张数**：真 Chrome 正式阶段 **352 张 PNG 加 1 个 `capture-log.json`**（`shots/`），`capture done shots=352`（`logs/runner-slot.out.log`）；dry 阶段同为 352 张（仅 slot 阶段入库）。假浏览器自测 350 张；差 2 张是 `74c`、`74d` 两张 en-green 滚动截图（沿用 v0.45.0 起的同一差异，根因另立项调查）。
- 本版新增场景均有截图：111/111b（FA-34）、112/112b（FA-35）、113/113b（MA-28），含旧答案仍在的失效态；114a–h（UI-18 第 5、6 步，8 页 ✦ 阻断）；115/115b–e（UI-21 公司页 ✦ 列，1440 / 1024 / 390 px）；`01-catalogue-63-*` 为目录 63 行；110 的分组标题为 35 FA / 28 MA。

## 5 已知缺口与未提交项

- 演示 AI 为脚本化输出，不代表真实模型质量。
- 门 1（`capture.selftest.mjs` 84 / 84，`screen`、`shoot-guard`、`window-commands` 各 selftest 通过，桩演练 `REHEARSAL PASSED`）在与门 2 相同的脚本字节上运行。
- 评审留下的非阻塞项：104b、105b 最底一行被截边（下版本调锚点）；脚本文件 3.8k 行，按场景族拆分已列为后续项（②）。
- 场景覆盖缺口沿用 v0.45.0（应计作废；教学模式关闭的变体；FG32-A 摊销计划的逐步场景；除场景 96 外的 NAV-01 侧栏场景；场景 92 只截界面拒绝）。
- 选择器、标签与 ✦ 答案文案由门 2 证明脚本通过；本窗口为我自己的运行证据，尚无 QA 对截图的目检抽查；**未做对全部 352 张的视觉验收**。
- slot 阶段被排除的外来进程明细（含命令行与路径）不入库，已从 `slot-run-summary.log` 删除，可核对的只有 `counted-after=0`。
- 未提交：`snapshot.tsv`、`excluded`/`processes` 明细、gate-snapshot 原始 tsv、原始 `slot-summary.log`。文本日志已脱敏（`<app>`、`<tool>`、`<evidence>`、`%TEMP%`），哈希见 `evidence-sha256.txt`（按提交字节）。
- tag 目标未定；v0.40.0 至 v0.46.0 均未打 tag。
