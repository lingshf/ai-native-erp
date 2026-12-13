# v0.42.0 Demo 脚本（基于 v0.41.0 的脚本）

本目录是 [v0.41.0 脚本](../../v0.41.0/scripts/README.md) 的副本，版本字符串改为 0.42.0。窗口流程、门 1 / 门 2、D1019 / D1022 规则、已知视口问题与历史预演记录均沿用 v0.41.0 的 README，不在此重复。

## 相对 v0.41.0 的变化

- 目录行数改为 48。
- 新增场景 71（含 71b）、72、73、74（含 74b；表横向溢出时补 74c）、75，共 75 个场景。
  - 71b：MA-22 改固定成本后的“输入已更改，请重新解读”，视口按字段、销量组合表和回答定尺寸，并断言字段、表、提示与旧回答在视口内。
  - 74：50 行渲染数（只计数）、第 26 年行在视口内、三行说明中两行舍入说明与覆盖行分开断言。
  - 75：FA-11 回答须说出两边合计各自的方向，不得出现比较带符号变动的说法。
- DEMO41-66B：场景 66b 的 `check` 对高低点表和预测业务量字段加 `mustBeOnScreen`（v0.41.0 QA 披露的 TEMPLATE 27(c) 缺口）。
- 假浏览器（`fake-browser.mjs`）补充 MA-22 / FA-26 / FA-11 页面与失败注入变量（`ERP_FAKE_POINTSOFF`、`FORECASTOFF`、`NOTESOFF`、`FEWROWS`、`OFFSETWORD`、`GGOVERFLOW`），自测对应加负例。

## 门 1（本地，已通过）

| 检查 | 结果 |
| --- | --- |
| `capture.selftest.mjs` | 69 / 69 通过（含 166 张截图计数） |
| `screen.selftest.mjs` + `window-commands.selftest.mjs` | 25 / 25 通过 |
| `stub-rehearsal.ps1` | REHEARSAL PASSED |

门 2（真实 Chrome 预演）在本 PR 合并后、在合并后的工具树上进行。
