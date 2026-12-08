# v0.35.0 Demo 实跑记录

状态：**窗口通过：全量浏览器干跑 exit 0（62 张），正式 slot-run exit 0（62 张），`failed=none`**（D442 窗口，目标 `1a46623e235cfdcf0add7722efd59c185356126b`，端口 4391，窗口 2026-12-08 05:10:03–05:21:24 -08:00，PST）。tag 与 Release 尚未授权，本记录不裁定 tag。

## 1. SHA 角色
- 窗口 SHA（app 树与 tool 树相同）：`1a46623e235cfdcf0add7722efd59c185356126b`（[#795](https://github.com/lingshf/ai-native-erp/pull/795) 的 squash 提交）。它含 RC [#785](https://github.com/lingshf/ai-native-erp/pull/785)、Demo 更新 [#787](https://github.com/lingshf/ai-native-erp/pull/787)、种子 id 修复 [#790](https://github.com/lingshf/ai-native-erp/pull/790)、目录 27 行与 FAMA-30 补列 [#792](https://github.com/lingshf/ai-native-erp/pull/792)（`ba5d6767`）、滚动修复 #795。
- 产品输入：相对 FAMA-30（`85c1529`）和相对 `ba5d6767`，`git diff --name-only <A> 1a46623 -- . ":(exclude)docs" ":(exclude)CHANGELOG.md" ":(exclude,glob)design/**/*.md"` 均为空；`ba5d6767..1a46623` 只改 `docs/demo/v0.35.0/scripts` 的 4 个文件（README、capture、capture 自测、fake-browser）。
- **tag 目标（TL 于 2026-12-08 修订 D1045，已记在 `design/tasks/S49.md` D1045 条目下，操作者入口 README、CHANGELOG、发布说明已同步）**：窗口 SHA `1a46623e`，这样 tag 与实际演示的脚本一致；窗口结束后 main 已并入 FAMA-31（[#794](https://github.com/lingshf/ai-native-erp/pull/794)，`0ae0a6f`），**不属于 v0.35.0**，不写进 v0.35.0 的 CHANGELOG，最新 main 不能作为 tag 目标。申请 tag 时附 `1a46623e` 相对 `85c1529` 的产品差异核对（见上）。
- 入口 `window-commands.ps1`：窗口内记录的 `entry-sha256=2fd46139c86c970ed89f5c5f195b775cb76acd408894241c3852527eef9012b2`，与批准值（D1036 ②）一致；Git blob `a89661f80ff86716f1b98ccf871b492d0157dcb5`。
- 其他脚本 Git blob（`1a46623:<path>`）：`capture-v0.35.0.mjs` `a48c0bf609bf5c27a382afaad818924a7a67a1e7`，`run-v0.35.0.ps1` `d35ac6a0a71c3f0c0c6034902b9cc5b4650db842`，`scripts/` 目录树 `301e9de79e34b1756544be18c110689ee661a66d`；`package-lock.json` `0989623cdd7e34e90c7b155a34b9e1b968a4fbc4`。

## 2. 授权与端口
TL 授权窗口 SHA、入口哈希与端口 4391（非 4173）；D1045 与 #795 合并后，按预授权的三条自核（入口哈希不变、相对 `ba5d6767` 只有 docs 差异、端口 4391）后从头重跑各门再开窗。账套是临时 `%TEMP%\erp-demo-<guid>`，不碰 4173、真实旧账与 `.bak`。

## 3. 命令与结果（-08:00）
**开窗前（全部在新 SHA 上从头重做，原文见 `logs/prewindow-*`）：**
1. 重建 app 树、tool 树；`demo-deps-windows.yml` 运行 `48065335046`（app）与 `48065354986`（tool），`fetch-deps` 各 exit 0（`logs/prewindow-fetch-*.log|.exit`）；`lockSha256` `043a1759fd0b3ac2458b327dea30d0c4c67f860d909a41e7a22f07800824d7f8`，`archiveSha256`：app `7db010f032b009f327435c244c29c6d9df1cae1801e36cd4e94e47a9f36a19de`，tool `c21999482e98242962781fe9daeb6a0ba3a94faba55ae806c1c0e2ec8fa8203e`；两树 `git status --porcelain` 为空。
2. 真实树 `run-v0.35.0.ps1 -SkipCapture -Port 4391`：exit 0（`logs/prewindow-skipcapture.log|.exit`）。
3. 门 1（capture 自测等）：本 PR 不重跑，沿用 #795（16/16，含 MA-14 裁切负例）。
4. **D480 真实浏览器预演**（`run-v0.35.0.ps1 -Port 4391`，`ERP_CAPTURE_*` 未设置）：exit 0，`capture done shots=62`，账套回执 8 个文件后 `demo-account removed (try 1)`、`port 4391 released`（`logs/prewindow-rehearsal.log|.exit`、`prewindow-rehearsal-account-receipt.txt`）。预演不是正式证据，62 张预演截图不入库。

**窗口（单一入口 `window-commands.ps1 -Port 4391`，全程一次、不重试；`logs/window.log`）：**

| 步骤 | 退出值 | 时间 | `.exit` SHA-256（原件）|
|---|---|---|---|
| build | 0 | 05:10:07.756 | `3076129110505bc68c2f88168318282d77276590a9289fd50cafd9749aacc227` |
| browser-dry（全量干跑） | 0 | 05:15:09.278 | `e60d93389de92c6e688b40930b562dfe1cb675a86d981732d2b0ee85ead3de7f` |
| slot-run（正式） | 0 | 05:21:24.147 | `06e493fcd48f207bdd9cea954a92b17c2e06583bac945dd091f53b565d0071a7` |
| snapshot-outer | 0 | 05:21:24.478 | `53b6d3280caa63534f3c20a8551aa5e06072fcc8d348c351db36cca1167874d8` |
| snapshot.tsv.exit（回执） | `exit=0 rows=64` | 05:21:24.439 | `22f9bfc7fbdb7c7e96e0b4fb8f46fc488a43a765dfa6b7711d15f996f25d70db` |

各 `.exit` 的 mtime（-08:00 与 UTC）见 `logs/window-evidence-index.txt`；它们由入口在同一进程内即时写出。快照循环（D1019）：`exit=0 rows=64 sha256=d7bd32a79ace0c8b38440351f78ea78ac53e670cee50e186ad842917922fc03b started=13:10:08Z ended=13:21:24Z`（`logs/snapshot-loop.exit.txt`）。

- 全量干跑：exit 0、`capture done shots=62`，账套回执 `logs/account-receipt-dry.txt`（SHA-256 `f1a8693ee4dcd600ef5307f2cae1bb83f24ecb4f31d7359d9bcb326033daf28d`）。**干跑不是证据**，干跑截图不入库。
- 正式运行（UTC 13:15:11Z–13:21:24Z；摘要 `logs/slot-run-summary.log`，已去掉其他进程的 `excluded` 明细与 PSModulePath，本机路径换成 `<app>` / `<tool>` / `<window>` / `<temp>` / `<home>`）：runner head = tooling head = base head = `1a46623e`，`status=[]`；静态预检 head / base 均 exit 0（new-keys=0 reduced-keys=0）；预检连续 6 次 counted=0；`step demo-v0.35.0 exit=0 counted-after=0`；`runner done … status=[]`；slot-run 自带快照 7 次、36 行、0 错误、`timedOut=false`、exit 0。
- `logs/runner-formal.out.log`：`saved order PO-DEMO35`、`saved quote QT-DEMO35`、`capture done shots=62`、`capture exit 0`、账套回执 8 个文件（`logs/account-receipt-formal.txt`，SHA-256 `76f7aa8f9a4ced810f2a1e2d393a6eaf77bf79b381e726d63ee4a096e7870b1a`，含 `demo.sqlite` 及 `-wal` / `-shm` 的哈希）、`demo-account removed (try 1)`、`port 4391 released`；`.err.log` 为 0 字节。
- 窗口开始时的 `day=` 与 dist 时间戳见 `logs/browser-dry.log`；结束后 4391 已释放。

## 4. 场景（62 张 = 31 个场景 × 中文红 / 英文绿，1440 px）
01 目录 **27 行**（v0.34.0 是 24 行；新增 FA-11、MA-15、FA-12 的目录行）；02–25 沿用 v0.34.0；**26 FA-11 递延所得税 ✦；27 MA-15 分批成本 ✦；28 MA-14 转移定价（补 D1028 缺口，✦ 引用 38.00 与 50.00）；29 订单列表 ✦（AI-19）；30 报价列表 ✦；31 发票详情 ✦**。**FAMA-30（FA-12 权益法）本版不演示**（D1045），场景留到 v0.36.0。`shots/capture-log.json` 记录语言、主题、教学开关与应用栏检查。

脚本在截图前后各核对一次判据（D941a），任一项缺失、被遮挡或不符即失败；本次全部通过。

人工抽看了 6 张：26（zh）、27（zh）、28（en）、29（zh）、30（en）、31（zh）；其余 56 张只由脚本判据覆盖，未逐张人工检查。
- 26（zh）：结果表“当期所得税、递延所得税与所得税费用”与分录预览同屏；✦ 解读引用应纳税所得额 1020000.00、当期 255000.00、递延 −2500.00、费用 252500.00、净利润 747500.00，与表一致。
- 27（zh）：“分批成本单”三张订单 J1–J3，合计 182,500.00；“制造费用差额”显示少分配 2,000.00；✦ 解读与表一致（少分配 2000.00、调整后销售成本 102000.00）。
- 28（en）：可接受区间“最低 38.00 / 最高 50.00”与三种转移价比较表同屏，目标不一致提示可见，✦ 解读引用 38.00 与 50.00。**英文下比较表比窗口宽，按产品设计在自己的滚动框内横向滚动，最右的买方列在截图中被裁掉**（截图中方法列、转移价、卖方利润变化、买方利润变化与“卖方”列头肉眼可读；#795 的自动断言只检查滚动框内两个表头和首个方法名在屏内，不要求整张宽表进视口）。
- 29（zh）：订单列表 1 行 PO-DEMO35（价税合计 226.00、未开票）；✦ 解读“共 1 张订单……采购 CNY 1 张，价税合计 226.00；其中未开票 1 张 226.00”，与列表一致。
- 30（en）：报价列表 1 行 QT-DEMO35（毛额 282.50、Open）；✦ 解读“1 quote by currency … CNY: 1 quote, gross 282.50; open 1 (282.50)”，与列表一致。
- 31（zh）：发票详情 AP-DEMO，价税合计 113.00、状态“未结”、1 行 10 × 10；✦ 解读“共 1 行：第 1 行 10 × 10，含税 113.00 … 尚未逾期”，与页面一致；解读不含发票号。
- 所有被抽看的截图在 ✦ 面板里都有“演示 AI · 脚本输出，非模型”徽标。

## 5. 与 v0.34.0 的对照
目录 24 → 27 行；新增 26–31 六个场景（FA-11、MA-15、MA-14、订单列表、报价列表、发票详情的 ✦）；v0.34.0 披露的“MA-14 与订单列表 ✦ 无 Demo 场景”已补齐。FAMA-30 仍未演示（D1045）。

## 6. 偏差、前几次尝试与观察
- **前三组尝试中前两组失败，第三组通过**；失败均在窗口外的 D480 真实浏览器预演或其前置门里被拦下，没有放宽断言：
  1. `ec83e91`：门 1 / 预演暴露种子 id 大小写问题，修复 [#790](https://github.com/lingshf/ai-native-erp/pull/790)。
  2. `ba5d676`：真实浏览器预演在 FA-11（场景 26）zh-red-1440 失败，“结果表顶部被滚到视口上方（y=-23）”；预演再暴露 MA-14 英文比较表宽于视口，以及场景 31 的 ✦ 面板 h3 与状态徽章“符号 + 词”。修复 [#795](https://github.com/lingshf/ai-native-erp/pull/795)：只改滚动与定位（`revealTop`、MA-14 在滚动框内检查可读列头并加裁切负例、场景 31 取首个 h3 与徽章末词），视口断言未放宽。
  3. `1a46623`（本次）：全部通过。
- **教训**：新场景的选择器和滚动判定必须在真实浏览器预演里至少跑过一次；替身页（fake-browser）只证明接线，需要随真实页面结构同步，否则会漏掉 strict-mode 与宽表问题。
- **入口自测的时序脆弱点**：`window-commands.selftest.mjs` 的“首读撞上独占写表头”一项依赖时序，在未改动的树上也偶发失败，与本版无关，未作为窗口门；窗口门 1 采用 capture / screen / shoot-guard 自测。
- **窗口内快照覆盖（D507，每分钟）**：自建循环覆盖 05:10:08–05:21:24（rows=64，回执完整）；slot-run 自带快照另有 7 次。逐行核对 node 进程归属未做，只留哈希；`excluded.tsv` 里的条目是 cmd.exe、msedge.exe 等与本仓库无关的进程。D1019 两个正式记录步骤（账套清单与哈希、快照 `.exit` 回执）已落实。
- `-SkipCapture` 与替身不验证 DOM；DOM 只靠 D480 预演与窗口内的干跑、正式 capture 判据。
- **未入库产物（D492，仅留哈希；列：名称 / SHA-256 / 字节）**：
  - `build.log` `283b76868d13488be78754c80e7b02d07a93d22ac93d64681c8e235dbebb1f3c` 13894；
  - `snapshot.tsv` `d7bd32a79ace0c8b38440351f78ea78ac53e670cee50e186ad842917922fc03b` 16658；
  - `slot/build.log` `ad67ff487bff90a07a497fd54e729296440cdd73785cd19893bb5179112edb27` 13839；
  - `slot/excluded.tsv` `37c33606ba3b271247734804ca69312ebeddefe7881681647a60f2647fb653eb` 262025；
  - `slot/processes.tsv` `9a382da1b28de02b93a7cb88664d877e8c703d0fa29b62b13f8926637f3ccd52` 1901；
  - `slot/gate-snapshot-20261208T131512952Z.tsv` `cda273573d336fa8995c4e08551fa130bef9ce30d9037c3eab0c1c86a767ae09` 9382。

  因 `.gitignore` 忽略 `*.log`，入库的 `logs/*.log` 用 `git add -f`；它们是原件的脱敏拷贝。
- 入库文件（`shots/`、`logs/`）的 SHA-256 与字节见 [`evidence-sha256.txt`](evidence-sha256.txt)。
