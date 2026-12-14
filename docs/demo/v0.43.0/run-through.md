# v0.43.0 Demo 窗口 run-through（证据）

> 本页记录 2026-12-14 正式 Demo 窗口的运行绑定、结果与已知缺口。**不是 tag 或发布记录**：tag 与 Release 须用户授权，tag 目标由日期 PR 按 D1022③ 决定，此处不定。✦ 输出均为脚本化演示数据。

## 1 SHA 角色

| 角色 | 提交 |
|---|---|
| 应用树（被演示） | `f05d42f10326157c5af8e3e7d6a024ad2a78a284`（#981，v0.43.0 候选的产品树；不含 S66 的 #986 菜单改动） |
| 工具树（Demo 脚本） | `8ca1073d7ae92d0bfcd0608c182495fe10f48402`（#995 合并提交） |

运行前后应用树 HEAD 均为 `f05d42f…`，运行后 `status=[]`（`logs/runner-slot-start-rev.txt`、`runner-slot-end-rev.txt`、`slot-run-summary.log` 的 `runner done` 行）。

## 2 授权与端口

协调者批准独占 Chrome/Node 窗口，顺序为先门 2、后正式窗口。端口 6756（非 4173、4393）。窗口 10:27:03 开始（build 10:27:08 结束），11:00:51 结束（PT，2026-12-14）。

## 3 门 2 迭代（须披露）

门 2（真 Chrome）先后在真实 DOM 下暴露替身（fake）未建模的差异，逐次前向修复，最终由 #995 合并（评审通过的 head `9e11d7dbe4a2ba8b92c55eeaef728dd5569d5436`）。输出目录均为临时目录，不入库，仅作披露。

| 尝试 | 结果 |
|---|---|
| a–j（10 次） | 依次因场景 77、83、84、84b、86 的真实 DOM 不符失败；其中 b 是我传错工具树而自行中止 |
| k | browser-dry exit 0，224 张；slot-run 因工具树不洁（含未提交修复）中止 |
| l | 工具树换到合并提交 `8ca1073` 时自行中止 |
| m（洁净树 `8ca1073`，端口 6755） | build 与 browser-dry 通过；slot-run 预检 15 分钟超时（exit 3）：预检把用户指定的 4393 服务（PID 59628）计作外来 Node |

#995 修复要点：

- 84b 是流水导入预览：两条拒绝（输入错误与 `balance_mismatch`）均入框并加守卫；期初错误时两条拒绝同时出现。
- 场景 87：4 月两行均为跨期（窗口 3 天）：L2 `p-p2` 对 B6 相差 8 天，L3 `rent-04` 对 B8 相差 19 天；断言“跨期勾选未勾 → 【匹配】禁用 → 勾选 → 启用”，替身浏览器对禁用的【匹配】点击直接抛异常；桩服务只对缺 `confirmCrossPeriod` 的匹配请求返回 400。3 月 B7 `rent-03` 为窗口内，不受影响。
- 场景 78：实际标签为“可收回金额”，README 中的“减值后合计”已更正。

**4393 服务**：协调者授权窗口前停止并在窗口后恢复 4393 服务。停止 PID 59628（仅按 PID；命令行、工作目录与 DB 路径已记录在窗口外），窗口后以相同命令、工作目录、环境与 DB 重启，新 PID 54004，`http://127.0.0.1:4393/` 返回 200。停机约 10:26–11:01（PT）。该 DB 未被本窗口读写。

## 4 窗口命令与结果

命令：`pwsh -NoProfile -File <tool>\docs\demo\v0.43.0\scripts\window-commands.ps1 -AppRoot <app> -ToolRoot <tool> -OutDir <evidence> -Port 6756`

脚本 sha256（按提交 blob 字节）：capture `28cda52ac27a2eee09a8b986b18593455f7cbf40a822be7eb16e57df7a506529`；run `67a4521319bb4b6f015783c986fdfc5bde0e55c05becfeab85bbe1212c8935d7`；window-commands `5c49897a87f8d3728adfecb34e7f15583152d627c42d29c278fa83af54fb91f9`（与窗口日志 `entry-sha256` 一致）。

| 步骤 | 结束时间（PT） | exit |
|---|---|---|
| build | 10:27:08 | 0 |
| browser-dry | 10:43:25 | 0 |
| slot-run | 11:00:50 | 0 |
| snapshot-outer | 11:00:50 | 0 |

窗口结尾 `failed=none nodeSnapshotBefore=ok`（`logs/window.log`）；步骤 1 前外来 Node 0 个。各 `.exit` 文件在 `logs/`。

- 快照循环：exit 0，199 行，原始 `snapshot.tsv` sha256 `556b7dfa89a41e17f350c5f06f47fda91da734082a0f4c72b95e1e3e59d9e54a`（未提交）。
- slot 阶段 gate-snapshot：`snapshots=18 rows=102 errors=0 timedOut=false exit=0`（`logs/gate-snapshot.stdout.log`）。
- 回执（各 10 行，原始字节 sha256）：dry `07b7b9967cc575b5e639596d1d25421284cd9539363758182ccb33b8fc58fa97`，slot `124f7db99622c88327ac3297db803de2e5565d372a2aa67036ed13eb02ecdc16`；两个账套均 `exists=False`，端口 6756 未监听（`logs/window-cleanup-evidence.txt`）。
- **截图张数**：真 Chrome 正式阶段 **224 张 PNG 加 1 个 `capture-log.json`**（`shots/`）；dry 阶段同为 224 张（仅 `capture-log.json` 入库，PNG 不重复入库）。上一次（v0.42.0）为 170 张。

## 5 已知缺口与未提交项

- 演示 AI 为脚本化输出，不代表真实模型质量。
- 桩环境演练（`stub-rehearsal`）输出中有 6 行匹配“FAIL”，我未逐行检视，演练末尾为 `REHEARSAL PASSED`；该输出不入库。
- scripts README 中的自测用例数（capture、screen、shoot-guard、window-commands）可能已过期，未核对。
- 门 2 的 a–m 共 13 次尝试中，a–j 的失败源于替身未建模的真实 DOM 差异（b 为人工中止）；k、l、m 为工具树不洁、人工中止与预检超时，并非 DOM 差异（第 3 节）。
- 本窗口为我自己的运行证据，尚无 QA 对截图的目检抽查；**未做对全部 224 张的视觉验收**。
- slot 阶段被排除的外来进程共 41 条（SR-X1 2、SR-X2 33、SR-X3 4、SR-X5 1、SR-X6 1），明细含命令行与路径，不入库；**分项计数抄录自未提交的原始记录，不能由本 PR 独立复核**，可核对的只有 `counted-after=0`；`slot-run-summary.log` 中已删除；`PSModulePath` 行同样删除；slot 阶段最后一次计数 `counted-after=0`，`step demo-v0.43.0 exit=0`。
- 未提交：`snapshot.tsv`、`excluded`/`processes` 明细、gate-snapshot 原始 tsv、原始 `slot-summary.log`。文本日志已脱敏（`<app>`、`<tool>`、`<evidence>`、`%TEMP%`），哈希见 `evidence-sha256.txt`（按提交字节）。
- tag 目标未定（D1022③ 在日期 PR 决定）。v0.40.0 至 v0.43.0 均未打 tag。
