# v0.47.0 Demo

脚本在 `scripts/`（见 [scripts/README.md](scripts/README.md)），运行证据在 `logs/`、`shots/`（360 张 PNG 加 `capture-log.json`），哈希在 `evidence-sha256.txt`，运行绑定、迭代与缺口在 [run-through.md](run-through.md)。

- 应用树 `6c89ae07c3f9a60d4c5aea3d3df2ee50861529b0`，临时演示账套，端口 4410，输出在仓库之外；不连 4173 账套、不碰真实旧账与 `.bak`。
- 本版新增场景 111–115：FA-34 资产负债表日后事项、FA-35 前期差错更正、MA-28 股利政策（含失效态）、UI-18 第 5、6 步 8 页 ✦ 阻断、UI-21 公司页 ✦ 列；目录 63 行。评审补拍：FA-34 非调整事项（111c）、FA-35 不重要差错（112c）及两页 ✦ 阻断态（111d、112d），115e 在 390 px 下滚到目录卡与 ✦ 列。
- 门 1：capture selftest 84/84 及各 selftest、桩演练通过。门 2：第 6 次运行 360/360，`failed=none`；迭代经过见 run-through 第 3 节。
- 演示 AI 为脚本化输出；目检由评审负责。112 en-green 的面板标题行在顶栏之下是已接受的版面限制（见 run-through 第 5 节）。

- 流程图见 [subsequent-events](../../flows/subsequent-events-flow.md)、[error-correction](../../flows/error-correction-flow.md)、[dividend-policy](../../flows/dividend-policy-flow.md)。

## 场景（编号自 111）

| 场景 | 内容 |
| --- | --- |
| 111 | FA-34 资产负债表日后事项：样例、调整 / 非调整事项（111c）、✦ 阻断（111d）、失效态（111b） |
| 112 | FA-35 前期差错更正：样例、重要 / 不重要（112c）、✦ 阻断（112d）、失效态（112b） |
| 113 | MA-28 股利政策：样例、两种政策对比、外部筹资、失效态（113b） |
| 114 | UI-18 第 5、6 步：决策与成本核算 8 页的 ✦ 阻断态（Tab 聚焦、说明可见） |
| 115 | UI-21：公司页 1440 px 面板展开 / 收起，1024 px 收起与展开，390 px 滚到目录卡与 ✦ 列；目录 63 行 |
