# v0.25.0 Demo 运行记录

运行日期 2026-12-04（本机时间 06:37–06:39，UTC-8）。依据 [`docs/demo/TEMPLATE.md`](../TEMPLATE.md)，计划见 [README](README.md)。

## SHA 角色

| 角色 | SHA | 说明 |
|---|---|---|
| app 工作树（被演示的产品） | `2d4b97c1acaad9320f4f3b05e7f29bc2b54be8f0` | RC1 squash 提交（#636，main Full 47354063370 为绿），建议的 tag 目标（D21） |
| 产品代码范围终点 | `af1fad779e850337b645841c828c29cce21456aa` | #635；`2d4b97c` 相对它只增加文档（RC 的 docs、CHANGELOG、`design/decisions.md`） |
| tool 工作树（脚本 / 门禁工具） | `7180ecab1a893614f7dc9c497b47bee2aa9113b0` | 分支 `demo/v0.25` 的当时 head；本 PR 的最终 head 另见 PR 正文 |
| 依赖包 | `demo-deps-windows` run 47354757137（commit = `2d4b97c`） | 只为 app 工作树打包 |

## 授权与时段

协调者 TL 以“按 D442 时段运行 v0.25.0 Demo”的指令授权，并明确免去逐字命令申请；随后批准两项处置（见偏差）。不是逐字获批的命令清单，这是对 D691 事项的**重复**，已如实登记。端口 4431（不是 4173，也不同于 v0.24.0 的 4412）；账套是脚本每次新建的临时目录 `erp-demo-<guid>`，运行结束由脚本删除，没有触碰 4173 账套、真实旧账或 `.bak`。

## 命令与退出码（原始日志见 `logs/`，命令为摘要，非逐字实录）

| # | 命令（摘要） | 退出码 | 日志 |
|---|---|---|---|
| 1 | `fetch-deps.ps1 -Worktree demo25-app -Run 47354757137` | 0（`git status --porcelain` 为空，`better-sqlite3` 加载成功） | `fetch-demo25-app.log` |
| 2 | `fetch-deps.ps1 -Worktree demo25-tool -Run 47354757137` | **3**（没有 `7180eca` 的工件；包只为 `2d4b97c` 打） | `fetch-demo25-tool.log` |
| 3 | `gate-snapshot.ps1 -Ports "4431,4173" -Once`（开窗前） | 0；4431 与 4173 均 `pid=none` | `gate-pre.log`、`gate-snapshots-pre.redacted.tsv` |
| 4 | `run-v0.25.0.ps1 -Port 4431 -SkipCapture`（开窗前预演） | 0：迁移、启动、`ai-status provider=demo`、seed 两张发票（PARTY、PARTY2）、端口释放 | `rehearsal.log` |
| 5 | `gate-snapshot.ps1 … -StopFile`（窗口内监控） | 0，仅 1 次快照（run 耗时不到一分钟，停止文件在下一次检查前已存在） | `gate-win.log`、`gate-snapshots.redacted.tsv` |
| 6 | `run-v0.25.0.ps1 -Port 4431`（含 capture，真实运行，一次，无重试） | 0：`capture done shots=10`，端口释放 | `run.log` |

退出码行（`exit=`）由同一进程在命令结束后追加到日志。

## 实际运行的场景（AI 可见）

每个场景用新的浏览器上下文；预置偏好 `{"language":…,"theme":…,"teaching":true}`；每张截图前断言宽度 1440、存储的语言、主题与教学开关为 `true`（`logs/capture-log.json`）。两套组合：中文/专业红、英文/专业绿。教学开关的状态也能在截图的应用栏看到（“显示教学说明”已勾选）。

| 截图 | 观察到的结果 |
|---|---|
| `01-command-bar-journal-*` | 命令栏标题“✦ AI 命令栏”，标记“✦ 演示 AI · 脚本输出，非模型”；输入“服务收入”点“生成演示”，出现凭证候选，带“候选 · 未保存”，借 1000 5000 / 贷 4000 5000，“已通过只读预览校验”，按钮“填入凭证（不保存）” |
| `02-journal-filled-*` | 点“填入凭证（不保存）”后跳到凭证页；**截图只拍到“正在加载…”，没有拍到填好的表单**（capture 在懒加载完成前截图，断言没有检查页面内容）。因此“填入后表单内容”这一步**没有截图证据**，仅有第 1 张里的候选 |
| `03-command-bar-unsupported-*` | 输入“盘点”，演示 AI 返回不支持：“本版只支持凭证、应付/应收发票与订单、销售报价”和“盘点需走提交与审批流程，AI 暂不起草”，没有候选、没有跳转（页面仍在运行状态页，capture 断言 hash 不是 `#/inventory`）。与 README 步骤 4 的预期一致 |
| `04-ledger-interpret-*` | 总账报表页点“✦ AI 解读”，侧栏标记“✦ 演示 AI · 脚本输出，非模型”，点“生成演示解读”后显示固定脚本解读（“这是演示模式的固定文字，不是对本月数字的真实分析……”）和“会计原理”，并显示“本次发送给 AI 的数据：本页各报表分组的合计、利润与现金流量三类合计” |
| `05-period-close-*` | 结账页可见（预览结账、期间贸易模块准入、教学说明）。该截图没有展示 AI 标记；步骤 7 的“结账清单”未单独核对 |

## 未实跑的步骤（仅对照代码，未实跑）

README 的步骤 3（赊销发票候选）、5（首页“需要关注”，仅在命令栏截图背景里可见一部分）、8（FA-1 教学样例公司）、9（外币汇率与重估预览）、10（预算 AI 起草）**没有实跑**，也没有截图；其预期来自代码和用户文档，不是实测。库存盘点页、预算保存、真实模型路径同样未跑。这是覆盖范围的缺口，不是失败。

计数口径：10 张图 = 2 套语言/主题 × 5 组采集（01–05）；对应 4 类实跑观察：命令栏凭证候选（01）、盘点 `unsupported`（03）、总账报表 AI 解读（04）、结账页（05，只进入页面）；02 只是加载占位，不算观察。

| 未实跑项 | 安排 | 原因 |
|---|---|---|
| 步骤 3 赊销发票候选 | 下个 Demo 补跑 | 本次时段内容量只够一次运行；属 AI 命令栏主路径之一 |
| 步骤 5 首页“需要关注” | 下个 Demo 补跑 | 同上；只在命令栏截图背景可见一部分，不算证据 |
| 步骤 8 FA-1 教学样例公司 | 下个 Demo 补跑 | 同上；需要单独新建沙盒账套 |
| 步骤 9 外币汇率与重估预览 | 下个 Demo 补跑 | 同上；已知 FX-14 限制，补跑时一并核对 |
| 步骤 10 预算 AI 起草 | 有意延期至首个修复版或 S38 Demo | 依赖步骤 8 的样例账套，且保存路径本版未核实 |

## 偏差（如实登记）

1. **tool 工作树 `fetch-deps` exit=3**：依赖包只为 `2d4b97c` 打，没有为 tool 工作树的 `7180eca` 打（我的疏漏）。TL 批准方案 B：不为 tool 取包，tool 树只用于 slot 的 ps1 脚本与本 Demo 的 run/capture 脚本（纯 node，playwright 取自 app 树的依赖）。已批准的例外。
2. **capture 选择器在运行前修正**：首版 capture 脚本（`dc6f2d0`）的选择器按组件源码核对时发现两处错误（提示输入框会命中“期间”月份输入框；演示模式的发送按钮是“生成演示解读”而非“解读”），在 `7180eca` 修正后才运行。这是源码核对，**不是**运行失败后的重试。
3. **未满足模板 18(b)**：新增 capture 脚本须在时段内先干跑、再正式运行。本次只有一次带 capture 的运行，它是唯一的正式采集，**不能同时当作干跑**；`-SkipCapture` 预演不运行 capture，也不是替身干跑。没有引用任何 Dxxx 例外；TL 授权的顺序（fetch-deps、门禁快照、`-SkipCapture` 预演、capture）本身不含 capture 干跑。这是门槛缺口，不是满足。没有失败也没有重试。
3b. **未执行模板第 17 条的时段内 build 与标准 `slot-run`**：没有运行 `npm run build`（app 树的 dist 来自 CI 依赖包，未重新验证其新于 HEAD），也没有经 `slot-run.ps1` 运行；窗口内直接运行自定义的 `run-v0.25.0.ps1`（命令表第 6 行），命令表与日志中没有 build 或 slot-run 记录。列为偏差，TL 未批准例外。
4. **不是逐字获批命令**：沿用 D691 已接受的做法；命令表是摘要。
5. **开窗前门禁出现他人进程**：快照里有他人会话的 node 进程（测试运行器一个、长驻服务进程一个），按 D507 记录归属为“他人会话”；4431 与 4173 均无监听。TL 确认 Demo 是功能演示、不是性能测量，不冲突。门禁 TSV 只是**局部脱敏**：命令行、cwd、可执行路径已替换为 `(redacted: other session)`，但仍保留 PID、父 PID 与启动时间（用于核对窗口内进程是否变化）；原始文件只在本机、不入库。入库这些时间字段是否确需，由评审判断，若不需要可再删列。
6. **窗口内门禁只有 1 次快照**：运行不到一分钟。
7. **第 2 步的截图没有拍到填入后的表单**（上表）。
8. **产物清单于清理前采集**，符合 20(b)；入库的两份门禁文件是脱敏版并已转为 LF，字节数与哈希按入库内容算（与 git blob 一致，见下）。

## 清理

运行后：端口 4431 无监听；脚本已删除临时账套；两个 Demo 工作树（`demo25-app`、`demo25-tool`）已用 `git worktree remove --force` 删除（先移除 `node_modules/@erp` 联接）；`%TEMP%` 里另有 5 个旧的 `erp-demo-*` 目录，不是本次产物，未动。

## 产物清单（入库文件，完整 SHA-256 与字节数）

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| `logs/capture-log.json` | 2813 | `DEFF04975F5C5A4C8C30F7548756B6D388DA1173A598980B85CBA4EABC2A3134` |
| `logs/fetch-demo25-app.log` | 1213 | `3E7182869E7E0638CBCB77539A812EDE7679670AA9AC9CB36A5F12C1621E4FB0` |
| `logs/fetch-demo25-tool.log` | 288 | `29A6C3B22EF723FEB12FAF2BF48AB23DE9765113B97D7C2AD6D7D09F38204508` |
| `logs/gate-pre.log` | 79 | `B2B57A8122B33370E6DDBCD1019B6ED65CA9089236C7C7D783DF903A2DE57CDA` |
| `logs/gate-snapshots-pre.redacted.tsv` | 5310 | `6793CED873EC47DABE1D6B264AAF93B866F43481086FD1792BD9487DD16872FB` |
| `logs/gate-snapshots.redacted.tsv` | 5310 | `5F0FF1E84D8C569755F6B9033707ED9BFC2D8EF512110445C8F98C76C86CD804` |
| `logs/gate-win.log` | 71 | `B715A6969361D391F706A69EE277470529530D9F9D3DE1012D5993EC27613289` |
| `logs/rehearsal.log` | 646 | `36C833E6BDD4F7ECE3B87BD1951C38081F72070B9C739D19015E44F6C1C8D88B` |
| `logs/run.log` | 658 | `56C7B5D7CA311F43E13B5307032D061F89A805D09F4F988ADA94D188684398EB` |
| `shots/01-command-bar-journal-en-green-1440.png` | 113222 | `B8A5677C915FAC510096892F8216ABD211E96FBEDEC32FC5DB31A36B36442298` |
| `shots/01-command-bar-journal-zh-red-1440.png` | 106308 | `C659E695F7824282C8369B758F383F7479CC640DAEDAB0B97A9FB67458233535` |
| `shots/02-journal-filled-en-green-1440.png` | 37997 | `67A9DCF7A42DAB30CB212714CBA3A19D98C43144DE22D3D139C2D46CC033CA67` |
| `shots/02-journal-filled-zh-red-1440.png` | 33305 | `8848A3A6AE9325C21467F5EF18AA8F5062997F5797AF08A50E627603465BD091` |
| `shots/03-command-bar-unsupported-en-green-1440.png` | 105268 | `EAAE3CBBBF5449DB1437130062E3492B7771F293C7363059C19FE49B745E2AB5` |
| `shots/03-command-bar-unsupported-zh-red-1440.png` | 96206 | `81F8FB51F5CA527E2770B5F6044FA3AA625E4CB939BD3A89ABCACCB76310914D` |
| `shots/04-ledger-interpret-en-green-1440.png` | 120253 | `32AB63B48E7EEA3CE9D13FCC05240F1D51784A03A69C248E77386583BC6EED6A` |
| `shots/04-ledger-interpret-zh-red-1440.png` | 115528 | `D88346DF180A202F8484DA5B99275961E6FD64611DE3E84BF57B04802A9131C6` |
| `shots/05-period-close-en-green-1440.png` | 95199 | `8F9842DA1EB9FEAA7C87D55EC80277222E084E73130BDEA0D7BC0B0968929DB4` |
| `shots/05-period-close-zh-red-1440.png` | 92050 | `1EF3284195F7B28F828A2E8648A547EE9A9E328B59C325824B7BA80D8760371C` |

脚本（`scripts/run-v0.25.0.ps1`、`scripts/capture-v0.25.0.mjs`）按 git blob 哈希见仓库。
