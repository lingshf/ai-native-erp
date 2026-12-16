# FAMA-67 前期差错更正（FA-35）

- 来源：[S72](S72.md) 有序 Backlog ③（D1260 ①）；设计决定 D1263（PO 提议，TL 已裁定，照提议通过）。与 ④ [UI-18 第 6 步](UI-18-step6-costing.md)（D1264）并行，冲突域见下文。
- 基线：main `42aad48`（#1080，S72 计划与 FAMA-66、UI-18 第 5 步任务书已合并；与 `c62ed8e` 相比只改了 `design/` 与 `docs/demo`、`docs/flows`、`docs/release`，下文引用的代码与用户文档行号相同）。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。① FAMA-66（D1261）合并后，本项在共享面上的插入点会下移；开工与 rebase 时都要在实际 base 上重核，不符时停下报 PO。
- **开工条件**：① [FAMA-66](FAMA-66-subsequent-events.md)（D1261，FA-34 `/subsequent-events`）合并后才开工，因为两项共用教材共享面、解读登记与导航基线（`S72.md:56`，D1260 ②）。下文凡写“FA-34 的对应行之后”，都指 FAMA-66 合并后的实际位置：**FAMA-66 合并后，在 FA-34 的对应行之后追加；开工时在实际 base 上重验行号**。`42aad48` 上给出的是 FA-33 / `financialLeverage`（FAMA-66 的插入点）所在行。
- 只计算，不过账，不加迁移（D685；迁移仍为 039，`packages/infra/migrations/sqlite/039-accruals.sql`）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 追加的 DoD 项 ②③④、D1228、D1230、D1231 与 D1253 ①②（本页改动 UI，两项真实 Chrome 自查**都适用**，见“D1253 自查”）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-67-error-correction.md` @ `<main 上的提交>`”（规则 22）。
- 样例按钮用统一措辞：“载入教学样例 FA-35” / “Load teaching sample FA-35”。
- **结构照 FAMA-66**：见 [FAMA-66 任务书](FAMA-66-subsequent-events.md)，下文只写本项与它的不同之处。凡本文没写的做法，一律照 FAMA-66 的对应小节（它又照 [FAMA-64](FAMA-64-held-for-sale.md)）：字段规范化、20 字符规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式、三端措辞的验收方式、复算脚本的入库方式、bundle 取证方式、验收 #13–#15 的写法。FAMA-66 的页面、契约与测试合并后就是本项最近的样板；开工时先读它的合并提交。
- **与 FAMA-66 的主要不同**：
  - 选择字段是“差错是否重要”，它决定**更正方法**（追溯重述 / 本期更正），而不是“调整 / 不调整”：选“否”时 D、T、N 照算，只有 R、U 为 0。
  - 金额的含义是“应确认的费用 C − 原已确认的费用 B”；正数表示前期少记费用、前期利润多计。
  - 两个论断的 6 个分支**全部可达**（FA-34 有 2 个不可达分支），每个分支都有固定见证。
  - 其余（两个百分比字段、每步一次舍入、金额可为负、显示最宽 15 字符、没有整组规则、没有 `invalid` 状态、✦ 没有 `outOfScope`、共享换公司重置 hook）与 FAMA-66 相同。

## 来由

- **难点**：差错更正是教材“会计政策、会计估计变更和差错更正”章的必考点，学生常错在两处：一是把本年发现的上年差错直接计入本年利润，不区分重要与否；二是重要前期差错追溯重述时，“以前年度损益调整”→ 所得税 → 盈余公积 → 未分配利润的连锁计算出错。
- **现状缺口**（命令与计数由复算脚本在 `42aad48` 上实跑，见“复算”）：
  - P1：`git grep -n -I -e "差错更正" -e "errorCorrection" 42aad48 -- packages` 为 0 行；`git grep -n -I -i -e "error-correction" -e "ErrorCorrection" -e "FA-35" -e "prior-period error" -e "前期差错" 42aad48 -- packages scripts docs` 为 0 行（`-i -w fa35` 也为 0）。没有已有实现，新标识符未被占用。
  - P2：`追溯重述`、`以前年度损益调整`、`年初留存收益`、`CAS 28`、`restatement` 在 `packages` 与 `docs/user` 中均为 0 行，措辞无冲突。`以前年度损益调整` 会由 FAMA-66 引入（FA-34 自己的说法，与本页同义，不算冲突）；开工时在实际 base 上重跑并逐条分类。`prior-period` 有 3 行（`packages/core/src/application/ai-interpret-scopes/variable-costing.ts:68`、`packages/infra/src/demo-ai-variable-costing.ts:46` 的“prior-period fixed overhead”，`packages/web/test/close-checklist.test.tsx:131`），含义不同，不冲突；本页英文标签用完整的“Prior-period error correction”。
  - [S72](S72.md) `:31`、`:45` 已写明 FAMA-67 紧随日后事项、区分重要前期差错的追溯重述。
- **先例**：FA-34 日后调整事项（FAMA-66）讲报告年度报表**报出前**发现的事项，同样走“以前年度损益调整”并结转利润分配；本项讲报表**报出后**、在本年发现的上年差错。两页互不依赖，不改 FA-34。FA-17 利润分配（`/profit-appropriation`，`packages/web/src/app/navigation.ts:104`）按本年净利润提取盈余公积，本页不改它。

## 设计

### 口径（页面固定说明）

- 本年发现上一年度（报告期以前，上年报表已报出）的一项费用差错，例如漏提折旧：上年原已确认费用 B，按正确做法应确认 C。
- **判据**（CAS 28）：差错**重要** → **追溯重述**：通过“以前年度损益调整”更正，调整本年资产负债表的年初数与利润表的上年数（比较报表相关数字），本年年初留存收益随之调整；**不重要** → **本期更正**：计入发现当期（本年）的损益，不调整年初留存收益。
- 假定该费用可在税前扣除，所得税费用随之调整；应交所得税与递延所得税之间如何拆分不在本页范围，只给所得税费用的净影响。
- 追溯重述时，净影响按法定盈余公积比例调整年初盈余公积，其余调整年初未分配利润。本期更正时不调整年初留存收益；盈余公积在年末按本年净利润另行提取（FA-17），本页不计算，所以 R、U 为 0。

### 输入

| 键 | 中文标签 | 英文标签 | 缩写 | 取值 |
| --- | --- | --- | --- | --- |
| `material` | 差错是否重要 | Material error | — | `yes` / `no`（下拉：是 / 否；初始为“请选择”，未选为 `required`） |
| `recordedExpense` | 原已确认的费用 | Expense recorded | B | 0–999,999,999.99，至多两位小数 |
| `correctExpense` | 应确认的费用 | Expense that should have been recorded | C | 0–999,999,999.99，至多两位小数 |
| `taxRate` | 所得税税率（%） | Income tax rate (%) | r | 0–100.00，至多两位小数 |
| `reserveRate` | 法定盈余公积提取比例（%） | Statutory surplus reserve rate (%) | k | 0–100.00，至多两位小数 |

- 金额与百分比字段规则照 FA-34（FAMA-66 的 `subsequent-events-fields.ts`；它照 `packages/core/src/contracts/held-for-sale-fields.ts:29–49`：20 字符、`/^-?\d+(?:\.\d{1,2})?$/u`、`out_of_range` 判上下界）；百分比上界 100.00（以万分之一为单位即 10000）。
- `material` 只接受 `yes` / `no`；线上其他值 → 400。
- **没有整组规则**：B、C 大小任意，r、k 在界内任意，都能计算。

### 计算

以分为单位（`d`、`t`…为整数分），`r`、`k` 以万分之一为单位：

```text
D = C − B                        费用调增额（税前），正数 = 前期少记费用、前期利润多计
T = round(D × r / 10000)         所得税费用调减额（随 D 带号）
N = D − T                        净利润调减额
material = yes（追溯重述）：
    R = round(N × k / 10000)     年初盈余公积调减额
    U = N − R                    年初未分配利润调减额
material = no（本期更正）：
    R = U = 0                    不调整年初留存收益；D、T、N 计入本年损益
round = 半分远离零（packages/core/src/contracts/exact-decimal.ts:4–11 的 roundedUnits）
恒有 T + N = D；material = yes 时 R + U = N，material = no 时 R = U = 0
```

### 样例 FA-35

| 项目 | 值 |
| --- | --- |
| 差错是否重要 | 是 |
| B | 0.00 |
| C | 500,000.00 |
| r | 25.00% |
| k | 10.00% |
| D 费用调增 | 500,000.00 |
| T 所得税费用调减 | 125,000.00 |
| N 净利润调减 | 375,000.00 |
| R 年初盈余公积调减 | 37,500.00 |
| U 年初未分配利润调减 | 337,500.00 |
| 论断 | 追溯重述；前期利润多计 |

教材式读法：上年漏提折旧 500,000.00（B = 0）；差错重要，借“以前年度损益调整”500,000.00、贷“累计折旧”；所得税影响 125,000.00；净影响 375,000.00 转入利润分配，年初盈余公积减 37,500.00，年初未分配利润减 337,500.00。分录只作教学说明，页面不生成凭证。

### 对照用例

| 用例 | 改动（其余同样例） | D / T / N / R / U | 论断 |
| --- | --- | --- | --- |
| a | B = 800,000 | −300,000.00 / −75,000.00 / −225,000.00 / −22,500.00 / −202,500.00 | 追溯重述；前期利润少计 |
| b | B = 500,000 | 全 0.00 | 追溯重述；无需更正金额 |
| c | 差错是否重要 = 否 | 500,000.00 / 125,000.00 / 375,000.00 / 0.00 / 0.00 | 本期更正；前期利润多计 |
| c2 | 否、B = 800,000 | −300,000.00 / −75,000.00 / −225,000.00 / 0.00 / 0.00 | 本期更正；前期利润少计 |
| c3 | 否、B = 500,000 | 全 0.00 | 本期更正；无需更正金额 |
| d1 | B = 0、C = 0.02 | 0.02 / 0.01 / 0.01 / 0.00 / 0.01 | 追溯重述；前期利润多计（T 恰为半分，进位） |
| d2 | B = 0.02、C = 0 | −0.02 / −0.01 / −0.01 / 0.00 / −0.01 | 追溯重述；前期利润少计（负半分远离零） |
| d3 | B = 0、C = 0.01、r = 33.33 | 0.01 / 0.00 / 0.01 / 0.00 / 0.01 | 追溯重述；前期利润多计（不足半分，舍去） |
| e | r = 0、k = 0 | 500,000.00 / 0.00 / 500,000.00 / 0.00 / 500,000.00 | 追溯重述；前期利润多计 |
| f | r = 100 | 500,000.00 / 500,000.00 / 0.00 / 0.00 / 0.00 | 追溯重述；前期利润多计 |
| w1 | B = 0、C = M、r = 0、k = 0 | M / 0 / M / 0 / M | 追溯重述；前期利润多计 |
| w2 | B = M、C = 0、r = 100、k = 0 | −M / −M / 0 / 0 / 0 | 追溯重述；前期利润少计 |
| w3 | B = 0、C = M、r = 0、k = 100 | M / 0 / M / M / 0 | 追溯重述；前期利润多计 |
| w4 | B = M、C = 0、r = 0、k = 0 | −M / 0 / −M / 0 / −M | 追溯重述；前期利润少计 |
| n1 | B 清空；或“差错是否重要”为“请选择” | `required`，无结果 | — |
| n2 | r = 100.01 | `out_of_range`，无结果 | — |
| n3 | C = 500000.001 | `invalid`，无结果 | — |
| n3′ | 线上 `material: "maybe"` | 400，模型调用 0 次 | — |

M = 999,999,999.99。

c 的教学说明：差错不重要时不追溯重述，D、T、N 照算并计入本年损益（如本年管理费用、所得税费用），R、U 为 0.00，不是遗漏：年初留存收益不调整，盈余公积在年末按本年净利润提取（FA-17），本页不计算。

### 宽度

所有显示金额都在 [−M, M] 内（|D| ≤ M；0 ≤ r、k ≤ 1 使 |T| ≤ |D|、|R| ≤ |N|，同号；本期更正时 R = U = 0）：无符号 14 字符，带负号 `-999,999,999.99` 15 字符；上界由 w1–w4 达到（复算输出 `reached:` 行）。

### 论断清单（规则 19、23、27、31）

- `method`：`retrospective_restatement`（差错重要 = 是）/ `current_period`（= 否）。
- `effect`：`profit_overstated`（D > 0）/ `profit_understated`（D < 0）/ `none`（D = 0）。
- 分支格（复算输出 `witness` 行）：

  | method \ effect | profit_overstated | profit_understated | none |
  | --- | --- | --- | --- |
  | retrospective_restatement | 样例、d1、d3、e、f、w1、w3 | a、d2、w2、w4 | b |
  | current_period | c | c2 | c3 |

  6 个分支都可达，各有固定见证；复算的随机段（种子 67，20,000 组）6 个分支依次为 4013 / 3996 / 2064 / 3914 / 3919 / 2094，全部 > 0。
- **三端措辞**（页面 Claim、演示回答、AI 指令同义）：
  - 说：追溯重述与本期更正的判据是“差错是否重要”；重要前期差错通过以前年度损益调整追溯重述，调整年初留存收益与比较报表的相关数字；不重要的前期差错计入本期损益；费用调增额 |D|；所得税费用、净利润、年初盈余公积、年初未分配利润的调整额。
  - 不说：追溯重述不切实可行时的处理；会计政策变更与会计估计变更（同章的其他内容，不在本页）；应交所得税与递延所得税的拆分；现金流量表；附注披露的内容；重要差错下的“调整本年利润”“计入本年损益”（应为年初留存收益与比较报表）；本期更正下的“追溯”“年初未分配利润调减”。
- **单一判定**：两个论断只在 contracts 子路径 `error-correction-claims.ts` 判定；页面、演示、应用层都调用它（规则 31）。
- **Claim 渲染清单**：按 D1253 ②，句子在 `-claim-text.ts`，中英同义：

  | 分支 | 中文 | 英文 |
  | --- | --- | --- |
  | method = retrospective_restatement | 该前期差错重要，采用追溯重述法：通过以前年度损益调整，调整年初留存收益和比较报表的相关数字。 | The prior-period error is material, so it is restated retrospectively: through the prior-year profit and loss adjustment, opening retained earnings and the comparative figures are restated. |
  | method = current_period | 该前期差错不重要，不追溯重述，直接计入本期损益，年初留存收益不调整。 | The prior-period error is immaterial, so it is not restated retrospectively: it is corrected in current-period profit or loss, and opening retained earnings are not adjusted. |
  | effect = profit_overstated | 应确认的费用比原已确认的多 {D}，前期利润多计 {D}（税前）。 | The correct expense exceeds the recorded expense by {D}, so the prior period's profit before tax was overstated by {D}. |
  | effect = profit_understated | 原已确认的费用比应确认的多 {−D}，前期利润少计 {−D}（税前）。 | The recorded expense exceeds the correct expense by {−D}, so the prior period's profit before tax was understated by {−D}. |
  | effect = none（两种 method 相同） | 原已确认的费用等于应确认的费用，没有需要更正的金额。 | The recorded expense equals the correct expense, so there is no amount to correct. |

  {D}、{−D} 用页面金额格式（正数）。
- **中英教学段**（教学开关开时追加，各 ≤ 3 句）：判据“重要性”的含义；追溯重述时“以前年度损益调整”→ 所得税 → 盈余公积 → 未分配利润的顺序；本期更正时为什么 R、U 为 0（盈余公积在年末按本年净利润提取）；“本页假定该费用可税前扣除”。两种语言逐句同义，PR 附对照表（照 FAMA-64“中英教学段对照”）。

### 结果 JSON 与 ✦ `errorCorrection`

- **新范围** `errorCorrection`：追加在 `packages/core/src/contracts/ai-interpret.ts` 的末项之后。`42aad48` 上末项是 `financialLeverage`（注释 `:352`，`kind` 在 `:354`，数组在 `:357` 结束）；FAMA-66 合并后末项为 `subsequentEvents`，本项接在它后面。`kind: z.literal(` 在 `42aad48` 共 85 项，FAMA-66 合并后 86，本项合并后 87。
- **线上 `input`**：`core/src/contracts/error-correction-schema.ts`，恰好 5 键的严格对象，值都是字符串。多键、少键、字段错误 → 400，模型调用 0 次（没有 200 + `invalid` 的路径）。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 6 键：`expenseAdjustment`（D）、`taxExpenseReduction`（T）、`netProfitReduction`（N）、`surplusReserveReduction`（R）、`retainedEarningsReduction`（U）（都是 `fixed(cents, 2)` 的带号字符串）与 `claims`（恰好 2 键）。
- **D990**：登记照 FA-34 `subsequentEvents`（FAMA-66 合并后），在 `packages/infra/test/support/demo-answer-search-scopes.ts` 的导入、论断函数、条目各自末项之后追加；`42aad48` 上末项为 `financialLeverage`（导入 `:107–109`、论断函数 `:218` 起、条目 `:379–384`），拆分清单（`:424` 附近）按规则 37 实测决定。搜索起点：样例、a–f（含 c2、c3）、d1–d3、w1–w4；断言覆盖 6 个分支。长度守护进入 `demo-answer-cases.ts`（`42aad48` 上导入 `:54`、展开 `:120`；在 FA-34 的对应行之后），新文件 `demo-answer-cases-error-correction.ts`。结构上界：6 个分支、金额 15 字符、中英 × 教学开关各取最大，四种模式都须 ≤ 1200；超过时先删教学段从句并报 PO。
- **登记**（都在末项之后追加；`42aad48` 上末项是 MA-27 `financialLeverage`，FAMA-66 合并后是 FA-34 `subsequentEvents`。**FAMA-66 合并后，在 FA-34 的对应行之后追加；开工时在实际 base 上重验行号**）：

  | 文件 | `42aad48` 末项所在行 |
  | --- | --- |
  | `packages/core/src/contracts/ai-interpret-request.ts` | 导入 `:64`、注释 `:193`、严格范围 `:326` |
  | `packages/core/src/application/ai-interpret-scopes/calculator-instructions.ts` | `:47`、`:103` |
  | `packages/core/src/application/ai-interpret-scopes/registry.ts` | `:115`、`:317` |
  | `packages/core/src/application/ai-interpret-scopes/request-scope.ts` | `:131`（`;` 移到新行） |
  | `packages/core/src/application/ai-interpret-scopes/contexts.ts` | `:96` |
  | `packages/core/src/application/ai-interpret-scopes/index.ts` | `:96`、`:220`（`;` 移到新行） |
  | `packages/core/src/application/index.ts` | `:144` |
  | `packages/infra/src/demo-ai-interpret.ts` | 导入 `:76`、分派 `:196` |
  | `packages/web/src/ai-interpret/interpret-labels-calculators.ts` | `:51`、`:112`、`:172` |
  | `docs/user/ai.md` | `:97`（FAMA-66 在其后加一行；本项在 FA-34 行之后再加一行）；范围总数写合并时实测值（预期 87） |

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面** `web/src/error-correction/ErrorCorrection.tsx`：输入区分两组：“差错”差错是否重要、B、C；“比例”r、k。结果区一张两列表“前期差错更正的影响”（项目 / 金额），5 行按“样例”表的 D–U 顺序，表头注明“负数表示相反方向”；表下论断句，再是固定说明。本期更正时 R、U 照常显示 0.00（见 c 的教学说明）。
- **✦ 入口**：一个 `InterpretButton`，在结果区标题旁；`aria-label` 为“解读前期差错更正” / “Interpret the prior-period error correction”；`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`；字段有错或输入不完整时为 `blocked`（D1110）并显示原因。本页没有 `outOfScope`。
- **换公司重置**：`panel` 与 `opened` 用共享 `useResetOnCompanyChange`（`packages/web/src/ui/use-reset-on-company-change.ts`），不写本地副本，不用 `usePerCompany`。自有延迟加载往返用例 `packages/web/test/error-correction-loading.test.tsx`，照 FA-34 的 `subsequent-events-loading.test.tsx`（FAMA-66 合并后；它照 `packages/web/test/held-for-sale-loading.test.tsx`）：按 ✦ 后扣住面板模块、**不收起**，清空 B → 换 B 公司 → 回 A → 放开；回 A 与放开后 ✦ 都为 `blocked`、`aria-expanded="false"`，点击与 Enter 都不打开面板、不发请求。不在 `company-round-trip-reset-fa.test.tsx` 的共享矩阵加行（该文件 `:1–2` 的约定：自带往返用例的页面不进矩阵）。
- **让回答过时的入口**：5 个字段中任一值的规范值或有效性变化；切换公司；载入样例或 `?sample=FA-35`；切换语言或教学开关按 S59 共用表。除此之外不得有别的入口。
- **异步事件表**：S59 共用表 a–i 逐行验收。业务键 = 公司 + 5 个字段的有效性 + 有效字段的规范值。
  - **a′ 行**：C 由 `500000` 改为 `500000.001` → 过时（`invalid`）；改为 `500000.0` 或 `0500000` → 不过时。
  - **合法修改**：B 改为 800,000（用例 a）→ `effect` 由 `profit_overstated` 变为 `profit_understated`；“差错是否重要”改为“否”（用例 c）→ `method` 变为 `current_period`，R、U 变为 0.00，D、T、N 不变。
  - **第 i 行**：有回答且面板打开时清空 B：✦ 仍可关闭（点击与 Esc 各一个测试），关闭后焦点回 ✦，且为 `blocked`。
- **规则 24、26**：“差错是否重要”是下拉，改它不改变字段集合（本期更正时 k 照常显示并校验，只是不参与 R、U）。
- **Tab 顺序**：差错是否重要、B、C、r、k、“载入教学样例 FA-35”，由组件测试断言。下拉用原生 `<select>`，键盘可选。
- **规则 28 布局**：照 FAMA-66 / FAMA-64（项目列 `tbody th` `min-inline-size: 8rem`、`white-space: normal`、`overflow-wrap: normal`；金额与表头 `white-space: nowrap`；表格在自身容器横滚，页面不溢出）。
- **红绿主题**：负数金额与字段错误用强调色，同时有负号或文字，不只靠颜色。
- **菜单搜索别名**：不加；nav-search ±0。

### D1253 自查（两项都适用）

- **往返**：适用（公司切换 + 懒加载 ✦）。照 FAMA-66 / FAMA-64“D1253 自查”原样做冷路径（新页面文档、扣住面板 chunk、按 ✦ 不收起、清空 B → 换公司 → 回 A、放开前后记录 `aria-expanded`/`aria-disabled`/`title`、点击与 Enter 无 `/ai/interpret` 请求）与已加载路径。任一步前置未达到时记“未测”并重做。
- **窄屏**：适用。390 px，中、英各一次，用 w1、w2、w4。**最宽合法值**为 −M = `-999,999,999.99`（15 字符，w2 的 D、T 与 w4 的 D、N、U）与 M（14 字符，w1 的 D、N、U）。量测：项目列每格渲染宽度 ≥ 8rem（根字号 16 px 时 ≥ 128 px）、`overflow-wrap: normal`；英文每个单词 `Range.getClientRects()` 恰为 1 个矩形（最长的行标签为 “Opening undistributed profit decrease”）；值为 ±M 的单元格 1 个矩形且 `scrollWidth ≤ clientWidth`；`document.documentElement.scrollWidth ≤ 390`。PR 附每个 w × 语言的量测值。

### 端到端场景

- **GUI 走查慢测**（`packages/infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts`）：新增 `infra/test/support/textbook-walkthrough-fa35.ts`（照 FAMA-66 的 `textbook-walkthrough-fa34.ts`），在 `textbook-walkthrough-samples.ts` 的 `walkFa34` 导出之后导出 `walkFa35`（`42aad48` 上 `walkFa33` 在 `:44`，FAMA-66 在其后加 `walkFa34`）；在 `walkFa34` 调用之后、`fillFa2` 之前调用（`42aad48` 上 `walkFa33` 在 `:129`、`fillFa2` 在 `:130`），标题（`42aad48` `:115`）改为 “…, FA-33, FA-34, FA-35, FA-2”；文件头 FAMA-66 说明行（`42aad48` `:17` 之后）之后加一行 FAMA-67 说明。单个用例超过 60 s 时按 D1134 拆分。步骤（只用键盘）：
  1. 公司页样例目录“打开 FA-35”；页面已填好，地址里已没有 `sample`。
  2. 核对 500,000.00、125,000.00、375,000.00、37,500.00、337,500.00。
  3. Enter 打开 ✦：演示回答引用 500,000.00 与 375,000.00，并说“追溯重述”。Esc 关闭，焦点回 ✦。
  4. B 改为 800,000（用例 a）：D 为 −300,000.00，论断为前期利润少计。
  5. “差错是否重要”改为“否”（此时为用例 c2）：D 仍为 −300,000.00，R、U 为 0.00，论断为本期更正。
  6. 清空 B：结果区无旧结果，✦ 为 `blocked`。
  - 390 px 矩阵：w1 中文 / 红、w2 英文 / 绿、w4 中文 / 绿。金额比较按 D1228 调用 `money()`，不改 `textbook-walkthrough.ts`。
- **HTTP 端到端**（`infra/test/http/ai-interpret-fa-s72-error-correction.test.ts`）：样例、a–f（含 c2、c3）得到完整回答且只含对应取值的说法；n1–n3′ → 400，模型调用 0 次；隐私断言同文件。
- **场景测试**：`infra/test/scenarios/textbook/fa35-error-correction.test.ts`，照 FAMA-66 的 `fa34-subsequent-events.test.ts`（它照 `fa33-held-for-sale.test.ts`）。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `42aad48` 计数 |
| --- | --- | --- | --- |
| P1 | 见“现状缺口”P1 | 没有已有实现；新标识符未被占用 | 0 |
| P2 | `git grep -n -I -e "追溯重述" -e "以前年度损益调整" -e "年初留存收益" -e "CAS 28" -e "restatement" <rev> -- packages docs/user` | 措辞不冲突 | 0（FAMA-66 合并后 `以前年度损益调整` 的行都属 FA-34，逐条分类） |
| P3 | `git grep -n -e "toHaveLength(61)" -e "样例共 61" -e "61 行" -e "目录 61" <rev> -- packages docs/user scripts` | 样例数 61 → 62，逐条分类 | 在 FAMA-66 合并后的实际 base 上统计；`42aad48` 上 61 尚未出现，为 0（预期 FAMA-66 后为 `demo-textbook.test.ts` 样例数行、`teaching-samples.md` 两行、`ui-guide.md` 一行） |
| P4 | `git grep -c -e "subsequent-events" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录 FA 末项（FA-34）与导航位置（“负债与权益”子组末项） | 0（FA-34 未合并）；PR 在实际 base 上重跑，逐文件回应 |
| P5 | `git grep -c -e "FA-34" <rev> -- packages/infra/test` | 教材契约顺序串、分组表与 FA 走查标题 | 0（FA-34 未合并）；PR 在实际 base 上重跑，逐文件回应 |

- **计数命令**（在实际 base 上重跑）：

  | 计数 | `42aad48` | FAMA-66 合并后 | 本项合并后 | 命令 |
  | --- | --- | --- | --- | --- |
  | 样例 | 60（FA 33） | 61（FA 34） | 62（FA 35） | `demo-textbook.test.ts`（`42aad48` `:176`）；契约上限 `demo-textbook.ts:138` `.max(100)` 不触及 |
  | ✦ 范围 | 85 | 86 | 87 | `git --no-pager grep -c "kind: z.literal(" <rev> -- packages/core/src/contracts/ai-interpret.ts` |
  | 导航 | 81 | 82 | 83 | `git --no-pager grep -c "{ to: " <rev> -- packages/web/src/app/navigation.ts` |
  | 迁移 | 039 | 039 | 039 | — |

- 若 UI-18 第 6 步（D1264）或其他项先合并改了上述计数或行号，rebase 时按实际 base 重跑并在 PR 写明。

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateErrorCorrection(" -e "errorCorrectionClaims(" <head> -- packages/web/src` 及输出。预期：页面的结果所有者只调用一次计算函数；`packages/web/src` 中 `errorCorrectionClaims(` 为 0 处。

## 冲突域

- **专属文件**：页面 `web/src/error-correction/`；契约 `core/src/contracts/error-correction*.ts`（`error-correction`、`-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；应用层 `core/src/application/error-correction.ts` 与 `ai-interpret-scopes/error-correction.ts`；演示 `infra/src/demo-ai-error-correction.ts`；标签 `web/src/ai-interpret/interpret-labels-error-correction.ts`；样例 `core/src/textbook/fa35-error-correction.ts`、`fa35-error-correction-contrasts.ts`、`figures-fa35.ts`、`error-correction-types.ts`；D990 用例文件、走查、HTTP、场景与页面测试。
- **教材共享面**：每处都在 FA-34 之后追加（FAMA-66 合并后 FA-34 为 FA 末项）。下列行号是 `42aad48` 上 FA-33（FAMA-66 的插入点）所在行；**FAMA-66 合并后，在 FA-34 的对应行之后追加；开工时在实际 base 上重验行号**：
  - `packages/core/src/textbook/catalogue.ts`：路由联合 `:111–112` 以 `| "/held-for-sale";` 结束，FAMA-66 在其后加 FA-34；本项在 `| "/subsequent-events"` 之后加 `// FAMA-67 (D1263): FA-35 alone; appended after FA-34.` 与新路由（`;` 移到新行）；ID 顺序表 `"FA-33"`（`:196`，表在 `:197` 结束）之后的 `"FA-34"` 之后加 `"FA-35"`。
  - `packages/core/src/textbook/catalogue-fa.ts`：fa33 导入 `:37`、`fa33Figures` 导入、条目 `:225–230`（数组在 `:231` 结束）——各在 FA-34 的对应行之后。样例的 `references` 用 `{ book: "cpa-kuaiji", chapters: ["会计政策、会计估计变更和差错更正"] }`（照 `packages/core/src/textbook/fa33-held-for-sale.ts:88`）。
  - `packages/core/src/textbook/index.ts`：FA-33 导出块 `:452–464`，FAMA-66 在其后加 FA-34 块；本项在 FA-34 块之后。
  - `packages/core/src/contracts/demo-textbook.ts`：`:118–119`（FA-33）之后的 FA-34 之后，枚举在 `:120` 结束。
  - `packages/web/src/app/routes.ts`：`:85`（held-for-sale）之后的 subsequent-events 之后、`:86`（costing-postings）之前；`packages/web/src/app/lazy-pages.ts`：`:168`（HeldForSale）之后的 SubsequentEvents 之后。
  - `packages/web/src/app/navigation.ts`：**只加一行** `{ to: "/error-correction" }`，加在“负债与权益”子组（`:100–108`）中 FAMA-66 新加的 `/subsequent-events` 之后（它在 `/debt-restructuring` `:107` 之后），子组链接表结束之前。标签键由路径推出为 `shell.errorCorrection`。
  - `packages/web/src/ui/labels.ts`：`shell.errorCorrection` 加在中文 `shell.subsequentEvents`（FAMA-66 加在 `shell.heldForSale` `:112` 之后）、英文 `shell.subsequentEvents`（加在 `:257` 之后）之后，值为“前期差错更正” / “Prior-period error correction”。
  - `packages/infra/test/http/demo-textbook.test.ts`：顺序串 `:75` 中 FA-34 之后加 “FA-35”；路由表 `:162`（FA-33）之后的 FA-34 行之后加 `["FA-35", "/error-correction"]`；样例数行（`:176`，FAMA-66 后为 61）改为 62；分组表 `:218`（FA-33）之后的 FA-34 行之后加 `["FA", "会计政策、会计估计变更和差错更正", ["FA-35"]]`（按 D1257 ⑤，位置以 `textbookSampleGroups` 实际输出为准）；来源表 `:453` 之后的 FA-34 行之后加 `["FA-35", "/error-correction", "/error", "FAMA-67"]`。
  - 用户文档：`docs/user/teaching-samples.md` 在 FAMA-66 的“FAMA-66 起样例共 61 个”（加在 `:86` 后）之后加“FAMA-67 起样例共 62 个”，目录行（`:88`，FAMA-66 后为 61 行）改为 62 行并补“FAMA-66 时是 61 行”，表格在 FA-34 行（加在 `:155` FA-33 之后）之后加 FA-35 行（入口“侧栏‘财务会计专题’ → ‘负债与权益’ → ‘前期差错更正’，排在资产负债表日后事项之后”）；`docs/user/ui-guide.md` 在 FAMA-66 的行（加在 `:208` 之后）之后加一行；`docs/user/ledger.md` 在 FAMA-66 的 `## 资产负债表日后事项（FA-34，S72）` 节（加在持有待售资产节 `:304–313` 之后）之后、`## 成本结转过账（GL-COST-01，v0.36.0）`（`42aad48` `:314`）之前加 `## 前期差错更正（FA-35，S72）`；`docs/user/README.md:12` 总账行在 FA-34 之后加“前期差错更正计算器（FA-35）”。
- **共用文件**（只追加）：上节“登记”表各文件、`demo-answer-cases.ts`、`demo-answer-search-scopes.ts`、`textbook-walkthrough-samples.ts`、FA 走查慢测、`docs/user/ai.md`；contracts 子路径三处登记，各在末项之后（`42aad48` 上末项为 financial-leverage，FAMA-66 后为 subsequent-events）：`packages/core/package.json`（`./textbook` 在 `:165`，之前追加）、`scripts/check-boundaries-data.mjs`（两张表末项在 `:206–208` 与 `:354–356`）、`packages/core/test/package-exports.test.ts`（末项在 `:165–167`）；新子路径为 `error-correction`、`error-correction-claims`、`error-correction-schema`。
  - 导航与路由基线：`packages/web/test/App.test.tsx` “负债与权益”子组列表（`:456` 起）中 FAMA-66 在 `shell.debtRestructuring`（`:463`）之后加的 `shell.subsequentEvents` 之后加一行；`packages/web/test/app-route-table-baseline.ts` 路由表照 FAMA-66 在末个计算器项之后追加，导航表在 FAMA-66 的 subsequentEvents 项（加在 debtRestructuring 项 `:627–633` 之后）之后、`shell.nav.revenueTax` 项（`:634–636` 起）之前加一项。
- **与 ① FAMA-66**：按 D1261，串行，本项在它合并后开工，不并行。凡写“在 FA-34 的对应行之后”的位置，都以实际 base 为准。本项不改 FA-34 的页面、契约与测试。
- **与 ④ UI-18 第 6 步**：按 D1264 并行。UI-18 第 6 步只改管理会计“成本核算”子组的页面、其测试与 CSS，不改 `navigation.ts`、教材共享面与 `ai-interpret/**` 登记。唯一共用文件是 `scripts/test-shard-weights.json`：两项都只在文件末尾另起自己新文件的键，不改已有键（`42aad48` 上末键在 `:1012`，文件在 `:1013` 结束；FAMA-66 与 UI-18 第 5 步合并后末键会变，以实际 base 为准）；FA 走查键（`42aad48` `:287`）只由本项按实测更新；后合并者 rebase。
- **与 ⑤ FAMA-68**：MA-28 股利政策，按 D1265 同属教材共享面，**串行**，本项合并后才开工；FAMA-68 的首屏开工门槛按本项合并后的实测首屏判断（`S72.md:33`）。
- **不改**：`web/src/ai-interpret/` 共用代码（除追加本页登记）；已有页面，包括 FA-17 利润分配、FA-34 日后调整事项；`textbook-walkthrough.ts`；共享 hook 本身。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例与对照用例 a–f（含 c2、c3）、d1–d3、w1–w4 的 5 个金额与 2 个论断逐值相符；恒等式 T + N = D、追溯重述时 R + U = N、本期更正时 R = U = 0 由性质测试（固定种子）覆盖 | 契约单测 |
| 2 | **字段**：n1–n3、20/21 字符、首尾空白照 FAMA-66；“差错是否重要”未选为 `required`；页面与 schema 互相接受 | 契约单测、组件测试 |
| 3 | **论断**：唯一判定在 `error-correction-claims.ts`；6 个分支各有固定见证（样例、a、b、c、c2、c3） | 契约单测 |
| 4 | **三端措辞**：页面 Claim、演示回答、AI 指令只含“说”的内容，不含“不说”清单中的任一项；Claim 渲染清单中英逐行对应 | 组件测试、演示测试 |
| 5 | **✦ 与 HTTP**：新范围 87 项；严格 5 键；字段错误与非法 `material` → 400、模型调用 0 次；白名单 6 键；隐私断言 | HTTP 测试 |
| 6 | **D990**：搜索覆盖 6 个分支；结构上界与合法实测最大长度在 PR 分列，均 ≤ 1200 | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改、第 i 行；Tab 顺序；Esc 回焦点 | 组件测试 |
| 8 | **换公司重置**：共享 hook；自有延迟加载往返用例（不收起 ✦）；不进共享矩阵 | 组件测试 |
| 9 | **教材共享面**：目录 62 条、分组表新增一行、顺序串、来源表、路由表、导航 83、用户文档同步；P3–P5 逐条回应 | 契约测试、PR 正文 |
| 10 | **导航与搜索**：“负债与权益”子组在资产负债表日后事项之后新增一项；nav-search ±0 | App 测试、bundle 报告 |
| 11 | **走查慢测**：步骤 1–6 与 390 px 矩阵在 CI 通过 | CI 链接 |
| 12 | **D1253 自查**：往返（冷路径 + 已加载路径）与窄屏量测结果附在 PR 正文 | PR 正文 |
| 13 | **PR 正文与耗时**：照 FAMA-64 #13；复算命令原样重跑 | PR 正文 |
| 14 | **独立 QA**：照 FAMA-64 #14，走查样例与 a、b、c、d1、w2，确认“差错是否重要”“追溯重述”“以前年度损益调整”“年初留存收益”“本期损益”说法正确，c 的 R、U 为 0.00 有说明；另验 n1：结果区无旧结果，✦ 不发请求 | QA 回执 |
| 15 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②） | PR 正文 |

## 性能、可读性、R3

- **性能**：纯计算，至多两次整数乘除与舍入；解读请求在服务端 < 50 ms（不含 AI）。
- **预算组成**照 FAMA-66：首屏约 100 B（导航一项 + 路由登记 + 标签键），新路由约 10 KB，公司页目录一行，面板登记一行。`42aad48` 前的最近实测首屏 153,271 B（MA-27 head `d4f8fe9` 的 bundle 报告，run 49817442122）；FAMA-66 合并后首屏会增加（≤ +130 B），**开工时在 FAMA-66 合并后的实际 base 上重测**，本项 +130 B 后须仍 ≥ D1076 ④ 要求的 1,024 B 余量（距上限 154,700 B）；不满足时停下报 TL。
- **预算串**（未列出的项一律须 ±0）：

  ```text
  --first-screen +130 --route src/error-correction/ErrorCorrection.tsx=+20480 --chunk src/error-correction/ErrorCorrection.tsx=+20480 --chunk assets/<页面 CSS>.css=+20480 --route src/companies/Companies.tsx=+128 --chunk src/companies/Companies.tsx=+128 --route src/ai-interpret/interpret-panel.tsx=+450 --chunk src/ai-interpret/interpret-panel.tsx=+450
  ```

  `<页面 CSS>` 先不带预算跑一次读出准确键（预期 `ErrorCorrection`），再带预算跑；两次 run 链接贴进 PR。命令照 FAMA-64。
- **可读性**：照 FAMA-64（函数 ≤ 80 行、嵌套 ≤ 3 层、新文件 ≤ 250 行；计算与论断分文件；热点文件只追加并在 PR 写明，包括 `App.test.tsx`、`textbook/index.ts`、`demo-answer-search-scopes.ts`、`ai-interpret.ts`、`ai-interpret-request.ts`、`app-route-table-baseline.ts`）。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python 整数（金额为分、比例为万分之一）独立复算，只用标准库：

- 脚本：[`FAMA-67-evidence/recompute-fama67.py`](FAMA-67-evidence/recompute-fama67.py)；
- 输出：[`FAMA-67-evidence/recompute-fama67.out.txt`](FAMA-67-evidence/recompute-fama67.out.txt)（Python 3.14.4 生成，54 行，LF 行尾，只含 ASCII）；
- 复跑：在仓库根目录 `python design/tasks/FAMA-67-evidence/recompute-fama67.py > out.txt`，再 `git diff --no-index --ignore-cr-at-eol design/tasks/FAMA-67-evidence/recompute-fama67.out.txt out.txt`，应无差异；随机段种子 `random.Random(67)`；末尾 8 行 `grep 42aad48 …` 由脚本对固定提交 `42aad48` 实跑 `git grep`，与当前 head 无关。
- 随机段只证明 6 个分支都可达，不作测试依据；开发者的单测须独立实现，不复制脚本。

要点（输出原行，略去部分行）：

```text
sample: in material yes B 0.00 C 500,000.00 r 25.00% k 10.00%
    D 500,000.00 T 125,000.00 N 375,000.00 R 37,500.00 U 337,500.00 ('retrospective_restatement', 'profit_overstated')
c immaterial: in material no B 0.00 C 500,000.00 r 25.00% k 10.00%
    D 500,000.00 T 125,000.00 N 375,000.00 R 0.00 U 0.00 ('current_period', 'profit_overstated')
d2 half down D -0.02 r 25: in material yes B 0.02 C 0.00 r 25.00% k 10.00%
    D -0.02 T -0.01 N -0.01 R 0.00 U -0.01 ('retrospective_restatement', 'profit_understated')
cap M 999,999,999.99 -> 14 chars; signed -M -999,999,999.99 -> 15 chars
reached: w1 D = M True ; w1 U = M True ; w2 D = -M True ; w2 T = -M True ; w3 R = M True ; w4 U = -M True
witness ('current_period', 'none') c3
every branch reached: True
grep 42aad48 P1a (zh error correction) | errorCorrection -- packages: 0
grep 42aad48 scopes kind: z.literal( -- ai-interpret.ts: 85
grep 42aad48 nav { to:  -- navigation.ts: 81
```

## 不在范围

- 收入、资产等费用以外的差错；多项差错合并；差错发生在比较期间以前（多期追溯）。
- 追溯重述不切实可行时的处理；会计政策变更与会计估计变更（同章其他内容，以后另立）。
- 应交所得税与递延所得税的拆分；现金流量表；附注披露内容。
- 本期更正时本年盈余公积的提取（FA-17）。
- 报告年度报表报出前发现的差错（属日后调整事项，FA-34）。
- 分录预览、读账、生成凭证、过账；迁移。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1263 | FAMA-67 设计：新增 FA-35 前期差错更正计算器 `/error-correction`（导航“财务会计专题”组“负债与权益”子组、资产负债表日后事项之后；目录 FA 段紧接 FA-34，分组表新章“会计政策、会计估计变更和差错更正”；样例 61 → 62；✦ 范围 86 → 87；导航 82 → 83；迁移 039 不变；FAMA-66 合并后开工）。<br>① 口径：本年发现上一年度的一项费用差错（如漏提折旧）；差错重要则追溯重述，通过以前年度损益调整调整年初留存收益与比较报表相关数字，不重要则计入本期损益、不调整年初留存收益；假定费用可税前扣除，所得税费用随之调整，不拆分应交所得税与递延所得税；<br>② 输入：差错是否重要（是 / 否）与 B、C（0–999,999,999.99）、r、k（0–100.00），字段规则照 FA-34；没有整组规则；5 键严格对象，服务端重算，白名单出站 6 键；<br>③ 计算：D = C − B，T、R 各舍入一次（半分远离零），T + N = D 恒成立；追溯重述时 R + U = N，本期更正时 R = U = 0；<br>④ 论断：`method`（retrospective_restatement / current_period）与 `effect`（profit_overstated / profit_understated / none），在 contracts 子路径 `error-correction-claims.ts` 唯一判定；6 个分支全部可达，各有固定见证；<br>⑤ 宽度：所有显示金额在 [−M, M] 内，最宽 15 字符，上下界可达；<br>⑥ 换公司重置直接用共享 hook，自有延迟加载往返用例、不进共享矩阵；D1253 两项真实 Chrome 自查都适用；<br>⑦ 预算首屏 ≤ +130 B（FAMA-66 合并后重测，余量须仍 ≥ 1,024 B）、新路由 ≤ 20,480 B、公司页 ≤ +128 B、面板 ≤ +450 B、nav-search ±0，其余 ±0；<br>⑧ 与 FAMA-66 串行（其后开工）、与 FAMA-68（D1265）串行（其前）；与 UI-18 第 6 步（D1264）只共用 `scripts/test-shard-weights.json` 且按键分工；需要独立 QA | 设计（PO 提议，TL 已裁定，照提议通过） | 本文；CAS 28《会计政策、会计估计变更和差错更正》；《中级会计实务》会计政策、会计估计变更和差错更正章；D990；D1228；D1253；D1255；D1257；D1261 |
