# FAMA-97 寿命期不同的互斥项目：共同年限法与等额年金法（MA-45）

- 来源：S87 槽位 ②，题目由 **D1360** 定（[S87](S87.md)，与本书同一 PR 入库）。设计决定 **D1362**（TL 分配编号；设计由 PO 决定，随本书 PR 评审）。样例号 MA-45；任务书号 FAMA-97。题目：CPA《财务成本管理》“投资项目资本预算”章的**互斥项目的优选**：两个互斥项目寿命期不同时，直接比较净现值可能选错；用**共同年限法**（把两个项目重复投资到寿命的最小公倍数年限再比较净现值）或**等额年金法**（净现值 ÷ 年金现值系数，比较每年相当的金额）排序，两法结论相同。
- **排期**：S87 槽位 ②，与 ①（FAMA-96，FA-47 合同成本，D1361）、③（Backlog 48，`design/tasks/BL-48-s86-nit-sweep.md`）**并行**。
- 基线：main `5c2e5a22`（#1242 合并后，含 S86 的 FA-46、MA-44 与 Backlog 46/47）。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。**开工与 rebase 时在实际 base 上重核全部行号**；不符时停下报 PO。
- 只计算，不过账，不加迁移（D685；迁移仍为 039，`packages/infra/migrations/sqlite/039-accruals.sql`）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1228、D1230、D1231 与 D1253 ①②（两项真实 Chrome 自查**都适用**）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest，别的会话持有本地窗口时不起任何 node 进程（规则 16）。
- PR 正文第一行写“任务书：`design/tasks/FAMA-97-unequal-life-projects.md` @ `<main 上的提交>`”（规则 22）。**PR 首次推送时正文就带“## AC / DoD”与“rebase 自查”两节**，逐条列出验收 #1–#18，每条写证据或“待窗口”。
- 样例按钮统一措辞：“载入教学样例 MA-45” / “Load teaching sample MA-45”。
- **结构照 MA-44**（[FAMA-95](FAMA-95-gradual-supply-eoq.md)，`packages/web/src/gradual-supply/`）：不带符号的两位小数字段与整数字段、整组规则（200 + `invalid`）、一张三列结果表、两个精确论断、舍入脚注。**凡本文没写的做法，一律照 FAMA-95 的对应小节与 MA-44 的实现**：字段规范化、20 字符规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式、三端措辞验收、复算脚本入库、bundle 取证、PR 正文写法、教学样例 E2E 与 MA 走查写法。
- **先例只说明做法，不代替批准**（S85 回顾行动项 2，`design/tasks/S85.md:103`）：FA-45 的 D1350、FA-46 的 D1359 都是 TL 对个案的批准；本项照做任何放宽（内边距、预算、措辞、上限）前都须先报 TL/PO，未经批准的放宽评审判阻塞。
- **页面骨架只用共享骨架**（Backlog 45，D1349）：`packages/web/src/management/calculator-results.tsx` 的 `CalculatorResults`（组件 `:91` 起）、`calculatorBlockedReason`（`:41` 起）与 `answeredKey`（`:57` 起）；✦ 为骨架内的 `InterpretButton`（`:115` 起）。用法照 MA-44 的 `packages/web/src/gradual-supply/GradualSupply.tsx`。样例深链用 `packages/web/src/management/calculator-page.ts:35` 的 `useSampleDeepLink`。本页目录中不得出现自写的 `blockedReason`、`answeredKey`、`Workspace`；**不改** `calculator-results.tsx` 与 `calculator-page.ts`，接口不够用时停下报 PO。
- **年金现值系数在本页契约里用闭式精确计算，不导入 MA-6 的 `capital-budgeting-exact.ts`，也不导入 MA-40 的 `projectSensitivityAnnuity`**（`packages/core/src/contracts/project-sensitivity-calc.ts:90`）：照 D1328 的先例（`design/tasks/FAMA-87-project-sensitivity.md:18`），本页自带一个 10 行以内的闭式函数，MA-6、MA-40 的契约与页面都不改。
- **登记顺序**：`gradualSupply`（S86 ②）是 `5c2e5a22` 上各登记处的末项（如 `packages/core/src/contracts/ai-interpret.ts:497`–`:502`）。① 的 `contractCosts` 追加在它之后，**本项 `unequalLifeProjects` 排在 ① 之后**。本项先合并时，直接追加在 `gradualSupply` 之后；① 后合并时由 ① rebase 插到 `gradualSupply` 与本项之间。
- MA-45 加入 MA 节已有的“投资项目资本预算”组（MA-40 之后），**MA 组数不变，仍为 21**。

## PO 已定

以下 7 条由 PO 在本书中定下（D1362），开发中不改；评审若改，须同步改本书与复算脚本并重跑：

1. **现金流量形态固定**：每个项目在第 0 年一次投入原始投资，此后寿命期内每年年末现金净流量相等（普通年金），寿命期末无残值、无营运资本回收。不等额现金流量、残值与税后折旧不在本页（MA-6、MA-40 已覆盖）。
2. **共同年限取两个寿命的最小公倍数**，两个项目各自按原样重复投资到该年限；寿命上限 20 年，最大共同年限 380 年（19 与 20）。本页同时显示两种方法，不让用户选方法。
3. **选择规则**：两个项目的净现值都小于零时为 `neither`（两个都不可取）；否则按等额年金的精确值比较，高者胜，相等为 `tie`。净现值恰为 0 的项目可以接受（对照 h）；只有一个项目净现值为负时，另一个项目胜出（对照 i）。
4. **寿命相同不在本页**：两个寿命相等时为整组规则 `same_life`，页面提示直接比较净现值，不出表。
5. **不谈内含报酬率、回收期、现值指数、敏感分析与通货膨胀**：本页只讲寿命期不同时净现值的可比性（见“三端措辞”的 `NEVER`）。
6. **资本成本两个项目共用**；金额不含增值税；只计算，不过账。
7. **样例数字**：下文“样例 MA-45”的数字由 PO 定下（教材常见题型：短寿命项目净现值较小但等额年金较高）；`projectA` 与 `misleads` 同时出现，4 种选择 × 2 种直接比较结论的 8 个组合各有对照。

## 来由

- **难点**：学生常错在三处：
  1. 寿命期不同仍直接比较净现值（样例：项目 B 净现值 14,210.43 高于项目 A 的 11,908.34，但 A 的等额年金 4,788.52 高于 B 的 3,262.82，应选 A）；
  2. 共同年限法只把短寿命项目的净现值乘以重复次数，忘了后续各次投资要折现（样例：项目 A 重复 2 次，共同年限净现值是 20,855.25，不是 23,816.68）；
  3. 两个项目净现值都为负时仍“选较高者”（对照 f、g：两个都不可取）。
- **选题检索**（S81 行动项 5），`5c2e5a22` 上实跑：
  - T1：`git grep -n -I -e 等额年金 -e 共同年限 -e 寿命期不同 -e "equivalent annuit" -e "unequal li" -e "common life" -e "replacement chain" 5c2e5a22 -- packages/core/src packages/web/src design/tasks` 命中 1 行：`design/tasks/FAMA-87-project-sensitivity.md:18`（MA-40 任务书关于不导入 MA-6 模块的说明，与本题无关）；`packages/` 下 0 行，没有已有实现。开工时在实际 base 上重跑，结果写进 PR。
  - T2：`git grep -n -I -e '"ulp\.' -e "ulp-" -e "unequal-life" -e "unequalLife" -e "UnequalLife" 5c2e5a22 -- packages scripts docs/user` 为 0 行；`git grep -n -I -w -e "MA-45" -e "ma45" -e "FAMA-97" -e "D1362" 5c2e5a22 -- packages scripts docs/user` 为 0 行。路由、✦ 范围名、文案键前缀 `ulp.` 与 id `ulp-` 都未被占用。
- **与已有页面的区别**：都不改。
  - **MA-6 资本预算**（`#/management/capital-budgeting`）：单个项目的净现值、内含报酬率与回收期；本页比较**两个互斥项目**，只用净现值与等额年金。
  - **MA-40 投资项目敏感分析**（`#/management/project-sensitivity`，`design/tasks/FAMA-87-project-sensitivity.md`）：单个项目各变量的敏感系数；本页不做敏感分析，答案不出现“敏感”。
  - **MA-35 租赁与购买决策**等其他投资页：不比较寿命期不同的项目。页面口径写明“寿命相同的互斥项目直接比较净现值，不在本页”。

## 设计

### 口径（页面固定说明）

- 本页比较两个寿命期不同的互斥项目：分别算出净现值与等额年金，并把两个项目重复投资到共同年限后再算净现值；两种方法的排序相同。
- **教学简化**：固定说明逐条写出。
  1. 两个项目互斥，只能选一个；
  2. 每个项目在开始时一次投入原始投资，此后每年年末的现金净流量相等，寿命期末没有残值；
  3. 两个项目按同一资本成本折现；
  4. 共同年限取两个寿命的最小公倍数，假设每个项目都能按原样重复投资，现金流量不变；
  5. 两个项目的净现值都小于零时都不可取；寿命相同的互斥项目直接比较净现值，不在本页；
  6. 本页不生成凭证；
  7. 每个值由精确值各自舍入一次；论断按精确值判定。

### 输入（7 个字段，都必填）

| 键 | 字段 | 中文标签 | 英文标签 | 范围 |
| --- | --- | --- | --- | --- |
| IA | `investmentA` | 项目 A 原始投资 | Project A investment | 0.01–9,999,999.99 |
| CA | `annualCashFlowA` | 项目 A 每年现金净流量 | Project A annual cash flow | 0.01–9,999,999.99 |
| nA | `lifeA` | 项目 A 寿命（年） | Project A life (years) | 整数 1–20 |
| IB | `investmentB` | 项目 B 原始投资 | Project B investment | 0.01–9,999,999.99 |
| CB | `annualCashFlowB` | 项目 B 每年现金净流量 | Project B annual cash flow | 0.01–9,999,999.99 |
| nB | `lifeB` | 项目 B 寿命（年） | Project B life (years) | 整数 1–20 |
| k | `discountRate` | 资本成本（%） | Cost of capital (%) | 1.00–50.00 |

- 页面顺序同上，分三组：“项目 A” / “Project A”（IA、CA、nA）、“项目 B” / “Project B”（IB、CB、nB）与“折现” / “Discounting”（k）。字段标签带项目名，✦ 点名字段时不会混淆。
- **范围的取法**：金额上限 9,999,999.99（12 字符）；金额下限 0.01（原始投资与现金净流量为 0 时题目无意义）。寿命上限 20 年覆盖教材题型，共同年限最大 380 年。资本成本 1.00%–50.00%，以 0.01% 计。
- 4 个金额字段与资本成本至多 2 位小数、不带符号；2 个寿命字段只接受数字（`/^\d+$/u`），带小数点即 `invalid`。先 trim 再查长度（20 字符）、`required` → `invalid` → `out_of_range` 的顺序，**都照 MA-44** `packages/core/src/contracts/gradual-supply-fields.ts`（`MAX_TEXT` `:53`，trim `:55`，两个正则 `:61`–`:62`，判定 `:76`）。`-100`、`10%`、`1.234` 为 `invalid`；`" 0160000.5 "` 合法，规范值 160,000.50。
- 整数字段提示 `ulp.issue.whole`，中英逐字照 `gs.issue.whole`（`packages/web/src/gradual-supply/gradual-supply-labels.ts:37`，`-labels-en.ts:35`）；`inputMode` 照 `gradual-supply-inputs.tsx:45`（寿命 `numeric`，其余 `decimal`）。
- **字段错误用例**：

| # | 改动（其余同样例） | 结果 |
| --- | --- | --- |
| n1 | 项目 A 原始投资清空 | `required`（✦ 点名“项目 A 原始投资”） |
| n2 | 项目 B 每年现金净流量填三个空格 | `required` |
| n3 | 项目 A 寿命 = `3.5` | `invalid`（整数字段带小数点；提示 `ulp.issue.whole`） |
| n4 | 项目 B 原始投资 = `-100` | `invalid` |
| n5 | 资本成本 = `10%` | `invalid` |
| n6 | 项目 A 每年现金净流量 = 21 个 `1` | `invalid`（超过 20 字符） |
| n7 | 项目 A 原始投资 = `0` | `out_of_range`（下限 0.01） |
| n8 | 项目 B 寿命 = `21` | `out_of_range` |
| n9 | 资本成本 = `0.99` | `out_of_range` |
| n10 | 资本成本 = `50.01` | `out_of_range` |
| n11 | 项目 B 每年现金净流量 = `1.234` | `invalid`（3 位小数） |

- 合法边界：项目 A 原始投资 0.01、寿命 1 与 20、资本成本 1 与 50 都合法；寿命 0 与每年现金净流量 10,000,000 为 `out_of_range`（复算脚本逐条断言）。

### 计算

金额以分的 bigint 计算，资本成本以 0.01% 的 bigint 计，寿命为 bigint；中间值保持精确分数；每个显示值只在显示时舍入一次（半分远离零，复用 `packages/core/src/contracts/exact-decimal.ts:5` 的 `roundedUnits` 与 `:14` 的 `fixed`；系数到 0.0001，金额到 0.01）。

1. 折现率 r = k ÷ 10,000（精确分数）。
2. 年金现值系数 f(n) = (1 − (1 + r)^−n) ÷ r（闭式精确计算）。
3. 净现值 NPV = C × f(n) − I；等额年金 EA = NPV ÷ f(n)。
4. 共同年限 L = lcm(nA, nB)；重复次数 reps = L ÷ n。
5. 共同年限净现值 = NPV × Σ_{j=0}^{reps−1} (1 + r)^(−j·n)。

- **恒等式**（复算脚本与契约单测逐例断言）：共同年限净现值 = EA × f(L)；因此两种方法的排序恒相同。
- **整组规则**：`same_life`：nA = nB；命中即 200 + `invalid` 带规则码，模型调用 0 次。字段下界保证 r > 0、n ≥ 1，除法安全。
- **负数**：净现值、等额年金与共同年限净现值都可为负，显示经 `packages/web/src/management/page-text.ts:24`–`:29` 的 `decimalText`（负号 “−”），不用颜色。

### 样例 MA-45

题面（`core/src/textbook/ma45-unequal-life-projects.ts` 的 `story`）：甲公司有两个互斥的设备投资项目，资本成本 10%。项目 A 原始投资 100,000 元，寿命 3 年，每年年末现金净流量 45,000 元；项目 B 原始投资 160,000 元，寿命 6 年，每年年末现金净流量 40,000 元。两个项目都没有残值，到期后都可以按原样重新投资。（自编，仿教材例题风格。）

输入：IA 100,000；CA 45,000；nA 3；IB 160,000；CB 40,000；nB 6；k 10。

**结果表**（标题“等额年金与共同年限” / “Equivalent annuity and common period”；列头 项目 / 项目 A / 项目 B；英文 Item / Project A / Project B）：

| 项目 | 项目 A | 项目 B |
| --- | --- | --- |
| 年金现值系数 | 2.4869 | 4.3553 |
| 净现值 | 11,908.34 | 14,210.43 |
| **等额年金** | **4,788.52** | **3,262.82** |
| 共同年限内投资次数 | 2 | 1 |
| **共同年限净现值** | **20,855.25** | **14,210.43** |

- 英文行名依次为 Annuity factor；Net present value；Equivalent annuity；Times invested over the common period；NPV over the common period。第 3、5 行加粗。
- 表上方一行 `ulp.commonLife`：“共同年限：6 年” / “Common period: 6 years”（L = 1 不会出现，因寿命不同时 L ≥ 2）。
- 论断：`choice = projectA`（4,788.52 > 3,262.82）；`naive = misleads`（净现值 B 较高，等额年金 A 较高）。

### 对照用例

只改所列字段，其余同样例；**每个用例由复算脚本逐值断言所列显示值与两个论断，并断言共同年限恒等式与“共同年限排序 = 等额年金排序”**。全部 11 个显示值见复算输出。

| # | 改动 | 系数 A / B | 净现值 A / B | 等额年金 A / B | L（次数） | 共同年限净现值 A / B | 论断 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 样例 | — | 2.4869 / 4.3553 | 11,908.34 / 14,210.43 | 4,788.52 / 3,262.82 | 6（2 / 1） | 20,855.25 / 14,210.43 | `projectA` / `misleads` |
| a | IB 170,000 | 同样例 | 11,908.34 / 4,210.43 | 4,788.52 / 966.75 | 6（2 / 1） | 20,855.25 / 4,210.43 | `projectA` / `agrees` |
| b | IB 140,000 | 同样例 | 11,908.34 / 34,210.43 | 4,788.52 / 7,854.97 | 6（2 / 1） | 20,855.25 / 34,210.43 | `projectB` / `agrees` |
| c | A、B 互换 | 4.3553 / 2.4869 | 14,210.43 / 11,908.34 | 3,262.82 / 4,788.52 | 6（1 / 2） | 14,210.43 / 20,855.25 | `projectB` / `misleads` |
| d | IA 100,000，CA 110,000，nA 1；IB 210,000，CB 121,000，nB 2 | 0.9091 / 1.7355 | 0.00 / 0.00 | 0.00 / 0.00 | 2（2 / 1） | 0.00 / 0.00 | `tie` / `agrees` |
| e | 同 d，CA 120,000，CB 131,000 | 0.9091 / 1.7355 | 9,090.91 / 17,355.37 | 10,000.00 / 10,000.00 | 2（2 / 1） | 17,355.37 / 17,355.37 | `tie` / `misleads` |
| f | IA 120,000，IB 180,000 | 同样例 | −8,091.66 / −5,789.57 | −3,253.78 / −1,329.33 | 6（2 / 1） | −14,171.04 / −5,789.57 | `neither` / `agrees` |
| g | IA 115,000，IB 179,000 | 同样例 | −3,091.66 / −4,789.57 | −1,243.20 / −1,099.72 | 6（2 / 1） | −5,414.47 / −4,789.57 | `neither` / `misleads` |
| h | IB 174,210.43 | 同样例 | 11,908.34 / 0.00 | 4,788.52 / 0.00 | 6（2 / 1） | 20,855.25 / 0.00 | `projectA` / `agrees` |
| i | IA 111,908.35 | 同样例 | −0.01 / 14,210.43 | 0.00 / 3,262.82 | 6（2 / 1） | −0.02 / 14,210.43 | `projectB` / `agrees` |
| w | IA 0.01，CA 9,999,999.99，nA 20；IB 9,999,999.99，CB 0.01，nB 19；k 1 | 18.0456 / 17.2260 | 180,455,529.47 / −9,999,999.82 | 9,999,999.99 / −580,517.53 | 380（19 / 20） | 977,202,985.14 / −56,728,345.90 | `projectA` / `agrees` |
| w″ | 同 w，nA 11，nB 1 | 10.3676 / 0.9901 | 103,676,282.37 / −9,999,999.98 | 9,999,999.99 / −10,099,999.98 | 11（1 / 11） | 103,676,282.37 / −104,713,045.10 | `projectA` / `agrees` |
| w′ | IA 9,999,999.99，CA 0.01，nA 1；IB 0.01，CB 0.01，nB 2；k 50 | 0.6667 / 1.1111 | −9,999,999.98 / 0.00 | −14,999,999.98 / 0.00 | 2（2 / 1） | −16,666,666.64 / 0.00 | `projectB` / `agrees` |

- **样例与 a–g** 是 8 个论断组合的见证（样例 `projectA` / `misleads`；a `projectA` / `agrees`；b `projectB` / `agrees`；c `projectB` / `misleads`；d、e 两个 `tie`；f、g 两个 `neither`）。**c**：两个项目互换后结论随之互换。**d**：两个项目净现值都恰为 0。**e**：等额年金精确相等，净现值却不同，直接比较会选 B。
- **边界见证**：**h**：项目 B 净现值恰为 0，仍可接受，不是 `neither`（只有两者都小于 0 才是）；A 胜出。**i**：项目 A 净现值 −0.01，等额年金精确为 −0.004…，显示 0.00；只有 A 为负，选 B。**w′**：项目 B 净现值精确为 0.00111…，显示 0.00，大于零，选 B。三者都由舍入脚注说明。
- **整组规则**：

| # | 改动 | 结果 |
| --- | --- | --- |
| x1 | nB 3（= nA） | `same_life` |
| x1′ | nA 20，nB 20 | `same_life` |

### 宽度（390 px 通用规则，D1343 / D1344）

- **通用规则**（`design/tasks/S84.md:113`–`:114`）：390 px 下，**样例在中文与英文下，结果表都不得横向滚动**；**只有极值输入 w、w″ 允许表格在 `scroll-hint` 容器内横向滚动，页面本身不得溢出**；列头可在词间换行，值单元格 `nowrap`；项目列 8rem；不缩短行名、列头或文案，不改字号。写法照 MA-44 的 `packages/web/src/gradual-supply/gradual-supply.css`（`nowrap` `:61`，项目列 8rem `:64`），表格在自己的 `.card.grid-wrap.scroll-hint` 中。
- 表为 3 列（项目 + 2 个值列）。样例最宽值 9 字符（`20,855.25`）；复算脚本枚举金额两端 × 资本成本两端 × 全部 380 对不同寿命，最宽 15 字符，出现在 w″（`−104,713,045.10`）。最长英文行名 “Times invested over the common period”。
- **首次推送前在 TL 授予的窗口内按 CI 字体量测**（S85 回顾行动项 3，`design/tasks/S85.md:104`）：临时把 `"Noto Sans SC"` 加到 `packages/web/src/theme/tokens.css:8` 的 `--font-sans` 最前，并以 `ERP_E2E_BROWSER_CHANNEL=chrome` 跑；量完即还原，**不提交**。PR 写出量测的提交号、本地量得的表宽（样例中英、w″ 中英）与 CI 结果。
- **样例在任一字体下有表格横向滚动，即停下报 TL/PO**。不得预先压缩内边距（D1350、D1359 都是个案批准，见头部“先例只说明做法”）。

### 论断清单

| 论断 | 取值 | 判定（唯一在 `core/src/contracts/unequal-life-projects-claims.ts`） |
| --- | --- | --- |
| `choice` | `projectA` / `projectB` / `tie` / `neither` | 两个净现值都 < 0 为 `neither`；否则按 sign(EA_A − EA_B) 为 `projectA` / `projectB` / `tie`（精确值比较） |
| `naive` | `agrees` / `misleads` | sign(NPV_A − NPV_B) = sign(EA_A − EA_B) 为 `agrees`，否则 `misleads` |

随机段计数（4,000 组，种子 97）：`neither` × `agrees` 212 / `misleads` 29；`projectA` × 1,560 / 93；`projectB` × 1,477 / 118；`tie` 0；整组规则 `same_life` 511；“等额年金显示相同但论断为 `projectA` / `projectB`” 0 组；宽度越界 0 组。随机段只证明可达取值与界值；`tie` 只由 d、e 见证。

### 三端措辞

- **说**：本页实际填入的 7 个值（事实句）；年金现值系数、净现值与等额年金（方法句）；`choice` 与 `naive` 的 Claim 原文；收尾句（共同年限、次数与共同年限净现值）；教学开关开时的 3 句原理。
- **不说**：本页 `NEVER` 清单（19 项）。“分录”；“一定”“保证”；“应当”“建议”（不替用户做投资决定之外的判断）；“内含报酬率”“回收期”“现值指数”（本页只用净现值）；“敏感”（MA-40）；“通货膨胀”（本页不谈重复投资时的价格变化）。英文：`journal`、`guarantee`、`should`、`recommend`、`internal rate`、`payback`、`profitability index`、`sensitivity`、`inflation`（不分大小写）。
- **禁词检查覆盖回答全文**（S84 回顾行动项 3）：“回答全文”指 ✦ 回答的完整文字——开头句、事实句、方法句、两句论断、收尾句与教学开关开时的原理段，**不是页面全文**。页面上的禁词检查只覆盖两句论断，**两者分开断言**。复算脚本对 8 个组合 × 中英 × 回答全文（教学开），在最宽占位与样例上检查 19 项清单为 0 处。

### Claim 渲染清单

句子在 `core/src/contracts/unequal-life-projects-claim-text.ts`（照 `gradual-supply-claim-text.ts`）。下表即复算 D990 段计长度的原文（`recompute-fama97.py` 的 `CHOICE_TEXT`、`NAIVE_TEXT`），实现须逐字一致。占位都取显示值：

| 句 | 中文 | 英文 |
| --- | --- | --- |
| choice = projectA | 项目 A 的等额年金 {eaA} 高于项目 B 的 {eaB}：选择项目 A。 | Project A's equivalent annuity {eaA} is higher than B's {eaB}: choose project A. |
| choice = projectB | 项目 B 的等额年金 {eaB} 高于项目 A 的 {eaA}：选择项目 B。 | Project B's equivalent annuity {eaB} is higher than A's {eaA}: choose project B. |
| choice = tie | 两个项目的等额年金相等，都是 {eaA}：按等额年金无法区分。 | Both equivalent annuities are {eaA}: the method cannot tell them apart. |
| choice = neither | 两个项目的净现值都小于零：两个都不可取。 | Both net present values are below zero: neither project is acceptable. |
| naive = agrees | 直接比较净现值得出的排序与等额年金相同。 | Comparing net present values directly gives the same ranking. |
| naive = misleads | 直接比较净现值会得出不同的排序：寿命期不同，净现值不能直接比较。 | Comparing net present values directly gives a different ranking: with unequal lives they are not comparable. |

- **方法句 METHOD**（回答中在事实句之后）：中文“年金现值系数分别为 {fA} 与 {fB}，净现值分别为 {npvA} 与 {npvB}，等额年金分别为 {eaA} 与 {eaB}。”；英文“Annuity factors {fA} and {fB}; net present values {npvA} and {npvB}; equivalent annuities {eaA} and {eaB}.”
- **收尾句**（回答最后一句）：中文“按共同年限 {L} 年重复投资（A {repsA} 次，B {repsB} 次），净现值分别为 {chainA} 与 {chainB}，排序与等额年金相同。”；英文“Repeated over a common {L} years (A × {repsA}, B × {repsB}), the net present values are {chainA} and {chainB}, ranked as the annuities are.”
- `neither` 句与 `tie` 句不写净现值或另一个等额年金：`neither` 的两个净现值已在方法句中；`tie` 两值相同。
- 页面顺序：表下依次为 `choice` 句 → `naive` 句 → 舍入脚注 → 固定说明（口径 7 条）。收尾句只在 ✦ 回答中，页面用表格第 5 行与 `ulp.commonLife` 表达同一内容。
- **舍入脚注**：键 `ulp.rounding`，始终显示：“各值由精确值分别舍入一次；论断按精确值判定：净现值显示为 0.00 时可能略大于或小于零，两个等额年金显示相同时仍可能有高低。” / “Each value is rounded once from its exact value; judgments use exact values, so a net present value shown as 0.00 may be slightly above or below zero, and annuities that look equal may still differ.”（见证 i、w′）

### 中英教学段

| # | 中文 | 英文 |
| --- | --- | --- |
| 1 | 互斥项目寿命期相同时，直接比较净现值。 | When mutually exclusive projects have equal lives, compare net present values directly. |
| 2 | 寿命期不同时，可以用共同年限法：把项目重复投资到相同的年限，再比较净现值；也可以用等额年金法：净现值除以年金现值系数，比较每年相当的金额。 | With unequal lives, either repeat each project over a common period and compare net present values, or divide each net present value by its annuity factor and compare the equivalent annuities. |
| 3 | 两种方法的排序相同，都假设项目可以按原样重复投资。 | Both rank the projects the same way and assume each can be repeated unchanged. |

### 结果 JSON 与 ✦ `unequalLifeProjects`

- **新范围** `unequalLifeProjects`：追加在 `packages/core/src/contracts/ai-interpret.ts` 的 `contractCosts`（S87 ①）之后；① 未合并时追加在 `gradualSupply`（注释 `:497`，`kind` `:499`）块之后。注释 `// FAMA-97 (D1362): MA-45's seven unequal-life project inputs; the server swaps in its schema.`（照 `:497`）。回答上限 1200 字符（`:512`）。
- **线上 `input`**：`core/src/contracts/unequal-life-projects-schema.ts`，恰好 7 键的严格对象，值都是字符串。多键、少键、附带 `result`、字段错误（n1–n11）→ 400，模型调用 0 次；整组规则 → 200 与 `invalid`（带规则码 `same_life`），模型调用 0 次（照 MA-44 `packages/infra/test/http/ai-interpret-ma-s86-gradual-supply.test.ts`）。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 4 键：`projectA` 与 `projectB`（各恰好 5 键 `annuityFactor`（4 位小数字符串）、`netPresentValue`、`equivalentAnnuity`、`commonPeriodValue`（两位小数字符串，可带负号）、`timesInvested`（整数字符串））；`commonLife`（整数字符串）；`claims`（恰好 2 键 `choice`、`naive`）。7 个输入只在 `input` 中。
- **contracts 子路径**照 MA-44 只加 2 个：`./contracts/unequal-life-projects` 与 `-schema`（`packages/core/package.json:246`–`:247`、`packages/core/test/package-exports.test.ts:249`–`:250`、`scripts/check-boundaries-data.mjs:290`–`:291` 与 `:521`–`:522` 之后各追加 2 行，① 已合并时在 ① 之后）。
- **演示回答**：`infra/src/demo-ai-unequal-life-projects.ts`，照 `packages/infra/src/demo-ai-gradual-supply.ts`：开头句与 MA-44 逐字相同（`:14`–`:18`）；中文句间不加分隔、英文一个空格；正文 = 开头句 + 事实句 + 方法句 + `choice` Claim + `naive` Claim + 收尾句；教学开关开时追加 `"\n\n" + 原理段`（“管理会计原理：” + 3 句 + “本页只计算，不记账。” / “Management accounting principles: ” + 3 句 + “ Nothing is posted.”）。
  - 事实句：中文“资本成本 {k}%；项目 A 原始投资 {IA}，每年现金净流量 {CA}，寿命 {nA} 年；项目 B 原始投资 {IB}，每年现金净流量 {CB}，寿命 {nB} 年。”；英文“Cost of capital {k}%; project A: investment {IA}, {CA} a year for {nA} {yA}; project B: investment {IB}, {CB} a year for {nB} {yB}.”，其中 `{yA}`、`{yB}` 在寿命为 1 时为 `year`，否则为 `years`（对照 d、e 的项目 A）。
  - 长度（中文 + 原理 / 英文 + 原理）：样例 **494** / **1,095**；a 476 / 1,042；e 487 / 1,086；g 471 / 1,081。全文见复算输出。
- **D990 结构上界**：8 个组合 × 中英 × 教学开关，每个占位取最宽：输入金额 `9,999,999.99`（12 字符）、算得金额 15 字符、系数 `99.9999`（7）、资本成本 `50.00`、年限 `380`（3）、次数 2 字符：**中文 432 / 中文 + 原理 564 / 英文 751 / 英文 + 原理 1,165**；四格最宽组合都是 `projectB` / `misleads`；上限 1200，**余量 35**。四个上界写成精确断言；**合法实测最大长度在最终 head 上产出**（S85 回顾行动项 4），在 PR 中与结构上界分列。措辞、开头句或原理段任何加长都须先重跑复算脚本；英文 + 原理超过 1200 即**停下报 PO**，不截断、不缩短措辞、不放宽上限。
- **D990 登记**：照 MA-44；新文件 `infra/test/support/demo-answer-cases-unequal-life-projects.ts`（照 `demo-answer-cases-gradual-supply.ts`，含本页 `NEVER` 清单，断言回答全文）。搜索起点：样例、a–i、w、w″、w′；断言覆盖 8 个组合。
- **搜索文件**（`demo-answer-search-scopes.ts` 的 `splitSearchScopes`）：**本书不指定文件**。按 S85 回顾行动项 5（`design/tasks/S85.md:106`）：加入时取**最近两个** D1179 有效样本（`ci.yml` test shards，每个 shard Duration ≤ 360 s），选两次都耗时最少的文件；两样本结论不一致时取两次耗时之和最少者。① 也加入时，后加入者在先加入者合并后重看样本。按 D1356，12 s 是**报告线**：所进文件加入前已超 12 s，或加入后超 12 s，都写进 PR 并报 TL，由 TL 决定，不自行搬测试。PR 写出所进文件加入前后的有效 CI 耗时（run 链接）；不放入 `slower` 或 `slowest`。
- **登记**（只追加，在 `contractCosts` 之后；① 未合并时在 `gradualSupply` 之后）：`core/src/contracts/ai-interpret-request.ts`（`:90`、`:202`、`:251`、`:441`–`:442` 各处）、`core/src/application/ai-interpret-scopes/registry.ts`（`:143`、`:375`）、`request-scope.ts`（`:160`）、`calculator-instructions.ts`（`:75`、`:161`）、`contexts.ts`（`:125`）、`ai-interpret-scopes/index.ts`（`:125`、`:278`）、`core/src/application/index.ts`（`:173`）、`infra/src/demo-ai-interpret.ts`（`:255`）、`infra/test/support/demo-answer-cases.ts`（`:82`、`:178`）、`web/src/ai-interpret/interpret-labels-calculators.ts`（`:170`、`:259`）、`infra/test/support/demo-answer-search-scopes.ts`（导入 `:194`–`:196` 之后；论断函数 `:478`–`:480` 之后；用例列表 `:845`–`:846` 之后）。以上行号都是 `5c2e5a22` 上 `gradualSupply` 的位置。`docs/user/ai.md` 在 MA-44 行（`:128`）之后（① 已合并时在 FA-47 行之后）加一行（7 个 `input` 键、整组规则 `same_life` 返回 200 与 `invalid`、与 MA-6、MA-40 的区别、范围总数）。

### 入口、状态与键盘

- **页面** `web/src/unequal-life-projects/UnequalLifeProjects.tsx`（拆分照 `web/src/gradual-supply/`：页面、`-form`、`-inputs`、`-labels`、`-labels-en`、`-result`、`-tables`、`use-`、`.css`）。页面标题“寿命期不同的互斥项目” / “Mutually exclusive projects with unequal lives”。结果区标题 `ulp.results`“计算结果” / “Results”，`id="ulp-results"`（照 `gs.results`，`gradual-supply-labels.ts:40`、`-labels-en.ts:39`）。整组规则命中时不显示表与 `ulp.commonLife`，只显示 `ulp.rule.same_life`：“两个项目寿命相同，直接比较净现值，超出本页范围，先修改输入” / “Both lives are equal, so compare net present values directly; outside this page, change the inputs”（句式照 `gradual-supply-labels.ts:39`、`-labels-en.ts:37`–`:38`）。
- **✦ 入口**：共享骨架的 `InterpretButton`，在结果区标题旁；`aria-label` “解读寿命期不同的互斥项目” / “Interpret unequal-life projects”；阻断原因顺序 `ulp.pending` → 有结果无原因 → 整组规则 `ulp.outOfScope` → 点名第一个字段（`ulp.fixField` / `ulp.missingField`），由共享 `calculatorBlockedReason` 给出，**不手写 `disabled`**。`ulp.pending`、`outOfScope`、`fixField`、`missingField`、`stale`、`issue.*` 中英逐字照 `gs.*`（`gradual-supply-labels.ts:29`–`:38`，`-labels-en.ts:28`–`:36`）。
- **让回答过时的入口**：7 个字段任一规范值或有效性变化；切换公司；载入样例或 `?sample=MA-45`；切换语言或教学开关（S59 共用表）。除此之外不得有别的入口。
- **异步事件表**：S59 共用表 a–i 逐行验收。业务键 = 公司 + 7 个字段的有效性 + 有效字段的规范值（D1280 ③）。
  - **a′ 行**：IA `100000` 改为 `100000.00` 或 `0100000` → 不过时；nA `3` 改为 `03` → 不过时；k 改为 `10%` → 过时（`invalid`）。
  - **合法修改**：IB 改为 140,000（b）→ `choice` 变 `projectB`；IA 改为 115,000、IB 改为 179,000（g）→ `choice` 变 `neither`；nB 改为 3（x1）→ 整组规则，✦ 原因 `ulp.outOfScope`。
  - **第 i 行**：有回答且面板打开时清空 IA：✦ 仍可关闭（点击与 Esc 各一测试），焦点回 ✦，原因点名“项目 A 原始投资”。
- **Tab 顺序**：IA、CA、nA、IB、CB、nB、k、“载入教学样例 MA-45”、✦，由组件测试断言。
- **输入方式**：nA、nB 为 `inputMode="numeric"`，其余 5 个为 `inputMode="decimal"`，组件测试逐字段断言。
- **规则 28 布局**：照 MA-44；三个字段组在 390 px 下纵向排列，标签不截断。
- **红绿主题**：负数只用 “−”，不用颜色区分；论断只用文字；颜色只取主题变量；CSS 无字面色值。
- **菜单搜索别名**：不加（nav-search ±0）。
- **导航**：`packages/web/src/app/navigation.ts` “预算与规划”子组中，`{ to: "/management/project-sensitivity" }`（`:155`）之后、`"/management/cost-of-capital"`（`:156`）之前加 `{ to: "/management/unequal-life-projects" }`：紧跟同属投资项目的资本预算（`:154`）与敏感分析。侧栏名 `shell.unequalLifeProjects`：“寿命期不同的互斥项目” / “Unequal-life projects”（`packages/web/src/ui/labels.ts` 中文 `:62`、英文 `:236` 的 `shell.projectSensitivity` 之后）。S87 ① 的导航在 FA 侧，与本项不在同一子组。
- **菜单图标**：按 D1292 ③，`packages/web/src/app/icons.tsx` 在 `"/management/project-sensitivity"`（`:154`，龙卷风图）之后、`"/management/cost-of-capital"`（`:155`）之前加 `"/management/unequal-life-projects"`；含义“长短不同的两条横条与共同终点竖线 = 两个寿命不同的项目延伸到共同年限”。路径由实现者设计，**PR 中核对 `icons.tsx` 与 `design/tasks/UI-23-evidence/nav-icons.json` 无相同路径、无相同含义**，且与龙卷风图（`:154`，多条居中横条）形状可辨。`nav-icons.json` 在 project-sensitivity 项（`:356`–`:359`）之后、cost-of-capital（`:360`）之前同步加键；UI-23 映射表在末行（`design/tasks/UI-23-site-and-nav-icons.md:176`，序号 127）之后追加一行并注明“FAMA-97 追加”，计数行 `:178` 同步改写（只有本项时菜单项 111、共 128 项；与 ① 都合并时菜单项 112、共 129 项，按实际行号）。16 px 下难辨即停下报 PO。

### D1253 自查（两项都适用）

- **往返**：照 FAMA-95“D1253 自查”的冷路径与已加载路径；清空的字段改为 IA。
- **窄屏**：390 px，中、英各一次，用样例、w、w″ 与 n3。量测：项目列 ≥ 8rem、英文每个单词恰 1 个矩形（最长字段标签 “Project A annual cash flow”，最长行名 “Times invested over the common period”）、值单元格 1 个矩形、**样例中英结果表都无横向滚动；w、w″ 只在 `scroll-hint` 容器内横向滚动**、`document.documentElement.scrollWidth ≤ 390`；n3 的阻断原因在 ✦ `title` 与页面说明一致；x1 的规则说明与 ✦ 原因一致；两句论断与舍入脚注不横向溢出。先在窗口内本地按 Noto Sans SC 量一次，再以 CI 为准；PR 附量测值与提交号。

### 端到端场景

- **教学样例 E2E**（验收 #9）：新慢测 `packages/infra/test/http/textbook-sample-ma45-gui.slow.test.ts`（照 `textbook-sample-ma44-gui.slow.test.ts`），**中文 / 红与英文 / 绿各一个用例**：
  1. 生成教学公司，公司页样例目录 MA 节“投资项目资本预算”组的 MA-45 行（MA-40 之后）“打开”；落在 `#/management/unequal-life-projects`，7 个字段已填，地址里没有 `sample`。
  2. `ulp.commonLife` 为“共同年限：6 年”；结果表 5 行 × 2 列与样例逐值相符；`projectA`、`misleads` 的本语言句子；舍入脚注可见。
  3. ✦ 可见、可聚焦、`aria-disabled` 不为 `true`；Enter 打开：面板依次有隐私摘要、“演示 AI”徽标与回答；回答以本语言引用 **11,908.34、14,210.43、4,788.52、3,262.82、20,855.25**，含方法句、两句 Claim 原文与收尾句；教学开时有原理段，关时没有；Esc 关闭，焦点回 ✦。
  4. **改变论断**：IB 改为 `140000`（b）→ `choice` 变 `projectB`；再开 ✦，回答引用 **34,210.43** 与 **7,854.97**。再载入样例后 IA 改为 `115000`、IB 改为 `179000`（g）→ `choice` 变 `neither`；再开 ✦，回答引用 **-3,091.66**（ASCII `-`，与复算输出一致；页面 `decimalText` 显示为 “−3,091.66”）与“两个都不可取” / “neither project is acceptable”。
  5. **整组规则阻断**：再载入样例后 nB 改为 `3`（x1）：表格与共同年限行消失，显示规则说明；✦ 在 Tab 序列中，`aria-disabled="true"`，`title` 为“不在本页范围，先修改输入”；点击与 Enter 都不发 `/ai/interpret`。
  6. **点名字段**：nB 改回后清空 IA → 原因点名“项目 A 原始投资”；补回后 nA 改为 `3.5`（n3）→ 原因“先修正“项目 A 寿命（年）”。”，字段下方为整数提示。
  7. 每步 `expectInView` 与 `expectNoOverflow`。
- **MA 走查 GUI 用例**：`packages/infra/test/http/textbook-walkthrough-ma-gui-2.slow.test.ts`（`5c2e5a22` 上 62 行）。新增 `infra/test/support/textbook-walkthrough-ma45.ts`（照 `textbook-walkthrough-ma44.ts`），在 `textbook-walkthrough-samples.ts` 的 `walkMa44` 导出（`:83`）之后导出 `walkMa45`；在文件末尾（`walkthrough-ma-15` 用例 `:60`–`:62` 之后）新建用例 **`walkthrough-ma-16`**，标题 “MA-45”（D1134，每个用例远低于 60 s）；文件头 FAMA-95 说明（`:14`）之后加一行 `// FAMA-97 (D1362): MA-45, the unequal-life projects, by keyboard in its own case walkthrough-ma-16 (D1134); 390 px w zh green, w″ en red, the sample and n3 in both.`（折行至每行 ≤ 100 列）。步骤（只用键盘）：打开 MA-45 → 核对结果表 → ✦ 回答 → IB 改 140,000（b）→ 再载入并改 nB 3（x1）→ 再载入并清空 IA。390 px 矩阵：w 中文 / 绿、w″ 英文 / 红、样例与 n3 中英各一次。金额比较按 D1228 调用 `money()`。加后约 67 行，仍须 ≤ 250 行（PR 写出实际行数）。
- **HTTP 端到端**：`ai-interpret-ma-s87-unequal-life-projects.test.ts`（照 MA-44 的 `ai-interpret-ma-s86-gradual-supply.test.ts`；预计超 200 行时开工即拆出 `-rules.test.ts`）：样例、a–i、w、w″、w′ 得到完整回答且只含对应取值的说法；x1、x1′ → 200 与 `invalid`、规则码 `same_life`，模型调用 0 次；n1–n11 → 400，模型调用 0 次；隐私断言。
- **场景测试**：`infra/test/scenarios/textbook/ma45-unequal-life-projects.test.ts`（照 `ma44-gradual-supply.test.ts`）：样例 11 个值与全部对照用例。

### 检索表与计数（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `5c2e5a22` |
| --- | --- | --- | --- |
| T1 / T2 | 见“选题检索” | 没有已有实现 | 1 / 0 / 0；head 上只多出本项文件与文档新行 |
| P3 | `git grep -n -I -e "toHaveLength(90)" -e "样例共 90" -e "90 行" <rev> -- packages docs/user scripts` | 样例数 +1 | PR 逐条回应 |
| P3′ | `git grep -n -I -e "toHaveLength(114)" <rev> -- packages/infra/test` | 范围数 +1 | **17 行**（见 rebase 自查） |
| P4 | `git grep -n -I -e "project-sensitivity" -e "cost-of-capital" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录、导航、图标位置 | PR 逐文件回应 |
| P5 | `git grep -n -I -w -e "MA-44" -e "MA-40" -e "FA-37" <rev> -- packages/infra/test` | 顺序串、路由表、分组表、来源表、MA 走查 | PR 逐文件回应 |
| P6 | `git grep -n -I -e "function blockedReason" -e "function answeredKey" -e "function Workspace" -e "capital-budgeting-exact" -e "projectSensitivityAnnuity" <rev> -- packages/core/src/contracts/unequal-life-projects* packages/web/src/unequal-life-projects` | 不新增骨架函数；不导入 MA-6、MA-40 的系数（D1328） | head 上 0 行 |

| 计数 | `5c2e5a22` | 只有本项合并 | ①② 都合并 | 位置 / 命令 |
| --- | --- | --- | --- | --- |
| 样例 | 90（MA 44） | 91（MA 45） | **92** | `packages/infra/test/http/demo-textbook.test.ts:207` |
| MA 分组数 | 21 | **21** | 21 | `demo-textbook.test.ts:287` `["MA", 44, 21]` → `["MA", 45, 21]` |
| ✦ 范围 | 114 | 115 | **116** | `git --no-pager grep -c "kind: z.literal(" <rev> -- packages/core/src/contracts/ai-interpret.ts` |
| 导航 | 110 | 111 | **112** | `git --no-pager grep -c "{ to: " <rev> -- packages/web/src/app/navigation.ts` |
| 迁移 | 039 | 039 | 039 | — |

- **目录位置与分组**：
  - ID 顺序表 `packages/core/src/textbook/catalogue.ts` 中 `"MA-45"` 加在 `"FA-47"`（① 未合并时在 `"MA-44"`，`:283`）之后、`"FA-37"`（`:284`）之前。顺序串 `demo-textbook.test.ts:75` 由 “… FA-46 MA-44 FA-37” 改为 “… FA-46 MA-44 MA-45 FA-37”（①② 都合并后 “… FA-46 MA-44 FA-47 MA-45 FA-37”）。
  - `references` 写 `[{ book: "cpa-caiwu-chengben", chapters: ["投资项目资本预算"] }]`（同 MA-40，`packages/core/src/textbook/ma40-project-sensitivity.ts:99`），加入已有组“投资项目资本预算”，排在 MA-40 之后：分组表 `demo-textbook.test.ts:259` 改为 `["MA", "投资项目资本预算", ["MA-6", "MA-40", "MA-45"]]`；组名与位置以 `textbookSampleGroups` 实际输出为准，不符停下报 PO。
  - 路由表（`demo-textbook.test.ts:189`–`:191`）末行之后加 `["MA-45", "/management/unequal-life-projects"]`；来源表（`:523`–`:525`）末行之后加 `["MA-45", "/management/unequal-life-projects", "/management/unequal", "FAMA-97"]`（第三列照 MA-44 行）。
  - 路由的位置照 MA-40、MA-44 的先例，放在同组相关页面之后（`catalogue.ts:19`–`:20`、`:85`–`:86`）：路由联合 `catalogue.ts` 在 `"/management/project-sensitivity"`（`:20`）之后加 `"/management/unequal-life-projects"`，注释 `// FAMA-97 (D1362): MA-45 joins MA-40's group; after MA-40's page.`；`contracts/demo-textbook.ts` 在 `"/management/project-sensitivity"`（`:27`）之后同样追加，注释照 `:26`。**`catalogue-ma.ts` 只本项改**：样例导入在 ma44（`:94`）之后，figures 导入在 ma44Figures（`:39`）之后，条目在 MA-44 条目（`:317`–`:322`）之后、数组结尾 `];`（`:323`）之前（目录顺序由 ID 顺序表决定）；`textbook/index.ts` 在 MA-44 块（`:643`–`:661`）之后、`:662` 之前。
  - `packages/web/src/app/routes.ts`：在 project-sensitivity 行（`:41`）之后加一行。`lazy-pages.ts`：在 ProjectSensitivity（`:195`–`:197`）之后加一行。`packages/web/test/App.test.tsx`：在导航序列 `shell.projectSensitivity`（`:553`）之后加一项。`packages/web/test/app-route-table-baseline.ts`：路由块加在 project-sensitivity 块（`:46`–`:52`）之后，注释 `// FAMA-97 (D1362): appended after project-sensitivity.`（照 `:45`）；导航块加在 `shell.projectSensitivity` 块（`:1013`–`:1019`）之后。

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateUnequalLifeProjects(" -e "unequalLifeProjectsClaims(" <head> -- packages/web/src packages/core/src/contracts/unequal-life-projects*` 及输出：页面结果所有者只调用一次计算函数；`unequalLifeProjectsClaims(` 在 `packages/web/src` 中 0 处。

## AI 能力在界面上的体现

逐项为验收标准（S87 “✦ AI 在界面上的体现”）：

1. **入口**：侧栏“管理会计” → “预算与规划” → “寿命期不同的互斥项目”（投资项目敏感分析之后、资本成本之前），结果区标题“计算结果”旁的“✦ 解读寿命期不同的互斥项目”。公司页样例目录 MA-45 行可直达（`?sample=MA-45`）。（验收 #9）
2. **阻断时可聚焦、可读原因**：7 个字段有效且两个寿命不同时可按。整组规则命中时原因为“不在本页范围，先修改输入”，页面同时显示规则说明；字段问题点名第一个出问题的字段（D1280 ②）。按钮仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于页面说明（E2E 步骤 5、6；验收 #7）。
3. **隐私摘要**：面板顶部“发送给 AI：… / 不发送：…”，与 ✦ 披露的 `summary` 中英逐字同步（D1358 的写法，`design/tasks/S86.md:94`）。本页 `summary` 为“发送给 AI：发送两个项目的原始投资、每年现金净流量、寿命与资本成本，以及本页计算结果” / “Sent to AI: both projects' investment, annual cash flow and life, the cost of capital, and this page's results”；“不发送”照 MA-44（公司名称、科目余额、凭证、台账数据与样例编号）。（验收 #5、#9）
4. **演示 AI 标记与回答**：“演示 AI”徽标；回答先念实际填的 7 个值，再给方法句、选择句、直接比较句与共同年限收尾句（样例全文见复算输出）；教学开关开时追加 3 句原理，关时不显示。
5. **服务端**：按输入重算，只回白名单（4 个顶层键，两个项目各 5 键）；整组规则 200 + `invalid`，模型调用 0 次；字段错误 400，模型调用 0 次；回答中的数值与页面逐项一致，禁词检查覆盖回答全文。（验收 #4、#5、#6）
6. **同一组 claim 文字**：页面论断句、演示回答、AI 指令都取 `unequal-life-projects-claim-text.ts` 的同一组句子（规则 31），判定只在 `-claims.ts`。

## 可读性

**可读性是评审项**（D1343 / D1346 的写法）：评审者逐字对照本书检查字段标签与组名、结果表的标题、行名与列头、共同年限行、论断句、舍入脚注、规则说明与口径 7 条（中英各一遍），并**查看最终 head 上的截图（中文 / 红、英文 / 绿）**；不一致即为评审意见，不是 nit。

### 界面可读性（验收 #16）

1. **不截断**：页面标题、三个字段组标题、7 个字段标签、表标题、列头与行名、共同年限行、论断句、脚注、规则说明、阻断说明、样例按钮、✦ 都满足 `scrollWidth ≤ clientWidth + 1`；390 px 下页面不溢出；**样例中英结果表无横向滚动，只有 w、w″ 在 `scroll-hint` 容器内滚动**。
2. **在视口内**：1440 × 900 下，面板标题、✦、结果表“共同年限净现值”行用 `expectInView` 断言；样例与 b 各一次。
3. **中英、红绿**：四种组合各一张截图（样例，面板打开），另附 b、g、x1 各一张；**全部在最终 head 上拍**；PR 附 `git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" <head> -- packages/web/src/unequal-life-projects` 为 0 行。
4. **答案长度**：结构上界英文 + 原理 1,165 ≤ 1200（余量 35）；合法实测最大值在最终 head 上产出。英文寿命为 1 时写 “1 year”，不写 “1 years”（对照 d、e）。
5. **键盘**：Tab 依次到达 7 个字段、样例按钮、✦；Esc 后焦点回 ✦。
6. **行名逐字一致**：结果表中英行名与列头与“样例 MA-45”逐字一致；组件测试逐行断言。
7. **文案出处**：PR 列出每个中英标签所在 `-labels.ts` / `-labels-en.ts` 的 `path:line`（`ulp.*` 与 `shell.unequalLifeProjects`）。

### 代码可读性（验收 #17）

照 FAMA-95“代码可读性”：函数 ≤ 80 行、嵌套 ≤ 3 层；新文件 ≤ 250 行（figures 另立 `figures-ma45.ts`）；计算、论断、句子、字段、schema 分文件；**测试文件 ≤ 250 行**，按 MA-44 实测预计超 200 行的（HTTP 主文件、字段组件测试、页面主测试、`-races`、`-state`）开工即拆；注释行 ≤ 100 列（Backlog 48-4 的教训）。共享骨架只导入（P6 为 0 行）；舍入与格式化复用 `roundedUnits`、`fixed`、`hundredths`（`packages/core/src/contracts/job-costing-field-rule.ts:6`）；年金现值系数只在本页 `-calc.ts` 定义一次，最小公倍数用 bigint 的最大公约数自写一次（不导入他页）；命名前缀 `unequalLifeProjects` / `UnequalLifeProjects`，文件 `unequal-life-projects*`，键 `ulp.`，id `ulp-`；论断与规则只用 bigint / 精确分数（PR 附 `git grep -n -E "toFixed|parseFloat|Math\.round|Math\.pow|Number\(" <head> -- packages/core/src/contracts/unequal-life-projects*` 为 0 行）。热点文件只追加。

## 冲突域

- **专属文件**：页面 `web/src/unequal-life-projects/`；契约 `core/src/contracts/unequal-life-projects*.ts`（主文件、`-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；应用层 `core/src/application/unequal-life-projects.ts` 与 `ai-interpret-scopes/unequal-life-projects.ts`；演示 `infra/src/demo-ai-unequal-life-projects.ts`；标签 `web/src/ai-interpret/interpret-labels-unequal-life-projects.ts`；样例 `core/src/textbook/ma45-unequal-life-projects.ts`、`-contrasts.ts`、`figures-ma45.ts`；各测试与支持文件（`*unequal-life-projects*`、`*ma45*`）。
- **共用文件**（只追加，与 ① 同一批）：上文“登记”“目录位置与分组”“导航”“菜单图标”各条；`scripts/test-shard-weights.json` 末尾（`5c2e5a22` 上最后一键 `packages/web/test/gradual-supply-inputs.test.tsx` 之后；D821）。用户文档：`docs/user/management-accounting.md` 在“投资项目敏感分析”节（`:37`–`:47`）之后、`## 作业成本法`（`:48`）之前加 `## 寿命期不同的互斥项目 \`#/management/unequal-life-projects\``，写入口、输入、整组规则、教学样例与对照（a、b、e、g、h、x1），并写与 MA-6、MA-40 的区别；`docs/user/teaching-samples.md` 计数行（`:118` 之后加 MA-45 行）、目录行数说明（`:145` 之后）、表格 MA-44 行（`:241`）之后；`docs/user/ui-guide.md:251` 之后；`docs/user/ai.md:128` 之后。逐行检查句末不被截断。
- **与 S87 ① 并行**：两项导航不在同一子组、图标插入点不同、走查文件不同；`catalogue-ma.ts` 只本项改、`catalogue-fa.ts` 只 ① 改；都不加迁移。共用文件只有追加冲突，**后合并者 rebase**：保持登记顺序 `gradualSupply` → `contractCosts` → `unequalLifeProjects`，目录顺序 “… FA-46 MA-44 FA-47 MA-45 FA-37”。
- **与 S87 ③ 并行**：Backlog 48 只改 FA-46、MA-44、MA-43 的注释、测试与证据，与本项目录不相交；48-4 改的是 `gradual-supply-interpret.test.ts`，本项不碰；`test-shard-weights.json` 各自追加，后合并者 rebase。
- **rebase 自查清单**（S84 回顾行动项 1、6，`design/tasks/S84.md:180`）：PR 正文“rebase 自查”一节逐条写结果。
  1. **接缝逐文件对比**：解决冲突后，对每个共用文件跑 `git diff <新 base> -- <文件>`，检查本项与对方追加块相接处没有丢行（`}`、`],`、`];`、`},`、注释行）、没有重复行。高危接缝：`demo-answer-search-scopes.ts` 的导入、论断函数、用例列表与 `splitSearchScopes`，`ai-interpret.ts` 与 `ai-interpret-request.ts` 的 schema 块，`check-boundaries-data.mjs` 两处，`test-shard-weights.json` 末尾的逗号，`catalogue.ts` 的 ID 顺序表。
  2. **计数不信 git 的静默合并**：①② 都会把 114 改为 115，git 会静默合并成 115。**后合并者**在 rebase 后跑 `git grep -n -e "toHaveLength(" -e "th interpret scope" -e "样例共" -e "行样例目录" -e "菜单项" <head> -- packages docs/user design/tasks/UI-23-site-and-nav-icons.md`，逐条按实际值改写（①② 都合并后范围 116、样例 92、导航 112）。
  3. **`toHaveLength(114)` 17 处**：同 FAMA-96“rebase 自查清单”第 3 条所列 17 个 `packages/infra/test/http/` 文件与行号（`design/tasks/FAMA-96-contract-costs.md`，与本书同一 PR 入库）。改为实际值（只有本项 115，①② 都合并 116）。
  4. **带序号或 “right after” 的已有标题与注释**：开工时 `git grep -n -e "th interpret scope" -e "right after gradualSupply" -e "right after MA-40" <rev> -- packages` 逐条核对仍成立，不改。
  5. **本项新写**：① 已合并时 HTTP 标题 “unequalLifeProjects is the 116th interpret scope, right after contractCosts”，断言 `kinds[115]`、`kinds[114]`；本项先合并时写 “the 115th interpret scope, right after gradualSupply”，断言 `kinds[114]`、`kinds[113]`，① 后合并时由 ① rebase 把本项标题与断言改为 116th / right after contractCosts。E2E 文件头写 “in MA's group 投资项目资本预算 right after MA-40”。
  6. **计数行**：`demo-textbook.test.ts:207`、`:259`、`:287`；`teaching-samples.md` 新计数行；UI-23 计数行 `:178`。
- **不改**：MA-6、MA-40 页面与契约（含 `capital-budgeting-exact.ts`、`project-sensitivity-calc.ts`）；`web/src/ai-interpret/` 共用代码（除追加登记）；`management/calculator-results.tsx` 与 `calculator-page.ts`；`theme/tokens.css`（量测改动不提交）；`docs/demo/**`。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例 11 个值与全部对照用例逐值相符；随机性质测试（固定种子）断言共同年限恒等式与排序一致，宽度在界内（≤ 15 字符） | 契约单测 |
| 2 | **字段**：n1–n11 与合法、越界边界；先 trim 再查长度；整数字段提示 `ulp.issue.whole`；页面与 schema 互相接受 | 契约单测、组件测试 |
| 3 | **整组规则与论断**：x1、x1′；唯一判定在 `-claims.ts`，精确值；8 个组合各有见证；h（净现值恰为 0 仍可接受）、i（只有一方为负）、w′（显示 0.00 但精确为正）边界正确 | 契约单测 |
| 4 | **三端措辞**：只含“说”；**禁词检查覆盖回答全文，页面论断检查只覆盖论断句，两者分开断言**；Claim 清单、方法句、事实句（含 `year` / `years`）、收尾句与脚注中英逐字同复算脚本 | 组件测试、演示测试 |
| 5 | **✦ 与 HTTP**：新范围后 115 项（①② 都合并后 116），P3′ 17 行同步；严格 7 键；字段错误 → 400、整组规则 → 200 与 `invalid`，模型调用 0 次；`result` 白名单（4 个顶层键，两个项目各 5 键）；隐私断言；隐私摘要与 `summary` 逐字同步 | HTTP 测试、组件测试 |
| 6 | **D990**：8 个组合；四个上界精确断言（432 / 564 / 751 / 1,165）；合法实测最大长度在最终 head 上产出并分列；搜索文件按最近两个 D1179 有效样本选，PR 写出加入前后 CI 耗时，超 12 s 报 TL | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改、第 i 行；Tab 顺序；5 个 `decimal`、2 个 `numeric`；✦ 阻断顺序由共享骨架给出，无手写 `disabled`；P6 为 0 行 | 组件测试、PR 正文 |
| 8 | **换公司重置**：共享骨架内的 hook；自有延迟加载往返用例 | 组件测试 |
| 9 | **✦ 入口与 AI 解读**（“AI 能力在界面上的体现”1–6）：可见 ✦（Tab 可达、Enter 打开）；隐私摘要、演示 AI 徽标、回答、教学原理段随开关出现与消失；样例回答引用 11,908.34、14,210.43、4,788.52、3,262.82、20,855.25；步骤 4 改输入后论断与回答随之变化；步骤 5、6 阻断可见；中文 / 红、英文 / 绿两个教学样例 E2E 用例全部通过 | CI 链接 |
| 10 | **教材共享面**：样例、分组、顺序串、来源表、路由表、导航数与用户文档按合并时实际值同步；T1/T2、P3–P6 逐条回应；rebase 自查清单 6 条逐条核对 | 契约测试、PR 正文 |
| 11 | **导航、图标**：子组新增一项；图标在 `icons.tsx` 与 `nav-icons.json` 一致且不重复（UI-23 t1），与龙卷风图可辨；nav-search ±0 | App 测试、UI-23 测试 |
| 12 | **MA 走查 GUI 用例**：`walkthrough-ma-16` 步骤与 390 px 矩阵在 CI 通过；单个用例 < 60 s；文件 ≤ 250 行 | CI 链接 |
| 13 | **390 px 通用规则**（D1343 / D1344）与 D1253 自查：样例中英结果表无横向滚动，w、w″ 只在 `scroll-hint` 内滚动、页面不溢出；首次推送前在窗口内按 Noto Sans SC 量测，附量测提交号与 CI 量测值；未经 TL 批准不改内边距 | PR 正文、CI 链接 |
| 14 | **预算**：预算串通过，两次 run 链接（读键、带预算）；MA-6、MA-40 路由 ±0 | bundle 报告 |
| 15 | **独立 QA**：走查样例与 a、b、c、d、e、f、g、h、i、w、w″、w′、x1、n3；“互斥项目”“共同年限法”“等额年金法”“年金现值系数”说法与教材一致；与 MA-6、MA-40 不混淆；h、i、w′ 能从舍入脚注理解；侧栏新图标浅色与深色下可辨 | QA 回执 |
| 16 | **界面可读性 7 条**；评审者逐字对照本书并查看最终 head 上的中文 / 红、英文 / 绿截图（评审项） | 慢测、组件测试、PR 截图、评审 |
| 17 | **代码可读性**；测试文件 ≤ 250 行；注释行 ≤ 100 列 | PR 正文、评审 |
| 18 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②）；PR 首次推送即带“## AC / DoD”与“rebase 自查” | PR 正文 |

## 性能·预算

- **性能**：纯计算；共同年限净现值的求和最多 20 项（reps ≤ 20），精确分数的幂次最高 380；解读请求服务端 < 50 ms（不含 AI），契约单测以 w（L = 380）计时并写入 PR。
- **预算**（D1324）：首屏 gzip Δ ≤ +200 B **且**原始 Δ ≤ +600 B；154,700 B 硬上限与 D1076 ④ 不变。其余额度参照 MA-44 实测与 FA-47 本期额度；共享骨架按 `copyPerImporter` 复制进本页 route，已含在 route 额度内。

  | 项 | 预算 |
  | --- | --- |
  | 首屏 gzip / 原始 | ≤ +200 B / ≤ +600 B |
  | route `UnequalLifeProjects.tsx` | ≤ +49,152 B |
  | chunk | ≤ +10,240 B |
  | `assets/UnequalLifeProjects.css` | ≤ +700 B |
  | `Companies.tsx`（route、chunk） | ≤ +32 B |
  | `interpret-panel.tsx`（route、chunk） | ≤ +450 B（超出报 TL） |
  | MA-6、MA-40 路由、nav-search、其余 | ±0 |

- **预算串**：

  ```text
  --first-screen +200 --first-screen-raw +600 --route src/unequal-life-projects/UnequalLifeProjects.tsx=+49152 --chunk src/unequal-life-projects/UnequalLifeProjects.tsx=+10240 --chunk assets/UnequalLifeProjects.css=+700 --route src/companies/Companies.tsx=+32 --chunk src/companies/Companies.tsx=+32 --route src/ai-interpret/interpret-panel.tsx=+450 --chunk src/ai-interpret/interpret-panel.tsx=+450
  ```

  先不带预算跑一次读出准确键，再带预算跑；两次 run 链接贴进 PR。后合并者 rebase 后重跑。**实测超过任一项、已有路由非零或出现未列出的新 chunk，即停下报 PO**（interpret-panel 报 TL）；不缩短文字、不压缩图标来凑预算。
- **基线命令**（开工与提交前；须在 TL 授予的窗口内，Demo 窗口内只跑非 Vitest 项）：`npm run typecheck`、`node scripts/slot/preflight.mjs --root .`、`npm run check`、`node scripts/gen-decisions-index.mjs --check`；测试用 `npm run test:changed`；新测试文件在 `scripts/test-shard-weights.json` 末尾登记（`node scripts/ci.ts weights-check`）。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

- 脚本与输出：[`FAMA-97-evidence/recompute-fama97.py`](FAMA-97-evidence/recompute-fama97.py) 与 `recompute-fama97.out.txt`，与本书同一 PR 入库。复跑：Windows 先设 `PYTHONIOENCODING=utf-8`，运行 `python recompute-fama97.py > recompute-fama97.out.txt`；`git diff --no-index --ignore-cr-at-eol` 与入库版无差异；种子 `random.Random(97)`；末行 `ALL MATCH`。只用标准库与 `fractions`。
- 输出覆盖：样例 11 个值；见证 a–i、w、w″、w′ 的论断与所列值，每个用例断言共同年限恒等式与排序一致；8 个组合各有见证；h、i、w′ 的说明；整组规则 x1、x1′；字段错误 n1–n11 与边界；宽度（金额两端 × 资本成本两端 × 全部 380 对不同寿命，最宽 15 字符）；随机段 4,000 组的组合与规则计数、显示并列 0、宽度越界 0；D990 四格上界、`NEVER` 对回答全文的检查、样例与 a、e、g 的回答长度与全文。显示值、计数、上界都由 `check()` 锁定。
- 开发者的单测须独立实现，不复制脚本；措辞若改，同步改脚本并重跑。

## 不在范围

- 寿命相同的互斥项目（直接比较净现值）；三个及以上项目；独立项目的资本限额排序；
- 不等额现金流量、残值、营运资本、所得税与折旧；不同项目用不同资本成本；
- 内含报酬率、回收期、现值指数；敏感分析（MA-40）；重复投资时的通货膨胀与技术进步；永续等额年金净现值；
- 生成凭证、过账；
- MA-6、MA-40 页面与契约；共享骨架（只导入）；迁移。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1362 | FAMA-97 MA-45 寿命期不同的互斥项目：共同年限法与等额年金法（S87 ②）（TL 分配编号；题目由 D1360 定，设计由 PO 决定，随本书 PR 评审）：<br>① **范围**：两个互斥项目各有原始投资、每年相等的现金净流量与寿命（整数年，不同），共用资本成本；页面算年金现值系数、净现值、等额年金，以及按共同年限（最小公倍数）重复投资后的净现值；只计算，不过账；不谈内含报酬率、回收期、现值指数、敏感分析与通货膨胀；与 MA-6、MA-40 划清界线；路由 `/management/unequal-life-projects`，✦ 范围 `unequalLifeProjects`，键前缀 `ulp.`，id 前缀 `ulp-`，导航在“预算与规划”子组投资项目敏感分析之后，侧栏名“寿命期不同的互斥项目” / “Unequal-life projects”，图标“长短不同的两条横条与共同终点竖线”（D1292 ③，路径由实现者设计并核对不重复）；样例 MA-45（A 100,000 / 45,000 / 3 年；B 160,000 / 40,000 / 6 年；资本成本 10%；净现值 11,908.34 / 14,210.43，等额年金 4,788.52 / 3,262.82，共同年限 6 年净现值 20,855.25 / 14,210.43，`projectA` / `misleads`），加入 MA 节已有组“投资项目资本预算”（MA-40 之后），MA 组数仍为 21；只有本项合并时样例 91、范围 115、导航 111，与 S87 ① 都合并后 92 / 116 / 112；不加迁移；<br>② **字段**：7 个，均必填；4 个金额 0.01–9,999,999.99、资本成本 1.00–50.00 为不带符号的两位小数；两个寿命 1–20 为整数；写法照 MA-44；<br>③ **计算**：年金现值系数用闭式精确计算，不导入 MA-6、MA-40 的模块（D1328 先例）；共同年限 = lcm(nA, nB)；恒等式 共同年限净现值 = 等额年金 × f(L)；bigint / 精确分数，每个显示值只舍入一次（半分远离零；系数 4 位，金额 2 位）；负数用 “−”，不用颜色；<br>④ **整组规则**：仅 `same_life`（nA = nB），200 与 `invalid`，模型调用 0 次；<br>⑤ **论断**：`choice`（两个净现值都 < 0 为 `neither`，否则按等额年金精确值 `projectA` / `projectB` / `tie`；净现值恰为 0 可接受）与 `naive`（直接比较净现值与等额年金排序是否一致：`agrees` / `misleads`），8 个组合各有见证；<br>⑥ **登记顺序** `gradualSupply` → `contractCosts`（S87 ①）→ `unequalLifeProjects`；目录顺序 “… FA-46 MA-44 FA-47 MA-45 FA-37”；`catalogue-ma.ts` 只本项改；后合并者 rebase 后逐文件对比接缝、`git grep` 全部计数（含 17 处 `toHaveLength(114)`）按实际值改写；搜索文件按 S85 行动项 5 取最近两个 D1179 有效样本选，12 s 为报告线（D1356），PR 写出加入前后耗时；<br>⑦ **页面**：只用共享骨架（D1349）；结果表三列五行，表上方共同年限一行；390 px 通用规则（D1343 / D1344），首次推送前在窗口内按 Noto Sans SC 量测；样例滚动即停下报 TL/PO，先例（D1350、D1359）只说明做法，不代替批准；<br>⑧ **D990**：结构上界 中 432 / 中 + 原理 564 / 英 751 / 英 + 原理 1,165，余量 35；英文寿命 1 写 “1 year”；禁词 19 项覆盖回答全文，页面论断检查只覆盖论断句；合法实测最大值在最终 head 上产出；超过即停下报 PO；<br>⑨ **✦ 在界面上的体现**逐项写入验收（入口、可聚焦的阻断原因、隐私摘要与 `summary` 同步、演示 AI 徽标、教学原理段、服务端白名单与 `invalid`）；<br>⑩ **预算**（D1324）：首屏 gzip ≤ +200 B 且原始 ≤ +600 B；route ≤ +49,152 B、chunk ≤ +10,240 B、CSS ≤ +700 B、Companies ≤ +32 B、interpret-panel ≤ +450 B（超出报 TL），其余 ±0；<br>⑪ 独立 QA 需要；D1253 ①② 都适用；可读性为评审项（逐字对照本书，最终 head 上的截图中文 / 红、英文 / 绿）；教学样例 E2E 中文 / 红、英文 / 绿各一；MA 走查在 `textbook-walkthrough-ma-gui-2.slow.test.ts` 新建 `walkthrough-ma-16`（D1134）；权重新键按 D821 追加；测试文件 ≤ 250 行，注释行 ≤ 100 列；PR 首次推送即带“## AC / DoD”与“rebase 自查” | 场景 | 本书；`FAMA-97-evidence/`；D1360（S87）；TL 分配；D1349（BL-45）；FAMA-95（D1353，MA-44）；FAMA-87（D1332、D1328，MA-40）；D1343；D1344；D1356；D1358；D1179；D1324；D1292 ③；D990；D1253；D1134；D821；D685 |
