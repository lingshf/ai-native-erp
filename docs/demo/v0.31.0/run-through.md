# v0.31.0 Demo 实跑记录

状态：**单次正式 capture 通过，30 张**（第二次 D442 窗口，目标 a41b313）。同一窗口内先 build，再用同一 slot-run 入口干跑一次（exit 0，不作证据），再正式运行一次（exit 0，不重试、运行中不改脚本）。第一次窗口在干跑阶段暴露一个产品缺陷并中止（§6），已由 [#720](https://github.com/lingshf/ai-native-erp/pull/720) 修复，那次落盘的 28 张截图全部作废。

## 1. SHA 角色
- Demo app SHA 与 tooling SHA 相同：`a41b313c20471277fdc61266ec41bb8cad4deb24`（[#720](https://github.com/lingshf/ai-native-erp/pull/720) 的 squash 提交，**v0.31.0 的 tag 目标，TL 决定；偏离 D21**——D21 本应打在 Demo 计划 PR #717 的 squash `1d2c292`，但窗口内发现缺陷，须含修复）。
- app 树（`demo31-app`）与 tool 树（`demo31-tool`）是同一 SHA 的两个独立工作树；tool 树提供脚本，slot-run 以 app 树为 cwd。runner 结束时 `status=[]`。
- 脚本 Git blob SHA（`git rev-parse HEAD:<path>`，a41b313）：`capture-v0.31.0.mjs` `7782a406f580e3d87d1ee13ede0eb5d240755d9f`，`run-v0.31.0.ps1` `5df914167a9424d3ed56551e1512707800072175`，`shoot-guard.mjs` `6d88efdb07bcfe33027e29cdd6719229d689fcd1`，`steps-v0.31.0.ps1` `cb0a00f51f25b61169b775ff496b895ce334f883`；与评审通过的 #717 版本一致。

## 2. 授权与端口
TL 批准在端口 4474 开窗（非 4173；4173 只是门禁核对端口）。开窗前评审、AI-14、FAMA-22 三方均回复 quiet；窗口内没有外部 node 进程。账套是临时 `%TEMP%\erp-demo-<guid>`，不碰 4173、真实旧账与 `.bak`。

## 3. 命令与结果（时序，-08:00）
**开窗前（TEMPLATE 第 26 条；均在窗口前完成并留存原始证据）：**
1. `fetch-deps`：app 树运行 `47851404153`、tool 树运行 `47851432091`（`demo-deps-windows.yml`，目标 a41b313），各自 exit 0；先删除自己工作树里旧的 `node_modules` 与 `packages/web/dist`；之后两树 `git status --porcelain` 为空；不在本机 `npm ci`；`package-lock.json` git blob `0989623cdd7e34e90c7b155a34b9e1b968a4fbc4`。
2. 双端口快照：4474 与 4173 均 `pid=none`，exit 0。
3. 工件 dist 上 `run-v0.31.0.ps1 -SkipCapture -Port 4474`：exit 0，日志含 `demo-account removed (try 1)` 与 `port 4474 released`。**该步骤不验证 DOM**。

**窗口（07:19:47–07:27:37）：**
1. 窗口开始前再做一次 `gate-snapshot.ps1 -Once`（07:19:09）：node=0，4474 与 4173 均无监听。
2. app 树 `npm run build`（exit 0；工件 dist 比 HEAD 提交旧，须重建）。
3. **干跑**（slot-run，独立 OutDir）：exit 0，30 张，**不是证据**。
4. **正式运行**（07:23:48–07:27:37；slot-run 日志 UTC 15:23:48Z–15:27:37Z）：app 树内 `pwsh -NoProfile -File <tool-tree>\scripts\slot\slot-run.ps1 -OutDir <temp>\… -StepsFile <tool-tree>\docs\demo\v0.31.0\scripts\steps-v0.31.0.ps1 -BaseRoot <tool-tree> -Ports 4474`，环境变量 `ERP_DEMO_PORT=4474`。
   - 摘要日志（`logs/slot-run-summary.log`，已去掉其他进程的明细行；SR-X6 命令行与 PSModulePath 已脱敏为占位）：runner head = tooling head = base head = `a41b313`；`call location ok`；静态预检 head / base 均 exit 0；预检连续 6 次 counted=0；`step demo-v0.31.0 exit=0 counted-after=0`；`runner done … status=[]`。
   - **slot-run exit=0**；窗口内快照循环 8 次，rows=36，errors=0，exit=0；slot-run 自带快照 4 次，rows=18，errors=0（`logs/gate-summary.txt`）。
   - `logs/run-formal.log`：`capture done shots=30`、`capture exit 0`、`demo-account removed (try 1)`、`port 4474 released`。
   - 结束后：4474 无监听，无 node 进程；已通知评审、AI-14、FAMA-22 可恢复本地运行。

## 4. 场景（30 张 = 15 个场景 × 中文红 / 英文绿，1440 px；`badgeVisible=true` 共 30 项）
01 目录 **18 行**（v0.30.0 是 16 行）；02 弹性预算；03 资本预算；04 FA-4 间接法；05 付款候选；06 教学关闭；07 提问后焦点在回答上；08 FA-5 比率；09 MA-7 作业成本法；10 FA-6 银行存款余额调节表；11 MA-8 分步法对照；12 FA-7 坏账准备；13 MA-9 特殊订单；**14 FA-8 存货计价**；**15 MA-10 自制或外购**。`shots/capture-log.json` 记录语言、主题、教学开关。

14、15 的格子判据由脚本在截图前后各核对一次，任一格缺失、被遮挡或不等于期望值即失败；本次全部通过：
- 14（FA-8）：先进先出 / 月末加权平均 / 移动加权平均的期末存货 12,650.00 / 12,204.08 / 12,499.31，毛利 13,150.00 / 12,704.08 / 12,999.31；可供销售成本 52,000.00（980 件）。
- 15（MA-10）：自制相关成本 878,500.00，外购 858,000.00，差额 −20,500.00，决定“外购”，最高可接受采购单价 79.86；完全成本 1,004,500.00，单位完全成本 91.32。

人工抽看了 14（en）与 15（en）两张：AI 面板在右侧，数值格都在可见区域内，“演示 AI · 脚本输出，非模型”徽标与“仅为文字说明，不会修改任何数据”提示可见，格子数值与上面一致。其余 28 张只由脚本判据覆盖，未逐张人工检查。

## 5. 与 v0.30.0 的对照
目录由 16 行变 18 行，新增 FA-8（存货计价）与 MA-10（自制或外购）两个教学样例；其余场景延续。AI 能力在界面上可见。

## 6. 偏差与观察
- **第一次窗口失败记录（保留，不作证据）**：06:46–06:52，目标 `1d2c292`，端口 4474。build exit 0；干跑 exit 1，场景 14（FA-8，英文/绿）等待 `.ai-interpret-answer` 30 s 超时，AI 面板显示 “AI returned an unusable response.”。原因：FA-8 英文演示回答超过解读长度上限；这是产品缺陷，按 TL 裁定修复而不是记为已知缺口：[#720](https://github.com/lingshf/ai-native-erp/pull/720) → `a41b313`，CHANGELOG 加了 Fixed 条目。未改脚本、未跑正式运行，关窗。那次干跑只落盘 28 张（英文 FA-8 中止，未走完 30 张），全部作废，不复用；日志与失败截图见 `logs/failed-dry/`（摘要已去掉其他进程的明细行，SR-X6 命令行与 PSModulePath 已脱敏为占位）。
- **tag 目标偏离 D21**：见 §1，tag 打在 `a41b313`（#720 squash），不是 #717 的 squash `1d2c292`，也不是 RC 的 `d43c97e`。
- **跳过独立替身（stub）演练**：TEMPLATE 第 9–12 条的开窗前替身门槛，经 TL 接受不单独做。依据：runner 相对 v0.30.0 只改了 2 行，seed / prepare / slot 工具自 `72eba6d` 起未变；新场景由窗口内干跑验证。这是偏差，不是等价证明。
- `-SkipCapture` 预演不验证 DOM，只验证编排与端口释放；DOM 只靠窗口内的干跑与正式 capture 的判据。
- 环境观察：两次窗口前都没有外部 node 进程。`excluded.tsv` 中 SR-X5 / SR-X6 的两条是 cmd.exe（本机 Ollama 与 az login 相关命令行），不计入。
- **未入库产物的脱敏清单（D492）**：`excluded.tsv`、`processes.tsv`、快照 TSV、预检、build 与控制台日志含其他会话的命令行与本机路径，不入库、不上传，仅留哈希（列：运行 / 脱敏路径 / SHA-256 / 字节 / 行数）：

| 运行 | 路径 | SHA-256 | 字节 | 行数 |
| --- | --- | --- | --- | --- |
| 正式 | `<temp>\demo31b-evidence\slot-formal\build.log` | `e4413a06e18586bd1f269cd1006b79e9a311b2176e5fe4acda13d5a70ebea004` | 10968 | 147 |
| 正式 | `<temp>\demo31b-evidence\slot-formal\excluded.tsv` | `0a01fb6e355140a48a8f8f6de01d02e5d251203537fc745a7748ce1f5d660b64` | 157389 | 211 |
| 正式 | `<temp>\demo31b-evidence\slot-formal\processes.tsv` | `4f0885c6e327694405b1e5edef65b9f85187221fd7c0c875bbe18a4c7e6ebbc9` | 1145 | 22 |
| 正式 | `<temp>\demo31b-evidence\slot-formal\preflight-base.log` | `96ced06fac74f708225662c46ad0be8535b8eb3eb9c796c2dff83796043443b8` | 393 | 5 |
| 正式 | `<temp>\demo31b-evidence\slot-formal\preflight-head.log` | `bfa0139e3363f2b0cb4bcc98976bd283163f119358f11bc738e1b4df76006703` | 390 | 5 |
| 正式 | `<temp>\demo31b-evidence\slot-formal\gate-snapshot-20261207T152350116Z.stderr.log` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` | 0 | 0 |
| 正式 | `<temp>\demo31b-evidence\slot-formal\gate-snapshot-20261207T152350116Z.stdout.log` | `66c71df761686df19d9b496945350191730675760067c32f0a92f7a258992746` | 71 | 1 |
| 正式 | `<temp>\demo31b-evidence\slot-formal\gate-snapshot-20261207T152350116Z.stop` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` | 0 | 0 |
| 正式 | `<temp>\demo31b-evidence\slot-formal\gate-snapshot-20261207T152350116Z.tsv` | `5d7d596b24cd7ce1e084390f76609123c6caff1f21c540d0c5f90f8e535999ed` | 4025 | 19 |
| 干跑 | `<temp>\demo31b-evidence\slot-dry\build.log` | `9c961f924a5774a96d30766f731441a98d5ac088a2ba85112da3c3b9dd788526` | 10968 | 147 |
| 干跑 | `<temp>\demo31b-evidence\slot-dry\excluded.tsv` | `b2120d3c7788c3be2f6633d073b439636ba9cdc4679bb618daba03052f7c2323` | 164898 | 221 |
| 干跑 | `<temp>\demo31b-evidence\slot-dry\processes.tsv` | `f9091641618a76e5820f815e471c16c3a649f9b5046fbdb75ca8d1f9444944b0` | 1198 | 23 |
| 干跑 | `<temp>\demo31b-evidence\slot-dry\preflight-base.log` | `96ced06fac74f708225662c46ad0be8535b8eb3eb9c796c2dff83796043443b8` | 393 | 5 |
| 干跑 | `<temp>\demo31b-evidence\slot-dry\preflight-head.log` | `bfa0139e3363f2b0cb4bcc98976bd283163f119358f11bc738e1b4df76006703` | 390 | 5 |
| 干跑 | `<temp>\demo31b-evidence\slot-dry\gate-snapshot-20261207T151954551Z.stderr.log` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` | 0 | 0 |
| 干跑 | `<temp>\demo31b-evidence\slot-dry\gate-snapshot-20261207T151954551Z.stdout.log` | `66c71df761686df19d9b496945350191730675760067c32f0a92f7a258992746` | 71 | 1 |
| 干跑 | `<temp>\demo31b-evidence\slot-dry\gate-snapshot-20261207T151954551Z.stop` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` | 0 | 0 |
| 干跑 | `<temp>\demo31b-evidence\slot-dry\gate-snapshot-20261207T151954551Z.tsv` | `49856910bad586993f85a7ff2b82ee178f2a88625973937e844bf11acfe6c99d` | 4007 | 19 |
| 开窗前/窗口 | `<temp>\demo31b-evidence\fetch-deps-app.log` | `6d43a404b0cbbba7d025ef9dc742c09cfa7af10a735d262c5b88e7f9b1f6db18` | 1397 | 13 |
| 开窗前/窗口 | `<temp>\demo31b-evidence\fetch-deps-tool.log` | `20a1f6515ece4c0c1f6b288bbc5ee791ff3457235f8366d60a60e894337dcaeb` | 1403 | 13 |
| 开窗前/窗口 | `<temp>\demo31b-evidence\gate-snapshots-pre.tsv` | `786e6baf82f330a0d5d33bc7fee8bf7ddc6827e9699949e2f882a2598b971cc6` | 294 | 4 |
| 开窗前/窗口 | `<temp>\demo31b-evidence\gate-pre.log` | `187be4caa9ad3472111f30b02e5a338c587749a7658e3ea5e3563a16c33291e9` | 70 | 1 |
| 开窗前/窗口 | `<temp>\demo31b-evidence\skipcapture.log` | `ee06f7636c08e50ae4c29d0ee371a6e289a3b2106619546215a318f1675081fd` | 671 | 11 |
| 开窗前/窗口 | `<temp>\demo31b-evidence\gate-snapshots.tsv` | `d8aa5cac6d507a608c27d98da713b3ea3151fe50a468838e68038a96f9233176` | 7932 | 37 |
| 开窗前/窗口 | `<temp>\demo31b-evidence\gate-window.log` | `0cf533b05b736f6c0b2a0fd4a752065a363eeb923bf9a415e6f0697c93fac847` | 71 | 1 |
| 开窗前/窗口 | `<temp>\demo31b-evidence\window-times.log` | `72eeee1508740146f95f385b5687408eafc8aadf9f02c2c0f43f68a726a8e0ec` | 98 | 2 |
| 开窗前/窗口 | `<temp>\demo31b-evidence\slot-formal-console.log` | `a8b0e5854c0ece375884dab4c59f01d448b0b19532dae1cf98803f137684ed12` | 12061 | 55 |
| 开窗前/窗口 | `<temp>\demo31b-evidence\slot-dry-console.log` | `2992631aff5bae69df1a17b121419b0037844fe705813de145037aafae72167e` | 12106 | 55 |
| 开窗前/窗口 | `<temp>\demo31b-evidence\build.log` | `883791aef8ab9a37570b6fcb22fd74cd55f345bc9d711ce9511c35821b1a38ef` | 10968 | 147 |
| 首次干跑失败 | `<temp>\demo31-evidence\slot-dry\excluded.tsv` | `8118102b258adce1c25a8bfe919ab94cc5639e879554c3f896fa175de45525dd` | 179916 | 241 |
| 首次干跑失败 | `<temp>\demo31-evidence\slot-dry\processes.tsv` | `03afed1ced4bc9299f851b84411eafa7b2b118ba0d160bdd03c348282b822e53` | 1306 | 25 |
| 首次干跑失败 | `<temp>\demo31-evidence\slot-dry\build.log` | `aa4413bac98b8e25b438bbec698474081bee7db309c4de498b0555b24d157098` | 10968 | 147 |
| 首次干跑失败 | `<temp>\demo31-evidence\slot-dry\gate-snapshot-20261207T144615471Z.tsv` | `3722cdabf211560605bf54d1e8ea599c9ef4c9275d4fa95b8f16a254fb305910` | 5758 | 25 |
| 首次窗口前后 | `<temp>\demo31-evidence\fetch-deps-app.log` | `143c795ad0f800a5dd06ce5abfe166a00b92fa0b21a37d364e443a2f72ff93da` | 1397 | 13 |
| 首次窗口前后 | `<temp>\demo31-evidence\fetch-deps-tool.log` | `e3de32b340ac4ebffa892a37834cc6ac7d3f1ef4b86e395335ff5322a980ba35` | 1403 | 13 |
| 首次窗口前后 | `<temp>\demo31-evidence\gate-snapshots-pre.tsv` | `c9ae81c8be3dc53d1d889807938230ff223afb47bc532ac66e8ada0342a73998` | 1790 | 5 |
| 首次窗口前后 | `<temp>\demo31-evidence\gate-snapshots-pre2.tsv` | `2b7ae02d7ed8a667d3a9cfac4b8bcc3ee16922c5462a59eb5177b9414e129a4e` | 294 | 4 |
| 首次窗口前后 | `<temp>\demo31-evidence\skipcapture.log` | `f2d6eda684e2dea6bc7ce20d748adf5eb712cf6addf93a9e12cfd7a2c6da14f4` | 671 | 11 |
| 首次窗口前后 | `<temp>\demo31-evidence\gate-snapshots.tsv` | `9070b8217533b45f8716b92a341a973bf6edd948d8b84457167c53376f40ca71` | 6146 | 31 |
| 首次窗口前后 | `<temp>\demo31-evidence\gate-window.log` | `0fdcd200b5dd3c63817a034daacd112b8fa9d8705332b4a6fd512862ef555004` | 71 | 1 |

## 7. 证据文件
- `shots/`：30 张 PNG 与 `capture-log.json`。
- `logs/run-formal.log`、`logs/slot-run-summary.log`、`logs/gate-summary.txt`；`logs/failed-dry/`：第一次窗口的失败记录。
- `evidence-sha256.txt`：本目录 `logs/` 与 `shots/` 全部文件的 SHA-256 / 字节 / 路径。