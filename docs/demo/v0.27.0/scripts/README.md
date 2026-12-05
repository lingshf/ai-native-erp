# v0.27.0 Demo 脚本（已实跑一次，见 run-through.md）

这些脚本是发布文档，不是产品或 CI 代码。**没有运行过**；只能在 D442 时段内运行。

- `run-v0.27.0.ps1`：新建临时账套（`%TEMP%\erp-demo-*`），启动演示 AI 应用，播种两张应付发票，启动 capture，清理（sqlite 句柄释放重试，记录每次结果）。端口必须是时段批准的值，拒绝 4173。
- `capture-v0.27.0.mjs`：6 个场景 × 中文红 / 英文绿，1440 px；每张图断言演示 AI 标识在视口内、目录未裁切、页面偏好；写入只来自 runner 的 seed 与 UI 的教学样例生成。

实跑前的假设（正式跑中均成立）：FA-1 月份 `2026-01`；核销页 hash 含 `settlement`；英文界面的页面标签取自各 `*-labels.ts`。

用法：`pwsh docs/demo/v0.27.0/scripts/run-v0.27.0.ps1 -Shots <目录> -Port <批准端口>`（cwd 为 app 树）。
