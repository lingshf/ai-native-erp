# v0.49.0 Demo（已运行）

脚本在 `scripts/`（见 [scripts/README.md](scripts/README.md)）。**Demo 已运行**（2026-12-20，第 7 次运行通过）：证据在本目录——[run-through.md](run-through.md)（过程、偏差、命令）、`logs/`（脱敏日志）、`shots/`（402 张截图 + `capture-log.json`）、[evidence-sha256.txt](evidence-sha256.txt)（git 对象字节的 sha256）。应用树 `35306010dcd01c44c6b1d1b2d6f1ad7e6ae0a875`（#1134，packages 与 `ec52483` 相同），工具树 `df36927f6318fc58969a152e6cf10547f9b5bc29`。

- 流程图见 [funding-need-forecast](../../flows/funding-need-forecast-flow.md)。
- 应用树 `ec52483`（#1132，S75 ①；S74 产品终点是 #1126）；运行时用临时演示账套、不同于 4173 的端口，输出在仓库之外；不连 4173 账套、不碰真实旧账与 `.bak`。
- 本版新增场景 121–124：MA-29 资金需要量预测（含失效态与越界阻断）、UI-18 第 8 步银行对账 ✦ 阻断、FA-36 字段点名提示、窄屏顶栏两行；目录 65 行。预期截图：402 张 = v0.48.0 的 384 + 9 × 2。
- 演示 AI 为脚本化输出；目检由评审负责。

## 场景（编号自 121）

| 场景 | 内容 |
| --- | --- |
| 121 | MA-29 样例：N 800,000.00、RE 360,000.00、E 340,000.00 与 ✦ 解读；121b 改预计销售收入后的“输入已更改”提示；121c 预计销售收入超过基期 2 倍：不在本页范围，✦ 阻断 |
| 122 | UI-18 第 8 步：银行对账无结果时 ✦ `aria-disabled`、可 Tab 聚焦，说明可见，Enter 不开面板 |
| 123 | D1280：FA-36 清空字段后 ✦ 阻断并点名字段（“还缺…”）；123b 填入不合法值后点名字段（“先修正…”） |
| 124 | D1279：应用栏 390 px 与 679 px 两行（96 px）（124、124b），680 px 一行（124c） |

## 发布候选自检（D1282 ⑧）

`capture.selftest.mjs` 不进 CI，须在规则 16 窗口内本地运行：`node --test docs/demo/v0.49.0/scripts/capture.selftest.mjs`（不设 `ERP_SELFTEST_SCALE`，约 25 分钟）。结果见 RC PR 正文。
