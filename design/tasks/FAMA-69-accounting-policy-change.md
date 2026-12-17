# FAMA-69 会计政策变更：追溯调整法与未来适用法（FA-36）

- 来源：[S73](S73.md) 有序 Backlog ②（`S73.md:44`，D1268 裁定排序与冲突域）；设计决定 D1271（PO 提议，本书内容待 TL 裁定与评审）。与 ① UI-22、③ UI-18 第 7 步可并行（`S73.md:51`），④ UI 收尾在 ①②③ 全部合并后才开工（`S73.md:52`）。
- 基线：main `6c55a3c`。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。①③ 不改教材共享面与解读登记，但可能先合并并改 `scripts/test-shard-weights.json` 的末键行号，所以**开工与 rebase 时须在实际 base 上重核全部行号**；不符时停下报 PO。
- **开工条件**：本书经 TL 裁定（D1271）；当时 main 的 bundle 报告上首屏距上限 154,700 B 的余量 ≥ 1,154 B（D1076 ④ 的 1,024 B + 本项 130 B）。现值：首屏 153,467 B（`docs/release/v0.47.0-release-notes.md:28`，run 49891717556），余量 1,233 B，满足；① UI-22 与 ③ 预算首屏 ±0（`S73.md:67`、`:69`），不影响本门槛，但以开工时实测为准。
- 只计算，不过账，不加迁移（D685；迁移仍为 039，`packages/infra/migrations/sqlite/039-accruals.sql`）。独立 QA：**需要**（新页面、新样例、新解读范围；`S73.md:44`）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 追加的 DoD 项 ②③④、D1228、D1230、D1231 与 D1253 ①②（本页改动 UI，两项真实 Chrome 自查**都适用**，见“D1253 自查”）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-69-accounting-policy-change.md` @ `<main 上的提交>`”（规则 22）。
- 样例按钮用统一措辞：“载入教学样例 FA-36” / “Load teaching sample FA-36”。
- **结构照 FAMA-67**：见 [FAMA-67 任务书](FAMA-67-error-correction.md)（FA-35 前期差错更正，同属 CAS 28 一章，是本项最近的样板），下文只写本项与它的不同之处。凡本文没写的做法，一律照 FAMA-67 的对应小节（它又照 FAMA-66 / FAMA-64）：字段规范化、20 字符规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式、三端措辞的验收方式、复算脚本的入库方式、bundle 取证方式、验收 #13–#15 的写法。FA-35 的合并实现（`packages/web/src/error-correction/ErrorCorrection.tsx`、`packages/core/src/contracts/error-correction*.ts`）是代码样板；[FAMA-68 任务书](FAMA-68-dividend-policy.md)是最近的登记顺序样板（`dividendPolicy` 是 `6c55a3c` 上各登记处的末项）。
- **与 FAMA-67 的主要不同**：
  - **三个金额都可为负**（上年以前各年、上年、本年的税前利润差异 = 新政策 − 原政策），字段规则照带号字段的先例 `packages/core/src/contracts/fx-statement-translation-fields.ts:43–46`、`:61–66`、`:90–92`，不照 FA-35 的非负字段。
  - **累积影响数**是两期（上年以前各年、上年）税后差异之和，所以 C、R、U 的界是 [−2M, 2M]，**最宽 17 字符**（FA-35 为 15）；见“宽度”。
  - 三个论断（`method`、`cumulative`、`current`）；`method × cumulative` 8 格中 4 格不可达（未来适用法 ⇔ `not_determined`），`method × current` 6 格全部可达；见“论断清单”。
  - 未来适用法下前 5 行结果显示“不计算”（值为 `null`），不是 0.00；R、U 照 FA-35 本期更正的做法显示 0.00。
  - 其余（两个百分比字段、每步一次舍入、没有整组规则、没有 `invalid` 状态、✦ 没有 `outOfScope`、共享换公司重置 hook、页面结构）与 FAMA-67 相同。

## 来由

- **难点**：会计政策变更是教材“会计政策、会计估计变更和差错更正”章的另一考点，学生常错在三处：一是不先判断累积影响数能否切实可行地确定，就一律追溯；二是累积影响数漏扣所得税，或把本年的差异也算进累积影响数；三是累积影响数调整年初留存收益时不按法定比例拆出盈余公积。
- **现状缺口**（命令与计数由复算脚本在 `6c55a3c` 上实跑，见“复算”）：
  - P1：`git grep -n -I -e "累积影响数" -e "policyChange" -e "accountingPolicy" 6c55a3c -- packages` 为 0 行；`git grep -n -I -i -e "accounting-policy" -e "policy-change" -e "FA-36" -e "追溯调整法" -e "未来适用法" 6c55a3c -- packages scripts docs` 为 0 行；`-i -w fa36` 为 0；`packages` 中 `"/accounting` 为 0。没有已有实现，新标识符与路由前缀未被占用。
  - P2：`会计政策变更` 在 `packages` 与 `docs/user` 共 6 行，**不只**是 `S73.md:44` 提到的投资性房地产一处：
    - `packages/core/src/contracts/investment-property-claim-text.ts:38` 与 `docs/user/ledger.md:250`：FA-27 的固定说明“由成本模式转为公允价值模式，按会计政策变更处理”。本项的样例正是这一转换（见“先例”），措辞一致，不冲突。
    - `docs/user/ledger.md:326`：FA-35 说明“不涉及……会计政策变更”。本项合并后该句仍然成立（FA-35 页面仍不涉及），**不改**。
    - FA-35 的“不说”清单三处：`packages/core/test/application/error-correction-interpret.test.ts:56`、`packages/infra/test/support/demo-answer-cases-error-correction.ts:17`（英文含 `policy change`、`impracticable`）、`packages/web/test/error-correction-claims.test.tsx:54`。三处都只断言 **FA-35 自己的**回答与 Claim（`demo-answer-cases-error-correction.ts:10–13` 注释写明是 `errorCorrection` 范围的用例），不扫描其他范围，所以本项**不改**它们；反过来，本页的“不说”清单包含 FA-35 的说法（追溯重述、前期差错、以前年度损益调整），两页各守各的边界。注意 FA-35 禁止 `不切实可行` / `impracticable`，而本页的判据句必须说“不能切实可行地确定” / “impracticable”——这是两页口径的分界，不是冲突。
  - `追溯调整` 在 `packages` 与 `docs/user` 共 4 行，含义都不同：`docs/user/ledger.md:207` 与 `packages/web/src/earnings/earnings-per-share-labels.ts:39`（每股收益的股票分割追溯调整）；`packages/core/test/application/share-based-payment-interpret.test.ts:85` 与 `packages/infra/test/support/demo-answer-cases-share-based-payment.ts:23`（FA-29 的“不说”清单，只断言 FA-29 自己的回答）。不冲突，不改。
- **先例**：
  - FA-35 前期差错更正（FAMA-67，`/error-correction`，`packages/web/src/app/navigation.ts:109`）讲同章的差错更正：所得税影响 → 净影响 → 年初盈余公积 / 未分配利润的拆分做法与本页相同，本页照用其舍入与拆分约定（R = round(C × k)，U = C − R），但不共用代码（两页的输入与论断不同）。
  - FA-27 投资性房地产（`/investment-property`，`packages/web/src/app/navigation.ts:76`）的“累计差额”= 公允价值 − 成本模式账面价值（`docs/user/ledger.md:250`），正是本页样例中“由成本模式转为公允价值模式”时的税前累积差异；本页口径中提一句可到 FA-27 查逐年对照，**不改** FA-27 的页面、契约与测试，也不加跨页链接组件（只在固定说明里写页面名）。

## 设计

### 口径（页面固定说明）

- 本年年初起变更一项会计政策（例如投资性房地产由成本模式改为公允价值模式）。以“新政策 − 原政策”给出三段**税前利润差异**：上年以前各年合计 A0、上年 A1、本年 A2；正数表示新政策下利润更高。
- **判据**（CAS 28）：累积影响数**能切实可行地确定** → **追溯调整法**：视同新政策一直采用，以累积影响数调整本年年初留存收益，并调整比较报表（上年数）的相关数字；**不能切实可行地确定** → **未来适用法**：新政策只用于变更当期及以后，不计算累积影响数，年初留存收益不调整。
- **累积影响数** = 以前各年（A0、A1 两段）税前利润差异扣除所得税影响后的合计；本年的差异 A2 不进累积影响数，计入本年损益。
- 假定差异全部计入损益、所得税按单一税率计算；应交所得税与递延所得税之间如何拆分不在本页范围，只给所得税影响的净额。
- 追溯调整法下，累积影响数按法定盈余公积比例调整年初盈余公积，其余调整年初未分配利润（同 FA-35）。未来适用法下 R、U 为 0.00。

### 输入

| 键 | 中文标签 | 英文标签 | 缩写 | 取值 |
| --- | --- | --- | --- | --- |
| `practicable` | 累积影响数能否切实可行地确定 | Cumulative effect practicably determinable | — | `yes` / `no`（下拉：能 / 不能；初始为“请选择”，未选为 `required`） |
| `earlierDifference` | 上年以前各年税前利润差异（新 − 原） | Profit before tax difference, earlier years (new − old) | A0 | −999,999,999.99 – 999,999,999.99，至多两位小数 |
| `priorDifference` | 上年税前利润差异（新 − 原） | Profit before tax difference, prior year (new − old) | A1 | 同 A0 |
| `currentDifference` | 本年税前利润差异（新 − 原） | Profit before tax difference, this year (new − old) | A2 | 同 A0 |
| `taxRate` | 所得税税率（%） | Income tax rate (%) | r | 0–100.00，至多两位小数 |
| `reserveRate` | 法定盈余公积提取比例（%） | Statutory surplus reserve rate (%) | k | 0–100.00，至多两位小数 |

- 金额字段规则照带号先例 `packages/core/src/contracts/fx-statement-translation-fields.ts`（上界 `:43`、正则 `:46` `/^-?\d+(?:\.\d{1,2})?$/u`、带号解析 `:61–66`、上下界 `:90–92` 判 `out_of_range`）；百分比字段与 `practicable` 下拉照 FA-35 `packages/core/src/contracts/error-correction-fields.ts`（字段表 `:10–16`、选项 `:22`、20 字符 `:32`、`MAX_RATE` `:39`、正则 `:41`、下拉规则 `:49–52`、数字规则 `:54–59`）。
- `practicable` 只接受 `yes` / `no`；线上其他值 → 400。
- **六个字段始终必填**，包括未来适用法下的 A0、A1（照 FA-35：本期更正时 k 照常显示并校验，见 FAMA-67“规则 24、26”）。理由：改下拉不改变字段集合（规则 24、26），回到“能”时不丢已填值。未来适用法下 A0、A1 仍必填（PO 定，见“决定”D1271 ⑨）。
- **没有整组规则**：A0、A1、A2 的符号与大小任意，r、k 在界内任意，都能计算。

### 计算

以分为单位（整数分），`r`、`k` 以万分之一为单位：

```text
T2 = round(A2 × r / 10000)       本年所得税费用影响（随 A2 带号）
N2 = A2 − T2                     本年净利润影响
practicable = yes（追溯调整法）：
    T0 = round(A0 × r / 10000)   上年以前各年所得税影响
    N0 = A0 − T0                 上年年初留存收益调整（以前各年税后差异）
    T1 = round(A1 × r / 10000)   上年所得税费用调整
    N1 = A1 − T1                 上年净利润调整
    C  = N0 + N1                 累积影响数 = 本年年初留存收益调整
    R  = round(C × k / 10000)    本年年初盈余公积调整
    U  = C − R                   本年年初未分配利润调整
practicable = no（未来适用法）：
    T0 = N0 = T1 = N1 = C = null（不计算）；R = U = 0
round = 半分远离零（packages/core/src/contracts/exact-decimal.ts:4–11 的 roundedUnits；格式化用 :13–20 的 fixed）
恒有 T0 + N0 = A0、T1 + N1 = A1、T2 + N2 = A2；追溯调整法时 R + U = C
```

- 每个 T 各舍入一次，C 由已舍入的 N0、N1 相加，不对 A0 + A1 整体再算一次税（教材逐年列示，两种算法可差 1 分；用例 d 系列只取单段非零，避免歧义）。

### 样例 FA-36

甲公司一项投资性房地产原按成本模式计量：上上年年初取得，成本 6,000,000.00，按 20 年直线法计提折旧（每年 300,000.00），无残值；上上年末、上年末、本年末公允价值分别为 6,400,000.00、6,600,000.00、6,500,000.00。本年 1 月 1 日起改为公允价值模式，累积影响数能切实可行地确定。所得税税率 25%，法定盈余公积 10%。

| 项目 | 值 |
| --- | --- |
| 累积影响数能否切实可行地确定 | 能 |
| A0 上年以前各年差异 | 700,000.00（公允价值变动 400,000 + 冲回折旧 300,000） |
| A1 上年差异 | 500,000.00（200,000 + 300,000） |
| A2 本年差异 | 200,000.00（−100,000 + 300,000） |
| r | 25.00% |
| k | 10.00% |
| T0 上年以前各年所得税影响 | 175,000.00 |
| N0 上年年初留存收益调整 | 525,000.00 |
| T1 上年所得税费用调整 | 125,000.00 |
| N1 上年净利润调整 | 375,000.00 |
| C 累积影响数 | 900,000.00 |
| R 本年年初盈余公积调整 | 90,000.00 |
| U 本年年初未分配利润调整 | 810,000.00 |
| T2 本年所得税费用影响 | 50,000.00 |
| N2 本年净利润影响 | 150,000.00 |
| 论断 | 追溯调整法；累积影响数调增；本年净利润增加 |

教材式读法：上年末公允价值 6,600,000 与成本模式账面价值 5,400,000 之差 1,200,000 即 A0 + A1（也是 FA-27“累计差额”的上年末值）；扣所得税 300,000 后累积影响数 900,000，年初盈余公积增 90,000、年初未分配利润增 810,000。分录（借投资性房地产—成本/—公允价值变动、投资性房地产累计折旧，贷投资性房地产、递延所得税负债、盈余公积、利润分配—未分配利润）只作教学说明，页面不生成凭证。

### 对照用例

| 用例 | 改动（其余同样例） | T0 / N0 / T1 / N1 / C / R / U / T2 / N2 | 论断 method；cumulative；current |
| --- | --- | --- | --- |
| a | A0 = −900,000、A1 = 100,000 | −225,000.00 / −675,000.00 / 25,000.00 / 75,000.00 / −600,000.00 / −60,000.00 / −540,000.00 / 50,000.00 / 150,000.00 | 追溯；调减；增加 |
| b | A1 = −700,000 | 175,000.00 / 525,000.00 / −175,000.00 / −525,000.00 / 0.00 / 0.00 / 0.00 / 50,000.00 / 150,000.00 | 追溯；无；增加 |
| b2 | A0 = A1 = A2 = 0 | 全 0.00 | 追溯；无；无 |
| c | 能否确定 = 不能 | 不计算 ×5 / 0.00 / 0.00 / 50,000.00 / 150,000.00 | 未来适用；不追溯；增加 |
| c2 | 不能、A2 = −200,000 | 不计算 ×5 / 0.00 / 0.00 / −50,000.00 / −150,000.00 | 未来适用；不追溯；减少 |
| c3 | 不能、A2 = 0 | 不计算 ×5 / 0.00 / 0.00 / 0.00 / 0.00 | 未来适用；不追溯；无 |
| e | r = 0、k = 0 | 0.00 / 700,000.00 / 0.00 / 500,000.00 / 1,200,000.00 / 0.00 / 1,200,000.00 / 0.00 / 200,000.00 | 追溯；调增；增加 |
| f | r = 100 | 700,000.00 / 0.00 / 500,000.00 / 0.00 / 0.00 / 0.00 / 0.00 / 200,000.00 / 0.00 | 追溯；无；无（A2 ≠ 0 但 N2 = 0） |
| g | A2 = −200,000 | 同样例前 7 项 / −50,000.00 / −150,000.00 | 追溯；调增；减少 |
| d1 | A0 = 0.02、A1 = A2 = 0 | 0.01 / 0.01 / 0 / 0 / 0.01 / 0.00 / 0.01 / 0 / 0 | 追溯；调增；无（T0 恰为半分，进位） |
| d2 | A0 = −0.02、A1 = A2 = 0 | −0.01 / −0.01 / 0 / 0 / −0.01 / 0.00 / −0.01 / 0 / 0 | 追溯；调减；无（负半分远离零） |
| d3 | A0 = 0.01、A1 = A2 = 0、r = 33.33 | 0.00 / 0.01 / 0 / 0 / 0.01 / 0.00 / 0.01 / 0 / 0 | 追溯；调增；无（不足半分，舍去） |
| d4 | A0 = 0.01、A1 = A2 = 0、r = 0、k = 50 | 0 / 0.01 / 0 / 0 / 0.01 / 0.01 / 0.00 / 0 / 0 | 追溯；调增；无（R 半分进位） |
| d5 | A0 = −0.01、A1 = A2 = 0、r = 0、k = 50 | 0 / −0.01 / 0 / 0 / −0.01 / −0.01 / 0.00 / 0 / 0 | 追溯；调减；无（R 负半分） |
| d6 | A0 = A1 = 0、A2 = 0.02 | 0 ×7 / 0.01 / 0.01 | 追溯；无；增加（T2 半分进位） |
| w1 | A0 = A1 = A2 = M、r = 0、k = 0 | 0 / M / 0 / M / 2M / 0 / 2M / 0 / M | 追溯；调增；增加 |
| w2 | A0 = A1 = A2 = −M、r = 0、k = 100 | 0 / −M / 0 / −M / −2M / −2M / 0 / 0 / −M | 追溯；调减；减少 |
| w3 | A0 = A1 = A2 = −M、r = 100 | −M / 0 / −M / 0 / 0 / 0 / 0 / −M / 0 | 追溯；无；无 |
| w4 | A0 = A1 = −M、A2 = 0、r = 0、k = 0 | 0 / −M / 0 / −M / −2M / 0 / −2M / 0 / 0 | 追溯；调减；无 |
| n1 | A0 清空；或“能否确定”为“请选择” | `required`，无结果 | — |
| n2 | A0 = 1000000000；或 A0 = −1000000000；或 r = 100.01 | `out_of_range`，无结果 | — |
| n3 | A0 = 700000.001 | `invalid`，无结果 | — |
| n3′ | 线上 `practicable: "maybe"`；或多一个键 | 400，模型调用 0 次 | — |

M = 999,999,999.99；2M = 1,999,999,999.98。c 系列的教学说明：未来适用法下不计算累积影响数，前 5 行显示“不计算”，R、U 为 0.00 不是遗漏：年初留存收益不调整。半分三例按“防止打回”（`S73.md:81`）：d1 半分进位、d2 负半分远离零、d3 不足半分舍去；d4–d6 另证 R 与 T2 的同一规则。

### 宽度

- 每段金额 |A0|、|A1|、|A2| ≤ M；0 ≤ r、k ≤ 1 使 |T| ≤ |A|、|N| ≤ |A|，同号或为 0：T0、N0、T1、N1、T2、N2 无符号 14 字符，带负号 15 字符。
- C = N0 + N1 ∈ [−2M, 2M]，|R|、|U| ≤ |C|：无符号 `1,999,999,999.98` 16 字符，带负号 `-1,999,999,999.98` **17 字符**；上下界由 w1（C、U = 2M）、w2（C、R = −2M）、w4（U = −2M）达到（复算输出 `reached:` 行与 `cap 2M` 行）。随机段 20,000 组都在各自的界内（`every random amount within its cap` 行）。
- 结果表金额列按 17 字符设计；390 px 量测见“D1253 自查”。

### 论断清单（规则 19、23、27、31）

- `method`：`retrospective_application`（能确定 = 能）/ `prospective_application`（= 不能）。
- `cumulative`：`increase`（C > 0）/ `decrease`（C < 0）/ `none`（C = 0）/ `not_determined`（未来适用法）。
- `current`：`increase`（N2 > 0）/ `decrease`（N2 < 0）/ `none`（N2 = 0，包括 r = 100 而 A2 ≠ 0 的用例 f）。
- 分支格（复算输出 `witness` 行）：

  | method \ cumulative | increase | decrease | none | not_determined |
  | --- | --- | --- | --- | --- |
  | retrospective_application | 样例、e、g、d1、d3、d4、w1 | a、d2、d5、w2、w4 | b、b2、f、d6、w3 | 不可达 |
  | prospective_application | 不可达 | 不可达 | 不可达 | c、c2、c3 |

  | method \ current | increase | decrease | none |
  | --- | --- | --- | --- |
  | retrospective_application | 样例、a、b、e、d6、w1 | g、w2 | b2、f、d1–d5、w3、w4 |
  | prospective_application | c | c2 | c3 |

  4 个不可达格由定义排除（`not_determined` ⇔ 未来适用法），随机段（种子 69，20,000 组）也为 0；其余 4 + 6 格全部 > 0（`random seed 69` 行）。D990 搜索以 `method × cumulative × current` 的 4 × 3 = 12 个可达组合为分支。
- **三端措辞**（页面 Claim、演示回答、AI 指令同义）：
  - 说：判据是累积影响数能否切实可行地确定；能确定时采用追溯调整法，调整本年年初留存收益与比较报表相关数字；不能确定时采用未来适用法，不计算累积影响数、不调整年初留存收益；累积影响数（税后）及其盈余公积、未分配利润两部分；本年税前利润、所得税费用、净利润的影响；上年以前各年与上年的所得税影响。
  - 不说：前期差错、追溯重述、以前年度损益调整（FA-35 的说法）；会计估计变更；应交所得税与递延所得税的拆分；现金流量表；附注披露的内容；比较报表逐项重述的金额；新政策是否“更好”或变更的理由是否成立；采用公允价值模式的条件判断（FA-27 的固定说明已写）；未来适用法下的“累积影响数为”某金额、“调增 / 调减年初留存收益”；追溯调整法下的“不追溯”。
- **单一判定**：三个论断只在 contracts 子路径 `accounting-policy-change-claims.ts` 判定；页面、演示、应用层都调用它（规则 31）。`packages/web/src` 中不出现 `accountingPolicyChangeClaims(`（见“调用点”）。
- **Claim 渲染清单**：按 D1253 ②，句子在 `accounting-policy-change-claim-text.ts`（照 `packages/core/src/contracts/error-correction-claim-text.ts`：中文 `:25–43`、英文 `:45–64`、论断函数 `:72–87`），中英同义。下表即复算脚本中计长度的原文：

  | 分支 | 中文 | 英文 |
  | --- | --- | --- |
  | method = retrospective_application | 累积影响数能切实可行地确定，采用追溯调整法：调整本年年初留存收益和比较报表相关数字。 | The cumulative effect is practicable, so the change is applied retrospectively: opening retained earnings and comparatives are adjusted. |
  | method = prospective_application | 累积影响数不能切实可行地确定，采用未来适用法：不计算累积影响数，年初留存收益不调整。 | The cumulative effect is impracticable, so the change is applied prospectively: no cumulative effect is computed and opening retained earnings are not adjusted. |
  | cumulative = increase | 累积影响数（税后）为 {C}，本年年初留存收益调增，其中盈余公积 {R}、未分配利润 {U}。 | The cumulative effect after tax is {C}, raising opening retained earnings: surplus reserve {R}, undistributed profit {U}. |
  | cumulative = decrease | 累积影响数（税后）为减少 {C}，本年年初留存收益调减，其中盈余公积 {R}、未分配利润 {U}。 | The cumulative effect after tax is a reduction of {C}, lowering opening retained earnings: surplus reserve {R}, undistributed profit {U}. |
  | cumulative = none | 累积影响数为 0.00，年初留存收益不调整。 | The cumulative effect is 0.00; opening retained earnings are not adjusted. |
  | cumulative = not_determined | 以前各年的差异不追溯。 | Earlier years' differences are not carried back. |
  | current = increase | 本年税前利润增加 {A2}，所得税费用增加 {T2}，净利润增加 {N2}。 | This year profit before tax rises by {A2}, tax expense by {T2} and net profit by {N2}. |
  | current = decrease | 本年税前利润减少 {A2}，所得税费用减少 {T2}，净利润减少 {N2}。 | This year profit before tax falls by {A2}, tax expense by {T2} and net profit by {N2}. |
  | current = none | 本年净利润不受影响。 | This year's net profit is unaffected. |

  {C}、{R}、{U}、{A2}、{T2}、{N2} 都用页面金额格式的**绝对值**（方向由“调增 / 调减”“增加 / 减少”表达）；decrease 时 R、U 与 C 同号或为 0（R = round(C × k)），所以取绝对值不会改变含义。`current = increase` 时 T2 可为 0.00（r = 0，用例 e），句子照说“所得税费用增加 0.00”，PO 接受，不另设分支。
- **中英教学段**（教学开关开时追加，3 句，逐句同义；PR 附对照表，照 FAMA-64“中英教学段对照”）：

  | # | 中文 | 英文 |
  | --- | --- | --- |
  | 1 | 累积影响数能切实可行地确定时采用追溯调整法，否则采用未来适用法。 | Retrospective if the cumulative effect is practicable, otherwise prospective. |
  | 2 | 累积影响数是以前各年税前利润差异的税后合计，调整本年年初留存收益，分为盈余公积与未分配利润。 | The cumulative effect, earlier years' after-tax differences, adjusts opening retained earnings (surplus reserve and undistributed profit). |
  | 3 | 本页只给所得税影响净额，假定差异全部计入损益。 | Net tax effect only; all differences go through profit or loss. |

### 结果 JSON 与 ✦ `accountingPolicyChange`

- **新范围** `accountingPolicyChange`：追加在 `packages/core/src/contracts/ai-interpret.ts` 的末项 `dividendPolicy`（`:367–371`，数组在 `:372` 结束）之后；FA-35 `errorCorrection` 在 `:362–366`。`kind: z.literal(` 在 `6c55a3c` 共 88 项，本项合并后 89。回答上限 `:382` 为 1200 字符。
- **线上 `input`**：`core/src/contracts/accounting-policy-change-schema.ts`，恰好 6 键的严格对象，值都是字符串。多键、少键、字段错误 → 400，模型调用 0 次（没有 200 + `invalid` 的路径）。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 10 键：`earlierTaxEffect`（T0）、`priorOpeningAdjustment`（N0）、`priorTaxEffect`（T1）、`priorNetProfitAdjustment`（N1）、`cumulativeEffect`（C）——这 5 键在未来适用法下为 `null`，否则为 `fixed(cents, 2)` 的带号字符串；`surplusReserveAdjustment`（R）、`retainedEarningsAdjustment`（U）、`currentTaxEffect`（T2）、`currentNetProfitEffect`（N2）（带号字符串）；`claims`（恰好 3 键）。
- **演示回答**（`infra/src/demo-ai-accounting-policy-change.ts`，照 `packages/infra/src/demo-ai-error-correction.ts`）：开头句同 FA-35（`:15–18`）；正文 = 事实句 + 三条 Claim（调用 claim-text，同页面）+ 变化句（只在追溯调整法时）；教学开关开时由 `packages/infra/src/demo-ai-interpret.ts:209–220` 追加 `"\n\n" + 原理段`。金额用 `demoAmount`（`packages/infra/src/demo-ai-variance.ts:28–34`，带号时用 U+2212）。
  - 事实句：中文“累积影响数能切实可行地确定：是 / 否；税前利润差异：上年以前各年 {A0}，上年 {A1}，本年 {A2}；所得税税率 {r}%，盈余公积提取比例 {k}%。”；英文“Cumulative effect practicable: yes / no; profit-before-tax differences: earlier years {A0}, prior year {A1}, this year {A2}; tax rate {r}%, reserve rate {k}%.”（A0–A2 带号）。
  - 变化句（追溯调整法）：中文“所得税影响：上年以前各年 {T0}，上年 {T1}。”；英文“Tax effect: earlier years {T0}, prior year {T1}.”（带号）。N0、N1 不念，页面表中有；这是为 D990 上界留余量（见下）。
  - 原理段：“会计原理：” + 教学段 3 句 + “本页只计算，不记账。” / “Accounting principles: ” + 3 句 + “Nothing is posted.”（照 FA-35 `:57–61`）。
- **D990**：
  - 登记照 MA-28 `dividendPolicy`，在 `packages/infra/test/support/demo-answer-search-scopes.ts` 的导入（`:113–119`）、论断函数（`:237–245`）、条目（`:419–427`）各自末项之后追加；拆分 `slow` 清单（`:454–469`，FA-35 在 `:467`、MA-28 在 `:468`，说明 `:450–452`）按规则 37 实测决定是否加入。长度守护进入 `packages/infra/test/support/demo-answer-cases.ts`（导入 `:56–57`、展开 `:125–126`，数组在 `:136` 结束；在 MA-28 的对应行之后），新文件 `demo-answer-cases-accounting-policy-change.ts`（照 `demo-answer-cases-error-correction.ts`，含本页 `NEVER` 与按 method 的 `NEVER_FOR`）。搜索起点：样例、a、b、b2、c、c2、c3、e、f、g、d1–d6、w1–w4；断言覆盖 12 个分支。
  - **结构上界**：见复算输出的 `D990 bound` 行。12 个分支 × 中英 × 教学开关，每个占位取最宽合法值（每段带号 15 字符、C/R/U 绝对值 16 字符、比例 `100.00`）：中文 393 / 中文 + 原理 511 / 英文 777 / **英文 + 原理 1,101**，最宽分支均为 `retrospective × decrease × increase`；上限 1200，余量 99。结构上界测试照 `packages/infra/test/demo-ai-error-correction.test.ts:92–101`。合法实测最大长度在 PR 中与结构上界分列。实现改动措辞使上界超过 1200 时，先删变化句、再删教学段从句，并报 PO；不得截断回答。
- **登记**（都在 `dividendPolicy` 的对应行之后追加；`6c55a3c` 上的行号如下，开工时在实际 base 上重验）：

  | 文件 | `6c55a3c` 末项（`dividendPolicy`）所在行 |
  | --- | --- |
  | `packages/core/src/contracts/ai-interpret-request.ts` | 导入 `:66–67`、注释 `:198–199`、严格范围 `:334–335` |
  | `packages/core/src/application/ai-interpret-scopes/calculator-instructions.ts` | `:49–50`、`:108–109` |
  | `packages/core/src/application/ai-interpret-scopes/registry.ts` | `:117–118`、`:322–323` |
  | `packages/core/src/application/ai-interpret-scopes/request-scope.ts` | `:133–134`（`;` 移到新行） |
  | `packages/core/src/application/ai-interpret-scopes/contexts.ts` | `:98–99` |
  | `packages/core/src/application/ai-interpret-scopes/index.ts` | `:98–99`、`:225–226`（`;` 移到新行） |
  | `packages/core/src/application/index.ts` | `:146–147` |
  | `packages/infra/src/demo-ai-interpret.ts` | 导入 `:77–80`（MA-28 在 `:79`）、分派 `:200–203`（FA-35 `:201`、MA-28 `:202`） |
  | `packages/web/src/ai-interpret/interpret-labels-calculators.ts` | `:53–54`、`:117–118`、`:180–181` |
  | `docs/user/ai.md` | FA-35 行 `:99`、MA-28 行 `:100`；在 `:100` 之后加一行；范围总数写合并时实测值（预期 89） |

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面** `web/src/accounting-policy-change/AccountingPolicyChange.tsx`：输入区分两组：“政策变更”能否确定、A0、A1、A2；“比例”r、k。结果区一张两列表“会计政策变更的影响”（项目 / 金额），9 行，表头注明“正数表示调增、负数表示调减”：

  | # | 中文 | 英文 | 值 |
  | --- | --- | --- | --- |
  | 1 | 上年以前各年所得税影响 | Tax effect, earlier years | T0 |
  | 2 | 上年年初留存收益调整 | Prior-year opening retained earnings | N0 |
  | 3 | 上年所得税费用调整 | Prior-year tax expense | T1 |
  | 4 | 上年净利润调整 | Prior-year net profit | N1 |
  | 5 | 累积影响数（本年年初留存收益调整） | Cumulative effect (opening retained earnings) | C |
  | 6 | 本年年初盈余公积调整 | Opening surplus reserve | R |
  | 7 | 本年年初未分配利润调整 | Opening undistributed profit | U |
  | 8 | 本年所得税费用影响 | This year's tax expense | T2 |
  | 9 | 本年净利润影响 | This year's net profit | N2 |

  未来适用法下第 1–5 行显示“不计算” / “Not computed”（文字，不是 0.00，也不是空白），第 6–7 行 0.00。表下论断句，再是固定说明。最长英文行标签为 “Cumulative effect (opening retained earnings)”。
- **✦ 入口**：一个 `InterpretButton`，在结果区标题旁；`aria-label` 为“解读会计政策变更” / “Interpret the accounting policy change”；`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`；字段有错或输入不完整时用 `blocked=` 传原因（照 `packages/web/src/error-correction/ErrorCorrection.tsx:114`，原因由 `:56–65` 的 `blockedReason` 式函数给出，按钮在 `:101–115`），**不手写 `disabled`**。本页没有 `outOfScope`。
- **换公司重置**：`panel` 与 `opened` 用共享 `useResetOnCompanyChange`（`packages/web/src/ui/use-reset-on-company-change.ts`；FA-35 的用法 `ErrorCorrection.tsx:9`、`:86–87`），不写本地副本，不用 `usePerCompany`。自有延迟加载往返用例 `packages/web/test/accounting-policy-change-loading.test.tsx`，照 `packages/web/test/error-correction-loading.test.tsx`（`:35`、`:50`）：按 ✦ 后扣住面板模块、**不收起**，清空 A0 → 换 B 公司 → 回 A → 放开；回 A 与放开后 ✦ 都为 `blocked`、`aria-expanded="false"`，点击与 Enter 都不打开面板、不发请求。不在 `company-round-trip-reset-fa.test.tsx` 的共享矩阵加行（该文件 `:1–2` 的约定：自带往返用例的页面不进矩阵）。
- **让回答过时的入口**：6 个字段中任一值的规范值或有效性变化；切换公司；载入样例或 `?sample=FA-36`；切换语言或教学开关按 S59 共用表。除此之外不得有别的入口。
- **异步事件表**：S59 共用表 a–i 逐行验收。业务键 = 公司 + 6 个字段的有效性 + 有效字段的规范值。
  - **a′ 行**：A0 由 `700000` 改为 `700000.001` → 过时（`invalid`）；改为 `700000.0` 或 `0700000` → 不过时；`-0` 与 `0` 规范值相同 → 不过时（带号字段特有，照 FX 先例 `fx-statement-translation-fields.ts:61–66` 的规范化）。
  - **合法修改**：A0 改为 −900,000、A1 改为 100,000（用例 a）→ `cumulative` 由 `increase` 变为 `decrease`；“能否确定”改为“不能”（用例 c）→ `method` 变为 `prospective_application`，第 1–5 行变为“不计算”，R、U 变为 0.00，T2、N2 不变。
  - **第 i 行**：有回答且面板打开时清空 A0：✦ 仍可关闭（点击与 Esc 各一个测试），关闭后焦点回 ✦，且为 `blocked`。
- **规则 24、26**：“能否确定”是下拉，改它不改变字段集合（未来适用法下 A0、A1 照常显示并校验，只是不参与计算；k 同理）。
- **Tab 顺序**：能否确定、A0、A1、A2、r、k、“载入教学样例 FA-36”，由组件测试断言。下拉用原生 `<select>`，键盘可选。
- **规则 28 布局**：照 FAMA-67（项目列 `tbody th` `min-inline-size: 8rem`、`white-space: normal`、`overflow-wrap: normal`；金额与表头 `white-space: nowrap`；表格在自身容器横滚，页面不溢出）。金额列按 17 字符验证。
- **红绿主题**：负数金额与字段错误用强调色，同时有负号或文字，不只靠颜色；“不计算”用普通文字色。颜色只取主题变量，不写字面色值。
- **菜单搜索别名**：不加；nav-search ±0。

### D1253 自查（两项都适用）

- **往返**：适用（公司切换 + 懒加载 ✦）。照 FAMA-67“D1253 自查”原样做冷路径（新页面文档、扣住面板 chunk、按 ✦ 不收起、清空 A0 → 换公司 → 回 A、放开前后记录 `aria-expanded`/`aria-disabled`/`title`、点击与 Enter 无 `/ai/interpret` 请求）与已加载路径。任一步前置未达到时记“未测”并重做。
- **窄屏**：适用。390 px，中、英各一次，用 w1、w2、w4 与 c。**最宽合法值**为 −2M = `-1,999,999,999.98`（17 字符，w2 的 C、R 与 w4 的 C、U）与 2M（16 字符，w1 的 C、U）；c 量“不计算” / “Not computed”单元格。量测：项目列每格渲染宽度 ≥ 8rem（根字号 16 px 时 ≥ 128 px）、`overflow-wrap: normal`；英文每个单词 `Range.getClientRects()` 恰为 1 个矩形（最长行标签 “Cumulative effect (opening retained earnings)”）；值为 ±2M 的单元格 1 个矩形且 `scrollWidth ≤ clientWidth`；`document.documentElement.scrollWidth ≤ 390`。PR 附每个用例 × 语言的量测值。

### 端到端场景

- **GUI 走查慢测**（`packages/infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts`）：新增 `infra/test/support/textbook-walkthrough-fa36.ts`（照 FAMA-67 的 `textbook-walkthrough-fa35.ts`），在 `textbook-walkthrough-samples.ts` 的 `walkFa35` 导出（`:46`）之后导出 `walkFa36`；在用例 `walkthrough-fa-5` 中 `walkFa35` 调用（`:133`）之后、`fillFa2`（`:134`）之前调用，标题（`:117`）中 “FA-35” 之后加 “FA-36”；文件头 FAMA-67 说明行（`:19`）之后加一行 FAMA-69 说明。单个用例超过 60 s 时按 D1134 拆分。步骤（只用键盘）：
  1. 公司页样例目录“打开 FA-36”；页面已填好，地址里已没有 `sample`。
  2. 核对 175,000.00、525,000.00、125,000.00、375,000.00、900,000.00、90,000.00、810,000.00、50,000.00、150,000.00。
  3. Enter 打开 ✦：演示回答引用 900,000.00 与 150,000.00，并说“追溯调整法”。Esc 关闭，焦点回 ✦。
  4. A0 改为 −900,000、A1 改为 100,000（用例 a）：C 为 −600,000.00，论断为年初留存收益调减。
  5. “能否确定”改为“不能”（此时 T2、N2 仍为 50,000.00、150,000.00）：第 1–5 行为“不计算”，R、U 为 0.00，论断为未来适用法。
  6. 清空 A0：结果区无旧结果，✦ 为 `blocked`。
  - 390 px 矩阵：w1 中文 / 红、w2 英文 / 绿、w4 中文 / 绿、c 英文 / 红。金额比较按 D1228 调用 `money()`，不改 `textbook-walkthrough.ts`。
- **HTTP 端到端**（`infra/test/http/ai-interpret-fa-s73-accounting-policy-change.test.ts`）：样例、a、b、b2、c、c2、c3、e、f、g 得到完整回答且只含对应取值的说法；n1–n3′ → 400，模型调用 0 次；隐私断言同文件。
- **场景测试**：`infra/test/scenarios/textbook/fa36-accounting-policy-change.test.ts`，照 `fa35-error-correction.test.ts`。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `6c55a3c` 计数 |
| --- | --- | --- | --- |
| P1 | 见“现状缺口”P1 的 4 条命令 | 没有已有实现；新标识符与路由前缀未被占用 | 0 / 0 / 0 / 0 |
| P2 | `git grep -n -I -e "会计政策变更" <rev> -- packages docs/user`；`git grep -n -I -e "追溯调整" <rev> -- packages docs/user` | 措辞与 FA-27、FA-35、FA-29、EPS 不冲突，逐条分类 | 6；4（逐条见“现状缺口”P2） |
| P3 | `git grep -n -I -e "toHaveLength(63)" -e "样例共 63" -e "63 行" -e "目录 63" <rev> -- packages docs/user scripts` | 样例数 63 → 64，逐条分类 | 4：`packages/infra/test/http/demo-textbook.test.ts:179`、`docs/user/teaching-samples.md:90`、`:92`、`docs/user/ui-guide.md:216`（`:90` 与 `:216` 是 FAMA-68 的历史行，不改，另加本项新行） |
| P4 | `git grep -n -I -e "error-correction" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录 FA 末项（FA-35）与导航位置（“负债与权益”子组末项） | 17；PR 在实际 base 上重跑，逐文件回应 |
| P5 | `git grep -n -I -e "FA-35" <rev> -- packages/infra/test` | 教材契约顺序串、路由表、分组表、来源表与 FA 走查标题 | 33；PR 在实际 base 上重跑，逐文件回应 |

- **计数命令**（在实际 base 上重跑）：

  | 计数 | `6c55a3c` | 本项合并后 | 命令 |
  | --- | --- | --- | --- |
  | 样例 | 63（FA 35） | 64（FA 36） | `demo-textbook.test.ts:179`；契约上限 `packages/core/src/contracts/demo-textbook.ts:144` `.max(100)` 不触及 |
  | FA 分组数 | 26 | 26（同组加一行） | `demo-textbook.test.ts:249` `["FA", 35, 26]` → `["FA", 36, 26]`；MA `:250` `["MA", 28, 15]` 不变 |
  | ✦ 范围 | 88 | 89 | `git --no-pager grep -c "kind: z.literal(" <rev> -- packages/core/src/contracts/ai-interpret.ts` |
  | 导航 | 84 | 85 | `git --no-pager grep -c "{ to: " <rev> -- packages/web/src/app/navigation.ts` |
  | `blocked=` 行 | 56（55 个文件，`S73.md:46`） | +1 个文件 | `git --no-pager grep -c -F "blocked=" <rev> -- packages/web/src`（④ 的作用面，`S73.md:52`） |
  | 迁移 | 039 | 039 | — |

- 若 ① 或 ③ 先合并改了上述计数或行号，rebase 时按实际 base 重跑并在 PR 写明。

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateAccountingPolicyChange(" -e "accountingPolicyChangeClaims(" <head> -- packages/web/src` 及输出。预期：页面的结果所有者只调用一次计算函数；`packages/web/src` 中 `accountingPolicyChangeClaims(` 为 0 处。

## AI 能力在界面上的体现

按 `S73.md:85–91` 逐条回答：

1. **在哪里、什么状态下看到 ✦，按下后看到什么**：侧栏“财务会计专题” → “负债与权益” → “会计政策变更”页，结果区标题旁一个 ✦“解读会计政策变更”。六个字段都有效时可按；按下后面板先念事实（三段税前利润差异与两个比例，即页面上实际填的数），再给三条论断：判据（累积影响数能否切实可行地确定 → 追溯调整法 / 未来适用法）、累积影响数（如样例的 900,000.00 及其盈余公积 90,000.00、未分配利润 810,000.00）、本年影响（如 150,000.00），追溯调整法下再念两段所得税影响（175,000.00、125,000.00）；教学开关开时追加 3 句原理。公司页样例目录的 FA-36 行与教材页 FA 组同一行可直达本页（`?sample=FA-36`）。
2. **阻断时可聚焦、可读原因**：字段为空、越界、格式错误或下拉未选时，✦ 用 `blocked=` 传原因（照 `ErrorCorrection.tsx:114`），按钮仍在 Tab 序列中，`aria-disabled="true"` 并带可访问描述（如“请先填写上年以前各年税前利润差异”）；不手写 `disabled`。验收 #7、#8 断言。
3. **同一组 claim 文字**：页面论断句、演示回答、AI 指令都取 `accounting-policy-change-claim-text.ts` 的同一组句子（规则 31），判定只在 `accounting-policy-change-claims.ts`；中英两套逐行对应（见“Claim 渲染清单”）。验收 #4 断言三端同句。
4. **非 ✦ 情形**：本项新增 ✦，不适用“只改布局”的情形。另外：本项使 `blocked=` 页面多 1 个（`S73.md:46`），④ UI 收尾抽取 BlockedAwareInterpret 时本页随共享组件一起受益，不需要再改本页。

## 可读性

按 `S73.md:93–100`，下列 5 条都进入验收（#16）：

1. **不截断**：页面标题、两组输入的组标题、6 个字段标签、结果表 2 个列头与 9 个行标签、“载入教学样例 FA-36”按钮、✦ 按钮文字都满足 `scrollWidth ≤ clientWidth + 1`；390 px 下页面与 `main` 不横向溢出，用 `expectNoOverflow(page, name)`（`packages/infra/test/support/ai-interpret-layout.ts:77`），在 w2 英文（−2M、17 字符）与 c 英文（“Not computed”）上各断言一次。
2. **在视口内**：1440 × 900 与 1440 × 1000 下，面板标题、✦、结果表首行用 `expectInView(scope, panel, name, cells)`（`ai-interpret-layout.ts:58`）断言落在视口与滚动容器内；样例与 w2 各一次。
3. **中英、红绿**：中 / 红、中 / 绿、英 / 红、英 / 绿四种组合各一张自查截图（样例，面板打开），附在 PR；负数强调色与字段错误色只取主题变量，CSS 中不出现字面色值（PR 附 `git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" <head> -- packages/web/src/accounting-policy-change` 为 0 行）。
4. **答案长度**：结构上界英文 + 原理 1,101 ≤ 1200（余量 99），见“结果 JSON 与 ✦”D990 与“复算”；合法实测最大值在 PR 分列。
5. **键盘**：Tab 依次到达 6 个字段、样例按钮、✦；面板打开后 Tab 能到面板关闭按钮；Esc 收起面板后焦点回到 ✦（组件测试与走查步骤 3 各断言一次）。

## 冲突域

- **专属文件**：页面 `web/src/accounting-policy-change/`；契约 `core/src/contracts/accounting-policy-change*.ts`（`accounting-policy-change`、`-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；应用层 `core/src/application/accounting-policy-change.ts` 与 `ai-interpret-scopes/accounting-policy-change.ts`；演示 `infra/src/demo-ai-accounting-policy-change.ts`；标签 `web/src/ai-interpret/interpret-labels-accounting-policy-change.ts`；样例 `core/src/textbook/fa36-accounting-policy-change.ts`、`fa36-accounting-policy-change-contrasts.ts`、`figures-fa36.ts`、`accounting-policy-change-types.ts`；D990 用例文件、走查、HTTP、场景与页面测试（`accounting-policy-change{,-claims,-loading,-races,-state}.test.tsx` 与 `-support.tsx`，照 FA-35 的同名文件）。
- **教材共享面**：每处都在 FA-35 之后追加（`6c55a3c` 上 FA-35 为 FA 末项）：
  - `packages/core/src/textbook/catalogue.ts`：路由联合中 FA-35 注释 `:117` 与 `| "/error-correction";`（`:118`）之后加 `// FAMA-69 (D1271): FA-36 alone; appended after FA-35.` 与新路由（`;` 移到新行）；ID 顺序表 `"FA-35"`（`:205`，表在 `:206` 结束）之后加 `"FA-36"`。
  - `packages/core/src/textbook/catalogue-fa.ts`：fa35 导入 `:39`、`fa35Figures` 导入 `:66`、条目 `:241–246`（数组在 `:247` 结束）——各在其后追加。样例的 `references` 用 `{ book: "cpa-kuaiji", chapters: ["会计政策、会计估计变更和差错更正"] }`（同 `packages/core/src/textbook/fa35-error-correction.ts:70`），所以分组按首章（`packages/core/src/contracts/demo-textbook.ts:186–198`、`textbookSampleSections` `:212–231`、`textbookSampleGroups` `:234–236`）落在 FA-35 同组，**组数不变**，教材页该组多一行（`S73.md:77`，D1257 ⑤）。
  - `packages/core/src/textbook/index.ts`：FA-35 导出块 `:489–500` 之后加 FA-36 块。
  - `packages/core/src/contracts/demo-textbook.ts`：FA-35 注释 `:124` 与 `"/error-correction"`（`:125`）之后加 FA-36 注释与 `"/accounting-policy-change"`，枚举在 `:126` 结束。
  - `packages/web/src/app/routes.ts`：`:88`（error-correction）之后；`packages/web/src/app/lazy-pages.ts`：`:171`（ErrorCorrection）之后。
  - `packages/web/src/app/navigation.ts`：**只加一行** `{ to: "/accounting-policy-change" }`，加在“财务会计专题”组（`shell.nav.topics`，`:69`）“负债与权益”子组（`:100`，链接 `:102–109`）中 `/error-correction`（`:109`）之后、子组链接表结束（`:110`）之前。标签键由路径推出为 `shell.accountingPolicyChange`。理由：S73 定在 FA-35 之后（`S73.md:44`），同章内容相邻；该子组已有 FA-17 利润分配等权益项。
  - `packages/web/src/ui/labels.ts`：`shell.accountingPolicyChange` 加在中文 `shell.dividendPolicy`（`:115`）之后、英文 `shell.dividendPolicy`（`:263`）之后（FA-35 键在 `:114`、`:262`），值为“会计政策变更” / “Accounting policy change”。
  - `packages/infra/test/http/demo-textbook.test.ts`：顺序串 `:75` 末尾 “FA-35” 之后加 “FA-36”；路由表 `:165`（FA-35）之后加 `["FA-36", "/accounting-policy-change"]`；样例数 `:179` 改为 64；分组表 `:223` 改为 `["FA", "会计政策、会计估计变更和差错更正", ["FA-35", "FA-36"]]`（按 D1257 ⑤，以 `textbookSampleGroups` 实际输出为准）；分节计数 `:249` 改为 `["FA", 36, 26]`；来源表 `:462`（FA-35）之后加 `["FA-36", "/accounting-policy-change", "/accounting", "FAMA-69"]`。
  - 用户文档：`docs/user/teaching-samples.md` 在 FAMA-68 的“FAMA-68 起样例共 63 个”（`:90`）之后加“FAMA-69 起样例共 64 个”行，目录行（`:92`）改为 64 行并补“FAMA-68 时是 63 行”，表格在 FA-35 行（`:162`）之后加 FA-36 行（入口“侧栏‘财务会计专题’ → ‘负债与权益’ → ‘会计政策变更’，排在前期差错更正之后”）；`docs/user/ui-guide.md` 在 FAMA-68 的行（`:216`）之后加一行；`docs/user/ledger.md` 在 `## 前期差错更正（FA-35，S72）` 节（`:324–332`）之后、`## 成本结转过账`（`:334`）之前加 `## 会计政策变更（FA-36，S73）`，`:326` 不改；`docs/user/README.md:12` 总账行在 FA-35 之后加“会计政策变更计算器（FA-36）”。
- **共用文件**（只追加）：上节“登记”表各文件、`demo-answer-cases.ts`、`demo-answer-search-scopes.ts`、`textbook-walkthrough-samples.ts`、FA 走查慢测、`docs/user/ai.md`；contracts 子路径三处登记，各在末项 dividend-policy 之后：`packages/core/package.json`（`:168–173`，dividend `:171–173`，`./textbook` 在 `:174`，之前追加）、`scripts/check-boundaries-data.mjs`（两张表 `:212–217` 与 `:369–374`）、`packages/core/test/package-exports.test.ts`（`:171–176`）；新子路径为 `accounting-policy-change`、`accounting-policy-change-claims`、`accounting-policy-change-schema`。
  - 导航与路由基线：`packages/web/test/App.test.tsx` “负债与权益”子组列表（`:456–466`）中 `shell.errorCorrection`（`:465`）之后加一行；`packages/web/test/app-route-table-baseline.ts` 路由表在 FAMA-67 项（注释 `:404`、项 `:405–411`）之后、`// GL-COST-01`（`:412`）之前加一项，导航表在 errorCorrection 项（`:665–671`）之后、`shell.nav.revenueTax` 项（`:672`）之前加一项。
- **与 ① UI-22**：并行。UI-22 只改 `packages/web/src/ai-interpret/` 的面板组件、`ai-interpret.css` 与其测试（`S73.md:43`）；本项在同目录只**追加** `interpret-labels-calculators.ts` 三行与新文件 `interpret-labels-accounting-policy-change.ts`，不改面板组件。本页的 `expectInView` 断言以合并时的面板版式为准；后合并者 rebase 并重跑走查。
- **与 ③ UI-18 第 7 步**：并行，不改 `navigation.ts`、教材共享面与面板（`S73.md:45`）。
- **唯一共用文件** `scripts/test-shard-weights.json`（`S73.md:51`）：只在文件末尾另起本项新测试文件的键，不改他项已有键（`6c55a3c` 上末键在 `:1048`，文件在 `:1049` 结束；FA-35 键 `:1025–1036`、MA-28 键 `:1037–1048` 是格式样板）；FA 走查键（`:287`）只由本项按实测更新；后合并者 rebase。
- **与 ④ UI 收尾**：④ 在 ①②③ 全部合并后才开工（`S73.md:52`）；本页用 `blocked=`，④ 抽取共享组件时不改本页调用处。
- **不改**：`web/src/ai-interpret/` 共用代码（除追加本页登记）；已有页面，包括 FA-35 前期差错更正、FA-27 投资性房地产、FA-17 利润分配；FA-35 的三处“不说”清单（理由见“现状缺口”P2）；`docs/user/ledger.md:326`；`textbook-walkthrough.ts`；共享 hook 本身；`docs/demo/**`（`S73.md:76`）。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例与对照用例 a、b、b2、c、c2、c3、e、f、g、d1–d6、w1–w4 的 9 个结果与 3 个论断逐值相符；恒等式 T0 + N0 = A0、T1 + N1 = A1、T2 + N2 = A2、追溯调整法时 C = N0 + N1 且 R + U = C、未来适用法时前 5 项为 `null` 且 R = U = 0 由性质测试（固定种子）覆盖 | 契约单测 |
| 2 | **字段**：n1–n3、20/21 字符、首尾空白照 FAMA-67；带号金额 `-0` 规范为 `0`；“能否确定”未选为 `required`；A0、A1 在未来适用法下仍校验；页面与 schema 互相接受 | 契约单测、组件测试 |
| 3 | **论断**：唯一判定在 `accounting-policy-change-claims.ts`；`method × cumulative` 4 个可达格与 `method × current` 6 格各有固定见证（见“论断清单”）；4 个不可达格由测试断言不出现 | 契约单测 |
| 4 | **三端措辞**：页面 Claim、演示回答、AI 指令只含“说”的内容，不含“不说”清单中的任一项（含 FA-35 的追溯重述、前期差错、以前年度损益调整）；Claim 渲染清单中英逐行对应 | 组件测试、演示测试 |
| 5 | **✦ 与 HTTP**：新范围 89 项；严格 6 键；字段错误与非法 `practicable` → 400、模型调用 0 次；白名单 10 键（未来适用法下 5 键为 `null`）；隐私断言 | HTTP 测试 |
| 6 | **D990**：搜索覆盖 12 个分支；结构上界（复算 1,101）与合法实测最大长度在 PR 分列，均 ≤ 1200 | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改、第 i 行；Tab 顺序；Esc 回焦点；✦ 阻断用 `blocked=`，无手写 `disabled` | 组件测试 |
| 8 | **换公司重置**：共享 hook；自有延迟加载往返用例（不收起 ✦）；不进共享矩阵 | 组件测试 |
| 9 | **教材共享面**：目录 64 条、分组表 FA-35 组多 FA-36、FA 分节 `["FA", 36, 26]`、顺序串、来源表、路由表、导航 85、用户文档同步；P3–P5 逐条回应 | 契约测试、PR 正文 |
| 10 | **导航与搜索**：“负债与权益”子组在前期差错更正之后新增一项；nav-search ±0 | App 测试、bundle 报告 |
| 11 | **走查慢测**：步骤 1–6 与 390 px 矩阵在 CI 通过 | CI 链接 |
| 12 | **D1253 自查**：往返（冷路径 + 已加载路径）与窄屏量测结果附在 PR 正文 | PR 正文 |
| 13 | **PR 正文与耗时**：照 FAMA-67 #13；复算命令原样重跑 | PR 正文 |
| 14 | **独立 QA**：照 FAMA-67 #14，走查样例与 a、b、c、f、d2、w2，确认“累积影响数能否切实可行地确定”“追溯调整法”“未来适用法”“累积影响数”“年初留存收益”说法正确，c 的前 5 行“不计算”与 R、U 为 0.00 有说明，f 的“本年净利润不受影响”成立；另验 n1：结果区无旧结果，✦ 不发请求 | QA 回执 |
| 15 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②） | PR 正文 |
| 16 | **可读性 5 条**：见“可读性”1–5（不截断、在视口内、中英红绿四图、答案长度、键盘） | 走查慢测、组件测试、PR 截图 |

## 性能、可读性、R3

- **性能**：纯计算，至多 4 次整数乘除与舍入；解读请求在服务端 < 50 ms（不含 AI）。
- **预算组成**照 FAMA-67：首屏约 100 B（导航一项 + 路由登记 + 标签键），新路由约 10 KB，公司页目录一行，面板登记一行。`S73.md:68` 给本项首屏 ≤ +130 B；`6c55a3c` 前最近实测首屏 153,467 B（`docs/release/v0.47.0-release-notes.md:28`，run 49891717556），用满后 153,597 B，余量 1,103 B ≥ D1076 ④ 的 1,024 B；**开工时在实际 base 上重测**，不满足时停下报 TL。S74 起再加计算器前须先回收首屏余量（`S73.md:72`，D1269 第 5 项）。
- **预算串**（未列出的项一律须 ±0）：

  ```text
  --first-screen +130 --route src/accounting-policy-change/AccountingPolicyChange.tsx=+20480 --chunk src/accounting-policy-change/AccountingPolicyChange.tsx=+20480 --chunk assets/<页面 CSS>.css=+20480 --route src/companies/Companies.tsx=+128 --chunk src/companies/Companies.tsx=+128 --route src/ai-interpret/interpret-panel.tsx=+450 --chunk src/ai-interpret/interpret-panel.tsx=+450
  ```

  `<页面 CSS>` 先不带预算跑一次读出准确键（预期 `AccountingPolicyChange`），再带预算跑；两次 run 链接贴进 PR。命令与取证照 `scripts/measure/README.md`（`bundle-measure.mjs` 的 `--base`/`--head`/`--work`）与 FAMA-67。
- **代码可读性**：照 FAMA-67（函数 ≤ 80 行、嵌套 ≤ 3 层、新文件 ≤ 250 行；计算与论断分文件；热点文件只追加并在 PR 写明，包括 `App.test.tsx`、`textbook/index.ts`、`demo-answer-search-scopes.ts`、`ai-interpret.ts`、`ai-interpret-request.ts`、`app-route-table-baseline.ts`）。界面可读性见上节“可读性”。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python 整数（金额为分、比例为万分之一）独立复算，只用标准库：

- 脚本：[`FAMA-69-evidence/recompute-fama69.py`](FAMA-69-evidence/recompute-fama69.py)；
- 输出：[`FAMA-69-evidence/recompute-fama69.out.txt`](FAMA-69-evidence/recompute-fama69.out.txt)（Python 3.14.4 生成，93 行，LF 行尾，只含 ASCII；中文只用于计长度与 `git grep` 参数，不打印）；
- 复跑：在仓库根目录 `python design/tasks/FAMA-69-evidence/recompute-fama69.py > out.txt`（Windows 先设 `PYTHONIOENCODING=utf-8`），再 `git diff --no-index --ignore-cr-at-eol design/tasks/FAMA-69-evidence/recompute-fama69.out.txt out.txt`，应无差异；随机段种子 `random.Random(69)`；末尾 12 行 `grep 6c55a3c …` 由脚本对固定提交 `6c55a3c` 实跑 `git grep`，与当前 head 无关。
- 随机段只证明可达格与不可达格，不作测试依据；开发者的单测须独立实现，不复制脚本。D990 段的模板即“Claim 渲染清单”“中英教学段”与“演示回答”三处原文；实现措辞若改动，须同步改脚本并重跑。

要点（输出原行，略去部分行）：

```text
sample: in practicable yes A0 700,000.00 A1 500,000.00 A2 200,000.00 r 25.00% k 10.00%
    T0 175,000.00 N0 525,000.00 T1 125,000.00 N1 375,000.00 C 900,000.00 R 90,000.00 U 810,000.00 T2 50,000.00 N2 150,000.00 ('retrospective_application', 'increase', 'increase')
c impracticable: in practicable no A0 700,000.00 A1 500,000.00 A2 200,000.00 r 25.00% k 10.00%
    T0 n/a N0 n/a T1 n/a N1 n/a C n/a R 0.00 U 0.00 T2 50,000.00 N2 150,000.00 ('prospective_application', 'not_determined', 'increase')
d1 half up A0 0.02 r 25: in practicable yes A0 0.02 A1 0.00 A2 0.00 r 25.00% k 10.00%
    T0 0.01 N0 0.01 T1 0.00 N1 0.00 C 0.01 R 0.00 U 0.01 T2 0.00 N2 0.00 ('retrospective_application', 'increase', 'none')
d2 negative half A0 -0.02 r 25: in practicable yes A0 -0.02 A1 0.00 A2 0.00 r 25.00% k 10.00%
    T0 -0.01 N0 -0.01 T1 0.00 N1 0.00 C -0.01 R 0.00 U -0.01 T2 0.00 N2 0.00 ('retrospective_application', 'decrease', 'none')
d3 below half A0 0.01 r 33.33: in practicable yes A0 0.01 A1 0.00 A2 0.00 r 33.33% k 10.00%
    T0 0.00 N0 0.01 T1 0.00 N1 0.00 C 0.01 R 0.00 U 0.01 T2 0.00 N2 0.00 ('retrospective_application', 'increase', 'none')
cap 2M 1,999,999,999.98 -> 16 chars; signed -2M -1,999,999,999.98 -> 17 chars
reached: w1 C = 2M True ; w1 U = 2M True ; w1 N2 = M True ; w2 C = -2M True ; w2 R = -2M True ; w3 T0 = T1 = T2 = -M True ; w4 U = -2M True
witness method x cumulative ('prospective_application', 'increase') NONE
every random amount within its cap (C, R, U 2M; others M): True
4 reachable method x cumulative cells seen: True
4 unreachable method x cumulative cells seen: False
6 method x current cells seen: True
D990 bound en+principles: 1101 (branch ('retrospective_application', 'decrease', 'increase'))
D990 limit 1200; worst 1101 ; margin 99 ; within: True
grep 6c55a3c P2a (zh accounting policy change) -- packages docs/user: 6
grep 6c55a3c scopes kind: z.literal( -- ai-interpret.ts: 88
grep 6c55a3c nav { to:  -- navigation.ts: 84
```

## 不在范围

- 会计估计变更（同章另一内容，以后另立）；前期差错更正（FA-35，不改）。
- 差异不计入损益的政策变更（如直接计入其他综合收益的项目）；多个税率或税率变更；递延所得税资产可实现性判断。
- 只能确定部分期间累积影响数时“从可追溯的最早期间开始调整”的处理；比较报表逐项重述的金额；附注披露内容。
- 应交所得税与递延所得税的拆分；现金流量表；本年盈余公积的提取（FA-17）。
- 投资性房地产逐年对照（FA-27，不改）；采用公允价值模式的条件判断。
- 分录预览、读账、生成凭证、过账；迁移。

## 决定

| 编号 | 决定 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1271 | FAMA-69 设计：新增 FA-36 会计政策变更计算器 `/accounting-policy-change`（导航“财务会计专题”组“负债与权益”子组、前期差错更正之后；目录 FA 段紧接 FA-35，与 FA-35 同属分组“会计政策、会计估计变更和差错更正”，该组多一行、FA 组数仍 26；样例 63 → 64；✦ 范围 88 → 89，新范围 `accountingPolicyChange`；导航 84 → 85；迁移 039 不变）。<br>① 口径：本年年初变更一项会计政策，给出以前各年、上年、本年三段税前利润差异（新 − 原）；判据为累积影响数能否切实可行地确定：能 → 追溯调整法，以累积影响数调整本年年初留存收益与比较报表；不能 → 未来适用法，不计算累积影响数、年初留存收益不调整；假定差异全部计入损益，只给所得税影响净额；<br>② 输入：`practicable`（yes / no）、A0 `earlierDifference`、A1 `priorDifference`、A2 `currentDifference`（带号，±999,999,999.99，字段规则照 FX 带号先例）、r `taxRate`、k `reserveRate`（0–100.00）；6 键严格对象，始终必填；服务端重算，白名单出站 10 键；<br>③ 计算：每个 T 各舍入一次（半分远离零），C = N0 + N1，R = round(C × k)，U = C − R；未来适用法时 T0、N0、T1、N1、C 为 `null`（页面“不计算”），R = U = 0；<br>④ 论断：`method`、`cumulative`（含 `not_determined`）、`current`，唯一判定在 `accounting-policy-change-claims.ts`；`method × cumulative` 4 格不可达、其余各有固定见证；<br>⑤ 宽度：C、R、U ∈ [−2M, 2M]，最宽 17 字符，上下界可达；<br>⑥ 措辞不涉及前期差错 / 追溯重述（FA-35）、会计估计变更、所得税拆分、比较报表逐项重述与政策优劣；FA-35 的三处“不说”清单只管 FA-35，不改；<br>⑦ D990 结构上界英文 + 原理 1,101 ≤ 1200（演示回答不念 N0、N1）；换公司重置用共享 hook，自有往返用例、不进共享矩阵；D1253 两项自查都适用；含 S73 必写两节（AI 体现 4 点、可读性 5 条，验收 #16）；预算首屏 ≤ +130 B、新路由 ≤ 20,480 B、公司页 ≤ +128 B、面板 ≤ +450 B、nav-search ±0，其余 ±0；需要独立 QA；<br>⑧ 排期：S73 ② 位 2，与 ①③ 并行，只共用 `scripts/test-shard-weights.json` 且各加自己的键；④ 在 ①②③ 合并后开工；<br>⑨ PO 定：未来适用法下 A0、A1 仍必填（字段集合不随下拉变化，同 FA-35）；第 1–5 行显示“不计算”而非 0.00（0.00 会被读成“算过且为零”）；新增第三论断 `current`（本年影响是两法共有的结论）；`S73.md:44` 关于“会计政策变更”现状只在一处的说法不完整（实为 6 行，见“现状缺口”P2），本书已更正 | 设计（PO 提议，待 TL 裁定与评审） | 本文；CPA《会计》会计政策、会计估计变更和差错更正章；CAS 28；D990；D1076；D1228；D1253；D1257；D1268 |
