# v0.33.0 Demo 脚本（基于 v0.32.0 的脚本）

这些脚本是发布文档，不是产品或 CI 代码。本 PR 里的脚本只做过语法检查与 `shoot-guard.selftest.mjs`（3 项通过），没有拍图干跑，也不代替 TEMPLATE 第 9–12 条的开窗前替身门槛（须另行记录替身成功 / 失败及写入覆盖）；`-SkipCapture` 不启动浏览器，不验证 DOM，capture 由窗口内干跑验证；正式运行只能在 D442 时段内经 slot-run（入口 `steps-v0.33.0.ps1`）。

- `run-v0.33.0.ps1`：新建临时账套（`%TEMP%\erp-demo-*`），启动演示 AI 应用，播种两张应付发票（`seed-trade.mjs`）和一张未开票采购订单 PO-DEMO33（`seed-order.mjs`），启动 capture，清理（sqlite 句柄释放重试，记录每次结果）。端口必须是时段批准的值，拒绝 4173。
- `seed-order.mjs`：经真实 HTTP API `POST /api/v1/trade/orders` 保存 PO-DEMO33（采购、往来单位 PARTY、产品 EXPENSE、税码 VAT、两行）。订单本身不过账。
- `steps-v0.33.0.ps1`：slot-run 的 `-StepsFile`，一步运行 runner；端口取环境变量 `ERP_DEMO_PORT`（拒绝 4173）。完整命令见 [../README.md](../README.md)。
- `capture-v0.33.0.mjs`：21 个场景 × 中文红 / 英文绿，1440 px，共 42 张。场景 01–19 沿用 v0.32.0（01 改为 23 行目录），新增 20（MA-13 投资中心业绩评价及其 ✦ 解读）和 21（订单 ✦ 解读）。写入只来自 runner 的 seed 与 UI 的教学样例生成。

**未经干跑核实的点**：23 行目录能否放进视口；场景 20 的表格名称“现状、项目、接受后与变化”、`19.54 %` 的写法与按钮名称；场景 21 的订单地址是否直接触发查询、按钮名称“AI 解读这张订单”、解读里的“尚未开票”；`seed-order.mjs` 的订单是否被接受。

**D919 的教训，本版必须照做**：修正后的脚本先合并再跑；使用 slot-run，并记录开窗、连续快照和退出码；时段内暂停其他本地测试；改了 capture 之后，时段内的干跑要留证。

开窗前的直接预演（不拍图）：在 app 树（cwd）里用**工具树**的 runner 绝对路径：`pwsh -NoProfile -File <工具树>\docs\demo\v0.33.0\scripts\run-v0.33.0.ps1 -Shots <目录> -Port <批准端口> -SkipCapture`（工具树独立存在，是为遵守 SLOT-04）。去掉 `-SkipCapture` 的本地拍图只是作者自查，不是证据。