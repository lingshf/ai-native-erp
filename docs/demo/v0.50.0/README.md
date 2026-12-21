# v0.50.0 Demo（已运行，见 [run-through.md](run-through.md)）

脚本在 `scripts/`（见 [scripts/README.md](scripts/README.md)）。**Demo 已对 RC 合并提交 `32192ce` 运行通过**：运行证据在 `logs/`、`shots/`（424 张 PNG + `capture-log.json`）、[run-through.md](run-through.md) 与 `evidence-sha256.txt`。

- 流程图见 [债券与股票价值评估](../../flows/valuation-calculators-flow.md)。
- 应用树取最终产品基线（本 RC 的产品终点是 #1145 `1acd3f06`）；运行时用临时演示账套、不同于 4173 的端口，输出在仓库之外；不连 4173 账套、不碰真实旧账与 `.bak`。图标已进 main，所以**所有截图都要重拍**，不沿用 v0.49.0 的图。
- 本版新增场景 125–129：MA-30 债券价值评估（含失效态与阻断）、MA-31 股票价值评估（含阻断）、FAMA-70 原因句、菜单图标与站点标志（1440 / 760 / 390 px）、带符号字段键盘；目录 67 行。场景总数 169，假浏览器自测预期截图 424 张 = 402 + 11 × 2。
- 场景 125–129 已在真实浏览器里通过（先用 `ERP_CAPTURE_SCENES` 单独跑通，再整套通过）。
- 演示 AI 为脚本化输出；目检由评审负责。

## 场景（编号自 125）

| 场景 | 内容 |
| --- | --- |
| 125 | MA-30 样例：V 924.18、PVI 303.26、PVM 620.92、D 4.18 与 ✦ 解读；125b 改输入后的“输入已更改”；125c 清空面值后字段旁写原因、✦ 阻断 |
| 126 | MA-31 样例：D1 2.10、V 42.00、D 2.00 与 ✦ 解读；126b g 不低于 rs：“不在本页范围，先修改输入” |
| 127 | FAMA-70：销售下降仍需外部融资的原因句；127b 净利率 0 时融资总需求写“全部需外部融资” |
| 128 | UI-23：侧栏图标 20 px、站点标志；128b 760 px、128c 390 px |
| 129 | 带符号字段（每股收益）`inputmode` 为 `text`，可输入负号 |
## 发布候选自检（D1282 ⑧）

`capture.selftest.mjs` 不进 CI，须在规则 16 窗口内本地运行：`node --test docs/demo/v0.50.0/scripts/capture.selftest.mjs`（不设 `ERP_SELFTEST_SCALE`，约 30 分钟）。结果见 [run-through.md](run-through.md)。
