# v0.29.0 Demo 实跑记录

状态：**单次正式 capture 通过，22 张**。D442 窗口内，同一 slot-run 入口先干跑一次（exit 0，不作证据），再正式运行一次（exit 0，不重试、运行中不改脚本）。未发现产品缺陷；偏差见 §6。

## 1. SHA 角色
- Demo app SHA 与 tooling SHA 相同：`735c214617d10d493462a6ab8e34a3a7464b21e1`（#678 的 squash 提交，v0.29.0 的 tag 目标，TL 决定；含 #679 PANEL-01 与 hotfix #681）。
- app 树（`demo29-app`）与 tool 树（`demo29-tool`）是同一 SHA 的两个独立工作树；tool 树提供脚本，slot-run 以 app 树为 cwd（避开 SLOT-04）。runner 结束时 `status=[]`（app 树无改动）。
- 脚本 Git blob SHA（`git hash-object`）：`capture-v0.29.0.mjs` `56d1944a46663e138f7be20b27625e16160c605d`，`run-v0.29.0.ps1` `d00f83703037a99f296ca92645129831985d4d1f`，`shoot-guard.mjs` `6d88efdb07bcfe33027e29cdd6719229d689fcd1`，`steps-v0.29.0.ps1` `5005c043d77b763e985fde33cf1daaf26d0f2c20`；与评审通过的版本一致。

## 2. 授权与端口
协调者按 D442 开窗并批准端口 4471（非 4173）；FLAKE-13 已暂停，本机其他会话不跑负载。账套是临时 `%TEMP%\erp-demo-<guid>`，不碰 4173、真实旧账与 `.bak`。tag 与 Release 未动。

## 3. 命令与结果（时序，-08:00）
- 约 19:34 协调者开窗（口头消息，没有时间戳回执）并批准端口 4471；本次**没有独立的开窗前双端口门禁快照**（`gate-snapshot.ps1 -Once`），缺失已登记，见 §6。
1. **依赖（偏差，见 §6）**：19:35:18–19:35:57 app 树、19:36:06–19:36:36 tool 树各自 `npm ci`（时点取自 `node_modules` 的创建与修改时间，不是命令回执）；19:35:57 之后 app 树 `npm run build`（`assert-web-dist` 要求 dist 比 HEAD 提交新，通过；dist 时间 19:40:21 由 slot-run 的 build 门禁重建）。本次没有使用 `fetch-deps.ps1`。
2. **直接预演**（19:36:47 起，窗口内）：tool 树 `run-v0.29.0.ps1 -SkipCapture -Port 4471`（cwd 在 app 树）：起应用、seed、清理均 exit 0。**D509 偏差**：该预演应在开窗前做，本次是开窗后才做（见 §6）；其控制台输出没有留存（D492：无日志文件、无哈希，只有本节记录的 exit 0 与 `port 4471 released` 的观察）。
3. **窗口内干跑**（19:37:01–19:40:01，**不是证据**）：同一 slot-run 入口、独立 OutDir：exit 0，22 张；自带快照 3 次，errors=0。
4. **窗口内正式运行**（19:40:08–19:43:01，约 3 分钟；slot-run 日志 UTC 03:40:07.972Z–03:43:00.742Z）：app 树内
   `pwsh -NoProfile -File <tool-tree>\scripts\slot\slot-run.ps1 -OutDir <temp>\slot-demo29 -StepsFile <tool-tree>\docs\demo\v0.29.0\scripts\steps-v0.29.0.ps1 -BaseRoot <tool-tree> -Ports 4471`，环境变量 `ERP_DEMO_PORT=4471`。
   - 摘要日志（`logs/slot-run-summary.log`）：runner head = tooling head = base head = `735c214`；`call location ok`；静态预检 head / base 均 exit 0、新增键 0；预检连续 6 次 counted=0；`step demo-v0.29.0 exit=0 counted-after=0`；`runner done … status=[]`。
   - **slot-run exit=0**；自带快照 3 次，rows=12，errors=0，exit=0（`logs/gate-summary.txt`）；4471 仅在第 3 次由本 Demo 的 app 占用；正式运行的三次采样均未发现 4173 监听（采样之间没有记录）。
   - `logs/run-formal.log`：`capture done shots=22`、`capture exit 0`、`demo-account removed (try 1)`、`port 4471 released`。
## 4. 场景（22 张，全部可见演示 AI 标识：`badgeVisible=true`）
01 目录 **14 行**（zh 红 / en 绿，1440 px）；02 弹性预算；03 资本预算；04 FA-4 间接法（经“打开”链接，等 href 含 `company=` 再点）；05 付款候选；06 教学关闭；07 提问后焦点在回答上；08 FA-5 比率；09 MA-7 作业成本法；**10 FA-6 银行存款余额调节表**；**11 MA-8 分步法对照**。每个场景中文（红）与英文（绿）各一张；`shots/capture-log.json` 记录语言、主题、教学开关。

10、11 的格子判据由脚本在截图前后各核对一次（绑定到企业侧 / 银行侧，或行 × 列），任一格缺失、被遮挡或不等于期望值即失败；本次全部通过：
- 10（FA-6）：企业侧与银行侧“调节后余额”均为 62,000.00，完整在视口内，AI 面板让位（D947，≥1,180 px），不遮挡。
- 11（MA-8）：完工产品成本 44,100.00 / 43,680.00，月末在产品 10,380.00 / 10,800.00（加权平均 / 先进先出）四格完整在视口内，不被面板遮挡。

人工抽看了 10（zh）与 11（en）两张：面板在右侧，主内容在 ≈1,020 px 处收束，四个核对格都在可见区域内。

## 5. 与 v0.28.0 的对照
v0.28.0 的 08（FA-5）里 AI 面板遮住比率表数值列，交设计排期；v0.29.0 的 PANEL-01（#679，D947）让位后，本次逐格核对的 10、11 不再被遮挡。08 与 09 不是 10 / 11 的逐格几何判据：08 有 `ratiosStable` 与 `must_ratios`，截图前后复查比率表里 34.94 / 20.14% 的可见性；09 只在**打开面板前**检查 128.00 与 360.00，不在截图前后复查。

## 6. 偏差与观察
- **每分钟快照**用的是 slot-run 自带的 3 次快照（exit 0、errors=0）；没有另起一个独立的 `gate-snapshot.ps1` 进程。
- **D950 总处置**：协调者一次性接受三项偏差——D681（本机 `npm ci`）、D507（开窗前双端口快照缺失）、D509（`-SkipCapture` 在开窗后）；不重做。接受依据：窗口内 6 次连续零计数预检、counted-after=0、22 张截图已独立核验。下一个 Sprint 起这三项按 `docs/demo/TEMPLATE.md` 要求 26 强制在开窗前完成。
- **D681 例外（TL 追认，D950）**：两个工作树用本机 `npm ci`，没有按 `docs/demo/TEMPLATE.md` §17 / D681 用 `fetch-deps.ps1` 取 CI 构建的依赖包。协调者事后追认为 D681 的一次性例外（D950，决定于本次 Demo 之后；安装当时没有事先授权）。条件的核对：Node `v26.13.0`、npm `11.20.0`；`package-lock.json` SHA-256 `043a1759fd0b3ac2458b327dea30d0c4c67f860d909a41e7a22f07800824d7f8`（git blob `0989623cdd7e34e90c7b155a34b9e1b968a4fbc4`，两树相同）；两树 HEAD 均为 `735c214617d10d493462a6ab8e34a3a7464b21e1`，`git status --porcelain` 为空（`npm ci` 只写被忽略的 `node_modules`，没有改动目标树）。安装时点只有 `node_modules` 的文件时间（§3），没有命令回执。
- **D509 偏差**：`-SkipCapture` 预演在窗口开启（约 19:34）之后才运行（19:36:47），不是开窗前；它的原始输出没有留存，按 D492 标为未留存，不补造。
- **开窗前门禁缺失**：窗口约 19:34 开启，没有开窗前的 `gate-snapshot.ps1 -Once` 双端口回执；最早的快照来自 19:37:01 起的干跑，19:36:47 的 `-SkipCapture` 预演也没有独立快照与日志。该材料**缺失**：当时没有运行 `gate-snapshot.ps1 -Once`，因此没有可哈希的原始文件，也不补造；TL 同意如实登记（D950）。干跑的时间区间与其原始 TSV / 日志的哈希见下表。干跑与预演都在窗口内，不在窗口前（此前 gate-summary 的“窗口前”措辞已更正）。
- **D492：未入库产物的脱敏清单**（均在本机 `%TEMP%`，不是持久存储；`excluded.tsv`、`processes.tsv`、快照 TSV 含其他会话的命令行与本机路径，因此不入库，也不上传）。列：运行 / 脱敏路径 / SHA-256 / 字节 / 行数（`excluded.tsv` 含表头；正式一次的 160 个数据行为 SR-X2=112、SR-X3=16、SR-X5=16、SR-X6=16）。19:36:47 的 SkipCapture 预演的输出未留存。

| 运行 | 路径 | SHA-256 | 字节 | 行数 |
| --- | --- | --- | --- | --- |
| 正式 | `<temp>\slot-demo29\build.log` | `84fae412068bdede750b52120b89442b95ebf7b1c516f8c46c0d319207335403` | 10320 | 139 |
| 正式 | `<temp>\slot-demo29\demo-v0.29.0-end-rev.txt` | `0dbb7ff853bb6db35e770eee9e09c89e9650352a3350334fdab332ae152bf3a7` | 43 | 2 |
| 正式 | `<temp>\slot-demo29\demo-v0.29.0-start-rev.txt` | `0dbb7ff853bb6db35e770eee9e09c89e9650352a3350334fdab332ae152bf3a7` | 43 | 2 |
| 正式 | `<temp>\slot-demo29\demo-v0.29.0.err.log` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` | 0 | 0 |
| 正式 | `<temp>\slot-demo29\demo-v0.29.0.out.log` | `ede6d12daa9c4423367b8a5afb28906fa17d8cd0f4528106050db162447e8a91` | 679 | 12 |
| 正式 | `<temp>\slot-demo29\excluded.tsv` | `e35b01f26556e614acd2c828721d1e602ad03e8f8e435783fa1dae4478c97e19` | 119716 | 161 |
| 正式 | `<temp>\slot-demo29\gate-snapshot-20261206T034009202Z.stderr.log` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` | 0 | 0 |
| 正式 | `<temp>\slot-demo29\gate-snapshot-20261206T034009202Z.stdout.log` | `8bca8e8fa1753b3fd96bf249c248c6d65e8964e42a40d90b9a069c64125125bf` | 71 | 1 |
| 正式 | `<temp>\slot-demo29\gate-snapshot-20261206T034009202Z.stop` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` | 0 | 0 |
| 正式 | `<temp>\slot-demo29\gate-snapshot-20261206T034009202Z.tsv` | `141098d1e64aedbc02358e4854209043a4c32f06e5540fd45d18c7d4e00f039b` | 2205 | 13 |
| 正式 | `<temp>\slot-demo29\preflight-base.log` | `c00b889516b0a3849885a599e424ea399edf1f9abdc493674a729c25dd80493e` | 393 | 5 |
| 正式 | `<temp>\slot-demo29\preflight-head.log` | `af8dd705e8298de486a30925e91f7a5ce531db6a40c4ef47556fda9ac9b69bb0` | 390 | 5 |
| 正式 | `<temp>\slot-demo29\processes.tsv` | `c3cf140e500c7c144b81bd94576d03ec7d7e93c69b11688bb15f93a684e369f4` | 875 | 17 |
| 正式 | `<temp>\slot-demo29\slot-summary.log` | `fbf3f9b902c1ecdfae5c1725daabe1d80524898cba85a8a2f8ee8d221e4333a9` | 11647 | 49 |
| 干跑 | `<temp>\slot-demo29-dry\build.log` | `e2f401566de67594b48a8d09d60d4c61e8e3ac2c2ca1d8ae7644c0e0c80fbff9` | 10320 | 139 |
| 干跑 | `<temp>\slot-demo29-dry\demo-v0.29.0-end-rev.txt` | `0dbb7ff853bb6db35e770eee9e09c89e9650352a3350334fdab332ae152bf3a7` | 43 | 2 |
| 干跑 | `<temp>\slot-demo29-dry\demo-v0.29.0-start-rev.txt` | `0dbb7ff853bb6db35e770eee9e09c89e9650352a3350334fdab332ae152bf3a7` | 43 | 2 |
| 干跑 | `<temp>\slot-demo29-dry\demo-v0.29.0.err.log` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` | 0 | 0 |
| 干跑 | `<temp>\slot-demo29-dry\demo-v0.29.0.out.log` | `3f3d5b052514cdef8c1c1c3793cf8ffbca6bc0d57bbfcf5c64075ec7d2a5a06f` | 679 | 12 |
| 干跑 | `<temp>\slot-demo29-dry\excluded.tsv` | `b84b580ee269be187f6c86f9cb8209c1932e00a97512384c798f86719a6c2579` | 127217 | 171 |
| 干跑 | `<temp>\slot-demo29-dry\gate-snapshot-20261206T033706572Z.stderr.log` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` | 0 | 0 |
| 干跑 | `<temp>\slot-demo29-dry\gate-snapshot-20261206T033706572Z.stdout.log` | `8bca8e8fa1753b3fd96bf249c248c6d65e8964e42a40d90b9a069c64125125bf` | 71 | 1 |
| 干跑 | `<temp>\slot-demo29-dry\gate-snapshot-20261206T033706572Z.stop` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` | 0 | 0 |
| 干跑 | `<temp>\slot-demo29-dry\gate-snapshot-20261206T033706572Z.tsv` | `d356311215de37a6aa7b972669ab0b9ffbdb50f4e131736fd8e35cb20100bbb9` | 2217 | 13 |
| 干跑 | `<temp>\slot-demo29-dry\preflight-base.log` | `c00b889516b0a3849885a599e424ea399edf1f9abdc493674a729c25dd80493e` | 393 | 5 |
| 干跑 | `<temp>\slot-demo29-dry\preflight-head.log` | `af8dd705e8298de486a30925e91f7a5ce531db6a40c4ef47556fda9ac9b69bb0` | 390 | 5 |
| 干跑 | `<temp>\slot-demo29-dry\processes.tsv` | `9b5ec39d73b28c9f0d8f3f9dd6db72b56ce933f068665148db33f6a9f687dfac` | 928 | 18 |
| 干跑 | `<temp>\slot-demo29-dry\slot-summary.log` | `01f4ec13d951e211eb2f5153fba62d43b96cdd9713092d9bbd30f4a62ad772c1` | 11728 | 50 |
- 观察（非阻塞）：11 的中、英两张图里，对照表右侧“差额 / Difference”列都在表格内部被横向裁切（表内滚动，不是面板遮挡）；核对的四格均不受影响。我只亲自看了 en 一张，zh 一张由评审确认。
- 没有失败的尝试：窗口内一次通过，没有被中止的运行。窗口内的干跑、预演与作者本地自查都不是证据。

## 7. 证据文件
`shots/*.png`（22 张）、`shots/capture-log.json`、`logs/*`；SHA-256 与字节数见 `evidence-sha256.txt`（文本按 LF）。日志已脱敏：`<user-home>`、`<app-tree>`、`<tool-tree>`、`<temp>`。
