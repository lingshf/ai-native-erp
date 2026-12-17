# v0.47.0 Demo 窗口 run-through（证据）

> 本页记录 2026-12-16 正式 Demo 窗口（门 2 第 6 次运行，评审补拍后的重跑）的运行绑定、结果与已知缺口。**不是 tag 或发布记录**：tag 与 Release 须用户授权；tag 目标按 D1022③ 为本证据 PR 的合并提交，此处不定。✦ 输出均为脚本化演示数据。

## 1 SHA 角色

| 角色 | 提交 |
|---|---|
| 应用树（被演示） | `6c89ae07c3f9a60d4c5aea3d3df2ee50861529b0`（#1092，main Full 49883491709 绿） |
| 工具树（Demo 脚本） | `1a77265`（#1094 合并后的 main）加本 PR 入库的 `docs/demo/v0.47.0/scripts/`；运行时这些脚本在工作树中尚未提交，字节与本 PR 入库内容相同（见下“脚本 sha256”与窗口日志 `entry-sha256`） |

运行前后应用树 HEAD 均为 `6c89ae0…`，运行后 `status=[]`（`logs/runner-slot-start-rev.txt`、`runner-slot-end-rev.txt`、`slot-run-summary.log` 的 `runner done` 行）。本 PR 相对 `6c89ae0` 不改 `packages/`（`git diff --name-only 6c89ae0 <head> -- packages` 为空，见 PR 正文）。

## 2 授权与端口

协调者按规则 16 授权 Node 与 Chrome 窗口（门 1 与门 2 连续使用）。端口 4410（非 4173）。最终运行窗口 16:21:58 开始，17:16:10 结束（PT，2026-12-16）。

## 3 门 2 迭代（须披露）

门 2 共运行 6 次，前 3 次与第 5 次失败；输出目录为临时目录，不入库，仅作披露。第 1–4 次是评审前的运行（第 4 次通过，其证据被评审要求补拍，不再采用）；第 5、6 次是补拍。

| 运行 | 结果与原因 | 处理 |
|---|---|---|
| 1 | 预检基线失败：工具树没有 `node_modules` | 在工具树安装依赖 |
| 2 | 场景 81 空白页（环境瞬时故障） | 重跑 |
| 3 | 场景 78 `ERR_NO_BUFFER_SPACE`（回环端口瞬时故障）；浏览器 dry 阶段通过，slot 预检因 `node_modules` 联接指向旧版 `@erp/core` 失败 | 在工具树用 `npm ci --ignore-scripts` 真实安装 |
| 4 | 通过（352 张）；评审 CHANGES_REQUESTED：缺 FA-34 非调整事项、FA-35 不重要差错与两页 ✦ 阻断态，115e 未滚到 ✦ 列 | 补拍，改脚本 |
| 5 | 补拍后的浏览器 dry 阶段在场景 115e 失败：`✦ 列表头被另一元素覆盖`（390 px 下侧栏是粘性横条，盖住滚到顶部的目录卡）；失败信息现在带出覆盖元素 | 脚本改为先把目录卡滚到粘性横条之下；容器边界检查容许 0.5 px 子像素（滚到末端时最后一列表头溢出 0.16 px，并非被裁） |
| **6** | **通过（正式运行）** | — |

## 4 窗口命令与结果

命令：`pwsh -NoProfile -File <tool>\docs\demo\v0.47.0\scripts\window-commands.ps1 -AppRoot <app> -ToolRoot <tool> -OutDir <evidence> -Port 4410`

脚本 sha256（按提交 blob 字节，LF）：capture `78931a6ee4ea7a355c27803299943b1e5ea59aab4b7d3725b6851c8537c8f0d3`；run `69d422bba2d4181ef0e2a4063e1fed9216d6a284169e2a341326ef1f4597f585`；window-commands `32d34fcd18b2ea11cbc7fb48826b10836c3b607f50bb2f2456543399277ab31b`（与窗口日志 `entry-sha256` 一致）。

| 步骤 | 结束时间（PT） | exit |
|---|---|---|
| build | 16:22:02 | 0 |
| browser-dry | 16:48:26 | 0 |
| slot-run | 17:16:09 | 0 |
| snapshot-outer | 17:16:09 | 0 |

窗口结尾 `failed=none nodeSnapshotBefore=ok`（`logs/window.log`）。

- slot 阶段 gate-snapshot：`snapshots=28 rows=162 errors=0 timedOut=false exit=0`（`logs/gate-snapshot.stdout.log`）。
- 回执（各 10 行，原始字节 sha256）：dry `50227f14c2b5f50ab109fcf6f314e719c80d450b256ede4459eaec7dde7c54e8`，slot `ac409bf7198a16fec2e5bf54be58e473680e71798245949467d57290996ce30b`；两个账套均 `exists=False`，端口 4410 未监听（`logs/window-cleanup-evidence.txt`）。
- **截图张数**：真 Chrome 正式阶段 **360 张 PNG 加 1 个 `capture-log.json`**（`shots/`），`capture done shots=360`（`logs/runner-slot.out.log`）；dry 阶段同为 360 张（仅 slot 阶段入库）。假浏览器自测此前为 358 张，差 2 张是 `74c`、`74d` 两张 en-green 滚动截图；根因已查明：假浏览器没有模拟 en 下 FA-26 表超出外框（见 `scripts/README.md`），v0.47.0 发布后在 S72 ③ 中修正为 360 张。
- 本版新增场景均有截图：111/111b（FA-34）、111c（非调整事项：条件不存在，影响表全为 0.00，论断与 ✦ 答案）、111d（FA-34 ✦ 阻断态）、112/112b（FA-35）、112c（不重要差错：计入本期损益，表、论断与 ✦ 答案）、112d（FA-35 ✦ 阻断态）、113/113b（MA-28），含旧答案仍在的失效态；114a–h（UI-18 第 5、6 步，8 页 ✦ 阻断）；115/115b–e（UI-21 公司页 ✦ 列：1440 px 面板展开 / 收起，1024 px 收起 / 展开，390 px 滚到目录卡与 ✦ 列后拍摄，文件名后缀为真实宽度 1024 / 390）；`01-catalogue-63-*` 为目录 63 行；110 的分组标题为 35 FA / 28 MA。

## 5 已知缺口与未提交项

- 演示 AI 为脚本化输出，不代表真实模型质量。
- 门 1（`capture.selftest.mjs` 84 / 84，`screen`、`shoot-guard`、`window-commands` 各 selftest 通过，桩演练 `REHEARSAL PASSED`）在门 2 之后的脚本字节上运行（门 2 开始后只改了 `fake-browser.mjs` 的覆盖判断桩，不影响真 Chrome 运行；capture、screen、run、window-commands 的字节与门 2 相同）。
- 评审留下的非阻塞项：104b、105b 最底一行被截边（下版本调锚点）；脚本文件 3.8k 行，按场景族拆分已列为后续项（②）。
- 场景覆盖缺口沿用 v0.45.0（应计作废；教学模式关闭的变体；FG32-A 摊销计划的逐步场景；除场景 96 外的 NAV-01 侧栏场景；场景 92 只截界面拒绝）。
- 选择器、标签与 ✦ 答案文案由门 2 证明脚本通过；断言覆盖本轮补拍的 111c、111d、112c、112d（论断、表与 ✦ 答案、阻断说明）与 115e（✦ 表头和首个 ✦ 按钮在视口与目录卡内且未被覆盖）。目检见评审，不在此自评。
- **112 en-green 的 AI 面板标题**：面板为固定定位，比 900 px 视口高；为使答案末行在屏，面板内部已滚动，标题行在顶栏之下。这是面板高度所致的版面限制，已接受，未改场景（把面板滚到顶会使答案末行出屏，而场景要求整段答案在屏）。
- slot 阶段被排除的外来进程明细（含命令行与路径）不入库，已从 `slot-run-summary.log` 删除，可核对的只有 `counted-after=0`。
- 未提交：`snapshot.tsv`、`excluded`/`processes` 明细、gate-snapshot 原始 tsv、原始 `slot-summary.log`。文本日志已脱敏（`<app>`、`<tool>`、`<evidence>`、`%TEMP%`），哈希见 `evidence-sha256.txt`（按提交字节）。
- tag 目标未定；v0.40.0 至 v0.46.0 均未打 tag。
