# v0.30.0 Demo 实跑记录

状态：**单次正式 capture 通过，26 张**（D964 窗口）。同一窗口内先 build，再用同一 slot-run 入口干跑一次（exit 0，不作证据），再正式运行一次（exit 0，不重试、运行中不改脚本）。此前 D442 窗口的一次正式运行被中止，作为失败记录保留（§6）。未发现产品缺陷。

## 1. SHA 角色
- Demo app SHA 与 tooling SHA 相同：`72eba6d5187ebdb5f423ff5f39049e36a95732d3`（[#691](https://github.com/lingshf/ai-native-erp/pull/691) 的 squash 提交，v0.30.0 的 tag 目标，TL 决定；产品代码与 `bffa684` 相同，之后只有文档）。
- app 树（`demo30-app`）与 tool 树（`demo30-tool`）是同一 SHA 的两个独立工作树；tool 树提供脚本，slot-run 以 app 树为 cwd（避开 SLOT-04）。runner 结束时 `status=[]`。
- 脚本 Git blob SHA（`git hash-object`）：`capture-v0.30.0.mjs` `6cd6ae11221c0cee46e9ba07d475c6a6e5eb7d11`，`run-v0.30.0.ps1` `7c3b022160b4055939cbb1e03e6459b4161a12ac`，`shoot-guard.mjs` `6d88efdb07bcfe33027e29cdd6719229d689fcd1`，`steps-v0.30.0.ps1` `9b944fe469f2a2fa908cbdde7278a5bc6021082b`；与评审通过的版本一致。

## 2. 授权与端口
协调者按 D442 开窗（后因外部进程中止，见 §6），随后以 D964 重开窗口，目标仍为 `72eba6d`，端口 4474（非 4173；4173 只是门禁核对端口），并要求所有开发会话在窗口内不跑本地进程。账套是临时 `%TEMP%\erp-demo-<guid>`，不碰 4173、真实旧账与 `.bak`。

## 3. 命令与结果（时序，-08:00）
**开窗前（TEMPLATE 第 26 条，D950 后强制；均在窗口前完成并留存原始证据）：**
1. `fetch-deps`：app 树运行 `47738093390`、tool 树运行 `47738107128`（`demo-deps-windows.yml`，目标 `72eba6d`），按顺序各自 exit 0；之后两树 `git status --porcelain` 为空；不在本机 `npm ci`；`package-lock.json` git blob `0989623cdd7e34e90c7b155a34b9e1b968a4fbc4`。
2. 双端口快照（18:54:57）：4474 与 4173 均 `pid=none`，exit 0。
3. 工件 dist 上 `run-v0.30.0.ps1 -SkipCapture -Shots … -Port 4474`（18:55:00 起）：exit 0，日志含 `demo-account removed (try 1)` 与 `port 4474 released`。

**D964 窗口（19:02–19:09）：**
1. 窗口开始前再做一次 `gate-snapshot.ps1 -Once`（4474 与 4173）：node=0，均无监听，exit 0。
2. app 树 `npm run build`（19:02:07，exit 0；工件 dist 比 HEAD 提交旧，须重建）。
3. **干跑**（19:02:10–19:05:28，**不是证据**）：slot-run、独立 OutDir：exit 0，`counted-after=0`，26 张。
4. **正式运行**（19:05:33–19:09:10，约 3.6 分钟；slot-run 日志 UTC 03:05:36Z–03:09:09Z）：app 树内
   `pwsh -NoProfile -File <tool-tree>\scripts\slot\slot-run.ps1 -OutDir <temp>\slot-demo30 -StepsFile <tool-tree>\docs\demo\v0.30.0\scripts\steps-v0.30.0.ps1 -BaseRoot <tool-tree> -Ports 4474`，环境变量 `ERP_DEMO_PORT=4474`。
   - 摘要日志（`logs/slot-run-summary.log`，已去掉其他进程的明细行）：runner head = tooling head = base head = `72eba6d`；`call location ok`；静态预检 head / base 均 exit 0、新增键 0；预检连续 6 次 counted=0；`step demo-v0.30.0 exit=0 counted-after=0`；`runner done … status=[]`。
   - **slot-run exit=0**；自带快照 4 次，rows=18，errors=0，exit=0（`logs/gate-summary.txt`）；4474 仅在第 3、4 次由本 Demo 的 app 占用；4 次采样均未发现 4173 监听（采样之间没有记录）。
   - `logs/run-formal.log`：`capture done shots=26`、`capture exit 0`、`demo-account removed (try 1)`、`port 4474 released`。
   - 结束后：4474、4173 无监听；`%TEMP%` 下无 `erp-demo-*` 残留；app 树 `git status` 为空。

## 4. 场景（26 张，全部可见演示 AI 标识：`badgeVisible=true` 共 26 项）
01 目录 **16 行**（zh 红 / en 绿，1440 px；v0.29.0 是 14 行）；02 弹性预算；03 资本预算；04 FA-4 间接法；05 付款候选；06 教学关闭；07 提问后焦点在回答上；08 FA-5 比率；09 MA-7 作业成本法；10 FA-6 银行存款余额调节表；11 MA-8 分步法对照；**12 FA-7 坏账准备**；**13 MA-9 特殊订单**。每个场景中文（红）与英文（绿）各一张；`shots/capture-log.json` 记录语言、主题、教学开关。

12、13 的格子判据由脚本在截图前后各核对一次，任一格缺失、被遮挡或不等于期望值即失败；本次全部通过：
- 12（FA-7）：应有余额 10,205.78，本期计提 3,405.78（应有余额 10,205.78 − 调整前余额 6,800.00），应收账款账面价值 271,371.87，准备占比 3.62%；AI 解读文字引用同一组数字。
- 13（MA-9）：增量利润 −3,000.00，决定“拒绝”，最低可接受单价 221.43；不接受 / 接受订单的利润 420,000.00 / 417,000.00，差额 −3,000.00；机会成本 72,000.00（挤占 600 件 × 单位边际贡献）。

人工抽看了 12（zh）与 13（en）两张：AI 面板在右侧，数值格都在可见区域内，演示 AI 徽标与“仅为文字说明，不会修改任何数据”提示可见。

## 5. 与 v0.29.0 的对照
目录由 14 行变 16 行，新增 FA-7（坏账准备）与 MA-9（特殊订单）两个教学样例；FA-6、MA-8 逐格核对延续。AI 能力在界面上可见：每个场景的 AI 面板标注“演示 AI · 脚本输出，非模型”，并给出样例数值的文字解读。

## 6. 偏差与观察
- **D442 窗口失败记录（保留，不作证据）**：D442 窗口（18:55–19:01，目标 `72eba6d`，端口 4474）内 build exit 0、干跑 exit 0（26 张）后，正式运行于 19:01:10 被 slot-run 中止（exit 2）：run-demo 阶段第 3 次采样出现外部计数进程 `counted=4`——另一会话（TBLINK-01）工作树里的 `npm run check` / `biome ci`；此前 6 次预检与前 2 次运行采样均为 0。该次没有重试、没有放宽断言；中止前只落了 6 张半成品截图，不入库。协调者随后中断了该会话的 shell，并要求所有开发会话在窗口内不跑本地进程，以 D964 重开窗口；本记录是 D964 的结果。日志见 `logs/failed-d442/`（摘要已去掉其他进程的明细行）。
- **未入库产物的脱敏清单（D492）**：`excluded.tsv`、`processes.tsv`、快照 TSV、预检与 build 日志含其他会话的命令行与本机路径，不入库、不上传，仅留哈希（列：运行 / 脱敏路径 / SHA-256 / 字节 / 行数）：

| 运行 | 路径 | SHA-256 | 字节 | 行数 |
| --- | --- | --- | --- | --- |
| 正式 | `<temp>\slot30\slot-formal\build.log` | `037a7254a55b5750feb8e0f462f3d31054591f77e1a653b9aaac98fbd2c97519` | 10644 | 143 |
| 正式 | `<temp>\slot30\slot-formal\excluded.tsv` | `fab3b03dc41a270fddcc330c4b61c1cf39c6cced3c0c1e12f7143cd70782d388` | 142219 | 191 |
| 正式 | `<temp>\slot30\slot-formal\gate-snapshot-20261207T030548803Z.stop` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` | 0 | 0 |
| 正式 | `<temp>\slot30\slot-formal\gate-snapshot-20261207T030548803Z.tsv` | `64baaf9522e0431a876a67ab930496e9fc8d581c83cbc90a7cf35c7d76f18e3f` | 3995 | 19 |
| 正式 | `<temp>\slot30\slot-formal\preflight-base.log` | `e7b8120ba13f02982d2db55037be8d6db760b0cc53e7c36562f50b13970777d5` | 393 | 5 |
| 正式 | `<temp>\slot30\slot-formal\preflight-head.log` | `f20bd211182f1c2ae5889533b949b9e60a3151f53b65e398ee09112ea4314c66` | 390 | 5 |
| 正式 | `<temp>\slot30\slot-formal\processes.tsv` | `0a37c547a9e414b38c8d825d75152afe71efc7466367dece4eba9fb9ae5a25fc` | 1037 | 20 |
| 干跑 | `<temp>\slot30\slot-dry\build.log` | `d12e1e31a4ed85decc85bbed6bf09709a569048f8eb14889ac1be85921097495` | 10644 | 143 |
| 干跑 | `<temp>\slot30\slot-dry\excluded.tsv` | `f622348795b601b2528f76ca780bcf6b4b930cf0be9e4444fe0a0f2bfd4f8a66` | 142219 | 191 |
| 干跑 | `<temp>\slot30\slot-dry\gate-snapshot-20261207T030213469Z.stop` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` | 0 | 0 |
| 干跑 | `<temp>\slot30\slot-dry\gate-snapshot-20261207T030213469Z.tsv` | `16ade2a0d5cfdc08cbc488914603cd59386d6683ce10e4fabae528d141d456cf` | 3977 | 19 |
| 干跑 | `<temp>\slot30\slot-dry\preflight-base.log` | `e7b8120ba13f02982d2db55037be8d6db760b0cc53e7c36562f50b13970777d5` | 393 | 5 |
| 干跑 | `<temp>\slot30\slot-dry\preflight-head.log` | `f20bd211182f1c2ae5889533b949b9e60a3151f53b65e398ee09112ea4314c66` | 390 | 5 |
| 干跑 | `<temp>\slot30\slot-dry\processes.tsv` | `68a72cdf5ad7476f995d315a4377a224bb98d0fc08a62a50356ceae7a635b0c2` | 1036 | 20 |
| D442中止 | `<temp>\slot30-d442\slot-formal\build.log` | `14c33f98862bb137716da7751a242063618492fe1b4c2f32d7ca9930967eed8a` | 10644 | 143 |
| D442中止 | `<temp>\slot30-d442\slot-formal\excluded.tsv` | `dc0f7770297567e4357e1638152e9ce2655b53e98bf9ffb9ad08447d2cea1c56` | 67189 | 91 |
| D442中止 | `<temp>\slot30-d442\slot-formal\gate-snapshot-20261207T025932204Z.stop` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` | 0 | 0 |
| D442中止 | `<temp>\slot30-d442\slot-formal\gate-snapshot-20261207T025932204Z.tsv` | `2215dde8d068edfb43b0b9707e92481f8c954a1539392a6c28bb870edbd0cbbe` | 488 | 7 |
| D442中止 | `<temp>\slot30-d442\slot-formal\preflight-base.log` | `e7b8120ba13f02982d2db55037be8d6db760b0cc53e7c36562f50b13970777d5` | 393 | 5 |
| D442中止 | `<temp>\slot30-d442\slot-formal\preflight-head.log` | `f20bd211182f1c2ae5889533b949b9e60a3151f53b65e398ee09112ea4314c66` | 390 | 5 |
| D442中止 | `<temp>\slot30-d442\slot-formal\processes.tsv` | `59a5d71a242ec842175dc64f0600502ebe94a4b4e113e1341efad1372f859786` | 1441 | 10 |
| 开窗前 | `<temp>\demo30-pre\gate-pre.tsv` | `984099d1880381d0c85b565e5c688748981ab208252d2d85666bc16850447dd4` | 6208 | 16 |
| 开窗前 | `<temp>\demo30-pre\rehearsal.log` | `61c6684818c6298fc649c63153b38d6ead7b349417d1f65d96d3139f2a2fe9a5` | 671 | 11 |
| 开窗前 | `<temp>\demo30-pre\fetch-app.log` | `571a5114d8d0e0c00c6bca307bde713cd7a851e120d0d06f5576cc977794b29f` | 1397 | 13 |
| 开窗前 | `<temp>\demo30-pre\fetch-tool.log` | `0870df3b4ce0999883983f7c92a63025b1c73ffcf5fb21dd45f64bad10bb943c` | 1403 | 13 |
| 开窗前 | `<temp>\demo30-d964\gate-d964-pre.tsv` | `0e05065efecae7eb910c6fad88245216115155e1769d72985d229a66e574f9e4` | 294 | 4 |

- 观察（非阻塞）：13（en）头部“Ask AI”按钮文字换行变窄；12（zh）顶部“载入教学样例 FA-7”按钮被滚动裁掉一部分。均不影响逐格核对的数值。
- 窗口内的干跑、开窗前预演与作者本地自查都不是证据。

## 7. 证据文件
`shots/*.png`（26 张）、`shots/capture-log.json`、`logs/*`（含 `logs/failed-d442/`）；SHA-256 与字节数见 `evidence-sha256.txt`（文本按 LF）。日志已脱敏：`<user-home>`、`<app-tree>`、`<tool-tree>`、`<temp>`。