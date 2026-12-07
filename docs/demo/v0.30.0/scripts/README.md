# v0.30.0 Demo 脚本（基于 v0.29.0 的已验证脚本）

这些脚本是发布文档，不是产品或 CI 代码。本 PR 里的脚本只做过语法检查与 `shoot-guard.selftest.mjs`，没有拍图干跑；正式运行只能在 D442 时段内经 slot-run（入口 `steps-v0.30.0.ps1`）。`shoot-guard.selftest.mjs` 3 项通过。

- `run-v0.30.0.ps1`：新建临时账套（`%TEMP%\erp-demo-*`），启动演示 AI 应用，播种两张应付发票，启动 capture，清理（sqlite 句柄释放重试，记录每次结果）。端口必须是时段批准的值，拒绝 4173。`-SkipCapture` 会起应用、等就绪、seed、清理并释放端口，只是不启动浏览器、不拍图。
- `steps-v0.30.0.ps1`：slot-run 的 `-StepsFile`，一步运行上面的 runner；端口取环境变量 `ERP_DEMO_PORT`（拒绝 4173）。完整命令见 [../README.md](../README.md)。
- `capture-v0.30.0.mjs`：13 个场景 × 中文红 / 英文绿，1440 px，共 26 张。场景 01–11 沿用 v0.29.0（01 改为 16 行目录），新增 12（FA-7 坏账准备）和 13（MA-9 特殊订单），都从样例目录的“打开”链接进入，并各有演示解读。10–13 在截图前后核对结果格完整在视口内且不被面板遮挡（`resultCells`：每个期望值绑定到企业侧 / 银行侧，或“行 × 方法列”的单个选择器；稳定窗口内连续满足，失败不记录），并在同一 `check` 钩子复核 AI 标识；PANEL-01（D947）后面板在 ≥1,180 px 让位，四个 MA-8 格与两个 FA-6 格都在同一张图里完整可见。写入只来自 runner 的 seed 与 UI 的教学样例生成。

**未经干跑核实的点（须在开窗前预演与窗口内干跑确认）**：16 行目录能否放进视口；“打开 FA-7/MA-9”链接、标题（“坏账准备与本期调整”“差量分析与决定”）、表名、按钮名称、选择器（`table.bad-debt-losses`、`.bad-debt-adjustment .bad-debt-figure`、`.special-order-incremental`、`.special-order-profit`）；目录链接在宿主公司加载前不带 `company=`（会落到 DEFAULT），因此 `generate` 先等成功状态，`openSample` 再等 href 含 `company=` 才点击。FA-3、FA-4 现已直达现金流量视图，场景 04 的手动选择仍然兼容。

**D919 的教训，本版必须照做**：

1. 修正后的脚本先合并，再跑；
2. 使用 slot-run，并记录开窗、连续快照和退出码；
3. 时段内暂停其他本地测试，窗口内每分钟快照；
4. 改了 capture 之后，时段内的干跑要留证；开窗前的 `-SkipCapture` 演练与时段内干跑是两道不同门槛。

开窗前的直接预演（不拍图）：在 app 树（cwd）里用**工具树**的 runner 绝对路径：`pwsh -NoProfile -File <工具树>\docs\demo\v0.30.0\scripts\run-v0.30.0.ps1 -Shots <目录> -Port <批准端口> -SkipCapture`（工具树独立存在，是为遵守 SLOT-04：cwd 不能等于 `-BaseRoot`）。去掉 `-SkipCapture` 的完整本地拍图只是作者自查，不是证据。
