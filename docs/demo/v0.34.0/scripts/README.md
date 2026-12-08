# v0.34.0 Demo 脚本（基于 v0.33.0 的脚本，S47 ⑤）

这些脚本是发布文档，不是产品或 CI 代码。本 PR 里的脚本做过语法检查、`shoot-guard.selftest.mjs`（3 项通过）和下面的**替身演练**；没有拍图干跑，`-SkipCapture` 与替身都不启动浏览器、不验证 DOM，capture 由窗口内干跑验证。正式运行只能在 D442 时段内经 slot-run（入口 `steps-v0.34.0.ps1`）。

## 文件

- `run-v0.34.0.ps1`：新建临时账套（`%TEMP%\erp-demo-*`），启动演示 AI 应用，依次播种（`seed-trade.mjs`、`seed-docs.mjs`），每步前 `Assert-Owner`，启动 capture，清理。端口必须是时段批准的值，拒绝 4173。`-StubServer <路径>` 只替换真实树步骤（web dist、迁移、prepare 和应用本身），供替身演练用。
- `run-lib.ps1`：`Assert-Owner`（端口没有监听者也报 `port owner mismatch`）、`Write-AccountReceipt`（SHA-256 用 .NET，不用 `Get-FileHash`）。
- `seed-docs.mjs`：经真实 HTTP API 保存场景要解读的单据，并写出 `seed-ids.json`：库存商品 STOCK 与服务商品 SERVICE、采购发票 AP-STOCK34（过账凭证 = AI-14 的凭证）、销售发票 AR-STOCK34、订单 PO-DEMO34、报价 QT-DEMO34（有效期 = 当天 + 30 天）。
- `snapshot-loop.ps1`：包装 `scripts/slot/gate-snapshot.ps1`，工具退出后写 `<OutFile>.exit` 回执（退出码、行数、TSV 的 SHA-256、起止时间）。
- `stub-server.mjs`、`stub-rehearsal.ps1`：替身与演练（见下）。
- `capture-v0.34.0.mjs`：25 个场景 × 中文红 / 英文绿，1440 px，共 50 张。01 目录改为 24 行（MA-14 已并入；行数是脚本顶部的常量 `CATALOGUE_ROWS`）；21 订单（修正）、22 凭证（AI-14）、23 存货（AI-15）、24 报价（AI-17）、25 发票列表（AI-18）。

## D1019：两个正式记录步骤

1. **清理前的账套清单**：runner 在 `finally` 里、删除账套前，把账套下每个文件的相对路径、字节数、SHA-256 写入 `<Shots 的上一级>\account-receipt.txt`（失败时也写；`-ReceiptFile` 可改位置）。
2. **快照循环的退出码与回执**：开窗时用 `snapshot-loop.ps1` 起每分钟快照，不要直接起 `gate-snapshot.ps1`。窗口后 `run-through` 列出 `.exit` 回执的路径、SHA-256、行数。

## D1022

- ① 替身演练 `stub-rehearsal.ps1 -Port <非 4173> -OutDir <目录>`：A 通过；B 端口归属在 12 次 seed 写入后被另一进程取走，`Assert-Owner "before documents seed"` 必须真的拒绝，并断言退出步骤、退出码、拒绝后 0 次写入（替身请求日志）、holder 0 次请求、回执仍写出；C 替身按产品规则（`trade-inventory-lines.ts:18`）拒绝销售发票用费用商品，返回 400；D 快照包装保留退出码与回执。窗口内的干跑不能代替它。
- ② 开窗前核对回执并把样本附在窗口申请里；窗口后 `run-through.md` 列实际产物（路径、SHA-256、行数），缺件按偏差报 TL。
- ④ 本版改变的全库计数是样例目录 24 行。硬编码位置：`capture-v0.34.0.mjs` 的常量 `CATALOGUE_ROWS`（断言 ×2 与截图名 `01-catalogue-24-…` 都用它）和本 README；用户文档 `docs/user/teaching-samples.md` 已写 24 行。
- ⑤ 每个解读场景都在拍前、拍后断言被解读对象在视口内可见（订单行表按订单号命名且有 2 行、凭证标题与分录表含 1310、存货对话框与流水行、报价区域与明细行、发票列表含四个发票号），并断言答案里的数字与该表一致（分录行数、收发笔数、报价行数与有效期、发票张数）；答案不得出现订单号、报价号或 PARTY。

**未经干跑核实的点**：凭证分录表的选择器 `.jv-detail .jv-rows`（由源码推断）；存货流水表 `aria-labelledby='inv-movements-title'`；发票列表表格 `table.grid`；报价区域名含报价号；各场景 demo 答案的措辞（如“共 N 行分录”“共 N 笔收发”“有效期至”“共 N 张发票”）与行数一致；`seed-docs.mjs` 的商品、发票、报价是否被接受（替身只验证了流程）。这些任何一项不符，窗口内干跑会失败，不要放宽断言去迁就。
