# v0.24.0 Demo 实跑记录

- 被测提交：`8e09e29306f54de168ed247226bc4565319a6809`（v0.24.0 RC1，#512 合并提交；main Full 46384201175 通过）。
- 时段：D442 时段 1，2026-11-30（本机时间 00:49–00:52 -08:00）。端口 4412（不是 4173）；账套为临时目录 `erp-demo-<guid>`，运行结束由脚本删除。
- 依赖：CI-05 依赖包，工作流 `demo-deps-windows.yml` run 46384496755（成功）；`fetch-deps.ps1` 对 app、tool 两个工作树各取一次，退出码均为 0，`git status --porcelain` 为空；**未执行 `npm ci`**。`package-lock.json` blob：`17df3f28a944145a33794c494af93cc8e54f81cb`。
- 运行方式：两个独立工作树 `demo24-app`、`demo24-tool`（均为 `8e09e29`）；`slot-run.ps1 -BaseRoot <tool> -Ports 4412`；`runner start head=` 与 `tooling head=` 均为 `8e09e29306f54de168ed247226bc4565319a6809`；`runner done status=[]`；所有 SR-X6 行已留在 `logs/slot-run.log`。
- 脚本：直接运行开发侧取证脚本 `design/tasks/TORD-09-evidence/{run-tord09.ps1,seed-tord09.mjs,capture-tord09.mjs}`，未新增或修改任何捕获脚本；仅步骤文件 `logs/steps-v0.24.0.ps1` 把端口改为 4412。

## 结果

| 阶段 | 退出码 | 说明 |
|---|---|---|
| 时段前门禁快照（`-Once`，端口 4412、4173） | 0 | `logs/gate-pre.tsv` |
| 时段前演练 `run-tord09.ps1 -SkipCapture`（无浏览器） | 0 | `logs/dry-run.log`，含 `port 4412 released` |
| 时段内门禁快照（`-StopFile`） | 0 | `logs/gate-win.tsv`；停止文件事先不存在 |
| `slot-run`（构建 → 捕获，各一次，无重试） | 0 | `logs/slot-run.log`、`logs/build.log` |
| 捕获 `capture-tord09.mjs`（Chrome；zh/red 与 en/green，1440 宽） | 0 | 8 张截图，`capture done shots=8`；结束后 `port 4412 released` |

## 对照 README 步骤

| # | 结果 | 证据 |
|---|---|---|
| 1 采购订单商品建议 | 通过：建议为 EXPENSE、STOCK-A | `shots/01-*`，`shots/capture-log.json` |
| 2 销售订单商品建议 | 通过：建议为 SERVICE、STOCK-A | `shots/02-*` |
| 3 报价商品建议 | 通过：SERVICE、STOCK-A | `shots/03-*` |
| 4 采购订单预览并保存，出现“前往发票页”提示 | **只保存，未做订单预览**：`PO-STOCK`（STOCK-A ×5）由 seed 通过 API 创建，只供步骤 7 的发票预览；Chrome 另建 `PO-NOTICE-ZH/EN`（STOCK-A ×2），直接保存并等待提示，**没有执行订单预览** | `logs/v0.24.0-capture.out.log`，`shots/capture-log.json` |
| 5 提示链接直达发票页、无确认框 | 通过（脚本按 Tab+Enter 触发，无对话框；断言由脚本执行，捕获退出码 0） | `shots/capture-log.json` |
| 6 未保存草稿离开只确认一次 | 通过（同上） | `shots/capture-log.json` |
| 7 订单开票预览 | 部分：只预览，没有过账。发票页净额 60.00、税额 7.80、价税合计 67.80、入库成本 60.00 | `shots/04-*` |
| 8 库存不足拒绝过账 | **未实跑**，以测试为准（`trade-order-stock-invoicing.test.ts`） | — |
| 9 库存页在库 5 | **未实跑**，以测试和 `docs/user/inventory.md` 为准 | — |

## 偏差与说明

- 步骤 7 只到发票预览；步骤 8、9 没有对应捕获脚本，本版不新增脚本，如实标为未实跑。
- README 里的 390 宽截图没有拍：取证脚本只出 1440 宽。
- 本次只含 PR #510 的用户可见变化；其余 #503–#509、#511 是流程与工具改动，无界面可演示。
- 没有失败步骤，没有重试。
- 本机的 Edge 等无关进程被 `slot-run` 按 SR-X 规则排除，未被触碰；日志中的 SR-X6 行已保留。

## 偏差接受（D690、D691）

**D690（TL）**：步骤 7（过账）、8、9 与 390 宽截图作为偏差接受，不补跑。依据：步骤 7 已到发票预览；8、9 由基线 Full 46384201175 中的 `trade-order-stock-invoicing.test.ts`（5 项）等库存测试覆盖（测试证据，不是 Demo UI 实跑）；本版用户可见变化只有 TORD-09，其 R3 已在 #510 覆盖 1440 宽中英两组。

**D691（TL）**：下列过程偏差本次接受，不补跑，也不追溯重造证据：没做 12(a)/(b) 时段前核对；命令不是逐字获批原文；截图没有断言教学开关的状态；没有即时退出码的原始行；产物清单不是清理前采集的。理由：锁定依赖已 PASS，Demo 没有失败也没有重试，缺口均已如实披露。

**回顾行动**：下次 Demo 严格执行新模板（时段前留 12(a)/(b) 核对、使用逐字获批命令、保留退出码原始行、清理前采集产物清单、断言教学开关状态）。

## 新模板合规：已执行与缺口

**不能写成“已按新模板完成”。** 已执行：依赖包取包、时段前门禁快照与无浏览器演练（要求 23、25）、时段内门禁快照、`slot-run`（要求 17、21），均退出 0。缺口（当时未取证，不事后补写；均已由 D691 接受）：

- 要求 12(a)/(b)：没有为“未改动的 capture 脚本”留时段前核对记录；只有 `-SkipCapture` 演练（不含浏览器）。
- 要求 5：截图脚本只从页面断言语言、主题、宽度，**没有断言教学开关**；8 张截图不能证明教学开关状态。
- 要求 24：命令由我按协调者交接的流程手工输入，不是逐字获批命令串。
- 退出码：下表的退出码来自当时同一进程里回显的 `exit=` 行，没有保存为原始日志文件。
- 产物清单：于清理后采集（清理时工作树已移除，`logs/`、`shots/` 为复制出的归档文件）。
- 门禁 TSV 与 `slot-run.log` 已脱敏：无关进程只保留 pid、规则、进程名，命令行、路径和原因细节已移除。

### 命令与退出码

路径记号：`R` = `C:\GithubCopilot\copilot-worktrees\ai-native-erp`，`O` = `C:\GithubCopilot\demo24-out`。其中第 1 行为**事后重构，非原文**（具体参数写法不确定，只确定 workflow 文件、被测提交和 run ID）；第 2–8 行是对当时实际命令的摘要（非逐字实录；保留 R/O、“同上”和省略写法）。

| # | 命令（摘要，非逐字实录） | 退出码 |
|---|---|---|
| 1 | 事后重构，非原文：`gh workflow run demo-deps-windows.yml` 以 `commit=8e09e29306f54de168ed247226bc4565319a6809` 触发，run 46384496755 | success |
| 2 | 在 `R\demo24-tool` 内：`pwsh -NoProfile -File scripts\demo\fetch-deps.ps1 -Worktree R\demo24-app -Run 46384496755`（输出经 `Tee-Object` 写入 `O\fetch-demo24-app.log`） | 0 |
| 3 | 同上，`-Worktree R\demo24-tool`（日志 `O\fetch-demo24-tool.log`） | 0 |
| 4 | 在 `R\demo24-app` 内：`pwsh -NoProfile -File ..\demo24-tool\scripts\slot\gate-snapshot.ps1 -OutFile O\gate-pre.tsv -Ports "4412,4173" -Once` | 0 |
| 5 | 在 `R\demo24-app` 内：`powershell -NoProfile -File design\tasks\TORD-09-evidence\run-tord09.ps1 -SkipCapture -Shots O\dry-shots -Port 4412`（经 `Tee-Object` 写入 `O\dry-run.log`） | 0 |
| 6 | 在 `R\demo24-app` 内：`Start-Process pwsh -ArgumentList "-NoProfile","-File","..\demo24-tool\scripts\slot\gate-snapshot.ps1","-OutFile","O\gate-win.tsv","-Ports","4412,4173","-StopFile","O\gate.stop","-IntervalSeconds","30"`（隐藏窗口，后台） | 0（第 8 行停止后取得） |
| 7 | 在 `R\demo24-app` 内：`pwsh -NoProfile -File ..\demo24-tool\scripts\slot\slot-run.ps1 -OutDir O\slot -StepsFile O\steps-v0.24.0.ps1 -BaseRoot R\demo24-tool -Ports 4412`（经 `Tee-Object` 写入 `O\slot-run.log`） | 0 |
| 8 | `Set-Content O\gate.stop stop`，随后等待第 6 行进程退出 | 0 |

### 产物清单（清理后采集；完整 SHA-256，行数为文本行数）

哈希为仓库中（LF 规范化后）的文件内容；`steps-v0.24.0.ps1`、`processes.tsv`、`v0.24.0-capture-start-rev.txt` 在本机工作树原为 CRLF，其工作树哈希与此不同，其余文件两者一致。日志经过上述脱敏。

| 路径（相对 `docs/demo/v0.24.0/`） | SHA-256 | 行数 | 字节数 |
|---|---|---|---|
| `logs/build.log` | F8076B456C316E4E6AF4A3DDC05EFB8995E8BC68745375CB41806C2F66DE04FA | 68 | 4569 |
| `logs/dry-run.log` | 0B09ACAABFD629F8E3144AF18959500B6B3120E1A9F51AD637E7E7D12179F8D6 | 10 | 799 |
| `logs/fetch-demo24-app.log` | 184A94C4CAE1B6B3EC5C9C2224452DC843A8F2741A9565EC69BF6CBE1DDEE118 | 13 | 1397 |
| `logs/fetch-demo24-tool.log` | 03FB554E5176E5E6FE04AC2C29AC3A595428404EDDE5B3382B98359A045A4BA1 | 13 | 1403 |
| `logs/gate-pre.tsv` | F3E6B4166D6E287912E1FB838F027A0445F6F0900B73677B211BF9B2A84386F5 | 9 | 1135 |
| `logs/gate-win.tsv` | 2B9372C93AC712B75ACBDB125CEE4C9C26DCC2E5B10BDAD583DAFA6DD3720E1E | 37 | 5889 |
| `logs/preflight-head.log` | 76C64871A15BCCA8142156BAC21B52DA3472A04E5CB35587650876E6E9E0126B | 5 | 389 |
| `logs/processes.tsv` | F88A81EA189B385FCBE0ACC2FDAB88E481A7460771AE11C9FC8AA12AEBD93A3B | 11 | 551 |
| `logs/slot-run.log` | 302591521A6153AD54940B4BB847E958A7AA1CE168912693BB4B3FE1CC5A16F3 | 63 | 6540 |
| `logs/steps-v0.24.0.ps1` | F37E0489B4303830CA70E640F5EF98D7146373DE1CEE44BA1DB2E98ED22A9B56 | 6 | 350 |
| `logs/v0.24.0-capture-start-rev.txt` | 18228E852E32680DDF4092CD255254B0554699B61EC3ECEEB33A7524500895BE | 2 | 42 |
| `logs/v0.24.0-capture.out.log` | 1B5D163BC5C2FC522186F1C4F7CBC24A009402E003343728427587E7C4BFFCBF | 19 | 1169 |
| `shots/capture-log.json` | C12B5F463686D1ABBBD2153C4C3345CDB39927465A4BECC73D8EA0125E651D49 | 213 | 4809 |
| `shots/01-purchase-order-options-en-green-1440.png` | BA3D37E1F660F3C9AEE80DA54DBD7A33F1EAD22C818B80D68486B33CD32E8714 | — | 137768 |
| `shots/01-purchase-order-options-zh-red-1440.png` | 4C8716296167C5B8204F5105D64753B61EEA0320B2314CAB8B919830F1D4D366 | — | 120217 |
| `shots/02-sales-order-options-en-green-1440.png` | D4B37D67F77BB9A48B178472C904A5DC470388215DE396820931CDB225A50FFB | — | 137925 |
| `shots/02-sales-order-options-zh-red-1440.png` | BEA64BF2F0AC8791AD5ED881467388CB0BC65C0A894C89BD00902E6090182760 | — | 120298 |
| `shots/03-quote-options-en-green-1440.png` | 2192F86C25501BB045A9D9E50C5AC83BE9B22E940E6B972CE74063B3BFD5FBE1 | — | 95605 |
| `shots/03-quote-options-zh-red-1440.png` | BD1E6F9A5D62693581A63CED2C69C2C63601954477E528D7427BC90CAD6FDF63 | — | 89730 |
| `shots/04-invoice-from-stock-order-en-green-1440.png` | CF1B0D8B7DA3F47C51A0AF9A1536AD18B9849881929B7392B0396A9015249233 | — | 178025 |
| `shots/04-invoice-from-stock-order-zh-red-1440.png` | 3E600FB35CCD9C777AFEDC74400E5DBA513E050B0D780C30FAA534CC6712D7F3 | — | 163469 |

## 清理

结束时 4412、4173 均无监听；临时账套由脚本删除。两个演示工作树已在交接前移除。
