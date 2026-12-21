# FAMA-75 出租人租赁：融资租赁与经营租赁（FA-38）

- 来源：[S77](S77.md) 有序 Backlog ①；设计决定 **D1309**（TL 分配编号；本书设计由 PO 决定）。样例号 FA-38；任务书号 FAMA-75（FAMA-74 已被 FA-37 职工薪酬占用，`docs/user/teaching-samples.md:97`）。
- **排期**：一个开发位，与 ② [FAMA-76 产品定价](FAMA-76-product-pricing.md)（MA-33）并行，冲突域见下。
- 基线：main `05bca2d`。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。**开工与 rebase 时须在实际 base 上重核全部行号**；不符时停下报 PO。
- **开工条件**：本书 PR 已合并。首屏余量充足（本项 ≤ 150 B），不设余量门槛。
- 只计算，不过账，不加迁移（D685；迁移仍为 039）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1228、D1230、D1231 与 D1253 ①②（两项真实 Chrome 自查**都适用**）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-75-lessor-lease.md` @ `<main 上的提交>`”（规则 22）。
- 样例按钮统一措辞：“载入教学样例 FA-38” / “Load teaching sample FA-38”。
- **结构照 FAMA-69**（FA-36 会计政策变更，`packages/web/src/accounting-policy-change/`）与 [FAMA-73](FAMA-73-enterprise-valuation.md)（MA-32）的写法。**凡本文没写的做法，一律照 FAMA-73 的对应小节与实现**：字段规范化、20 字符规则、整组规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式、三端措辞验收、复算脚本入库、bundle 取证、PR 正文写法。✦ 原因与样例深链**直接用** `packages/web/src/management/calculator-page.ts` 的 `firstFieldReason` 与 `useSampleDeepLink`（D1298；FA-36 已这样用：`AccountingPolicyChange.tsx:11`、`use-accounting-policy-change.ts:2`）。登记顺序：`enterpriseValuation` 是 `05bca2d` 上各登记处的末项，本项一律追加在它之后；若 ② MA-33 先合并，则追加在 `productPricing` 之后。
- **与已有计算器的主要不同**：
  - **承租人页的镜像**：FA-14 租赁负债（承租人，[FAMA-32](FAMA-32-lease-liability.md)，`/lease-liability`）算承租人的负债；本页算**出租人**的分类与应收融资租赁款。两页不共用页面代码；现值的精确分数可导入 FA-14 的 `presentValues`（`packages/core/src/contracts/lease-liability-calc.ts:61`），不复制。
  - **结果分两种形态**：融资租赁显示投资总额、净额、未实现融资收益与逐期利息收入表（最多 60 行）；经营租赁只显示每期租金收入与合计。
  - 两个论断 `term`（租赁期标准）× `presentValue`（现值标准）都是“满足 / 不满足”，**4 格全部可达**；分类由二者推出（任一满足即融资租赁）。
  - FA 节第一次有**教学样例 E2E**慢测（此前只有 MA 有 `textbook-sample-ma*-gui`）。

## 来由

- **难点**：CPA《会计》“租赁”章的出租人部分。学生常错在五处：
  1. 用承租人的思路看出租人：出租人不确认使用权资产，而是先**分类**；
  2. 分类标准只记一条：租赁期占使用寿命的大部分、或收款额现值几乎相当于公允价值，**满足任一**即融资租赁；
  3. 租赁投资净额漏掉**未担保余值**的现值；投资总额漏掉未担保余值本身；
  4. 未实现融资收益 = 投资总额 − 投资净额，按实际利率法分摊，而不是按期平均；
  5. 经营租赁也去算现值：经营租赁下出租人只按直线法确认租金收入。
- **现状缺口**（`05bca2d` 上实跑）：
  - P1：`git grep -n -I -e "lessor-lease" -e "lessorLease" -e "LessorLease" -e '"ll\.' 05bca2d -- packages scripts docs/user` 为 0 行；`git grep -n -I -w -e "FA-38" -e "fa38" -e "FAMA-75" 05bca2d -- packages scripts docs/user` 为 0 行。没有已有实现，新标识符、路由、文案键前缀与样例号未被占用。
  - P1′：`git grep -n -I -e "出租人" -e "融资租赁" -e "经营租赁" -e "finance lease" -e "operating lease" -e "lessor" 05bca2d -- packages scripts docs/user` 为 0 行。
  - P2：✦ 范围 93 个（`git --no-pager grep -c "kind: z.literal(" 05bca2d -- packages/core/src/contracts/ai-interpret.ts`），导航 89 个入口（`git --no-pager grep -c "{ to: " 05bca2d -- packages/web/src/app/navigation.ts`），样例 69 个（`packages/infra/test/http/demo-textbook.test.ts:186`）。
- **与已有页面的区别**：
  - FA-14 租赁负债（承租人，`/lease-liability`，`packages/web/src/app/navigation.ts:102`，“负债与权益”子组）：承租人按付款额现值确认租赁负债与使用权资产，有期初 / 期末付款两种时点与初始直接费用。本页是出租人，只做期末收款，无初始直接费用，多一项未担保余值与分类判断。页面固定说明里写一句指向承租人页。只追加，不改它。
  - FA-33 持有待售资产（`/held-for-sale`，`navigation.ts:83`）：本页排在它之后，同在“资产”子组。

## 设计

### 口径（页面固定说明）

- 本页从**出租人**角度，对一项按期末等额收租的租赁做分类并计量：租赁期 n 期，每期末收租金 P，租赁期满资产退回出租人，届时的**未担保余值** U 归出租人；内含利率 r 为每期利率。
- **租赁收款额现值** PVp = 各期租金按 r 折成的现值。**公允价值** FV = PVp 加 U 按 r 折成的现值：内含利率按定义使二者相等（本页假设无初始直接费用），所以本页不单独输入公允价值。
- **分类（教学简化）**：满足下列任一条即**融资租赁**，否则为**经营租赁**：
  1. 租赁期标准：租赁期达到资产使用寿命的 75%（n ≥ 75% × L）；
  2. 现值标准：租赁收款额现值达到公允价值的 90%（PVp ≥ 90% × FV）。
  准则以“是否实质上转移了与资产所有权有关的几乎全部风险和报酬”为原则，75%、90% 是教材常用的判断参考；本页只用这两条，不判断所有权转移、优惠购买选择权与专用资产。
- **融资租赁**：租赁投资总额 G = n × P + U；租赁投资净额 N = FV；未实现融资收益 UF = G − N，按实际利率法逐期确认为利息收入。
- **经营租赁**：每期按直线法确认租金收入 P，租赁期合计 n × P；资产仍由出租人计提折旧（本页不算折旧）。
- 承租人如何计量见“租赁负债（承租人）”页。

### 输入

| 键 | 中文标签 | 英文标签 | 缩写 | 取值 | `inputMode` |
| --- | --- | --- | --- | --- | --- |
| `rent` | 每期租金 | Rent per period | P | 0.01–999,999,999.99 | `decimal` |
| `periods` | 租赁期（期） | Lease term (periods) | n | 1–60 的整数 | `numeric` |
| `ratePercent` | 每期内含利率（%） | Implicit rate per period (%) | r | 0–20.00 | `decimal` |
| `unguaranteedResidual` | 未担保余值 | Unguaranteed residual value | U | 0–999,999,999.99 | `decimal` |
| `usefulLife` | 使用寿命（期） | Useful life (periods) | L | 1–100 的整数 | `numeric` |

- 输入区两组：“租赁条款”（“Lease terms”：P、n、r）与“租赁资产”（“Leased asset”：U、L）。Tab 顺序即上表顺序。
- 字段规则照 FA-14 `packages/core/src/contracts/lease-liability.ts:40`–`:56`（金额上限 `AMOUNT_MAX`、期数整数、利率 0–2,000 万分之一）与 MA-32 `enterprise-valuation-fields.ts`：20 字符上限，先 `trim` 再查长度；错误顺序 `required` → `invalid` → `out_of_range`；`6%` 为 `invalid`；期数 `5.0` 为 `invalid`（整数字段不接受小数点）；`inputMode` 照 `packages/web/src/lease/lease-liability-field.tsx:48`（期数 `numeric`，其余 `decimal`）。
- **5 个字段始终必填**；U 与 r 可为 0。
- **使用寿命上限 100**：使用寿命可长于租赁期（租赁期上限同 FA-14 的 60）。
- **整组规则** `term_exceeds_life`：n > L 时违反（租赁期不能长于资产使用寿命）。**只在 5 个字段都有效时判定**；有字段问题时只报字段问题。违反时 `{ status: "invalid", issues: [{ path: [], code: "term_exceeds_life" }] }`；页面结果区只显示规则文案“租赁期长于使用寿命，先修改输入” / “The lease term is longer than the useful life; change the inputs”，不显示旧结果；✦ 为 `blocked`，原因 `ll.outOfScope`；HTTP 解读请求 200 与 `invalid`，模型调用 0 次。全部照 MA-32 的 `growth_not_below_wacc`。n = L 合法（用例 n4′）。

### 计算

以分为单位（整数分），r 以万分之一为单位（R = 10,000），全部用 bigint：

```text
v      = R / (R + r)                                           每期折现因子（精确分数）
PVp    = round(Σ_{t=1..n} P × v^t)                              租赁收款额现值
FV     = round(Σ_{t=1..n} P × v^t + U × v^n)                    公允价值 = 租赁投资净额 N（由精确和只舍入一次）
term   = 4n ≥ 3L ? met : notMet                                 租赁期标准（整数比较，无舍入）
pv     = 10 × 精确 PVp ≥ 9 × 精确 FV ? met : notMet             现值标准（用精确分数比较）
融资租赁（term 或 pv 为 met）：
  G    = n × P + U                                              租赁投资总额
  N    = FV
  UF   = G − N                                                  未实现融资收益
  第 k 期期末 Ck = round(余下 n−k 期租金与 U 的精确现值)；C0 = N；Cn = U
  第 k 期利息收入 Ik = Ck − C(k−1) + P
经营租赁：每期租金收入 P；合计 n × P
round = 半分远离零（packages/core/src/contracts/exact-decimal.ts:5 的 roundedUnits；格式化用 :14 的 fixed）
```

- **逐期表的每个期末都由精确现值只舍入一次**（照 FA-14 `lease-liability-calc.ts:76`–`:86` 的写法：“Row i closes at the rounded present value of the payments still to come”），利息收入是倒挤，于是 Σ Ik = UF、末期期末恰为 U，读者可以逐行核对。复算随机段 20,000 组无一例外，且没有负的利息收入。
- 现值标准用**精确**分数比较，不用已舍入的 PVp、FV：用例 e / e′ 的边界正好落在 90%。
- 不对 number 用 `**`、`Math.pow` 或 `toFixed`。

### 样例 FA-38

甲公司（出租人）将一台设备出租给乙公司：租赁期 5 年，每年末收租金 100,000 元；设备使用寿命 6 年，租赁期满设备退回甲公司，预计届时余值 20,000 元，乙公司不提供担保；租赁内含利率 6%（自编，仿教材例题风格；参考 CPA《会计》“租赁”章）。

| 项目 | 值 |
| --- | --- |
| P / n / r / U / L | 100,000.00 / 5 / 6.00% / 20,000.00 / 6 |
| PVp 租赁收款额现值 | 421,236.38 |
| FV 公允价值（= 租赁投资净额 N） | 436,181.54 |
| 租赁期标准 | 5 ≥ 75% × 6 = 4.5，满足 |
| 现值标准 | 421,236.38 ≥ 90% × 436,181.54，满足 |
| 分类 | 融资租赁 |
| G 租赁投资总额 | 520,000.00 |
| UF 未实现融资收益 | 83,818.46 |

逐期表（期 / 期初 / 利息收入 / 收款 / 期末）：

| 期 | 期初 | 利息收入 | 收款 | 期末 |
| --- | --- | --- | --- | --- |
| 1 | 436,181.54 | 26,170.89 | 100,000.00 | 362,352.43 |
| 2 | 362,352.43 | 21,741.15 | 100,000.00 | 284,093.58 |
| 3 | 284,093.58 | 17,045.62 | 100,000.00 | 201,139.20 |
| 4 | 201,139.20 | 12,068.35 | 100,000.00 | 113,207.55 |
| 5 | 113,207.55 | 6,792.45 | 100,000.00 | 20,000.00 |

利息收入合计 83,818.46 = UF；末期期末 20,000.00 = U。

### 对照用例

| 用例 | 改动（其余同样例） | 结果 | 论断 term；presentValue → 分类 |
| --- | --- | --- | --- |
| a | L = 7 | PVp 421,236.38、FV 436,181.54；G 520,000.00、UF 83,818.46、I1 26,170.89 | 不满足；满足 → 融资 |
| b | U = 200000 | PVp 421,236.38、FV 570,688.01；G 700,000.00、UF 129,311.99、I1 34,241.28 | 满足；不满足 → 融资 |
| c | L = 7、U = 200000 | PVp 421,236.38、FV 570,688.01；每期租金收入 100,000.00、合计 500,000.00 | 不满足；不满足 → **经营** |
| d | n = 3、L = 4（恰 75%） | PVp 267,301.19、FV 284,093.58；G 320,000.00、UF 35,906.42、I1 17,045.62 | 满足；满足 → 融资 |
| e | P = 18000、r = 0、U = 10000、L = 7（现值恰 90%） | PVp 90,000.00、FV 100,000.00；G 100,000.00、UF 0.00、I1 0.00 | 不满足；满足 → 融资 |
| e′ | 同 e，U = 10000.01 | FV 100,000.01；每期租金收入 18,000.00、合计 90,000.00 | 不满足；不满足 → 经营 |
| f | U = 0 | PVp = FV = 421,236.38；G 500,000.00、UF 78,763.62、I1 25,274.18 | 满足；满足 → 融资 |
| w1 | P = U = 999999999.99、n = 60、r = 0.01、L = 60 | G 60,999,999,999.39（17 字符）、FV 60,811,395,866.73、UF 188,604,132.66 | 满足；满足 → 融资 |
| w2 | 同 w1，r = 20 | FV 4,999,929,011.90、UF 56,000,070,987.49、I1 999,985,802.38 | 满足；满足 → 融资 |
| w3 | P = 0.01、n = 1、r = 0.01、U = 0、L = 1 | PVp = FV = G = 0.01、UF 0.00 | 满足；满足 → 融资 |
| n1 | 任一字段清空 | `required`，无结果 | — |
| n2 | P = 0 或 1000000000；n = 0 或 61；r = 20.01；U = −0.01；L = 0 或 101 | `out_of_range`，无结果 | — |
| n3 | P = 100000.001；r = `6%`；n = `5.0`；21 字符 | `invalid`，无结果 | — |
| n3′ | 线上多一个键、少一个键或附带 `result` | 400，模型调用 0 次 | — |
| n4 | n = 7（L = 6） | 整组规则 `term_exceeds_life`，无结果；✦ `blocked`（不在本页范围）；HTTP 200 与 `invalid` | — |
| n4′ | n = 6、L = 6 | 合法：PVp 491,732.43、FV 505,831.64、G 620,000.00、UF 114,168.36、I1 30,349.90 | 满足；满足 → 融资 |
| n4″ | n = 7 且 U 清空 | 只报 `unguaranteedResidual` 的 `required`，不判整组规则 | — |

表中值逐字取自 [`recompute-fama75.out.txt`](FAMA-75-evidence/recompute-fama75.out.txt)。

### 宽度

- 字段界 ⇒ 0 ≤ PVp ≤ FV ≤ N ≤ G ≤ 60 × 999,999,999.99 + 999,999,999.99 = 60,999,999,999.39（**17 字符**）；0 ≤ UF ≤ G；每期利息收入 ≥ 0；经营租赁合计 ≤ 59,999,999,999.40。
- w1 的 G 即结构上界，17 字符。与 MA-29 至 MA-32 相同，结果表金额列按 17 字符设计。
- 复算随机段（种子 74，20,000 组，含边界值）：“rows out of bounds: 0”、“rows wider than 17 characters: 0”、“negative interest rows: 0”。
- 逐期表最多 60 行：照 FA-14（[FAMA-32](FAMA-32-lease-liability.md) 的 60 行表与 390 px 下表格横向滚动、首列固定），本页不分页。

### 论断清单（规则 19、23、27、31）

- `term`：`met`（4n ≥ 3L）/ `notMet`。
- `presentValue`：`met`（精确 PVp × 10 ≥ 精确 FV × 9）/ `notMet`。
- 分类 `classification` 由两者推出：任一 `met` 为 `finance`，否则 `operating`；它不是第三个论断，只决定明细句与结果形态。
- 分支格（复算随机段种子 74 见证 **4 / 4**：2,821 / 2,372 / 8,109 / 6,698；且每格都有固定用例）：

  | term \ presentValue | met | notMet |
  | --- | --- | --- |
  | met | 样例、d、f、n4′、w1–w3 | b |
  | notMet | a、e | c、e′ |

- **三端措辞**（页面 Claim、演示回答、AI 指令同义）：
  - 说：每期租金、租赁期、内含利率、未担保余值、使用寿命；两条分类标准各自是否满足；分类结果；融资租赁的投资总额、投资净额、未实现融资收益与各期利息收入；经营租赁的每期租金收入。
  - 不说：承租人的租赁负债、使用权资产（FA-14）；所有权转移、优惠购买选择权、专用资产等本页未判断的标准；折旧金额；售后租回、转租、租赁变更；“应当出租 / 应当购买”这类建议；企业经营好坏（本页不读账）。
- **单一判定**：两个论断只在 contracts 子路径 `lessor-lease-claims.ts` 判定；页面、演示、应用层都调用它（规则 31）。`packages/web/src` 中不出现 `lessorLeaseClaims(`。
- **Claim 渲染清单**（D1253 ②；句子在 `lessor-lease-claim-text.ts`，照 `enterprise-valuation-claim-text.ts`）。下表即复算 D990 段计长度的原文：

  | 分支 | 中文 | 英文 |
  | --- | --- | --- |
  | term = met | 租赁期 {n} 期达到使用寿命 {L} 期的 75%，满足租赁期标准。 | The {n}-period term is at least 75% of the {L}-period useful life, so the term test is met. |
  | term = notMet | 租赁期 {n} 期不到使用寿命 {L} 期的 75%，不满足租赁期标准。 | The {n}-period term is under 75% of the {L}-period useful life, so the term test is not met. |
  | presentValue = met | 租赁收款额现值 {PVp} 达到公允价值 {FV} 的 90%，满足现值标准。 | The receipts' present value of {PVp} is at least 90% of the {FV} fair value, so the present-value test is met. |
  | presentValue = notMet | 租赁收款额现值 {PVp} 不到公允价值 {FV} 的 90%，不满足现值标准。 | The receipts' present value of {PVp} is under 90% of the {FV} fair value, so the present-value test is not met. |

  明细句（按分类二选一）：

  | 分类 | 中文 | 英文 |
  | --- | --- | --- |
  | finance | 据此分类为融资租赁：租赁投资总额 {G}，租赁投资净额 {N}，未实现融资收益 {UF}。 | So it is a finance lease: gross investment {G}, net investment {N}, unearned finance income {UF}. |
  | operating | 据此分类为经营租赁：每期确认租金收入 {P}，租赁期合计 {nP}。 | So it is an operating lease: rental income of {P} each period, {nP} over the term. |

  英文撇号为 ASCII `'`，照复算原文；若实现改用 U+2019，须同步改脚本并重跑。
- **中英教学段**（教学开关开时追加，3 句，逐句同义）：

  | # | 中文 | 英文 |
  | --- | --- | --- |
  | 1 | 实质上转移了与资产所有权有关的几乎全部风险和报酬的租赁，出租人分为融资租赁，其余为经营租赁。 | A lessor classifies a lease as a finance lease if it transfers substantially all the risks and rewards of ownership, and otherwise as an operating lease. |
  | 2 | 融资租赁下，出租人按租赁投资净额（租赁收款额与未担保余值按内含利率折成的现值）入账，投资总额超出净额的部分按实际利率法确认为利息收入。 | Under a finance lease the lessor carries the net investment, the receipts and unguaranteed residual discounted at the implicit rate, and earns the rest of the gross investment as interest by the effective-interest method. |
  | 3 | 经营租赁下，出租人保留该资产，按直线法把租金确认为收入。 | Under an operating lease the lessor keeps the asset and recognises the rent as income on a straight-line basis. |

### 结果 JSON 与 ✦ `lessorLease`

- **新范围** `lessorLease`：追加在 `packages/core/src/contracts/ai-interpret.ts` 的末项 `enterpriseValuation`（`:392`–`:396`）之后（② 先合并则在 `productPricing` 之后）。本项单独合并后 `kind: z.literal(` **94** 项，两项都合并后 95。回答上限 `:407` 为 1200 字符。
- **线上 `input`**：`core/src/contracts/lessor-lease-schema.ts`，恰好 5 键的严格对象，值都是字符串。多键、少键、附带 `result`、字段错误 → 400，模型调用 0 次；整组规则 → 200 与 `invalid`，模型调用 0 次。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 9 键：`receiptsPresentValue`（PVp）、`fairValue`（FV）、`classification`（`finance` / `operating`）、`grossInvestment`（G）、`netInvestment`（N）、`unearnedFinanceIncome`（UF）、`firstPeriodInterest`（I1）、`totalRentalIncome`（n × P），金额都为 `fixed(cents, 2)` 字符串，经营租赁时 G、N、UF、I1 为 `null`；`claims`（恰好 2 键）。**逐期表不进 AI 上下文**（最多 60 行，只给 I1）。P、n、r、U、L 只在 `input` 中。
- **演示回答**（`infra/src/demo-ai-lessor-lease.ts`，照 `demo-ai-enterprise-valuation.ts`）：开头句同 MA-32；正文 = 事实句 + 两条 Claim（先 `term` 后 `presentValue`）+ 明细句；教学开关开时由 `demo-ai-interpret.ts` 追加 `"\n\n" + 原理段`。金额用 `demoAmount`；期数照输入整数；利率规范到 2 位小数。
  - 事实句：中文“每期末收租金 {P}，租赁期 {n} 期，内含利率每期 {r}%，未担保余值 {U}，使用寿命 {L} 期。”；英文“Rent {P} at each period end for {n} periods, implicit rate {r}% a period, unguaranteed residual {U}, useful life {L} periods.”
  - 原理段：“会计原理：” + 教学段 3 句 + “本页只计算，不记账。” / “Accounting principles: ” + 3 句 + “ Nothing is posted.”（FA 页照 FA-36 用“会计原理”，不用 MA 的“管理会计原理”。）
  - 样例（教学开 · 中文，**399** 字符；英文 + 原理 **1,076** 字符）：全文见复算输出末尾。
- **D990**：
  - 登记照 MA-32：`packages/infra/test/support/demo-answer-search-scopes.ts` 的导入（`:131`–`:133`）、论断函数（`:283` 起）、条目（`:496`–`:501`）各自末项之后追加；拆分 `slow` 清单（`:549`）按规则 37 实测决定是否加入。长度守护进入 `packages/infra/test/support/demo-answer-cases.ts`（导入 `:61`、展开 `:136`），新文件 `demo-answer-cases-lessor-lease.ts`（照 `demo-answer-cases-enterprise-valuation.ts`，含本页 `NEVER` 清单）。搜索起点：样例、a–f、e′、n4′、w1–w3；断言覆盖 4 个分支与两种分类。
  - **结构上界**：4 个分支 × 中英 × 教学开关，每个占位取最宽合法值（P、U `999,999,999.99`；n `60`；r `20.00`；L `100`；PVp、FV、G、N、UF、I1、合计各 17 字符）：中文 294 / 中文 + 原理 452 / 英文 598 / **英文 + 原理 1,129**；最宽分支中英都是 `term = notMet × presentValue = met`；上限 1200，**余量 71**。四个上界写成精确断言。合法实测最大长度在 PR 中与结构上界分列。
  - 措辞、开头句或原理段任何加长都必须先重跑复算脚本；英文 + 原理超过 1200 即停下报 PO，不得截断回答或放宽上限。
- **登记**（都在 `enterpriseValuation` 的对应行之后追加；② 先合并则在 `productPricing` 之后；开工时在实际 base 上重验）：

  | 文件 | `05bca2d` 上 MA-32 末项所在行 |
  | --- | --- |
  | `packages/core/src/contracts/ai-interpret-request.ts` | `:71`、`:209`、`:353` |
  | `packages/core/src/application/ai-interpret-scopes/calculator-instructions.ts` | `:54`、`:119` |
  | `packages/core/src/application/ai-interpret-scopes/registry.ts` | `:122`、`:333` |
  | `packages/core/src/application/ai-interpret-scopes/request-scope.ts` | `:139`（`;` 移到新行） |
  | `packages/core/src/application/ai-interpret-scopes/contexts.ts` | `:104` |
  | `packages/core/src/application/ai-interpret-scopes/index.ts` | `:104`、`:236`（`;` 移到新行） |
  | `packages/core/src/application/index.ts` | `:152` |
  | `packages/infra/src/demo-ai-interpret.ts` | 导入 `:83`、分派 `:212` |
  | `packages/web/src/ai-interpret/interpret-labels-calculators.ts` | `:59`、`:128`、`:196` |
  | `docs/user/ai.md` | MA-32 行 `:107` 之后加一行（写明整组规则的 200 与 `invalid`）；范围总数写合并时实测值 |

  contracts 子路径三处登记，各在 enterprise-valuation 之后：`packages/core/package.json`（`:186`–`:188`）、`scripts/check-boundaries-data.mjs`（`:230`–`:232` 与 `:402`–`:404`）、`packages/core/test/package-exports.test.ts`（`:189`–`:191`）；新子路径为 `lessor-lease`、`lessor-lease-claims`、`lessor-lease-schema`。

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面** `web/src/lessor-lease/LessorLease.tsx`（文件拆分照 `web/src/accounting-policy-change/`：`-form`、`-inputs`、`-result`、`-labels`、`-labels-en`、`use-lessor-lease`、`.css`；逐期表另立 `lessor-lease-schedule.tsx`）。结果区：
  1. 表“分类”（项目 / 值），5 行：租赁收款额现值 / Present value of lease receipts（PVp）；公允价值 / Fair value（FV）；租赁期标准 / Term test（“满足”/“不满足”，“Met”/“Not met”）；现值标准 / Present-value test；分类 / Classification（“融资租赁”/“经营租赁”，“Finance lease”/“Operating lease”）。
  2. **融资租赁**：表“租赁投资”3 行：租赁投资总额 / Gross investment in the lease（G）；租赁投资净额 / Net investment in the lease（N）；未实现融资收益 / Unearned finance income（UF）；其后逐期表“利息收入分摊” / “Finance income by period”，列：期 / 期初 / 利息收入 / 收款 / 期末（Period / Opening / Finance income / Receipt / Closing），末行“合计” / “Total”列出利息收入合计与收款合计。
  3. **经营租赁**：表“租金收入”2 行：每期租金收入 / Rental income per period（P）；租赁期合计 / Total over the term（n × P）。
  4. 表下论断句（先 `term` 后 `presentValue`，再明细句），再是固定说明。整组规则违反时结果区只显示规则文案。
- **✦ 入口**：一个 `InterpretButton`，在结果区标题旁；`aria-label` 为“解读出租人租赁” / “Interpret the lessor lease”；`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`。输入不完整、有误或整组规则不满足时用共享 `blocked=` 传原因，**不手写 `disabled`**。原因顺序照 MA-32：

  ```text
  ll.pending（解读中） → 有结果则无原因 → 整组规则违反则 ll.outOfScope → firstFieldReason(state, t, "ll")（ll.fixField / ll.missingField）
  ```

  | 键 | 中文 | 英文 |
  | --- | --- | --- |
  | `ll.pending` | `正在解读。` | `Interpreting.` |
  | `ll.outOfScope` | `不在本页范围，先修改输入` | `Outside this page; change the inputs first` |
  | `ll.fixField` | `先修正“{field}”。` | `Fix “{field}” first.` |
  | `ll.missingField` | `还缺“{field}”，填完全部输入即显示结果。` | `“{field}” is missing; fill in every input to see the result.` |
  | `ll.rule.term_exceeds_life` | `租赁期长于使用寿命，先修改输入` | `The lease term is longer than the useful life; change the inputs` |

  前 4 行逐字照 FA-36（`accounting-policy-change-labels.ts:42`–`:44`、`-labels-en.ts:37`–`:39`）与 MA-32。
- **换公司重置**：共享 `useResetOnCompanyChange`（照 FA-36 `AccountingPolicyChange.tsx:91`）；自有延迟加载往返用例 `packages/web/test/lessor-lease-loading.test.tsx`。
- **让回答过时的入口**：5 个字段中任一值的规范值或有效性变化；切换公司；载入样例或 `?sample=FA-38`；切换语言或教学开关按 S59 共用表。除此之外不得有别的入口。
- **异步事件表**：S59 共用表 a–i 逐行验收。业务键 = 公司 + 5 个字段的有效性 + 有效字段的规范值（D1280 ③）。
  - **a′ 行**：r 由 `6` 改为 `6.001` → 过时（`invalid`）；改为 `6.0` 或 `06` → 不过时；n 由 `5` 改为 `05` → 不过时。
  - **合法修改**：L 改为 7（a）→ `term` 变为 `notMet`，仍为融资租赁；再把 U 改为 200000（c）→ 结果区换成“租金收入”表，逐期表消失。
  - **整组规则**：n 改为 7（n4）→ 结果区只显示规则文案，✦ `blocked`、原因 `ll.outOfScope`；面板打开时发生则面板随即关闭（D1273 ②），焦点回 ✦。
  - **第 i 行**：有回答且面板打开时清空 U：✦ 仍可关闭（点击与 Esc 各一个测试），关闭后焦点回 ✦，且为 `blocked`，原因点名“未担保余值”。
- **Tab 顺序**：P、n、r、U、L、“载入教学样例 FA-38”、✦，由组件测试断言；逐期表本身不进 Tab 序列，390 px 下的横向滚动容器照 FA-14 可用键盘滚动。
- **规则 28 布局**：照 FA-14 与 MA-32；金额列按 17 字符验证；逐期表 390 px 下表格横向滚动、首列“期”固定（照 FAMA-32 `:207`）。
- **红绿主题**：本页金额都不为负；“满足 / 不满足”与分类不用颜色区分对错，只用文字；颜色只取主题变量。
- **菜单搜索别名**：不加；nav-search ±0。
- **菜单图标**：按 D1292 ③，`packages/web/src/app/icons.tsx` 在 `"/held-for-sale"`（`:72`）之后加 `"/lessor-lease"`，路径（“钥匙加向外箭头”：出租人把资产交出去）：

  ```text
  M3 9a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0ZM10 9L18 9M15 9L15 11.5M17.5 9L17.5 11M12 17L21 17M18 14L21 17L18 20
  ```

  110 字符。`design/tasks/UI-23-evidence/nav-icons.json` 在 `"/held-for-sale"`（`:164`–`:167`）之后同步加该键（`meaning`：“钥匙加向外箭头 = 出租人把资产租出去”），否则 UI-23 的 t1 失败；[UI-23](UI-23-site-and-nav-icons.md) 映射表在末行（`:155`，第 106 行）之后追加一行并注明“FAMA-75 追加”，`:157` 的计数同步改写（菜单项与总数各加 1），不重排编号。与 `/lease-liability`（`icons.tsx:91`–`:92`，斜放的钥匙）区别在横放钥匙与向外箭头；若实现者或 QA 认为两者不易区分，停下报 PO 换图，不自行改。

### D1253 自查（两项都适用）

- **往返**：照 FAMA-73“D1253 自查”的冷路径与已加载路径；清空的字段改为 U。
- **窄屏**：390 px，中、英各一次，用 w1（逐期表 60 行、17 字符金额）、c（经营租赁）、n3（r = `6%`）与 n4（n = 7）。量测项照 FAMA-73：项目列每格 ≥ 8rem、英文每个单词恰 1 个矩形（最长行标签 “Present value of lease receipts”，最长字段标签 “Implicit rate per period (%)”）、最宽值单元格 1 个矩形且 `scrollWidth ≤ clientWidth`；逐期表容器可横向滚动而 `document.documentElement.scrollWidth ≤ 390`；n3 量阻断原因、n4 量规则文案与 ✦ `title` 一致。PR 附量测值。

### 端到端场景

- **教学样例 E2E**（验收 #9）：新慢测 `packages/infra/test/http/textbook-sample-fa38-gui.slow.test.ts`（照 `textbook-sample-ma32-gui.slow.test.ts`；FA 节第一个此类文件），中文 / 红与英文 / 绿各一个用例：
  1. 生成教学公司后进公司页，样例目录 FA 节“租赁”组的 FA-38 行（排在 FA-14 之后）“打开”；落在 `#/lessor-lease`，5 个字段已填好，地址里已没有 `sample`。
  2. “分类”表 5 行与样例逐值相符（融资租赁）；“租赁投资”3 行；逐期表 5 行与样例表逐值相符，合计利息收入 83,818.46；论断句为两条“满足”的本语言句子。
  3. ✦ 可见、可聚焦、`aria-disabled` 不为 `true`；Enter 打开面板：回答以本语言引用 **421,236.38、436,181.54、520,000.00、83,818.46**，含 `term = met` 与 `presentValue = met` 两句原文与融资租赁明细句；Esc 关闭，焦点回 ✦。
  4. **改成经营租赁**：L 改为 7、U 改为 200000（c）：分类为经营租赁，“租金收入”表 100,000.00 / 500,000.00，逐期表消失；再开 ✦ 得到经营租赁明细句。
  5. **可见的阻断**：L 改回 6、n 改为 7（n4）：结果区只显示规则文案；✦ 仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于本语言的“不在本页范围，先修改输入”；点击与 Enter 都不发 `/ai/interpret` 请求。n 改回 5、清空 U：原因变为“还缺“未担保余值”……”。
  6. 每步 `expectInView`（`packages/infra/test/support/ai-interpret-layout.ts:58`）与 `expectNoOverflow`（`:77`）。
- **GUI 走查慢测**（`packages/infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts`）：新增 `infra/test/support/textbook-walkthrough-fa38.ts`（照 `textbook-walkthrough-fa36.ts`），在 `textbook-walkthrough-samples.ts` 的 `walkFa36` 导出（`:47`）之后导出 `walkFa38`；按文件头规则（`:5`–`:6`：“A new FA sample goes at the end of the last case, before FA-2; split again once a case passes 60 s”），在用例 `walkthrough-fa-5`（`:117`）中 `walkFa36` 调用（`:135`）之后调用；文件头 FAMA-69 说明行（`:20`）之后加一行 FAMA-75 说明。该用例超过 60 s（看最近一次 Full 的实测）时按 D1134 拆分，另起 `walkthrough-fa-6`，在 `:21` 之后补一行拆分说明。步骤（只用键盘）：打开 FA-38 → 核对分类与逐期表 → ✦ 回答 → L 改为 7（a）→ U 改为 200000（c，经营）→ n 改为 8（n4，规则文案）→ 清空 U。390 px 矩阵：w1 中文 / 绿、c 英文 / 红、n4 中英各一次。金额比较按 D1228 调用 `money()`。
- **HTTP 端到端**（`infra/test/http/ai-interpret-fa-s77-lessor-lease.test.ts`，照 `ai-interpret-fa-s73-accounting-policy-change.test.ts`）：样例、a–f、e′ 得到完整回答且只含对应取值的说法；n1–n3′ → 400，n4 → 200 与 `invalid`，模型调用均 0 次；隐私断言同文件。
- **场景测试**：`infra/test/scenarios/textbook/fa38-lessor-lease.test.ts`，照 `fa36-accounting-policy-change.test.ts`：样例与 c 的完整计算，逐期表 Σ 利息 = UF、末期期末 = U。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `05bca2d` 计数 |
| --- | --- | --- | --- |
| P1 | 见“现状缺口”P1 的两条命令 | 没有已有实现 | 0 / 0 |
| P1′ | 见“现状缺口”P1′ | 本项加入实现后逐条分类 | 0 |
| P3 | `git grep -n -I -e "toHaveLength(69)" -e "样例共 69" -e "69 行" -e "目录 69" <rev> -- packages docs/user scripts` | 样例数 69 → 70，逐条分类 | PR 在实际 base 上重跑，逐条回应（`demo-textbook.test.ts:186` 改；FA-37 的历史行不改，另加本项新行） |
| P4 | `git grep -n -I -e "accounting-policy-change" -e "held-for-sale" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录 FA 位置、导航位置与图标 | PR 逐文件回应 |
| P5 | `git grep -n -I -w -e "FA-36" -e "FA-14" <rev> -- packages/infra/test` | 教材契约顺序串、路由表、分组表、来源表与 FA 走查 | PR 逐文件回应 |

- **计数**（在实际 base 上重跑）：

  | 计数 | `05bca2d` | 本项单独合并后 | 位置 / 命令 |
  | --- | --- | --- | --- |
  | 样例 | 69（FA 37） | **70**（FA 38） | `demo-textbook.test.ts:186`；契约上限 `.max(100)` 不触及 |
  | FA 分组数 | 27 | 27（并入“租赁”组） | `demo-textbook.test.ts:260` `["FA", 37, 27]` → `["FA", 38, 27]`；分组表 `:214` `["FA", "租赁", ["FA-14"]]` → `["FA-14", "FA-38"]` |
  | ✦ 范围 | 93 | **94** | 见 P2 命令 |
  | 导航 | 89 | **90** | 见 P2 命令 |
  | 迁移 | 039 | 039 | — |

  ② MA-33 也合并后：样例 71、范围 95、导航 91；后合并者 rebase 后按实际值改。

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateLessorLease(" -e "lessorLeaseClaims(" <head> -- packages/web/src` 及输出。预期：页面的结果所有者只调用一次计算函数；`lessorLeaseClaims(` 为 0 处。

## AI 能力在界面上的体现

1. **在哪里、什么状态下看到 ✦，按下后看到什么**：侧栏“财务会计专题” → “资产” → “出租人租赁”页（持有待售资产之后），结果区标题旁一个 ✦“解读出租人租赁”。5 个字段有效且租赁期不长于使用寿命时可按；按下后面板先念页面上实际填的 5 个数，再给两条分类标准的判断（样例“租赁期 5 期达到使用寿命 6 期的 75%，满足租赁期标准。”“租赁收款额现值 421,236.38 达到公允价值 436,181.54 的 90%，满足现值标准。”）与分类明细（“据此分类为融资租赁：租赁投资总额 520,000.00，租赁投资净额 436,181.54，未实现融资收益 83,818.46。”）；教学开关开时追加 3 句原理。公司页样例目录的 FA-38 行可直达本页（`?sample=FA-38`）。
2. **阻断时可聚焦、可读原因**：字段为空或有误时，✦ 用共享 `blocked=` 传原因，**点名第一个出问题的字段**（D1280 ②）；租赁期长于使用寿命时原因为“不在本页范围，先修改输入”，结果区同时显示规则文案。按钮仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于页面上的说明。教学样例 E2E 步骤 5 与验收 #7 断言。
3. **同一组 claim 文字**：页面论断句、演示回答、AI 指令都取 `lessor-lease-claim-text.ts` 的同一组句子（规则 31），判定只在 `lessor-lease-claims.ts`。
4. **非 ✦ 情形**：本项新增 ✦；FA 节第一个有教学样例 E2E 的计算器页。

## 可读性

### 界面可读性（进入验收 #16）

1. **不截断**：页面标题、两个组标题、5 个字段标签、三张结果表的列头与行标签、逐期表列头、阻断说明、规则文案、样例按钮、✦ 按钮文字都满足 `scrollWidth ≤ clientWidth + 1`；390 px 下页面与 `main` 不横向溢出（`expectNoOverflow`；逐期表只在自身容器内滚动），在 w1 英文（17 字符、60 行）与 n4 英文规则文案上断言。
2. **在视口内**：1440 × 900 下，面板标题、✦、“分类”表首行用 `expectInView` 断言；样例与 w1 各一次（w1 的 60 行逐期表不把 ✦ 推出视口：✦ 在结果区标题旁，逐期表在“分类”与“租赁投资”之后）。
3. **中英、红绿**：四种组合各一张自查截图（样例，面板打开），另附经营租赁 c 一张；CSS 中不出现字面色值（PR 附 `git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" <head> -- packages/web/src/lessor-lease` 为 0 行）。
4. **答案长度**：结构上界英文 + 原理 1,129 ≤ 1200（余量 71）；合法实测最大值在 PR 分列。
5. **键盘**：Tab 依次到达 5 个字段、样例按钮、✦；Esc 收起后焦点回到 ✦。

### 代码可读性（进入验收 #17）

照 FAMA-71“代码可读性”表，数值不变：每个新增或改动的函数 ≤ 80 行、嵌套 ≤ 3 层；每个新文件 ≤ 250 行（figures 另立 `figures-fa38.ts`）；计算、论断、句子、字段、schema 分文件。另加：

| 要求 | 规则 | 验收方式 |
| --- | --- | --- |
| 重复 | 舍入与格式化用 `roundedUnits` / `fixed`；百分之一解析导入 `hundredths`；现值分数优先导入 FA-14 的 `presentValues`，不另写；✦ 原因与深链只用 `management/calculator-page.ts` | PR 附 `git grep -c -e "export function hundredths(" -e "export function roundedUnits(" -e "export function firstFieldReason(" -e "export function presentValues(" <head> -- packages` 前后对比（不增加）；`git grep -n -e "useSearchParams" -e "function firstFieldReason" <head> -- packages/web/src/lessor-lease` 为 0 行 |
| 命名 | 标识符前缀 `lessorLease`（类型 `LessorLease*`），文件与目录 `lessor-lease*`；页面文案键前缀 `ll.`，导航键 `shell.lessorLease`（由路径推出，`navigation.ts:5`）；字段键用上表英文业务名；规则码 `term_exceeds_life` | 组件测试断言 `ll.*` 中英键集合相同 |
| 精确计算 | 价值计算只在 calc 文件一处，用 bigint，不出现 `Math.pow`、`**` 作用于 number、`toFixed` | PR 附 `git grep -n -E "Math\.pow|toFixed" <head> -- packages/core/src/contracts/lessor-lease*` 为 0 行 |

热点文件只追加并在 PR 写明。

## 冲突域

- **专属文件**：页面 `web/src/lessor-lease/`；契约 `core/src/contracts/lessor-lease*.ts`（`lessor-lease`、`-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；应用层 `core/src/application/lessor-lease.ts` 与 `ai-interpret-scopes/lessor-lease.ts`；演示 `infra/src/demo-ai-lessor-lease.ts`；标签 `web/src/ai-interpret/interpret-labels-lessor-lease.ts`；样例 `core/src/textbook/fa38-lessor-lease.ts`、`fa38-lessor-lease-contrasts.ts`、`lessor-lease-types.ts`、`figures-fa38.ts`；D990 用例文件、E2E、走查、HTTP、场景与页面测试。
- **教材共享面**：
  - `packages/core/src/textbook/catalogue.ts`：路由联合中 `| "/accounting-policy-change";`（`:127`–`:128`）之后加 `// FAMA-75 (D1309): FA-38 joins the lease group; appended after FA-36.` 与 `| "/lessor-lease"`（`;` 移到新行）；ID 顺序表 `"FA-36"`（`:220`）之后、`"FA-37"`（`:221`）之前加 `"FA-38"`。
  - `packages/core/src/textbook/catalogue-fa.ts`：fa36 导入（`:40`）与 figures 导入（`:69`）之后各加一行；条目在 fa36 条目（`:250`–`:255`）之后、fa37 条目（`:256`–`:264`）之前。`references` 与 FA-14 相同（`fa14-lease-liability.ts:56`–`:59`：`{ book: "openstax-fa", chapters: ["Long-term liabilities"] }`、`{ book: "cpa-kuaiji", chapters: ["租赁"] }`），按首选书首章（`packages/core/src/contracts/demo-textbook.ts:200`–`:208`）并入“租赁”组，FA 组数不变；以 `textbookSampleGroups` 实际输出为准。
  - `packages/core/src/textbook/index.ts`：fa36 导出块（`:561`–`:568`）之后加 fa38 块。
  - `packages/core/src/contracts/demo-textbook.ts`：路由（`:134`–`:135`）之后加 FAMA-75 注释与 `"/lessor-lease"`。
  - `packages/web/src/app/routes.ts`：`:90`（held-for-sale）之后；`packages/web/src/app/lazy-pages.ts`：HeldForSale（`:177`）之后加 `LessorLease` 一行。
  - `packages/web/src/app/navigation.ts`：**只加一行** `{ to: "/lessor-lease" }`，在“资产”子组（`shell.nav.assets`，`:72`）的 `/held-for-sale`（`:83`）之后、子组链接表结束（`:84`）之前。
  - `packages/web/src/ui/labels.ts`：`shell.lessorLease` 加在中文 `shell.heldForSale`（`:112`）与英文（`:265`）之后，值为“出租人租赁” / “Lessor lease”。
  - `packages/web/src/app/icons.tsx` 与 `UI-23-evidence/nav-icons.json`：见“菜单图标”。
  - `packages/infra/test/http/demo-textbook.test.ts`：顺序串 `:75` 中 “FA-36” 之后、“FA-37” 之前加 “FA-38”；路由表 `:170` 之后加 `["FA-38", "/lessor-lease"]`；样例数 `:186` 改为 70；分组表 `:214` 改为 `["FA", "租赁", ["FA-14", "FA-38"]]`；分节计数 `:260` 改为 `["FA", 38, 27]`；来源表 `:478` 之后加 `["FA-38", "/lessor-lease", "/lessor", "FAMA-75"]`（第 3 列照相邻行写法，开工时核对）。
  - 用户文档：`docs/user/teaching-samples.md` 在 `:97` 之后加“FAMA-75 / FA-38 起样例共 70 个”行（写明并入“租赁”组），在 `:103` 之后加“FA-38 起公司页有 70 行样例目录”行，表格在 FA-36 行（`:178`）之后、FA-37 行（`:179`）之前加 FA-38 行；`docs/user/ui-guide.md` 在 `:231` 之后加一行；`docs/user/ledger.md` 在会计政策变更节（`:334`–`:343`）之后、`## 成本结转过账`（`:344`）之前加 `## 出租人租赁（FA-38，S77）`，照 FA-36 节写入口、输入、整组规则、教学样例与对照（a、b、c、e′、n4），并写一句与承租人页（`:118`）的区别。
- **共用文件**（只追加）：“登记”表各文件、`demo-answer-cases.ts`、`demo-answer-search-scopes.ts`、`textbook-walkthrough-samples.ts`、FA 走查慢测、`docs/user/ai.md`；contracts 子路径三处（见“登记”）。
  - 导航与路由基线：`packages/web/test/App.test.tsx` “资产”子组列表中 `shell.heldForSale`（`:481`）之后加一行；`packages/web/test/app-route-table-baseline.ts` 路由表在 FAMA-69 项（`:444`–`:451`）之后加一项（注释 `// FAMA-75 (D1309): appended after accounting-policy-change.`），导航表在 heldForSale 项（`:635`）之后加一项。
  - `scripts/test-shard-weights.json`：按 **D821**，只在文件末尾另起本项新测试文件的键；FA 走查键只由本项按实测更新。⑦ B29（#1165）只改 5 个已有键的值、不动末尾，不冲突；与 ② MA-33 都在末尾追加，后合并者 rebase。权重取值按 D1282 v6 的口径。
- **与 S77 ② MA-33**：唯一共用的是“登记”表各文件、contracts 子路径三处、`demo-answer-*` 两个支持文件、`demo-textbook.test.ts`（不同行）、`catalogue.ts` / `demo-textbook.ts` 路由联合（不同位置）、`ai.md`、`teaching-samples.md`、`ui-guide.md`、`icons.tsx`、`nav-icons.json`、UI-23 映射表末尾与 `scripts/test-shard-weights.json` 末尾；都是追加，后合并者 rebase 并把计数改为实际值。
- **不改**：FA-14 租赁负债页与其契约（只导入 `presentValues`）；`web/src/ai-interpret/` 共用代码（除追加本页登记）；`interpret-button.tsx`；`management/calculator-page.ts`（接口不够用时停下报 PO，不改签名）；已有页面；`docs/demo/**`。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例与 a–f、e′、n4′、w1–w3 的结果与 2 个论断、分类逐值相符；逐期表 Σ 利息收入 = UF、末期期末 = U、每期利息收入 ≥ 0、0 ≤ N ≤ G（性质测试，固定种子）；现值标准用精确分数（e / e′ 边界） | 契约单测 |
| 2 | **字段与整组规则**：n1–n4″ 照上表；先 trim 再查长度；期数不接受小数点；n > L 为 `term_exceeds_life`，n = L 合法；有字段错误时不判整组规则；页面与 schema 互相接受 | 契约单测、组件测试 |
| 3 | **论断**：唯一判定在 `lessor-lease-claims.ts`；4 个格各有固定见证；d（恰 75%）与 e（恰 90%）各为 `met` 的边界用例 | 契约单测 |
| 4 | **三端措辞**：只含“说”的内容，不含“不说”清单任一项；Claim 与明细句渲染清单中英逐行对应 | 组件测试、演示测试 |
| 5 | **✦ 与 HTTP**：新范围后共 94 项（② 先合并则 95）；严格 5 键；字段错误 → 400、整组规则 → 200 与 `invalid`，模型调用均 0 次；白名单 9 键，经营租赁时 4 键为 `null`；逐期表不进上下文；隐私断言 | HTTP 测试 |
| 6 | **D990**：搜索覆盖 4 个分支与两种分类；结构上界精确断言（中 294 / 中 + 原理 452 / 英 598 / 英 + 原理 1,129）；合法实测最大长度在 PR 分列 | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改（a → c 结果形态切换）、整组规则、第 i 行；Tab 顺序；期数 `numeric`、其余 `decimal`；Esc 回焦点；✦ 阻断用共享 `blocked=`，顺序 pending → 结果 → `ll.outOfScope` → 点名第一个字段（D1280 ②），无手写 `disabled` | 组件测试 |
| 8 | **换公司重置**：共享 hook；自有延迟加载往返用例 | 组件测试 |
| 9 | **✦ AI 入口与 AI 解读**：页面结果区有可见的 ✦ 入口（Tab 可达、Enter 打开）；样例计算后打开面板得到 AI 解读，回答以本语言引用 421,236.38、436,181.54、520,000.00、83,818.46，含两条“满足”原文与融资租赁明细句；c 得到经营租赁明细句；步骤 5 的“不在本页范围”与点名字段两类阻断可见；中文 / 红、英文 / 绿两个 E2E 用例全部步骤通过 | CI 链接 |
| 10 | **教材共享面**：目录 70 条、FA-38 并入“租赁”组、`["FA", 38, 27]`、顺序串、来源表、路由表、导航 90、用户文档同步；P3–P5 逐条回应 | 契约测试、PR 正文 |
| 11 | **导航、图标与搜索**：“资产”子组在持有待售资产之后新增一项；新图标在 `icons.tsx` 与 `nav-icons.json` 中一致（UI-23 t1 通过）；nav-search ±0 | App 测试、UI-23 测试、bundle 报告 |
| 12 | **走查慢测**：FA 走查步骤与 390 px 矩阵在 CI 通过；用例超过 60 s 时已按 D1134 拆分 | CI 链接 |
| 13 | **D1253 自查**：往返与窄屏量测结果附在 PR 正文 | PR 正文 |
| 14 | **预算**：预算串通过，两次 run 链接（读键、带预算） | bundle 报告 |
| 15 | **独立 QA**：走查样例与 a、b、c、d、e、e′、w1、n3、n4，确认“租赁收款额”“未担保余值”“租赁投资总额 / 净额”“未实现融资收益”说法正确；逐期表可逐行核对且合计等于未实现融资收益；c 的结果形态切换清楚；与承租人页的区分说明可读；侧栏新图标在浅色与深色下可辨、且与“租赁负债（承租人）”的图标可区分 | QA 回执 |
| 16 | **界面可读性 5 条** | 慢测、组件测试、PR 截图 |
| 17 | **代码可读性**：FAMA-71 表 + 本书三条补充 | PR 正文、评审 |
| 18 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②） | PR 正文 |

## 性能·预算

- **性能**：纯计算；n ≤ 60 期的 bigint 分数运算；页面计算 ≤ 50 ms（照 FAMA-32 `:189` 的组件测试写法，用 w1 的 60 行）；解读请求服务端 < 50 ms（不含 AI）。
- **预算**：

  | 项 | 预算 | 说明 |
  | --- | --- | --- |
  | 首屏 | ≤ +150 B | 导航一项 + 路由登记 + 标签键 + 图标路径（110 字符），同 FAMA-73 的推导 |
  | 新路由 `LessorLease.tsx`（route） | ≤ +45,056 B | 共享入口 + 本页（D1287 通则），含 `calculator-page.ts` 副本 |
  | 新路由 chunk 与页面 CSS chunk | 各 ≤ +20,480 B | 只计本页自身 |
  | 公司页 `Companies.tsx` | ≤ +128 B | 目录一行 |
  | 面板 `interpret-panel.tsx` | ≤ +450 B | 标签登记一行 |
  | nav-search | ±0 | 不加别名 |
  | 其他 | ±0 | 未列出的一律 ±0 |

- **预算串**：

  ```text
  --first-screen +150 --route src/lessor-lease/LessorLease.tsx=+45056 --chunk src/lessor-lease/LessorLease.tsx=+20480 --chunk assets/LessorLease.css=+20480 --route src/companies/Companies.tsx=+128 --chunk src/companies/Companies.tsx=+128 --route src/ai-interpret/interpret-panel.tsx=+450 --chunk src/ai-interpret/interpret-panel.tsx=+450
  ```

  先不带预算跑一次读出准确键（那次即实测），CSS 键不符时以实际键为准并在 PR 写明，再带预算跑；两次 run 链接贴进 PR。实测超过任一项即停下报 PO，不压缩路径、不删图标、不调预算。② 先合并时首屏基线随之变化，仍按 +150 计本项增量。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python 整数（金额为分、利率为万分之一）与 `fractions.Fraction` 独立复算，只用标准库：

- 脚本与输出：[`FAMA-75-evidence/recompute-fama75.py`](FAMA-75-evidence/recompute-fama75.py) 与 `recompute-fama75.out.txt`，**与本书同一 PR 入库**。复跑：Windows 先设 `PYTHONIOENCODING=utf-8`，在 `FAMA-75-evidence/` 下运行 `python recompute-fama75.py > recompute-fama75.out.txt`；`git diff --no-index --ignore-cr-at-eol` 与入库版无差异；随机段种子 `random.Random(74)`；末行 `ALL MATCH`。
- 输出覆盖：样例与逐期表（末期期末 = U、Σ 利息 = UF）；对照用例 a–f、e′、n4、n4′；w1–w3 与结构上界；随机段 20,000 组的界值、4 格见证、负利息行数；D990 结构上界与样例回答长度（中 + 原理 399、英 + 原理 1,076）及全文。
- 随机段只证明可达格与界值，不作测试依据；开发者的单测须独立实现，不复制脚本。实现措辞若改动，须同步改脚本并重跑。

## 不在范围

- 期初收款、初始直接费用、担保余值、可变租赁付款额、购买选择权；所有权转移、优惠购买选择权、专用资产等其他分类标准；
- 售后租回、转租、租赁变更；生产商或经销商出租人的销售损益；经营租赁的折旧计算；
- 承租人计量（FA-14 已有，不改）；读账、生成凭证、过账；迁移。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1309 | FAMA-75 FA-38 出租人租赁（S77 ①）（PO 提议，待评审）：<br>① **范围**：出租人对期末等额收租的租赁做分类与计量；路由 `/lessor-lease`，导航在“资产”子组持有待售资产之后，侧栏名“出租人租赁”，图标“钥匙加向外箭头”（D1292 ③）；样例 FA-38（P 100,000、n 5、r 6%、U 20,000、L 6；PVp 421,236.38、FV = N 436,181.54、G 520,000.00、UF 83,818.46，两条标准都满足，融资租赁），并入 FA“租赁”组（与 FA-14 同引用），FA 组数不变；样例 69 → 70、范围 93 → 94、导航 89 → 90；任务书号 FAMA-75（FAMA-74 已被 FA-37 占用）；不加迁移；<br>② **字段**：5 个，均必填；P 0.01–999,999,999.99、n 1–60 整数、r 0–20.00%、U 0–999,999,999.99、L 1–100 整数；字段规则照 FA-14 与 MA-32；<br>③ **整组规则** `term_exceeds_life`（n > L 违反），只在字段都有效时判定：页面只显示规则文案、✦ `ll.outOfScope`、HTTP 200 与 `invalid`、模型调用 0 次；<br>④ **分类（教学简化）**：租赁期 ≥ 75% 使用寿命或收款额现值 ≥ 90% 公允价值，任一满足即融资租赁；公允价值取收款额与未担保余值按内含利率的现值，不单独输入；不判断所有权转移等其他标准；<br>⑤ **计算**：bigint 精确分数；PVp、FV 各由精确和只舍入一次；现值标准用精确分数比较；逐期表每个期末由剩余精确现值只舍入一次、利息倒挤（照 FA-14），Σ 利息 = UF、末期期末 = U；半分远离零；<br>⑥ **论断**：`term` × `presentValue`（met / notMet），4 格全部可达且各有固定用例；分类由二者推出，只决定明细句与结果形态；逐期表不进 AI 上下文；<br>⑦ **✦ 阻断顺序** pending → 有结果无原因 → `ll.outOfScope` → 点名第一个字段；只用 `calculator-page.ts` 的共享 helper（D1298）；<br>⑧ **D990**：结构上界 中 294 / 中 + 原理 452 / 英 598 / 英 + 原理 1,129，余量 71；<br>⑨ **预算**：首屏 ≤ +150 B；新路由 route ≤ +45,056 B，route chunk 与 `assets/LessorLease.css` 各 ≤ +20,480 B；Companies ≤ +128 B；interpret-panel ≤ +450 B；其余 ±0；首次不带预算的 run 即实测，超出即停；<br>⑩ 独立 QA 需要；D1253 ①② 都适用；可见 ✦ 入口与 AI 解读写入验收（#9）；新增 FA 节第一个教学样例 E2E；权重新键按 D821 追加在末尾；<br>⑪ 不做期初收款、初始直接费用、担保余值、可变付款、售后租回、转租、租赁变更与经营租赁折旧 | 场景 | 本书；`FAMA-75-evidence/`；[S77](S77.md) ①；FAMA-32（D1047）；FAMA-73（D1299）；D1298；D1280 ①②；D1292 ③；D990；D1253；D821 |
