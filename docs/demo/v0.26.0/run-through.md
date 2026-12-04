# v0.26.0 Demo 实跑记录（正式单次 capture）

本记录取代此前的非正式验证记录。此前的第 1–10 次迭代只是脚本开发，见 §9，不作为证据。

## 1. SHA 角色

| 角色 | 值 |
| --- | --- |
| Demo app SHA | `b2fd1b1598cdbd3f5be1d4db17c1c37ff08353e3`（#647 squash；产品代码与 `99e0fdd` 相同，仅多文档）。**不是 tag 目标**：tag 目标是 #650 的 squash 提交（D21） |
| 依赖包 | Demo-deps run 47416358449（commit=`b2fd1b1`） |
| 冻结脚本 head | `d17d8ac38b33bf5d51daf888d1ac420ca38e22df`（PR #648 分支 `demo/v0.26.0-scripts`） |
| `run-v0.26.0.ps1` | git blob `20ea08ff623ae8dac3ba78cb5bf83a7a82b20f79` |
| `capture-v0.26.0.mjs` | git blob `9ac141aeee1feab531c15ead46da151543da2abc` |
| 端口 | 4451（不是 4173，也不是 4431） |

## 2. 授权与时段

TL 批准 D442 时段，执行 `d17d8ac` 的冻结脚本；取消时段内 capture 干跑，只做 fetch-deps 复核、gate snapshot、正式单次 capture，失败即停、不重试、不改脚本。第 1 步首次失败后，TL 选定方案 B（删树重建后重取包），其余规则不变。

## 3. 命令与结果（app 树 = 新建的 detached worktree，cwd 为 app 树，除非注明）

| # | 时间 | 命令 | 结果 |
| --- | --- | --- | --- |
| 1a | 12:39:00 | `pwsh -NoProfile -File scripts\demo\fetch-deps.ps1 -Worktree <app-tree> -Run 47416358449 2>&1 \| Tee-Object -FilePath logs\fetch-deps.log`（cwd = 工具树） | **失败 exit=2**：`node_modules already exists`（树里是上次取包的结果）。按规则停止并报告；未改动 app 树（HEAD `b2fd1b1`，git status 空） |
| — | 12:39 | 删除 app 树（先移除 `node_modules\@erp` 联接）；`git worktree add --detach <app-tree> b2fd1b1598cdbd3f5be1d4db17c1c37ff08353e3` | 成功，HEAD=`b2fd1b1` |
| 1b | 12:39:35 | 同 1a，日志 `logs\fetch-deps-2.log` | **PASS exit=0**；git status 空、HEAD 未变、better-sqlite3 可加载 |
| — | 12:40 | `npm run build`（新树，模板 17，算流程修正不算重试） | exit 0；`built in 4.86s`；web dist 时间晚于 HEAD 提交 |
| 2 | 12:41:57 | `pwsh -NoProfile -File scripts\slot\gate-snapshot.ps1 -OutFile <win>\gate-snapshots-pre.tsv -Ports "4451,4173" -Once`（cwd = 工具树） | `snapshots=1 rows=85 errors=0 exit=0`；4451、4173 均无监听者 |
| 3 | — | 时段内 capture 干跑 | **按 TL 决定取消**（偏差，见 §8） |
| 4 | 12:42:08 | `& "<tool-tree>\docs\demo\v0.26.0\scripts\run-v0.26.0.ps1" -Shots "<win>\shots" -Port 4451`（输出 `*>` 重定向到 `<win>\run-formal.log`） | `capture done shots=12`、`capture exit 0`；12 张图 + capture-log.json |

时段前的 `-SkipCapture` 彩排（同一冻结脚本，app 树为上一棵同 SHA 的树）：`& "<tool-tree>\docs\demo\v0.26.0\scripts\run-v0.26.0.ps1" -Shots "<win>\rehearsal-shots" -Port 4451 -SkipCapture`，exit=0，含 `port 4451 released`，日志 `logs/rehearsal-skipcapture.log`。

## 4. 场景与观察（正式跑）

capture-log.json：12 张图的 `badgeVisible` 全为 true（视口内可见“演示 AI / Demo AI”标识）；`teaching` 在 01–05 为 true，06 为 false。已目检 01、04、06。

1. 教学样例目录：7 行；AI 面板打开，标识可见，目录在视口内。
2. 样例讲解：等到回答后截图（演示 AI 固定文字）。
3. 提交盘点：演示 AI 返回“本版只支持…”及“AI 不代办”，没有候选，地址哈希仍为 `#/`（不跳转）。盘点候选属 S38 的 AI-11，不在本版演示范围内。
4. 税结算页：税期未填完整（`2026-1`）时“AI 解读”置灰并提示；对照态：默认税期下按钮可用（断言）；AI 面板开着，标识可见。
5. 税结算页：选 2026-11 后生成演示解读；数字全为 0，因演示账套无税务发票，不代表计算能力。
6. 教学关闭：同一页面关闭前 `aside.teaching-tip` 数为 1、关闭后为 0（zh、en 均如此），本地偏好 `teaching=false`；AI 标识可见。

## 5. 未实跑项

| 项 | 处理 |
| --- | --- |
| 盘点候选与填入 | 下个 Demo 补跑：需库存商品 seed |
| 外币已实现损益分列 | 下个 Demo 补跑：需外币设置与汇率 seed |
| 汇率重估解读 | 下个 Demo 补跑：同上 |
| 赊销发票 | 下个 Demo 补跑：需 seed |
| 首页“需要关注” | 下个 Demo 补跑：需构造待办数据 |
| 录像 | 下个 Demo 补跑：本次没有录制脚本，只留截图（TL 已确认不阻塞本次发布） |
| 性能/包体积抽样复核 | 本次未做；release notes 数字均已标来源 PR、SHA 与方法（#647） |

## 6. 写入与归属

- 所有写入脚本都在 runner 里：`prepare.mjs`、`seed-trade.mjs`、税 seed（建科目 2199 + 保存设置）。税 seed 每次写入前断言本次进程是 4451 的唯一监听者，不容忍 409，并读回科目（LIABILITY、控制模块 TAX、启用）与设置。日志行：`tax-seed ok settlement=2199 payment=1000`。
- capture 不发任何脚本 POST，只读 GET 检查设置；“一键生成教学样例公司”是界面操作。
- 只用 runner 新建的临时账套，未连接 4173、旧账、`.bak` 或本地主检出。

## 7. 清理

- 临时账套：`erp-demo-6c8fdc31-722c-4baa-bb6a-744bc1667df9`（位于 `%TEMP%`），含 `demo.sqlite`（1212416 B）、`demo.sqlite-shm`（32768 B）、`demo.sqlite-wal`（4128272 B）。
- **runner 的 finally 清理失败**：`Remove-Item` 报 `demo.sqlite` 仍被占用（停服务后句柄尚未释放），runner 因此非零退出，`run-formal.log` 没有 `port 4451 released` 行。这不是对 capture 的重试：capture 已成功（exit 0）。
- 我随后手动核验并清理（12:44:39）：服务进程已退出，4451 无监听者，临时账套目录已删除（`Test-Path` = False）。
- **人工清理的命令与输出**：执行了端口监听者检查、服务进程检查、删除临时账套目录和 `Test-Path` 复核；逐字命令文本与控制台原始输出**未留存**。留存的只有结论（进程已退出、4451 监听者 0、目录已删除、`Test-Path` = False）和删除前的文件大小。
- **runner 实际退出码**：非零（`Remove-Item` 失败导致），具体数值**未留存**；`run-formal.log` 也没有退出码行。capture 的 `capture exit 0` 有日志为证。
- `%TEMP%` 中另有 5 个更早的 `erp-demo-*` 目录，不属于本次，未动。
- app 树（detached worktree）在评审后移除。

## 8. 偏差（如实）

1. 第 1 步首次失败（`node_modules already exists`），重建 app 树并重取包后继续；经 TL 批准（方案 B）。
2. 时段内 capture 干跑（模板 18b）按 TL 决定取消。冻结脚本在时段外做过真实环境预验证（第 10 次迭代，12 张图全过），这不算时段内干跑，也不是正式证据。
3. **未使用 slot-run**（D909 ③）。
4. runner 清理阶段失败（§7），runner 退出码非零；capture 本身 exit 0。清理应改为等句柄释放后短重试，列入改进项，本次不改脚本。
5. gate snapshot 有 85 行，含他人会话的 node 进程；TSV 含他人进程细节，未入库，只记录哈希与行数。
6. 没有录像（下个 Demo 补跑，不在 D909 接受范围内）。
7. 日志已脱敏：`C:\Users\<用户>` 替换为 `<user-home>`，工作树路径替换为 `<app-tree>`、`<tool-tree>`、`<worktrees>`，用户名替换为 `<user>`；已检查无残留。原始日志哈希见 §10。

协调者接受上述偏差 1–4：决定 **D909**（[S38 决定表](../../../design/tasks/S38.md)），决定时间在本次正式跑之后，不是执行前决定。接受范围仅限 v0.26.0 Demo 证据：可称“正式单次 capture 通过、有偏差”，不能宣称标准流程全部通过；录像与 5 个未覆盖项仍为下个 Demo 补跑。

## 9. 此前迭代（不作证据）

第 1–9 次是边跑边修脚本的开发迭代，第 10 次是冻结前的真实环境预验证；它们的截图与日志已从本 PR 中删除，由本次正式产物替换。

## 10. 产物清单

SHA-256 为入库文件的完整值，字节数为入库文件大小。

| 文件 | SHA-256 | 字节 |
| --- | --- | --- |
| shots/01-textbook-catalogue-en-green-1440.png | b981826e813ca64988d339b8cb4155cf15059027da7c041a22cda44429fe89e8 | 226990 |
| shots/01-textbook-catalogue-zh-red-1440.png | da2918fe4671244249c9dfe1ac8390db684748b399cbfe9a7d8621ecafafccc9 | 212476 |
| shots/02-textbook-explain-en-green-1440.png | cb42ad0a9541a36c1bdc33dd2436af6f06f21f5e84c1ebf9fcbca09069812577 | 166095 |
| shots/02-textbook-explain-zh-red-1440.png | e72b12d35894ab3da188ba5101b8f2a73a574e405770bdbce86743e4caba7f4c | 165855 |
| shots/03-count-submit-unsupported-en-green-1440.png | 0521e980533d426c2978364634fc418ed1083e9e3801c076d8dc3aa3f5adfcb6 | 107926 |
| shots/03-count-submit-unsupported-zh-red-1440.png | 2356a3b9e909de88f635d5e61de18a5b0354234fc0cb16a1202af8212fd06805 | 98694 |
| shots/04-tax-interpret-disabled-en-green-1440.png | 2a415f0482933f74b8cfbc1f297ad4c519196d6bcc02ff9265eb13529393f470 | 106584 |
| shots/04-tax-interpret-disabled-zh-red-1440.png | 7677ef37a411324a4bbca92a2d0176a28e95812ce30e3d7f2938bbeb17e80a8d | 95648 |
| shots/05-tax-interpret-demo-en-green-1440.png | 7e651580a55b0d8f892a15ad5c278792641ef0bc565f6a9a9e94093117a22ad8 | 125085 |
| shots/05-tax-interpret-demo-zh-red-1440.png | 13101e9f2f8dd4982049f08a81bf5e7634b504ef7a2ae7029606ded93f7e147b | 117726 |
| shots/06-teaching-off-en-green-1440.png | 0160fa708a97af8a9f7f53c1b9810827f91d86a307295c4f85d046ea9c5f9436 | 105041 |
| shots/06-teaching-off-zh-red-1440.png | ef06907de08c85f73b2648096a43631395fb310ad03908ba45d884dad3cdc574 | 96287 |
| shots/capture-log.json | bb17c85136046ba156e040083ef3260339536a056f29967fba853355fd167a5b | 4047 |
| logs/fetch-deps.log | a80c9a13c24796072a938769bddeab0fbecc14e0bc84aa8acea329296c3e99d0 | 67 |
| logs/fetch-deps-2.log | d5f59cfc0cb85d0acf45712057913ab66c47ae86feff29a71ba39bfaf9f9e762 | 1103 |
| logs/build.log | 6a3a2be17ad14e3faed29834a372eaaf7eda51843423a1fd7ee1f10a71e6ec0d | 8902 |
| logs/gate-pre.log | d243b63ec504af01dc0f28a094f7f8532a693464d661605260eb77f13c57bf09 | 71 |
| logs/rehearsal-skipcapture.log | 240eb0d857214e3d78e19be08394be38a43592265a6eadb1cd0a0da3564ac416 | 628 |
| logs/run-formal.log | e26350b2a08afa7dce13b4de24157f475c4a664597430cab0daa5e57b41e013c | 620 |

未入库的原始产物（脱敏前日志与 gate TSV）：

| 文件 | SHA-256 | 字节 |
| --- | --- | --- |
| fetch-deps.log（原始） | 0EC5FC15C212985EDF4CE20E6CD7C4C69A5F8D8C3F68E0F04EEB294E779851AF | 116 |
| fetch-deps-2.log（原始） | 83E68479DFC7FDBEB8B73AFF47EE63EA6BAD25203B56A7887EC1C9618CF95662 | 1397 |
| build.log（原始） | 6A3A2BE17AD14E3FAED29834A372EAAF7EDA51843423A1FD7EE1F10A71E6EC0D | 8902 |
| gate-pre.log（原始） | D243B63EC504AF01DC0F28A094F7F8532A693464D661605260EB77F13C57BF09 | 71 |
| rehearsal-skipcapture.log（原始） | 9D1046812F7AA8A162BF4A0D2FAC9BC4533624AA854DA9369AE906687E2B7FF2 | 683 |
| run-formal.log（原始） | 8219028BCE1F2CF404AF6F3432FF2095C14A301D206A45ACD00A1BCE9D07A1E7 | 675 |
| gate-snapshots-pre.tsv（含他人进程，未入库） | 5B13CDD70B6C9568F3704A72A0921EED33DD99C1B3085AFAA1725E79D734BFC6 | 41397（86 行） |

共 12 张图：5 个截图点 × zh/en 共 10 张，加 2 张教学关闭图（6 个场景）。

## 11. S38 Sprint 评审

核对时点：v0.26.0 tag 目标 `fe98a49`。事实取自 `git log --first-parent v0.25.0..v0.26.0` 与 `gh run list --workflow Full`。只核对事实，不改产品。

- **结论**：S38 的 8 项都已合并（以 `design/tasks/S38.md` 为准），v0.26.0 已发布（[Release](https://github.com/lingshf/ai-native-erp/releases/tag/v0.26.0)，tag 对象 `d3296ad4337289a39788fc546f0ce2ea8210f751` → `fe98a49ff2cc35f796f6bce54ddd4a2e9673134e`）。Demo 为“正式单次 capture 通过、有偏差”（D909），不称标准流程全部通过。
- **范围内的 first-parent 提交**（`v0.25.0..v0.26.0`，共 14 个）：
  - 功能与性能 PR：FAMA-09 #637、AI-11 #639、FAMA-10 #643、PERF-AGE-2 #642、AI-12 #644、FX-14 #645；
  - 设计 / 流程：任务书 #641、PROC-11 与 FOCUS-03 待办 #646、S39 计划 #649；
  - 发布与文档：#638（v0.25.0 Demo 记录）、#640（v0.25.0 日期）、#647（RC1）、#648（Demo 脚本与正式跑）、#650（日期）。
- **main Full**：这些提交各自的 push Full 都是 success（含 `fe98a49` 的 47425563471）。`workflow_dispatch` 的验证运行里出现过 failure / cancelled（如 `60e0d27`、`2a80f8f` 各一次，`46031ec` 一次 cancelled），后续重跑都 success；本评审没有逐个分析原因。
- **打回次数**：按 S10 的做法以评审正文首行统计，本范围 14 个 PR 共 **24 条 CHANGES_REQUESTED**。该数与全量的代码返工轮数不是同一口径（GitHub 评审状态均登记为 COMMENTED，不能用状态区分）。
- **发布侧事实**：RC 评审（#647）两次 CHANGES_REQUESTED，一次关于不兼容变更与数字来源，一次关于数字 SHA 与包体积口径；Demo 脚本 PR（#648）一次 QA FAIL（截图缺 AI 标识等），之后做正式补跑；日期 PR（#650）两次要求修改（tag 目标措辞、slot-run 偏差、D483 链接）。
- **已演示与缺口**：见 §4–§8。演示 AI 在 12 张图中均可见；5 个场景（盘点候选与填入、外币已实现损益分列、汇率重估解读、赊销发票、首页“需要关注”）与录像未覆盖，均为下个 Demo 补跑。

## 12. S38 回顾

“观察”有记录可查，“推断”是作者分析。

**做得好**

- 观察：S38 的功能 / 设计提交在 main 上的 push Full 都是 success；RC 的数字都带来源 PR、SHA 与方法，缺来源的已删。
- 观察：Demo 把脚本 POST（税）移进 runner 并校验监听归属；但 capture 仍会经界面写入教学样例（“一键生成教学样例公司”），并非完全只读；每张截图都断言视口内有演示 AI 标识。

**需要改进（必须收入的教训）**

1. **Demo 脚本在时段外边跑边修**（观察）：run / capture 脚本在 #648 里经过 10 次迭代才冻结，期间多次因选择器与页面就绪问题改脚本；这些跑没有 D442 时段，评审据此给出 QA FAIL，最后只能再做一次正式单次跑。改进：脚本在申请时段前就冻结并做 `-SkipCapture` 与替身验证；capture 前等页面就绪（无“加载中”）并先断言；时段内再做一次干跑，与正式跑分开留证。
2. **fetch-deps 遇到已存在的 `node_modules` 直接失败**（观察）：正式跑第 1 步 exit=2，只能删树重建、重取包，并要 TL 批准偏差。改进：时段前用同一命令演练取包；app 树每次从空树建；脚本遇已有目录时给出明确提示，必要时由 runner 自行重建（需任务书批准）。
3. **清理时 sqlite 句柄未释放**（观察）：服务刚停时 `Remove-Item` 删除 `demo.sqlite` 失败，runner 非零退出，也没有“端口已释放”日志行，只能手动清理（D909 ④）。改进：清理改为等待句柄释放并短重试，仍失败时报告并保留路径清单；退出码与日志要留存，不靠记忆补录。
4. **决定索引反复过期**（观察）：本 Sprint 收尾期间，#648 与 #650 的 verify 各因 `design/decisions.md` 过期失败一次以上；每次都靠本机重生成再推送。推断：Demo 与发布 PR 常改被索引的文档（决定表的链接目标、run-through），或 main 上他人决定合并后索引变化。改进：这类 PR 提交前后各跑一次 `node scripts/gen-decisions-index.mjs --check`；考虑把重生成纳入 PR 前置检查。

**行动项**

| # | 行动 | 负责 |
| --- | --- | --- |
| 1 | Demo 脚本冻结门：时段前已有 `-SkipCapture` 与替身证据，时段内才允许正式跑 | Release Manager、TL |
| 2 | fetch-deps 与 app 树：每次空树建，时段前演练 | Release Manager |
| 3 | runner 清理加句柄等待与重试，保留退出码与日志 | Release Manager（脚本，需任务书） |
| 4 | 发布与 Demo PR 提交前后检查决定索引 | Release Manager |
| 5 | 补跑未覆盖的 5 项并加录像步骤；统一 seed（库存、外币、首页） | 下个 Demo |
| 6 | 评审状态统计：评审登记为 COMMENTED 时，由评审者在正文标明结论，便于计数 | TL |

