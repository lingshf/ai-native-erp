# v0.34.0 Demo 实跑记录

状态：**第三次窗口通过：全量浏览器干跑 exit 0（50 张），正式 slot-run exit 0（50 张）**（D442 窗口，目标 `bdf95786b96cf5ede26dfe7d5bed653006f9e995`，端口 4494）。前两次窗口的浏览器干跑都在场景 21 失败并按规则停手（§6），修复各走一个 PR 后重新申请窗口。场景 21 订单图现在左侧是已保存订单的明细行，v0.33.0 的已知缺陷已消除（§4）。

## 1. SHA 角色
- 窗口 SHA（Demo app SHA 与 tooling SHA 相同）：`bdf95786b96cf5ede26dfe7d5bed653006f9e995`（[#772](https://github.com/lingshf/ai-native-erp/pull/772) 的 squash 提交，Full `48010194060` 已绿）。已含 RC 修订 [#771](https://github.com/lingshf/ai-native-erp/pull/771)（`b026dd0`）、[#770](https://github.com/lingshf/ai-native-erp/pull/770)（`cdd25f4`，纯文档）与 [#768](https://github.com/lingshf/ai-native-erp/pull/768)（`ea3d162`，场景 21–25 重写）。
- **v0.34.0 的 tag 目标按 D1022 ③ 在日期 PR 里套用**：窗口 SHA 之后 main 的差异只在 `design/`（D1033 与 S48 任务书，`git diff --name-only bdf9578 origin/main` 仅 `design/decisions.md`、`design/tasks/S48.md`），日期 PR 送审时用上文比较命令核对产品输入差异，预期为情形甲（无产品输入差异 → tag 打在日期 PR 的 squash 提交）。本记录不裁定 tag；tag 与 Release 仍须 TL 单独授权。
- app 树（`demo34-app`）与 tool 树（`demo34-tool`）是同一 SHA 的两个独立工作树；tool 树提供脚本，slot-run 以 app 树为 cwd。runner 结束时 `status=[]`。
- 脚本 Git blob SHA（`git rev-parse bdf9578:<path>`）：`capture-v0.34.0.mjs` `2245e6c8cbe631677a6a95db4c2a48b1161cd2cc`，`run-v0.34.0.ps1` `4d1d20461579f1b3367b72b21aa7ac6cffc1fa96`，`shoot-guard.mjs` `6d88efdb07bcfe33027e29cdd6719229d689fcd1`，`screen.mjs` `6ffbadb3658649726220a74ffd53510b3659a387`，`steps-v0.34.0.ps1` `8ae17d2ccb48472c14dad71659e8e77e763675bb`，`snapshot-loop.ps1` `fb8c768123706c8f366cc1fc1c42c1367dd66061`；`scripts/` 目录树 `7fea3326d3373147fbb7c3fcb4ddd99ade66b532`。`package-lock.json` blob `0989623cdd7e34e90c7b155a34b9e1b968a4fbc4`。

## 2. 授权与端口
TL 批准在端口 4494 开窗（非 4173；4173 只是门禁核对端口），并按 D480 通知 QA 与三个开发 session 暂停本机重负载，窗口后解除。账套是临时 `%TEMP%\erp-demo-<guid>`，不碰 4173、真实旧账与 `.bak`。

## 3. 命令与结果（时序，-08:00；日志里是 UTC）
**开窗前（TEMPLATE 第 17、25、26 条；均在窗口前完成，证据见 `logs/prewindow-*`）：**
1. `fetch-deps`：app 树运行 `48010565150`、tool 树运行 `48010576765`（`demo-deps-windows.yml`，目标 bdf9578，各自手动触发），各自 exit 0；`lockSha256` `043a1759fd0b3ac2458b327dea30d0c4c67f860d909a41e7a22f07800824d7f8`，`archiveSha256`：app 树 `e17632120e5200a7b611ad967afb72f9ce1d079d465c676f814188a1a0c4a048`，tool 树 `c28fad001a2719596e318a93f0d6a3b0448b048f930862a695f22b447d6d70e2`；之后两树 `git status --porcelain` 为空；不在本机 `npm ci`。
2. 模板 25：真实树 `run-v0.34.0.ps1 -SkipCapture -Port 4494 -Shots <证据目录>\shots`（命令行原文 `logs/prewindow-skipcapture-cmd.txt`）：exit 0（日志内没有退出码行，外层退出码在运行时写出的独立文件 `logs/prewindow-real-skipcapture.exit`，原件 mtime 与哈希见 `logs/exit-files-provenance.txt`），日志 `logs/prewindow-real-skipcapture.log`（含 `saved order PO-DEMO34`、`saved quote QT-DEMO34`、`demo-account removed (try 1)`、`port 4494 released`），入库脱敏拷贝 SHA-256 `84ca8ea2d3de510c1c2c025f3d3abd4ea47d78ac8f94d7dda78b72c056b7ec0a`（741 B，见 `evidence-sha256.txt`）；原件（未脱敏）SHA-256 `d2be8718b011fdee603c07d5bf2e2cf145d2d9ee7d94c18853fcafaa1a3fc6cc`，仅留哈希，两者不同是因为路径脱敏（`<wt>`、`<temp>`、`<home>`），依据为 §6 的脱敏规则；原件与拷贝逐行对应未做独立比对（缺口）。**该步骤不验证 DOM**。
3. 双端口快照（`gate-snapshot.ps1 -Once -Ports 4494,4173`）：4494 与 4173 均 `pid=none`、无 node，exit 0（`logs/prewindow-gate-snapshot-once.tsv`）。
4. Node 自测 8 项（`screen.selftest.mjs` 5、`shoot-guard.selftest.mjs` 3）通过（`logs/prewindow-selftest.log`）；含 #772 的声明顺序守卫。替身演练沿用 #763 的证据：runner 文件自 #763 起未改，#768、#772 只改 capture、screen、自测与 README，而替身不启动浏览器，所以它们的浏览器行为只能靠窗口内干跑验证。
5. D483（bdf9578）：合并基 `d05e2d6ddce826f5b407fdc08fcba5dc9de9722f`，257 文件、+15192/−713，两点与三点一致；与上次窗口 SHA `cdd25f4` 的差异只有 `docs/demo/v0.34.0/scripts` 三个文件（#772），没有产品输入差异。

**窗口（23:31:31–23:41:45）**；获批原话、四步命令行原文与外层退出码原始行见 `logs/window-commands-and-exit-codes.txt` 与 `logs/window-build.exit`、`window-browser-dry.exit`、`window-slot-run.exit`（均为 `0`）。命令行是窗口内敲入的原文，事后整理；快照循环以后台方式启动，外层没有退出码，只有它自写的回执（偏差，已在该文件末尾登记）：
1. app 树 `npm run build`：exit 0（`logs/` 不含原件，哈希在 `discarded-receipts.txt`）。
2. `snapshot-loop.ps1`（`-Ports 4173,4494 -IntervalSeconds 60`）与窗口同长，结束后回执 `logs/snapshot-loop.exit.txt`（SHA-256 `49ffdbd09066272421c145f350d2eef4a13ccfb5b75c14278cbcb8eb50a3291c`，159 字节，1 行）：`exit=0 rows=64 sha256=865d5a2ecab854da8414e940e523354005ae014baa772c3459aa4faf1248233f started=07:31:41Z ended=07:41:45Z`（D1019）。TSV 原件含其他进程命令行，不入库，仅留哈希。
3. **全量浏览器干跑**（`run-v0.34.0.ps1 -Shots <证据>\dry-shots -Port 4494`，约 23:31:54–23:35）：exit 0，`capture done shots=50`，账套回执 8 个文件（`logs/account-receipt-dry.txt`）后 `demo-account removed (try 1)`、`port 4494 released`；日志 `logs/run-dry.log`、`logs/capture-log-dry.json`。**干跑不是证据**，50 张干跑截图只留哈希。
4. **正式运行**（slot-run，UTC 07:36:09Z–07:41:39Z）：app 树内 `pwsh -NoProfile -File <tool>\scripts\slot\slot-run.ps1 -OutDir <outside repo> -StepsFile <tool>\docs\demo\v0.34.0\scripts\steps-v0.34.0.ps1 -Ports 4494 -BaseRoot <tool>`（`logs/slot-run-cmd.txt`），环境变量 `ERP_DEMO_PORT=4494`。
   - 摘要日志（`logs/slot-run-summary.log`，已去掉其他进程的 `excluded` 明细行与 PSModulePath；本机路径换成 `<wt>` / `<temp>` / `<home>`）：runner head = tooling head = base head = `bdf9578`；`call location ok`；静态预检 head / base 均 exit 0（new-keys=0 reduced-keys=0）；预检连续 6 次 counted=0；`step demo-v0.34.0 exit=0 counted-after=0`；`runner done … status=[]`。
   - **slot-run exit=0**；slot-run 自带快照 6 次，rows=30，errors=0，timedOut=false，exit=0。
   - `logs/runner-formal.out.log`：`saved order PO-DEMO34`、`saved quote QT-DEMO34`、`capture done shots=50`、`capture exit 0`、账套回执 8 个文件（`logs/account-receipt-formal.txt`，SHA-256 `e059577bbf3cc8d14af459ff4a2766374817ebd76d60a2787a57e03d1bcfe68c`，958 字节，10 行；含 `demo.sqlite` 及 `-wal` / `-shm` 的 SHA-256）、`demo-account removed (try 1)`、`port 4494 released`；`.err.log` 为 0 字节。
   - 结束后：4494 与 4173 均无监听；已通知 TL，窗口结束。

## 4. 场景（50 张 = 25 个场景 × 中文红 / 英文绿，1440 px）
01 目录 **24 行**（v0.33.0 是 23 行，新增 MA-14）；02–20 沿用 v0.33.0；**21 订单 ✦（修订）；22 凭证 ✦（AI-14）；23 存货明细 ✦（AI-15）；24 报价 ✦（AI-17）；25 发票列表 ✦（AI-18）**。`shots/capture-log.json` 记录语言、主题、教学开关与应用栏检查。

脚本在截图前后各核对一次判据（D941a），任一项缺失、被遮挡或不符即失败；本次全部通过。判据按 D1022 ⑤ 绑定“被解读对象在视口内可见 + 答案数字与该对象一致”，21–24 另断言答案不含订单号 / 报价号 / 往来单位。

人工抽看了 5 张：21（zh）、22（zh）、23（zh）、24（en）、25（zh）；其余 45 张只由脚本判据覆盖，未逐张人工检查（包括目录 01 与 MA-13 场景 20）。
- 21（zh）：**左侧是已保存订单 PO-DEMO34 的只读明细**——两行 10 与 4，未开票数量 10、4，价税合计 226.00；右侧 ✦ 面板解读“共 2 行……尚未开票。第 1 行未开票 10；第 2 行未开票 4。”，订单与解读同屏，v0.33.0 的“空白新订单表单”缺陷已修复。
- 22（zh）：已过账凭证 AP-STOCK34 的凭证详情，分录 2100 贷 56.50、1310 借 50.00、1400 借 6.50；解读“共 3 行分录，借贷各 56.50”，与表一致。
- 23（zh）：库存 STOCK 明细对话框，流水入库 5 / 出库 −3，结存 2、金额 20.00，剩余成本层 1 行；解读“共 2 笔收发：入库 1 笔、数量 5、金额 50.00；出库 1 笔、数量 −3”，与流水一致。
- 24（en）：报价 QT-DEMO34，净额 250.00、税额 32.50、价税合计 282.50，有效期 2027-01-07；解读“282.50 CNY gross……valid until 2027-01-07, 30 days left. 2 lines”，与页面一致。
- 25（zh）：已过账发票列表 4 张（AR-STOCK34 101.70、AP-STOCK34 56.50、AP-DEMO2 113.00、AP-DEMO 113.00）；解读“4 张发票……应付 CNY 3 张，含税合计 282.50；应收 CNY 1 张，含税合计 101.70”，与列表一致。
- 所有被抽看的截图在 ✦ 面板里都有“演示 AI · 脚本输出，非模型”徽标。

## 5. 与 v0.33.0 的对照
目录 23 → 24 行（MA-14）；场景 21 由“空白表单”改为已保存订单明细；新增 22–25 四个解读场景（AI-14、AI-15、AI-17、AI-18）。**仍没有 Demo 场景**：MA-14 转移定价（D1028）、AI-19 订单列表 ✦（D1030），按规则披露，补场景列为 S48 的 Demo 更新项。

## 6. 偏差、前两次失败窗口与观察
- **第一次窗口（`c7e0dfd`）失败**：全量干跑在场景 21 因“订单行表落在 900 px 视口之外（y≈995）”被 #763 的守卫拒绝，exit 1；按规则停手上报，没有放宽断言，修复由 [#768](https://github.com/lingshf/ai-native-erp/pull/768) 完成（先滚动到订单行再断言，只判业务行与 10、4 两个未开票单元格在滚动容器内，并重写 22–25 的锚点）。原件（含 `dry-slot.txt`）只留哈希。
- **第二次窗口（`cdd25f4`）失败**：全量干跑在场景 21 抛 `ReferenceError: Cannot access 'answerText' before initialization`（TDZ）：#768 新增的顶层 `const answerText`、`WITHHELD`、`rowCount` 写在场景循环之后，而场景在文件顶部就开始执行。#768 的这些断言此前没有任何浏览器覆盖（替身不启动浏览器）。按规则停手，没有正式运行；修复由 [#772](https://github.com/lingshf/ai-native-erp/pull/772) 完成（三者移到场景之前，并在 `screen.selftest.mjs` 加声明顺序守卫，旧脚本恰报这三处；Biome 的 `noInvalidUseBeforeDeclaration` 实测抓不到，未采用）。失败干跑日志见 `logs/failed-window2-cdd25f4-browser-dry.log`，其快照循环回执见 `logs/failed-window2-cdd25f4-snapshot-loop.exit.txt`（exit=0 rows=16）。
- **教训**：新增断言必须在浏览器里至少跑过一次才可信；Node 自测和替身只覆盖纯函数与编排。本次第三次窗口里全量干跑一次通过，说明 #768 对 22–25 的选择器推断与 21 的滚动判定在真实浏览器里成立；这不构成对 01–20 之外的场景的额外保证。
- **订单金额口径**：解读写“含税合计 226.00 CNY”（200.00 加 13% 增值税），与 README 的“不含税合计 200.00”口径不同，不矛盾；以页面为准。
- **窗口内快照覆盖（D507，每分钟）**：自建循环 `snapshot-loop.ps1` 覆盖 23:31:41–23:41:45，退出回执完整（见 §3）；slot-run 自带快照另有 6 次。逐行核对原件的 node 进程归属未做，只留哈希；`excluded.tsv` 里的条目是 cmd.exe 与 msedge.exe 等与本仓库无关的进程。D1019 的两个正式记录步骤（账套清单与哈希、快照 `.exit` 回执）本次都已落实，没有 v0.33.0 的缺件。
- **§24 命令留存偏差**：窗口前没有在敲入前单独存档命令行，`window-commands-and-exit-codes.txt` 是事后整理（不是逐字原件），快照循环用 `Start-Process` 启动故无外层退出码；同时“同日志留存”也有差异：窗口内的构建、干跑日志是脱敏拷贝加哈希，原件不入库。获批原文是 TL 的窗口批准消息（SHA bdf9578、端口 4494、顺序构建→snapshot-loop→全量干跑→正式 slot-run），已引于该文件开头；**TL 对这些偏差的处置待 TL 在 #775 中确认，本文不替 TL 作结论**。`-SkipCapture` 外层退出码见 `logs/prewindow-real-skipcapture.exit`（原件 `real-skipcapture.exit` 为运行时写出）。**D1034**（TL 裁定）：接受 D508 偏差，条件是 `.exit` 为运行时生成并附原件 mtime（-08:00）与哈希；原件（CRLF）与入库 LF 版的 mtime、两种哈希逐项对应见 `logs/exit-files-provenance.txt`。
- `-SkipCapture` 预演不验证 DOM；DOM 只靠窗口内的干跑与正式 capture 的判据。
- **未入库产物的脱敏清单（D492）**：快照 TSV、`excluded.tsv`、`processes.tsv`、预检、build 日志、干跑 50 张截图，以及前两次失败窗口的原件，含其他进程命令行或本机路径，不入库，仅留哈希（列：运行 / 名称 / SHA-256 / 字节 / 行数），完整清单见 [`logs/discarded-receipts.txt`](logs/discarded-receipts.txt)。入库的 `logs/*.log` 是原件的脱敏拷贝；因 `.gitignore` 忽略 `*.log`，用 `git add -f` 入库。

入库文件（`shots/`、`logs/`）的 SHA-256 与字节见 `evidence-sha256.txt`（不含该文件自身）。
