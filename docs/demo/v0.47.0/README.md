# v0.47.0 Demo

脚本在 `scripts/`（见 [scripts/README.md](scripts/README.md)），运行证据在 `logs/`、`shots/`（352 张 PNG 加 `capture-log.json`），哈希在 `evidence-sha256.txt`，运行绑定、迭代与缺口在 [run-through.md](run-through.md)。

- 应用树 `6c89ae07c3f9a60d4c5aea3d3df2ee50861529b0`，临时演示账套，端口 4410，输出在仓库之外；不连 4173 账套、不碰真实旧账与 `.bak`。
- 本版新增场景 111–115：FA-34 资产负债表日后事项、FA-35 前期差错更正、MA-28 股利政策（含失效态）、UI-18 第 5、6 步 8 页 ✦ 阻断、UI-21 公司页 ✦ 列；目录 63 行。
- 门 1：capture selftest 84/84 及各 selftest、桩演练通过。门 2：第 4 次运行 352/352，`failed=none`；前 3 次为环境故障（见 run-through 第 3 节）。
- 演示 AI 为脚本化输出；无 QA 目检。
- 流程图见 [subsequent-events](../../flows/subsequent-events-flow.md)、[error-correction](../../flows/error-correction-flow.md)、[dividend-policy](../../flows/dividend-policy-flow.md)。