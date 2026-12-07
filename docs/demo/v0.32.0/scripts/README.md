# v0.32.0 Demo 脚本（基于 v0.32.0 的已验证脚本）

这些脚本是发布文档，不是产品或 CI 代码。本 PR 里的脚本只做过语法检查与 `shoot-guard.selftest.mjs`，没有拍图干跑，也不代替 TEMPLATE 第 9–12 条的开窗前替身门槛（须另行记录替身成功 / 失败及写入覆盖）；`-SkipCapture` 不启动浏览器，不验证 DOM，capture 由窗口内干跑验证；正式运行只能在 D442 时段内经 slot-run（入口 `steps-v0.32.0.ps1`）。`shoot-guard.selftest.mjs` 3 项通过。

- `run-v0.32.0.ps1`：新建临时账套（`%TEMP%\erp-demo-*`），启动演示 AI 应用，播种两张应付发票，启动 capture，清理（sqlite 句柄释放重试，记录每次结果）。端口必须是时段批准的值，拒绝 4173。`-SkipCapture` 会起应用、等就绪、seed、清理并释放端口，只是不启动浏览器、不拍图。
- `steps-v0.32.0.ps1`：slot-run 的 `-StepsFile`，一步运行上面的 runner；端口取环境变量 `ERP_DEMO_PORT`（拒绝 4173）。完整命令见 [../README.md](../README.md)。
- `capture-v0.32.0.mjs`：19 个场景 × 中文红 / 英文绿，1440 px，共 38 张。场景 01–15 沿用 v0.31.0（01 改为 22 行目录），新增 16（MA-11）、17（MA-12）、18（FA-9）、19（FA-10 并断言应用栏“问 AI”单行）。其中 14（FA-8 存货计价）和 15（MA-10 自制或外购），都从样例目录的“打开”链接进入，并各有演示解读。14、15 在截图前后核对结果格完整在视口内且不被面板遮挡（`resultCells`，机制同 10–13）。写入只来自 runner 的 seed 与 UI 的教学样例生成。

**未经干跑核实的点（只能由窗口内正式运行前的单次 capture 干跑确认；开窗前 `-SkipCapture` 不验证 DOM）**：22 行目录能否放进视口；场景 16–19 的标题、按钮名称与选择器（`table.keep-or-drop-product tr.keep-or-drop-total`、`section.product-mix-profit .product-mix-total dd.num`、`.appropriation-steps` 最后一行最后一格、应用栏“问 AI”按钮的 `header` 定位）；“打开 FA-8/MA-10”链接、标题（“三种方法对照”“相关成本与决定”）、按钮名称（“让 AI 解读计价方法”“让 AI 解读这项决策”）、选择器（`.inventory-costing-comparison tbody` 的第 4、5 列，`table.make-or-buy-relevant tr.make-or-buy-total`）；目录链接在宿主公司加载前不带 `company=`，因此 `generate` 先等成功状态，`openSample` 再等 href 含 `company=` 才点击。

**D919 的教训，本版必须照做**：

1. 修正后的脚本先合并，再跑；
2. 使用 slot-run，并记录开窗、连续快照和退出码；
3. 时段内暂停其他本地测试，窗口内每分钟快照；
4. 改了 capture 之后，时段内的干跑要留证；开窗前的 `-SkipCapture` 演练与时段内干跑是两道不同门槛。

开窗前的直接预演（不拍图）：在 app 树（cwd）里用**工具树**的 runner 绝对路径：`pwsh -NoProfile -File <工具树>\docs\demo\v0.32.0\scripts\run-v0.32.0.ps1 -Shots <目录> -Port <批准端口> -SkipCapture`（工具树独立存在，是为遵守 SLOT-04：cwd 不能等于 `-BaseRoot`）。去掉 `-SkipCapture` 的完整本地拍图只是作者自查，不是证据。
