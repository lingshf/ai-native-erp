# v0.47.0 Demo 计划

**状态：计划，尚未运行。** 脚本与证据由后续证据 PR 提交；本页只定范围。

- 应用树 `6c89ae07c3f9a60d4c5aea3d3df2ee50861529b0`，临时演示账套，端口 4410，输出在仓库之外；不连 4173 账套、不碰真实旧账与 `.bak`。
- 脚本由 `docs/demo/v0.46.0/scripts/` 派生，沿用 `staleAfterEdit` 必填 `region`（#1093）。

## 计划场景（编号自 111）

| 场景 | 内容 |
| --- | --- |
| 111 | FA-34 资产负债表日后事项：样例、调整 / 非调整事项、✦ 阻断、失效态（111b） |
| 112 | FA-35 前期差错更正：样例、重要 / 不重要、✦ 阻断、失效态（112b） |
| 113 | MA-28 股利政策：样例、两种政策对比、外部筹资、失效态（113b） |
| 114 | UI-18 第 5、6 步：决策与成本核算 8 页的 ✦ 阻断态（Tab 聚焦、说明可见） |
| 115 | UI-21：公司页 1440 px 面板展开 / 收起、1024 px 面板收起与展开、390 px 的 ✦ 列；目录 63 行 |

## 流程图

[subsequent-events](../../flows/subsequent-events-flow.md)、[error-correction](../../flows/error-correction-flow.md)、[dividend-policy](../../flows/dividend-policy-flow.md)。
