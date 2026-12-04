# v0.26.0 Demo 实跑记录

## 1. SHA 角色

| 角色 | 值 |
| --- | --- |
| tag 目标 / app 树 | `b2fd1b1598cdbd3f5be1d4db17c1c37ff08353e3`（#647 squash；产品代码与 `99e0fdd` 相同，仅多文档） |
| 依赖包 | Demo-deps run 47416358449（`demo-deps-windows.yml`，commit=`b2fd1b1`），`fetch-deps` PASS exit=0 |
| 脚本树 | PR #648 分支 `demo/v0.26.0-scripts`，基于 `b2fd1b1` |
| 端口 | 4451（不是 4173，也不是 v0.25.0 用的 4431） |

## 2. 授权与时段

TL 指令：“请在 b2fd1b1 上实跑 Demo，并完成 #648 的 Demo 脚本，脚本要先用替身或真实环境验证通过，再送评审。”未另行申请 D442 时段，也未向任何已有账套、4173、旧账、`.bak` 或本地主检出连接；只用 runner 新建的临时账套。

## 3. 命令与结果

| 步骤 | 结果 |
| --- | --- |
| fetch-deps（`logs/fetch-demo26-app.log`） | PASS exit=0，git status 空，better-sqlite3 可加载 |
| `npm run build`（`logs/build.log`） | 成功；dist 新于 HEAD |
| gate snapshot（`logs/gate-pre.log`） | snapshots=1 rows=8 errors=0 exit=0；TSV 含他人会话的进程信息，未提交 |
| `-SkipCapture` 彩排（`logs/rehearsal.log`） | 通过；ai-status provider=demo；播种后释放端口 |
| capture 验证 1–8（`logs/run-attempt1..8.log`） | 失败，均为脚本问题（见 §5） |
| capture 验证 9（`logs/run-attempt9.log`） | `capture done shots=10`，exit 0，端口 4451 已释放 |

## 4. 场景与观察（第 9 次）

“演示 AI”标识在每个场景可见（顶栏之外的 AI 面板头与解读卡片内各一处）。

1. 教学样例目录：7 行（DEFAULT + TB01–TB06 对应的 7 行），无加载中状态。
2. 样例讲解：演示 AI 返回固定演示文字，含样例 FA-1 的试算数字与会计原理，并标注“仅为文字说明，不会修改任何数据”。
3. 提交盘点：演示 AI 返回 `unsupported`，界面只显示原因、不跳转（盘点候选属 S38 的 AI-11，截图对应本版实际行为，见 README）。
4. 税结算页：税期未填完整时按钮置灰并提示“选择税期后可解读”。
5. 税结算页：选 2026-11 后生成演示解读，应缴 0.00、留抵 0.00，附会计原理。税解读数字全为 0，原因是演示账套无税务发票，不代表计算能力。

## 5. 迭代披露（必须如实读）

第 1–8 次是边跑边修的脚本迭代，不是“单次无重试”的正式时段：
- 目录表是 `aria-label` 而非可见文字；需等首行与 MA-4 状态消息；
- 讲解场景要先等表格行；
- 问 AI 栏的顺序：先等页面元素，再 Ctrl+K，等 `dialog.ai-command`，再等“演示 AI”标识（标识打开后才出现）；
- 税场景：DEFAULT 无税设置、无可用结算科目，改为 API 建 2199 再保存设置；页面默认税期为当月，故置灰场景改为先填 `#tax-period=2026-1`；
- 第 8 次失败：我用了错误的文字等待，改为等 `.ai-interpret article.ai-result .ai-interpret-answer`。

## 6. 未实跑项

| 项 | 处理 |
| --- | --- |
| 盘点候选与填入 | 下个 Demo 补跑：需库存商品 seed |
| 外币已实现损益分列 | 下个 Demo 补跑：需外币设置与汇率 seed |
| 汇率重估解读 | 下个 Demo 补跑：同上 |
| 赊销发票 | 下个 Demo 补跑：需 seed |
| 首页“需要关注” | 下个 Demo 补跑：需构造待办数据 |
| 录像 | 本次未录制，只留截图（本次没有录制脚本） |
| 性能/包体积抽样复核 | 本次未做，release notes 中的数字均已标来源 PR、SHA 与方法（见 #647） |

## 7. 偏差

- 8 次脚本迭代（§5）；没有先申请 D442 时段；没有 slot-run。
- gate snapshot 的进程里有他人会话，记为“他人会话”，其详情未提交。
- 税场景通过 API 在临时账套中新建科目 2199，属演示数据。
- 脚本树即文档分支，app 树用 `b2fd1b1` 分离检出。

## 8. 清理

runner 结束时已停止自身进程、端口 4451 释放，本次 10 个 `erp-demo-<guid>` 临时账套全部删除。`%TEMP%` 中另有 5 个更早的 `erp-demo-*` 目录，不属于本次，未动。app 树 `demo26-app` 在评审后移除。

## 9. 产物清单（SHA-256 前 16 位 / 字节）

| 文件 | SHA-256 | 字节 |
| --- | --- | --- |
| 01-textbook-catalogue-en-green-1440.png | D211D840EC370438 | 136095 |
| 01-textbook-catalogue-zh-red-1440.png | 5E83DAEEC180F0C0 | 117156 |
| 02-textbook-explain-en-green-1440.png | 4CF1CC6AD1B70C15 | 166089 |
| 02-textbook-explain-zh-red-1440.png | B2D8C411F5E3960E | 165854 |
| 03-count-submit-unsupported-en-green-1440.png | 0521E980533D426C | 107926 |
| 03-count-submit-unsupported-zh-red-1440.png | 2356A3B9E909DE88 | 98694 |
| 04-tax-interpret-disabled-en-green-1440.png | 885FB5132476DB87 | 87165 |
| 04-tax-interpret-disabled-zh-red-1440.png | 5AEF56A598D101D0 | 79636 |
| 05-tax-interpret-demo-en-green-1440.png | 7E651580A55B0D8F | 125085 |
| 05-tax-interpret-demo-zh-red-1440.png | 13101E9F2F8DD498 | 117726 |
| capture-log.json | 486B9CD869145749 | 3231 |

10 张图对应 4 个场景（5 个截图点 × 2 组合）。

## 10. Sprint review 与回顾（草稿）

- 已演示：AI 演示标识在教学讲解、不支持分支、税解读中均可见。
- 缺口：5 项未跑，见 §6；无录像；无时段内干跑。
- 改进项：捕获脚本进库前先在真实环境验证（本次补上）；为库存、外币、首页建统一 seed；加录制步骤；下个 Demo 先申请时段再跑。
