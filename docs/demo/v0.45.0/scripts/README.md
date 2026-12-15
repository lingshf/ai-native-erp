# v0.45.0 Demo 脚本（基于 v0.44.0 的脚本）

## S69 的变化（v0.45.0，FAMA-59 债务重组与 UI-18 第 1 步）

- 场景 97–100c（新增 7 个场景，共 103 个场景，自测共 262 张图）：97 FA-30 样例（以资产清偿）、98 债务转为权益工具、98b 跨字段错误（✦ 阻断）、99 ✦ 解读债务重组、100 / 100b / 100c 固定资产折旧、存货计价、存货跌价输入有误时 ✦ 阻断（`aria-disabled`、标题等于可见理由、点击不打开面板）。选择器与文案来自 `packages/web/src`，门 2 前未经真实浏览器证明。
- 场景 01 的目录行数改为 54（`01-catalogue-54-*`）。
- 以下各节为 v0.44.0 的说明（沿用）。


本目录是 [v0.42.0 脚本](../../v0.42.0/scripts/README.md) 的副本，版本字符串改为 0.44.0，各版本目录自包含（不跨目录 import）。窗口流程、门 1 / 门 2、D1019 / D1022 规则、已知视口问题沿用 v0.41.0 / v0.42.0 的 README，不在此重复。场景清单与数字见 [../README.md](../README.md)。

## S66 的变化（v0.44.0，FG32-B 应计与自动冲回）

- `seed-s66.mjs`（新）：在 `seed-s65.mjs` 之后由 `run-v0.45.0.ps1` 调用（调用前再做一次 `Assert-Owner`），经公开接口建 zh / en 各 4 个虚构账套（`ACP*` 成对、`ACY*` 年末、`ACA*` ✦ 入口、`ACB*` 关账拦截），科目含 6610 电费、2241 应付费用、1132、6111、1123 预付费用（报表组 prepayments，预付类计划只接受此组）、6602 摊销费用；`ACY*` 的 2026-01..11 月为冻结（年度模式十二月结账要求前期不再开放，门 2 第 4 次运行 91d 发现）；`ACB*` 的 5 月为冻结并有一笔待冲回的 4 月电费应计；`ACA*` 有 2026-01 成对应计、12,000.00 的预付来源凭证与按月摊销计划。账套与 id 写入种子 id 文件的 `accrualCompanies` / `accrualIds`。
- 场景 90–96（共 96 个场景，自测共 248 张图）：见 [../README.md](../README.md)。
- 假浏览器与桩服务器补充应计、期末结账与 ✦ 入口；`capture.selftest.mjs` 增加 S66 用例；`stub-rehearsal.ps1` 校验 25 个账套、4 笔应计与 2 个摊销计划写入。
- **未在真实浏览器与真实服务器验证**：选择器、种子的期间默认值（按月教学账套）、期间“冻结”语义及关账是否另有其他阻塞，均待门 2。门 1 的桩演练（`stub-rehearsal.ps1`）本 PR 未运行（规则 16 范围内只批准了自测）。

## 相对 v0.42.0 的变化

- 目录行数改为 53（`01-catalogue-53-*`；FAMA-57 MA-24 与 FAMA-58 FA-29 使目录由 51 行增至 53 行）。
- 新增场景 76–89（zh / en 各一遍，1440 px；沿用 v0.42.0 惯例不补 390 px），共 89 个场景：
  - 76 FA-27 投资性房地产（76b 改输入后的“输入已更改”）；77 FA-27 年限超限；78 FA-28 资产组减值；79 MA-23 资本成本（79b 改 g 后“输入已更改，请重新解读”）；
  - 80 / 81 / 82 现金预测（基础、缺口、逾期项排除）；83 / 83b 导入预览与已导入，84 / 84b 期末 / 期初余额不符的导入拒绝；85 / 85b / 85c 自动匹配、手工匹配对话框、已匹配；86 / 86b / 86c 调整与更正预览、对账平衡；87 / 87b / 87c / 87d 3 月 / 4 月完成、重开原因、4 月重开；88 / 88b 完成前拒绝与冲销预览；89 ✦ 解读对账单；89b 已作废对账单（额外一张，无 ✦ 按钮）。文件名前缀以 `capture-v0.45.0.mjs` 的 `shoot(...)` 为准。
  - 每个场景的数字只取自页面实际显示的文字；现金预测的缺口 / 排除项说明与银行对账单的差额块用容忍的正则（金额中的小数点、尾随逗号）和“等待明确文字条件”而不是固定睡眠。
- `seed-s65.mjs`（新）：在 `seed-docs.mjs` 之后由 `run-v0.45.0.ps1` 调用（调用前再做一次 `Assert-Owner`），建虚构账套：`FC27`（现金预测；起始月 2026-03，现金 50,000.00）与 8 种起始状态的银行账套 `BK*`（空、已登记、已导入、已自动匹配、已匹配、已作废等，zh / en 各一份）。FG-26 起始数据：现金银行账户，开户余额 50,000.00（2026-01-15），凭证 B1–B10，3 月 / 4 月对账单；3 月终态 B 端 57,777.34、在途 350.00、超前 600.00、差额 0.00。DEFAULT 账套不能用于场景 85–88（需要按账套播种）。
- 路径占位：`capture-log.json` 与证据中的绝对路径一律换成 `<app>`、`<tool>`、`<evidence>`、`%TEMP%`；每张截图记 sha256（`capture-log.json` 的 `sha256`）。原始机器证据（如 `cleanup-evidence.txt`、runner 日志）仍含本机路径，属于机器原始记录，摘要才做占位。
- `window-commands.ps1`：第 1 步前把本机已有的 `node.exe` 进程（pid、ppid、开始时间，不含命令行）写入 `node-processes-before.tsv`，供窗口事后核对外部 Node；外部进程占用批准端口仍由 runner 的 `Assert-Owner` 中止（行为不变）。
- `window-commands.selftest.mjs`：首个样本的等待期限在“只需要看到样本 / 立即失败”的模式下放宽到 30–45 s，只有证明“期限内无样本”的三个模式保持 3 s（可用 `ERP_SELFTEST_SCALE` 放大）；被测的 `window-commands.ps1` 语义不变。自测监听端口改为 6798（v0.42.0 用 4999）。
- `screen.selftest.mjs` 的 TDZ 守卫改为检查 `await main();` 之后没有顶层声明（场景循环现在在 `main()` 中）。
- 假浏览器（`fake-browser.mjs`）补充 FA-27 / FA-28 / MA-23 / 现金预测 / 银行对账单页面，并能写出确定性的 PNG 字节（算 sha256）；失败注入变量 `ERP_FAKE_BADRECON`、`ERP_FAKE_BANKBADGE`，自测对应加负例。
- 桩服务器（`stub-server.mjs`）补充 S65 种子的写入路由；`stub-rehearsal.ps1` 的案例 A 校验 17 个账套、14 个银行账户、12 张对账单与 2 次作废都到达桩。
- ✦ 面板固定且会挡住点击，所以对账单页只在场景末尾打开它；登记 / 导入 / 对话框 / 已作废 / 打开前的截图用 `noBadge`（断言徽标不存在）。

## 命令

```powershell
# 门 1：桩演练（端口自选 6xxx–7xxx，OutDir 须为新建的空目录；不开浏览器）
pwsh -NoProfile -File docs/demo/v0.45.0/scripts/stub-rehearsal.ps1 -Port 6711 -OutDir <新目录>

# 自测（不被 Vitest 收集；不开端口，窗口自测用 6798）
node --test docs/demo/v0.45.0/scripts/capture.selftest.mjs        # 假浏览器整套 103 个场景
node --test docs/demo/v0.45.0/scripts/screen.selftest.mjs docs/demo/v0.45.0/scripts/shoot-guard.selftest.mjs docs/demo/v0.45.0/scripts/window-commands.selftest.mjs

# 门 2 / 正式窗口：在应用树（已检出产品 SHA）里运行，端口由窗口给定，不得是 4173 / 4392 / 4393
pwsh -NoProfile -File docs/demo/v0.45.0/scripts/window-commands.ps1 -AppRoot <应用树> -ToolRoot <工具树> -OutDir <新目录> -Port <窗口端口>
```

`run-v0.45.0.ps1` 只在新建的临时演示库上运行（`prepare.mjs` 从应用树加载产品代码，不连接真实账套或 `.bak`），结束后由辅助脚本删除账户目录并留下收据（`account-receipt.txt`、`cleanup-evidence.txt`）。

## 门 1（本地）

| 检查 | 结果 |
| --- | --- |
| `capture.selftest.mjs` | 79 / 79 通过（含 222 张截图计数、sha256 唯一、日志无绝对路径） |
| `screen.selftest.mjs` | 5 / 5 通过 |
| `shoot-guard.selftest.mjs` | 3 / 3 通过 |
| `window-commands.selftest.mjs` | 20 / 20 通过 |
| `stub-rehearsal.ps1`（端口 6711） | 94 项 ok，0 项 FAIL，退出码 0 |

截图数：假浏览器整套 222 张 = v0.42.0 的 168 张 + 新增 54 张（27 / 语言）；其中含假浏览器在场景 28 补的 2 张滚动图，真实 Chrome 的张数由门 2 确定。门 2（真实 Chrome 预演）在本 PR 合并后、在合并后的工具树上进行，本 PR 未跑。
