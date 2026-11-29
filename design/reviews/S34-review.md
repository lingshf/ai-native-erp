# S34 Sprint 评审（库存与成本 INV-A、销售报价单，设计 / 产品）

- 作者：设计 / 产品负责人。核对时点：main `7ac5841`（#502 合并后）。数字、状态、PR 号与 SHA 都以当时 `gh` / `git` 的输出为准，命令见 §5。格式沿用 [S32 评审](S32-review.md)。
- 对照基准：[库存与成本设计](../inventory-design.md) §10 的 INV-AC-1..16、§13 的 QUO-01 条件（D654），以及 [S34.md](../tasks/S34.md) 的切片表。
- 范围：S33 计划 `1957bd5` 之后、S34 期间合并的 [#491](https://github.com/lingshf/ai-native-erp/pull/491)–[#502](https://github.com/lingshf/ai-native-erp/pull/502)，共 12 个 PR。同期合并的 Dependabot #389、#11 属于 S33 泳道 D，不计入。本评审所在 PR 计入下一 Sprint。
- 只核对事实，只改 `design/` 文档。

## 1. 结论

**S34 accepted，带一项已知限制和一项已知边界，都不阻塞。** INV-AC-1..16 全部达成，QUO-01 达成；10 个开发 PR 都有独立 QA 的 PASS，留在合并前的 PR 评论中（§2.2）。发布候选 v0.23.0 RC1（#502）已合并，但 accepted 不代表 Demo 全部通过：D673 的唯一一次实跑 22/23 符合、退出码 1，之后没有复跑（§2.1 末两行）。本收尾不打 tag，不发版。

- **已知限制**：订单页的商品建议只列费用商品（采购）与服务商品（销售），库存商品不出现（`packages/web/src/trade-orders/order-option-lists.tsx:24`）。库存商品只能在发票上按编码录入。用户文档已写明（`docs/user/inventory.md:23`、`docs/user/trade.md:187`）。这不违反任何 INV-AC：INV-A 只定义了发票上的收发（D645）。已作为 FEAT-04 写入 Backlog（§4）。
- **已知边界（D662）**：销货成本与存货分录按科目与维度合计后，控制行、收入行、税行仍按发票行逐行生成。100 行发票若每行维度都不同，合计后仍可能超过 500 行，这时按原有的凭证行数校验拒绝（[INV-04 任务书](../tasks/INV-04-sales-issue-cogs.md) 第 28 行；[#498 QA](https://github.com/lingshf/ai-native-erp/pull/498#issuecomment-7251877688)）。这是原有上限，不违反 INV-AC，不另立任务。
- **用户可见变化**：库存商品主数据、发票上的入库 / 出库成本与毛利、库存页、核对表的存货行、销售报价单。清单见 `CHANGELOG.md` 的 `[0.23.0]` 一节。
- **迁移 2 个**：`021-inventory.sql`（INV-01a）、`022-trade-quotes.sql`（QUO-01），见 `packages/infra/src/storage/migrations.ts:110-111`。下一个迁移号为 023。
- **新增决定 D643–D674**：
  - D643–D657 来自设计 #491；
  - D662 在 #498 评审中定，已在设计 §14；
  - D658–D661、D663–D674 在本收尾补入 [S34 决定表](../tasks/S34.md#s34-期间决定)；
  - D658 原先只记在看板，原文由 TL 在收尾时提供。
- **评审打回 17 次**，按第一个阻塞点分：
  - 产品代码行为缺陷 9 次；
  - 设计规则缺口 2 次（#491）；
  - 类型错误、性能、超出任务书范围、文档不同步、夹具不确定、发布脚本错误各 1 次。

  分析见 [S34 回顾](S34-retro.md)。
- **QA 共给出 FAIL 或 BLOCKED 10 次**，之后都转为 PASS（§2.2）。
- **S34 范围内的 main Full**：12 个合并提交全部 success（§2.2）。

## 2. 目标与验收逐项核对

### 2.1 INV-AC 与 QUO-01

| 验收 | 判定 | 证据（PR / 独立 QA） |
| --- | --- | --- |
| INV-AC-1 迁移两条路径、外键与完整性、商品逐行不变 | accepted | [#493](https://github.com/lingshf/ai-native-erp/pull/493)，QA [PASS](https://github.com/lingshf/ai-native-erp/pull/493#issuecomment-7250380675)。报价迁移是后合并者，由 [#492](https://github.com/lingshf/ai-native-erp/pull/492) 按 D657 出两条路径的证据：全链 020→022，紧邻 021→022，含库存移动与成本层 |
| INV-AC-2 库存商品配置校验、类型锁定 | accepted | [#495](https://github.com/lingshf/ai-native-erp/pull/495)，QA [PASS](https://github.com/lingshf/ai-native-erp/pull/495#issuecomment-7251055462) |
| INV-AC-3 FIFO 纯函数与守恒式 | accepted | [#494](https://github.com/lingshf/ai-native-erp/pull/494)，QA [PASS](https://github.com/lingshf/ai-native-erp/pull/494#issuecomment-7250604007)。求和改用 BigInt，溢出报 `OVERFLOW` |
| INV-AC-4 采购入库过账 | accepted | [#497](https://github.com/lingshf/ai-native-erp/pull/497)，QA [PASS](https://github.com/lingshf/ai-native-erp/pull/497#issuecomment-7251461204) |
| INV-AC-5 销售出库与销货成本 | accepted | [#498](https://github.com/lingshf/ai-native-erp/pull/498)，QA [PASS](https://github.com/lingshf/ai-native-erp/pull/498#issuecomment-7251877688)、[复核 PASS](https://github.com/lingshf/ai-native-erp/pull/498#issuecomment-7251941192)。分录按科目与维度合计（D662） |
| INV-AC-6 日期链 R1–R4 | accepted | 入库 #497、出库 #498，QA 同上 |
| INV-AC-7 取消 R5–R9、连续逆序取消 | accepted | 采购 #497、销售与逆序 #498，QA 同上 |
| INV-AC-8 库存商品贷项拒绝 | accepted | #497，QA 同上 |
| INV-AC-9 存货核对、改绑、历史时点 | accepted | [#499](https://github.com/lingshf/ai-native-erp/pull/499)，QA [PASS](https://github.com/lingshf/ai-native-erp/pull/499#issuecomment-7252174321)、[R3 PASS](https://github.com/lingshf/ai-native-erp/pull/499#issuecomment-7252322059)（D664、D665，16/16） |
| INV-AC-10 完整重放 | accepted | #498，QA 同上 |
| INV-AC-11 库存页 | accepted | [#496](https://github.com/lingshf/ai-native-erp/pull/496)，QA [PASS](https://github.com/lingshf/ai-native-erp/pull/496#issuecomment-7251356165)（D661，真实 Chrome 48/48） |
| INV-AC-12 发票成本、毛利与错误提示 | accepted | [#500](https://github.com/lingshf/ai-native-erp/pull/500)，QA [PASS](https://github.com/lingshf/ai-native-erp/pull/500#issuecomment-7252704648)（D671，32 张截图 / 36 项检查） |
| INV-AC-13 性能 S1–S6 | accepted | [#501](https://github.com/lingshf/ai-native-erp/pull/501)，QA [PASS](https://github.com/lingshf/ai-native-erp/pull/501#issuecomment-7252900245)。D672：在候选头 `d49fec7` 上手动触发（`workflow_dispatch`）的一次 [Linux Bench](https://github.com/lingshf/ai-native-erp/actions/runs/46240458850)，作为 AC-13 的验收证据，不是合并后 main 的定时结果，不需重跑。其中 p95 为 S1 48.5、S2 209.7、S3 6.6、S4 6.8、S5 7.6、S6 353.8 ms，都低于 2,000 / 1,000 ms 的预算。本机 Windows 的 S2 p95 为 1,101.7 ms，仅作参考 |
| INV-AC-14 主数据页 | accepted | #495，QA 同 AC-2 |
| INV-AC-15 事务回滚 | accepted | 采购 #497、销售 #498，QA 同上 |
| INV-AC-16 预览与确认分开（C1–C3） | accepted | #498，QA 同上 |
| QUO-01 报价录入、列表、详情、转订单 | accepted | [#492](https://github.com/lingshf/ai-native-erp/pull/492)，QA [PASS](https://github.com/lingshf/ai-native-erp/pull/492#issuecomment-7250741349)。默认日期取服务器业务日（D659） |
| 发布候选 v0.23.0 RC1 | accepted（未发版；Demo 未全部通过） | [#502](https://github.com/lingshf/ai-native-erp/pull/502)，[RC DoD](https://github.com/lingshf/ai-native-erp/pull/502#issuecomment-7253209214)（DoD PASS，含 D674 例外）。<br>• D673：Demo 唯一一次实跑，23 条 API 步骤中 22 条符合，退出码 1。步骤 2 是脚本错用 POST，改回 PUT 后**没有复跑**；`typeLocked` 由基线 HTTP 用例 `trade-master.test.ts` 覆盖，不算作 Demo 实跑（`docs/demo/v0.23.0/run-through.md:16-20`）。<br>• D674：此后按锁定依赖安装重试一次，仍失败；于是接受 D673 那次用 v0.22.0 旧依赖的运行作为本版例外，**不是第二次 Demo**（`run-through.md:22-30`）。<br>• 远端最新 tag 仍为 `v0.22.0` |
| 门禁：覆盖最后一个合并提交的 main Full 为绿 | 达成 | `7ac5841` 的 [Full 46243402317](https://github.com/lingshf/ai-native-erp/actions/runs/46243402317) success |

### 2.2 各 PR 评审

评审结论按正文的 `VERDICT:` 行计，`CHANGES_REQUESTED` 记为打回。“打回点”只写第一个阻塞点。评审编号是 `pullrequestreview-` 后面的数字。

| PR | 合并 / 轮次 | main Full | QA 留证 | 打回点 |
| --- | --- | --- | --- | --- |
| 设计 #491 | `0143ce1`；打回 6101094536、6101108992，批准 6101113533 | [绿](https://github.com/lingshf/ai-native-erp/actions/runs/46217069524) | N/A（仅设计） | • 第 1 轮：缺冲回后的日期高水位、按发票分组取消等规则；<br>• 第 2 轮：AC-16 没有区分三种情况，AC-7 的比较口径不对，D656 没有写明写入顺序 |
| QUO-01 #492 | `795edee`；打回 6101247176、6101327504、6101376694，批准 6101399393 | [绿](https://github.com/lingshf/ai-native-erp/actions/runs/46225482812) | FAIL 7250093197、FAIL 7250389790 → [PASS](https://github.com/lingshf/ai-native-erp/pull/492#issuecomment-7250741349) | • 第 1 轮：过期报价能否转换，API 与界面不一致；<br>• 第 2 轮：默认日期取浏览器本地日期，与服务器 UTC 不一致（→ D659）；<br>• 第 3 轮：业务日被永久缓存 |
| INV-01a #493 | `b1c22ac`；打回 6101285417，批准 6101325142 | [绿](https://github.com/lingshf/ai-native-erp/actions/runs/46222805544) | BLOCKED 7250245777 → [PASS](https://github.com/lingshf/ai-native-erp/pull/493#issuecomment-7250380675) | 夹具 TS2345 类型错误 |
| INV-02 #494 | `759ca92`；打回 6101367035，批准 6101382139 | [绿](https://github.com/lingshf/ai-native-erp/actions/runs/46224463788) | FAIL 7250545054 → [PASS](https://github.com/lingshf/ai-native-erp/pull/494#issuecomment-7250604007) | 整数求和不安全（→ BigInt / `OVERFLOW`） |
| INV-01b #495 | `9d7dcfb`；打回 6101471335，批准 6101504384 | [绿](https://github.com/lingshf/ai-native-erp/actions/runs/46227712428) | FAIL 7250929802 → [PASS](https://github.com/lingshf/ai-native-erp/pull/495#issuecomment-7251055462) | AC-14：科目改动后下拉列表不刷新 |
| INV-06 #496 | `d3d923f`；打回 6101540866，批准 6101559863 | [绿](https://github.com/lingshf/ai-native-erp/actions/runs/46229919957) | FAIL 7251139942 → [PASS](https://github.com/lingshf/ai-native-erp/pull/496#issuecomment-7251356165) | 单公司账套上的无效公司深链 |
| INV-03 #497 | `5a4f422`；打回 6101601808，批准 6101621944 | [绿](https://github.com/lingshf/ai-native-erp/actions/runs/46230670033) | FAIL 7251380877 → [PASS](https://github.com/lingshf/ai-native-erp/pull/497#issuecomment-7251461204) | 经真实 HTTP 时，worker 丢掉了库存拒绝的参数 |
| INV-04 #498 | `f225114`；打回 6101711167、6101751334，批准 6101766555 | [绿](https://github.com/lingshf/ai-native-erp/actions/runs/46234132365) | FAIL 7251716736 → [PASS](https://github.com/lingshf/ai-native-erp/pull/498#issuecomment-7251877688) | • 第 1 轮：凭证 501 行，超过 500 行上限（→ D662）；<br>• 第 2 轮：写事务内按“层 × 消耗”扫描 |
| INV-05 #499 | `12f03ee`；打回 6101825353，批准 6101861238 | [绿](https://github.com/lingshf/ai-native-erp/actions/runs/46236894615) | [PASS](https://github.com/lingshf/ai-native-erp/pull/499#issuecomment-7252174321) | 用户指南没有同步；“截止日前”措辞不准 |
| INV-07 #500 | `2c50e47`；打回 6101858818、6101937358，批准 6101868787、6101967564 | [绿](https://github.com/lingshf/ai-native-erp/actions/runs/46239700957) | FAIL 7252602620 → [PASS](https://github.com/lingshf/ai-native-erp/pull/500#issuecomment-7252704648) | • 第 1 轮：超出 D663 的范围（→ D668）；<br>• 第 2 轮：原生 hash 链接让离开确认弹两次（→ Router `Link`） |
| INV-08 #501 | `4a93b76`；打回 6101981061，批准 6102021174 | [绿](https://github.com/lingshf/ai-native-erp/actions/runs/46241118845) | BLOCKED 7252753504（缺少 Linux Bench 工件）→ [PASS](https://github.com/lingshf/ai-native-erp/pull/501#issuecomment-7252900245) | 种子数据写入墙钟时间（`recorded_at`、`journalTools.now`） |
| RC #502 | `7ac5841`；打回 6102089139，批准 6102106835 | [绿](https://github.com/lingshf/ai-native-erp/actions/runs/46243402317) | — | Demo 第 2 步用了 POST，应为 PUT（脚本错误）；CHANGELOG 的 Bench 措辞 |

## 3. 补充裁定与偏差

S34 期间的决定，原文见 [S34 决定表](../tasks/S34.md#s34-期间决定)与[库存设计 §14](../inventory-design.md#14-决定d643d657)：

- D643–D657：设计，见 §2.1；
- D658：Dependabot 先 #11、后 #489（替代 #390），调整了 D637 的先后；#489 的合并仍按 D642 须用户授权；
- D659：报价默认日期取服务器业务日；
- D662：销货成本与存货分录按科目与维度合计；
- D663、D668：INV-07 的挂接范围两次扩大，都只做最小改动；
- R3 浏览器时段的额外运行：D660、D661（INV-06），D664、D665（INV-05），D666、D667、D669–D671（INV-07）；
- D662 的保留边界：维度各异时凭证仍可能超过 500 行，见 §1；
- D672：在 INV-08 候选头 `d49fec7` 上手动运行一次 Linux Bench，作为 AC-13 证据；
- D673：Demo 单次实跑（22/23，退出码 1，未复跑）；D674：之后锁定依赖重试仍失败，接受旧依赖运行为例外。

**偏差**：

- 没有单独的 S34 计划 PR。选题直接按 D641 与设计 §11，任务书随开发 PR 入库。
- 设计 §14 的“D658–D661 已在其他文档使用”与事实不符：D658 只记在看板，D660 之前没有入档。本收尾把 §14 的编号指针移到 S34.md。
- 决定索引曾在 main 上报错：#493 合并后，在干净的 main 上运行 `--check` 也会失败，到 #502 改写 INV-01a 任务书第 30 行才恢复。见回顾议题 4。

**缺陷**：已知限制一项（订单页不建议库存商品）、已知边界一项（D662 下凭证仍可能超过 500 行），见 §1。评审与 QA 在合并前修复了 9 处产品缺陷，合并后没有发现新的产品缺陷。

## 4. 未完成与遗留

- **FEAT-04 订单页支持库存商品**：已写入 [backlog/FEAT.md](../tasks/backlog/FEAT.md)。做之前须先定订单行与“从订单开票”在库存商品上的规则。
- **v0.23.0 的 tag 与 GitHub Release**：本收尾不执行。按 `CHANGELOG.md` 的 `[0.23.0]` 草稿说明，tag 与 Release 须等协调者授权，再由 Delivery/Release 执行。
- **Demo 未在锁定依赖下运行**（D674 例外），由回顾行动 3 跟进。
- **S33 未收尾**：M2-05 的前置输入 P1–P7 仍待用户提供（D635）。#390 的替代 PR [#489](https://github.com/lingshf/ai-native-erp/pull/489) 待用户授权合并（D642）。S33 的评审与回顾在这两项有结果后另行编写。
- **INV-A 不做的部分**：收货单、暂估、盘点、期初库存、库存商品贷项、其他成本方法（设计 §9）。后续另行设计。
- **FEAT-03 外币**：依赖的 FEAT-01 已完成，S35 计划时再评估。

## 5. 核对命令

均在 main `7ac5841` 上运行：

- `gh pr view <n> --json mergeCommit,mergedAt,reviews,comments,body`，取 #491–#502；
- `gh api repos/lingshf/ai-native-erp/pulls/<n>/reviews`：按 `VERDICT:` 行计打回与批准，共打回 17 次；
- `gh api "repos/lingshf/ai-native-erp/actions/runs?head_sha=<sha>&branch=main"`，取 12 个合并提交：Full 都是 success；
- `git --no-pager log --format="%h %s" 1957bd5..7ac5841`：12 个 S34 PR 与 Dependabot #389、#11；
- `Select-String packages/infra/src/storage/migrations.ts -Pattern "02[0-9]"`：`:110` 为 `021-inventory.sql`，`:111` 为 `022-trade-quotes.sql`；
- `git grep -n "expense" -- packages/web/src/trade-orders/order-option-lists.tsx`：`:24`；
- `git ls-remote --tags origin`：最新为 `v0.22.0`；
- `gh pr list --state open`：#489、#390；
- `node scripts/gen-decisions-index.mjs --check`：本 PR 上通过。
