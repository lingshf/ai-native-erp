# v0.34.0 Demo 脚本（基于 v0.33.0 的脚本，S47 ⑤）

这些脚本是发布文档，不是产品或 CI 代码。本 PR 里的脚本做过语法检查、`shoot-guard.selftest.mjs`（3 项通过）和下面的**替身演练**；另有真实树 `-SkipCapture` 运行（证据 `../real-skipcapture.txt` 与回执，**开窗前**、非拍图）：真实 API 接受了 seed-docs 的全部商品、发票、订单、报价。`-SkipCapture` 与替身都不启动浏览器、不验证 DOM，capture 只能由窗口内浏览器干跑验证；两份证据分开，互不替代。正式运行只能在 D442 时段内经 slot-run（入口 `steps-v0.34.0.ps1`）。

## 文件

- `run-v0.34.0.ps1`：新建临时账套（`%TEMP%\erp-demo-*`），启动演示 AI 应用，依次播种（`seed-trade.mjs`、`seed-docs.mjs`），每步前 `Assert-Owner`，启动 capture，清理。端口必须是时段批准的值，拒绝 4173。`-StubServer <路径>` 只替换真实树步骤（web dist、迁移、prepare 和应用本身），供替身演练用。
- `run-lib.ps1`：`Assert-Owner`（不符时报 `port owner mismatch <步骤> listeners=<PID 列表或 none>`，能区分被他人接管与无人监听）、`Write-AccountReceipt`（SHA-256 用 .NET；枚举、哈希、写入任一出错即抛异常，并回读核对行数）。`prepare.mjs`：沿用 v0.23.0，额外建存货控制科目 1310（库存商品必需）。
- `seed-docs.mjs`：经真实 HTTP API 保存场景要解读的单据，并写出 `seed-ids.json`：库存商品 STOCK（五个必填科目：收入 4000、存货 1310、销货成本 5000、盘亏 5000、盘盈 4000）与服务商品 SERVICE、采购发票 AP-STOCK34（过账凭证 = AI-14 的凭证）、销售发票 AR-STOCK34、订单 PO-DEMO34、报价 QT-DEMO34（有效期 = 当天 + 30 天）。
- `snapshot-loop.ps1`：包装 `scripts/slot/gate-snapshot.ps1`，工具退出后写 `<OutFile>.exit` 回执（退出码、行数、TSV 的 SHA-256、起止时间）。
- `stub-server.mjs`、`stub-rehearsal.ps1`：替身与演练（见下）。
- `capture-v0.34.0.mjs`：25 个场景 × 中文红 / 英文绿，1440 px，共 50 张。01 目录改为 24 行（MA-14 已并入；行数是脚本顶部的常量 `CATALOGUE_ROWS`）；21 订单（修正）、22 凭证（AI-14）、23 存货（AI-15）、24 报价（AI-17）、25 发票列表（AI-18）。

## D1019：两个正式记录步骤

1. **清理前的账套清单**：runner 在 `finally` 里、删除账套前，把账套下每个文件的相对路径、字节数、SHA-256 写入 `<Shots 的上一级>\account-receipt.txt`（失败时也写；`-ReceiptFile` 可改位置）。**回执写不完整就不删账套**：保留账套、输出 `account kept at <路径>` 并以非零退出，由人处置。
2. **快照循环的退出码与回执**：开窗时用 `snapshot-loop.ps1` 起每分钟快照，不要直接起 `gate-snapshot.ps1`。窗口后 `run-through` 列出 `.exit` 回执的路径、SHA-256、行数。

## D1022

- ① 替身演练 `stub-rehearsal.ps1 -Port <非 4173> -OutDir <目录>`：A 通过；A 另核对回执里 demo.sqlite、隐藏文件 `hidden.txt` 与隐藏目录内 `.hidden-dir\inner.txt` 的字节数与 SHA-256 值及 `files=4`；B 端口在 12 次 seed 写入后被 holder 进程取走（holder 确认已监听才放行响应），`Assert-Owner "before documents seed"` 必须拒绝，并在同一条消息里断言 `listeners=<holder 的 PID>`、拒绝后 0 次写入、holder 0 次请求（原始请求日志 `stub-requests.jsonl`）、回执仍写出；F 无人监听（替身退出）必须同样拒绝且报 `listeners=none`；E 回执无法写入时退出非零、账套保留；C 替身是有状态的（模板 11）：必填字段、伙伴/商品/税码须已建、商品类型与必填科目（`trade-master-product.ts`）、单据方向与商品角色（`trade-inventory-lines.ts:18`）、报价有效期、发票须先预览再确认，不符返回 400，seed 未用到的写路由返回 404；C 同时有正例与 8 个负例；D 快照包装保留退出码与回执。窗口内的干跑不能代替它。`-OutDir` 必须是空目录或新目录，否则演练拒绝运行（旧证据不得混入）；请求日志缺失即失败。本轮原始产物（每个 case 的 `stub-requests.jsonl`、`runner.log`、回执、B 的 `.holder`/`.ready`、`C-direct.jsonl`）存于 `../rehearsal-evidence/`，B 的同次拒绝行见其 `runner.log`。
- ② 开窗前核对回执并把样本附在窗口申请里；窗口后 `run-through.md` 列实际产物（路径、SHA-256、行数），缺件按偏差报 TL。
- ④ 本版改变的全库计数是样例目录 24 行。硬编码位置：`capture-v0.34.0.mjs` 的常量 `CATALOGUE_ROWS`（断言 ×2 与截图名 `01-catalogue-24-…` 都用它）和本 README；用户文档 `docs/user/teaching-samples.md` 已写 24 行。
- ⑤ 每个解读场景都在拍前、拍后断言被解读对象在视口内可见（订单行表按订单号命名且有 2 行、凭证标题与分录表含 1310、存货对话框与流水行、报价区域与明细行、发票列表含四个发票号），并断言答案里的数字与该表一致（分录行数、收发笔数、报价行数与有效期、发票张数）；答案不得出现订单号、报价号或 PARTY。

**未经干跑核实的点**：凭证分录表的选择器 `.jv-detail .jv-rows`（由源码推断）；存货流水表 `aria-labelledby='inv-movements-title'`；发票列表容器 `.tinv-list-scroll` 内的行按钮；报价区域名含报价号；各场景 demo 答案的措辞（如“共 N 行分录”“共 N 笔收发”“有效期至”“共 N 张发票”）与行数一致；（seed-docs 已由真实树 `-SkipCapture` 验证被接受。）这些任何一项不符，窗口内干跑会失败，不要放宽断言去迁就。
