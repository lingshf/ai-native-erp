# v0.27.0 Demo 实跑记录

状态：**正式单次 capture 通过，有偏差**（不是“标准流程全部通过”）。协调者在正式跑完成之后（不是执行前）以 [D919](../../design/tasks/S39.md) 接受下列 5 项偏差，为一次性例外，仅限本次 Demo 证据；可称“正式单次 capture 通过、有偏差”，不能宣称标准流程全部通过。

## 1. SHA 角色
- Demo app SHA：`dfba669f0e1162ea6399d0c0853c7cf5513635dc`（#657 的 squash 提交，也是 v0.27.0 的 tag 目标，D21）。
- 脚本来源：本 PR（见 §8 偏差 1）。`run-v0.27.0.ps1` blob `1d4562f1c11552ca37801233da6006c4530f1c6c`（与 dfba669 相同）；`capture-v0.27.0.mjs` blob `65c40c438ff66de9c1d07ab917fb95d12d14c95c`（dfba669 上为 `f3c19799c929a9082c7b50fb35ecde1f7506f937`）。
- 脚本 blob 取自 `git rev-parse HEAD:<path>`，blob 内容（LF）的完整 SHA-256：run `c214a3d2a8a160106cb1c6d93d73d67f74d56c9b6ad0f049bc61c953657fcca4`；capture `0d23cdc11e014cacf25ce42baed67ea08290d0b5e97466985218dfc10788ed49`（见 `logs/script-blobs.txt`）。

## 2. 授权与时段
D442 时段，协调者授权。应用端口 4453（非 4173）；演示账套为临时 `%TEMP%\erp-demo-<guid>`，不碰 4173、真实旧账与 `.bak`。

## 3. 命令与结果
1. `scripts\demo\fetch-deps.ps1 -Worktree demo27-app -Run 47459287434`（Windows 依赖包来自 workflow `demo-deps-windows.yml` 对 dfba669 的运行）：退出 0，见 `logs/fetch-deps.log`。
2. `scripts\slot\gate-snapshot.ps1 -Ports "4453,4173" -Once`：采集退出 0、`rows=18 errors=0`（只说明快照采集成功，**不是独占通过**）；只保留汇总证据 `logs/gate-summary.txt`（其他会话的标识、路径、命令不入库）。
3. 正式 capture（在 app 树内执行，输出重定向到 `logs/run-formal.log`）：`run-v0.27.0.ps1 -Shots <shots> -Port 4453`，runner 的外层退出码 0 **未留存**（只在操作终端输出中见过 `runner exit=0`，入库日志里没有这一行，无其他退出码收据）；入库日志中有 `capture exit 0`、`demo-account removed (try 1)`、`port 4453 released`。

### 缺失的记录（逐项）
- **开窗记录：缺失**。未使用 slot-run，没有 slot 开窗、窗口编号或批准窗口的时间范围记录。
- **连续快照：缺失**。只有 17:16:27 的一次 gate snapshot；runner 期间与结束后没有快照。
- **退出码：runner 外层退出码未留存**（见 §3）；留存的只有日志中的 `capture exit 0`、账套已删除、端口已释放，以及汇总里 gate 的 `exit=0`。fetch-deps 的退出码未单独留存，以日志为准。
- **开窗前 `-SkipCapture` 演练：本次未执行，也无记录**（取而代之的是 5 次完整非证据干跑，见偏差 2）。
- **取包时点：未留存**（`fetch-deps.log` 无时间戳；依赖包来自 workflow run 47459287434，其时间可在 GitHub 上查到）。

## 4. 场景（14 张，全部在截图中可见演示 AI 标识；`badgeVisible=true`）
01 目录 10 项（1440×1300，不裁切）；02 弹性预算；03 资本预算；04 FA-4：现金流量表的间接法补充资料；05 付款候选；06 教学关闭；07 提问后焦点落在回答上（键盘 Enter）。每个场景中文（红）与英文（绿）各一张，`capture-log.json` 记录语言、主题、教学开关。

## 5. 未覆盖
无录像；上版遗留五项（盘点候选与填入、外币已实现损益分列、汇率重估解读、赊销发票、首页“需要关注”）仍留给下个 Demo。

## 6. 写入与归属
Capture 通过 UI 生成教学样例，会写入演示账套（非只读）；税相关 POST 与两张采购发票由 runner 预置。写入仅限本次临时账套，runner 结束时已删除。

## 7. 清理
runner 日志显示账套第 1 次即删除、端口已释放。`demo27-app` 树在评审后清理。

## 8. 偏差（如实）
1. **脚本不是 dfba669 上的冻结版**：capture 脚本在同一 app 树、同一端口 4452 的 5 次非证据预验证中修了 5 处（目录“讲解这个例子”按钮、01 视口 1300 高度、04 滚动到补充表标题、标签、07 焦点断言）。修正后的脚本随本 PR 入库；正式跑使用修正后的版本，脚本在正式跑途中没有改动。
2. **时段内预验证运行**：正式跑之前在时段内跑了 5 次干跑（端口 4452，日志仅本地，不作证据）。
3. **未使用 slot-run**。
4. **正式端口 4453**（预验证用 4452）。

5. **同时段另一会话在跑 Vitest（协调者在正式跑之后以 D919 第 5 项接受，不重跑 Demo；是协调疏漏：同期派了 FLAKE-10 复现）**。
   - 已知事实：17:16:27 的 gate 快照里另一会话的 Vitest（4 个 node 进程，创建于 17:16:14–17:16:16）仍在运行；runner 于 17:16:29 开始。
   - 未知范围：批准窗口、该 Vitest 何时退出、两者实际是否重叠，都没有记录。
   - 影响判断：快照只证明 runner 启动前约两秒该 Vitest 仍活跃；实际重叠及影响未知，存在资源争用风险；14 张图和中/英两次焦点证据未观察到内容异常。应用实例、端口（4453）、账套独立。本次 Demo 不作任何性能结论。

另：正式 capture 只跑一次，没有重试，没有中途改脚本。

## 9. 证据清单（SHA-256）
- 14 张 PNG 与 `capture-log.json`、`logs/*` 的 SHA-256：见 `evidence-sha256.txt`。
- 日志已脱敏：用户目录 → `<user-home>`，用户名 → `<user>`，工作树 → `<app-tree>` / `<tool-tree>` / `<worktrees>`。

## 10. 下次改进（D919）
先把修正版脚本合并进 main，再跑正式 Demo；使用 slot-run；录像和未覆盖的 5 项补跑。
下次 Demo 时段内暂停其他本地测试（含其他会话的 Vitest），并在开窗前、关窗后各留一次快照；窗口内沿用发布指南的每分钟快照，两次快照不能替代窗口内每分钟快照。
