# FAMA-88 租赁：售后租回（卖方承租人）（FA-43）

- 来源：[S83](S83.md) 有序 Backlog ①（开发位 B）；设计决定 **D1336**（TL 分配编号；题目与设计由 PO 决定，随本书 PR 评审）。样例号 FA-43；任务书号 FAMA-88（FAMA-89 为 S83 ② MA-41，任务书另开）。
- **排期**：占一个开发位（位 B）。与位 A（③ Backlog 39 已由 #1214 合并 → ④ Backlog 42 `?sample=` 深链接偶发失败 → ⑤ 开发部分）和 ②（[FAMA-89](FAMA-89-managerial-statement-analysis.md)，MA-41；文件名以 FAMA-89 任务书为准）**并行**。三条线可以同时开发；后合并者 rebase，并按实际值改写计数（见“冲突域”）。
- **基线**：main `f5aafcd8`（`f5aafcd87d93d12c6a26f6535780ad1e6c5c8083`，#1214 合并后）。
  - #1213 只改了 `design/` 下的文档（S82.md、S83.md、decisions.md）；#1214（S83 ③）只改了 `demo-ai-answer-search*.test.ts`、`test/support/demo-answer-search-scopes.ts` 与 `scripts/test-shard-weights.json`（`git diff --stat 72686ee6 f5aafcd8` 共 8 个文件）。
  - 其余代码行号在 `1baf03ba` / `72686ee6` 上核对，与 `f5aafcd8` 相同；上述 3 类文件中的行号都在 `f5aafcd8` 上重新核对过。
  - 凡描述现有代码的句子，都附该基线上核对过的 `path:line`（规则 18）。
  - **开工与 rebase 时，须在实际 base 上重核全部行号**；不符时停下报 PO。
- **开工条件**：本书 PR 已合并。
  - 首屏按 D1324 判定：gzip Δ ≤ +200 B，**且**原始 Δ ≤ +600 B（`--first-screen-raw`，`scripts/measure/README.md:81`）。
  - ③ 已合并（#1214），不再阻塞。本项的 ✦ 范围加入 `splitSearchScopes.slow1`（PO/TL 已定，见“冲突域”）。
- 只计算，不过账，不加迁移（D685；迁移仍为 039）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- **适用规则**：规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1228、D1230、D1231 与 D1253 ①②（两项真实 Chrome 自查**都适用**）。
  - 本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。
  - Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- **PR 正文**（规则 22 与 S82 回顾）：
  - 第一行写“任务书：`design/tasks/FAMA-88-sale-leaseback.md` @ `<main 上的提交>`”。
  - **首次推送就带“## AC / DoD”一节**，列出验收 #1–#18 每一条的证据（链接、`path:line` 或测试名）；尚未取得的写“待窗口”，不得留空或省略编号。
- 样例按钮统一措辞：“载入教学样例 FA-43” / “Load teaching sample FA-43”。
- **结构照 [FAMA-86](FAMA-86-equity-method-transition.md)**（FA-42 成本法转为权益法，`packages/web/src/equity-method-transition/`，已合并；页面 `EquityMethodTransition.tsx`）。**凡本文没写的做法，一律照 FAMA-86 的对应小节与实现**，包括：
  - 字段规范化、20 字符规则、隐私断言、状态与异步事件表、规则 28 布局；
  - D990 登记方式、三端措辞验收、复算脚本入库、bundle 取证、PR 正文写法；
  - 教学样例 E2E 与走查写法。
- **共享模块只导入，不复制**：
  - 整组规则照 FA-42 的 `blockedReason`（`packages/web/src/equity-method-transition/EquityMethodTransition.tsx:64`–`:73`）。
  - ✦ 原因与样例深链**直接用** `packages/web/src/management/calculator-page.ts` 的 `firstFieldReason`（`:20`）与 `useSampleDeepLink`（`:35`–`:48`）（D1298）；FA-42 的用法见 `EquityMethodTransition.tsx:12`、`:72` 与 `use-equity-method-transition.ts:2`、`:16`。
  - `closedPanel` 与 `thisMonth` **从共享模块导入**（`packages/web/src/ai-interpret/closed-panel.ts:7`、`packages/web/src/ui/this-month.ts:8`；FA-42 的用法见 `EquityMethodTransition.tsx:4`、`:27`、`:109`）。
  - 本项**不改** `calculator-page.ts` 与 `this-month.ts`（#1204 N3：不另写“今天”）。
  - ④ 合并后若改了 `useSampleDeepLink` 或深链断言写法，本项 rebase 后跟随 ④ 的断言写法。
- **转让是否属于销售用单选组**，照 FA-30 债务重组的方式选择（`packages/web/src/debt-restructuring/debt-restructuring-inputs.tsx:98`–`:117`：一个 `fieldset` 内两个 `type="radio"`，Tab 只停一次，方向键切换），默认值照 `debt-restructuring-form.ts:23`（`method: "asset"`）设为“属于销售”。不照 FA-14 的“无默认”单选（`packages/web/src/lease/lease-liability-field.tsx:60`，D1047），理由见“PO 已定”第 1 条。
- **登记顺序**：`projectSensitivity` 是 `f5aafcd8` 上各登记处的末项（如 `packages/core/src/contracts/ai-interpret.ts:458`–`:461`，`]);` 在 `:462`）。
  - 本项 `saleLeaseback` 排在它之后，② MA-41 的范围排在本项之后。最终顺序固定为 `projectSensitivity` → `saleLeaseback` → ② 的范围。
  - 目录 ID 顺序为 “… MA-40 FA-43 MA-41 FA-37”。
  - ② 先合并时，本项 rebase 后插到 `projectSensitivity` 与 ② 的范围之间。
- **与 FA-14 承租人页、FA-38 出租人页的主要不同**：
  - **7 个字段**：一个“转让是否属于销售”单选与 6 个数字字段（资产账面价值、公允价值、转让价格、年租金、租回期、折现率），分“转让”“租回”两组。
  - **两个分支**。“属于销售”时，结果区有三张表：租回付款额现值、使用权资产与利得、会计分录。“不属于销售”时有两张表：继续确认、会计分录。
  - **3 条整组规则**，依次判定：公允价值低于账面价值（两个分支都判定）、按市场条款的租回现值不为正、按市场条款的租回现值不低于公允价值（后两条只在“属于销售”时判定）。
  - **两个论断**：`pricing`（`aboveFair` / `belowFair` / `atFair` / `notSale`）与 `gainShare`（`mostRecognized` / `mostDeferred` / `even` / `notSale`）。可达的 10 个组合都有固定见证。
  - **只算交易日的初始确认**：使用权资产、租赁负债与利得只在转让日计量一次。后续的折旧、利息与实际利率摊销都不在本页（FA-14 已有承租人的租赁负债表，本页不重复）。
  - **不开新组**：FA-43 加入 FA 节已有的“租赁”组（与 FA-14、FA-38 同组），FA 组数仍为 29。

## PO 已定

以下 5 条由 PO 在本书中定下（D1336），开发中不改；评审若改，须同步改本书、复算脚本与 D1336。

1. **是否属于销售由用户选择，不计算**。这一判断按收入准则的控制权转移标准作出，本页不判断。单选**默认“属于销售”**（照 FA-30 默认方法），理由如下：
   - 教材售后租回例题多数属于销售；
   - 默认值让载入页面后只差数字，阻断原因始终点名数字字段，单选本身不会“缺失”。
   - FA-14 的“付款时点”没有默认值（D1047），是因为两种时点同样常见，且选错会静默算错；本页两个分支的结果表完全不同，选错一眼可见。
2. **7 个字段在两个分支都必填**：“不属于销售”时，年租金、租回期、折现率不参与计算，但仍要求有效。
   - 理由：字段集合与过时规则只有一套；回答的事实句在两个分支都念出全部输入；切换分支时不必清空或隐藏字段。
   - 页面在“不属于销售”时于结果区写明“本次不计算租赁付款额现值与使用权资产”。
3. **公允价值等于账面价值是合法的**（利得为 0），只有公允价值**低于**账面价值才停下（规则 1）。规则 1 在两个分支都判定：不属于销售时虽不终止确认，但“先减值”的前提相同，统一停下更易理解。
4. **资产账面价值下限为 0**（已提足折旧的资产；对照 j）；公允价值、转让价格、年租金下限为 0.01。
5. **确认的利得取为分录的平衡数**：G = (FV − M) − (CA − ROU)。全书只有 L 与 ROU 两处舍入，各值都是分的整数，分录借贷**按显示值精确相等**。
   - 复算脚本证明：此平衡数与“处置利得总额 × (FV − M) ÷ FV 直接按分舍入”的结果相同。随机段 20,000 组中差异 0 行；代数上，|ROU − CA·M/FV| ≤ 0.005，故两者之差的绝对值 < 0.01 且为分的整数，只能为 0。
   - 所以页面显示的利得既是分录的平衡数，也是按比例算出的份额。

## 来由

- **难点**：CPA《会计》“租赁”章“售后租回交易”一节（CAS 21（2018），与 IFRS 16 第 98–103 段、B46 一致），卖方兼承租人的会计处理。学生常错在五处：
  1. 不先判断转让是否属于销售：不属于销售时，卖方**继续确认**资产，收到的款项确认为**金融负债**，不确认任何利得；
  2. 把处置利得全部计入当期：属于销售时，只确认**转让给出租人的权利**有关的利得，与租回保留的使用权有关的部分不确认；
  3. 使用权资产按租赁付款额现值或公允价值计量：应按原账面价值中**与租回获得的使用权有关的部分**计量，即 CA × M ÷ FV；
  4. 忽略非公允条款：转让价格高于公允价值的部分是出租人提供的**额外融资**（金融负债），低于的部分是**预付租金**（计入使用权资产），要先调整再计量；
  5. 把额外融资计入租赁负债：额外融资单列为金融负债（长期应付款），租赁负债只是按市场条款的部分。
- **现状缺口**（`f5aafcd8` 上实跑）：
  - FA-14 承租人页与 FA-38 出租人页都不做本题：
    - FA-14 只算承租人租赁负债的摊销表（`packages/core/src/contracts/lease-liability-calc.ts:61` `presentValues`、`:93` `leaseLiabilityExact`），口径见 `docs/user/ledger.md:116`–`:120`；
    - FA-38 只算出租人的分类与计量（`packages/core/src/contracts/lessor-lease-calc.ts:53`、`:95`；`docs/user/ledger.md:344`），并把售后租回列为不做（见 P1′）。
  - P1：在 `f5aafcd8` 上，以下两条命令各为 0 行。没有已有实现，新标识符、路由、文案键前缀与样例号都未被占用：
    - `git grep -n -I -e "sale-leaseback" -e "saleLeaseback" -e "SaleLeaseback" -e '"slb\.' -e "slb-" f5aafcd8 -- packages scripts docs/user`；
    - `git grep -n -I -w -e "FA-43" -e "fa43" -e "FAMA-88" f5aafcd8 -- packages scripts docs/user`。
    - 另 `git grep -n -I -e "slb" f5aafcd8 -- packages` 也为 0 行。
  - P1′：`git grep -n -I -i -e "售后租回" -e "leaseback" f5aafcd8 -- packages scripts docs/user` 为 **5 行**，全部是 FA-38 “不说”清单：
    - AI 指令 `packages/core/src/application/ai-interpret-scopes/lessor-lease.ts:84`–`:85`（“sale and / leaseback”跨两行，只有 `:85` 命中）；
    - `NEVER` 正则三处：`packages/core/test/application/lessor-lease-interpret.test.ts:59`–`:60`、`packages/infra/test/support/demo-answer-cases-lessor-lease.ts:17`、`packages/web/test/lessor-lease-claims.test.tsx:77`。
    - 设计文档中 `售后租回` 命中 `design/tasks/FAMA-75-lessor-lease.md:160`（FA-38 “不说”）、`:409`（FA-38 不在范围）、`:416`（D1309 行 ⑩ 不做）三处，都是把它列为 FA-38 **不做**的内容。`design/tasks/FAMA-32-lease-liability.md` 为 0 处。
    - 没有计算售后租回的页面。FA-38 的禁用词表含“售后租回”，只约束 `lessorLease` 范围的回答，与本页的 `saleLeaseback` 回答互不影响。
  - P1″：`git grep -n -I -e "额外融资" -e "预付租金" -e "处置利得" -e "资产处置损益" -e "extra financing" -e "prepaid rent" -e "off-market" f5aafcd8 -- packages scripts docs/user` 为 **20 行**，逐条分类，**都不涉及售后租回**：
    - FA-31 非货币性资产交换中，公允价值与账面价值的差额计入资产处置损益：`packages/core/src/contracts/nonmonetary-exchange-claim-text.ts:42`–`:43`；科目名 `packages/web/src/nonmonetary-exchange/nonmonetary-exchange-labels.ts:76`（`"ne.account.disposalGainLoss": "资产处置损益"`）、`:20`、`:23`；及其测试、演示、走查与 `docs/user/ledger.md:290`–`:291`、`docs/user/teaching-samples.md:200`、`docs/user/ai.md:96`；
    - 持有待售页（`heldForSale`）的 `NEVER` 正则（`packages/infra/test/support/demo-answer-cases-held-for-sale.ts:17`）。
    - 本页分录的科目名“资产处置损益”与 FA-31 相同，但各自定义在页面标签文件中，不共用。
  - P2：在 `f5aafcd8` 上：
    - ✦ 范围 106 个（`git --no-pager grep -c "kind: z.literal(" f5aafcd8 -- packages/core/src/contracts/ai-interpret.ts`）；
    - 导航 102 个入口（`git --no-pager grep -c "{ to: " f5aafcd8 -- packages/web/src/app/navigation.ts`）；
    - 样例 82 个（`packages/infra/test/http/demo-textbook.test.ts:199`）。
- **与已有页面的区别**：
  - FA-14（`/lease-liability`）：承租人一般租赁的租赁负债与逐期摊销，可选期初或期末付款；
  - FA-38（`/lessor-lease`）：出租人的租赁分类与计量；
  - FA-31（`/nonmonetary-exchange`）：以资产换资产，差额全额计入资产处置损益。
  - 本页算的是卖方兼承租人在售后租回中的初始确认：是否终止确认、使用权资产、利得中确认与保留的部分、非公允条款的调整。四者不共用计算代码。本项不改 FA-14、FA-38、FA-31，也**不导入** MA-6 的资本预算模块（`capital-budgeting-exact.ts`、`capital-budgeting-irr.ts`；共享 chunk，D1328）或 FA-14 的计算文件。

## 设计

### 口径（页面固定说明）

1. 卖方（承租人）将自有资产转让给买方（出租人），再从买方租回。转让是否属于销售，按收入准则中控制权是否转移判断，**由用户选择**，本页不判断。
2. **不属于销售**：卖方继续确认被转让资产，账面价值不变；收到的转让价款确认为金融负债（长期应付款）。不确认使用权资产与处置利得。
3. **属于销售**：
   - 租回期内每年年末等额支付租金，按折现率折现，得到租赁付款额现值 L。年金现值系数按公式精确计算，页面显示四位小数；L 用精确系数计算，按分四舍五入。因此可能与“查表系数 × 租金”相差几分到几十元。
   - 转让价格高于公允价值的部分是出租人提供的**额外融资**，确认为金融负债；低于公允价值的部分是**预付租金**，计入使用权资产。由此得到按市场条款计算的租回付款额现值 M（高于时 L 减差额，低于时 L 加差额，相等时 M = L）。
   - 使用权资产 = 资产账面价值 × M ÷ 公允价值，按分四舍五入。
   - 处置利得总额 = 公允价值 − 账面价值，其中只确认转让给出租人的权利有关的部分（资产处置损益），其余属于租回保留的部分，不确认。
   - 租赁负债：高于公允价值时为 M，额外融资另列为长期应付款；其余情形为 L。
4. 金额以分计；舍入只有 L 与使用权资产两处，都为半分远离零（金额非负，即四舍五入）。确认的资产处置损益取分录的平衡数，因此分录借贷精确相等。
5. 只算转让日的初始确认。后续的使用权资产折旧、租赁负债利息、金融负债按实际利率摊销都不在本页。
6. 不涉及买方（出租人）的会计处理、期初付款、可变租赁付款额、资产减值与所得税影响。

- 只计算，不读账，不生成凭证（结果区的会计分录只是预览）。

### 输入（7 个字段，都必填）

| 键 | 字段 | 中文标签 | 英文标签 | 范围 |
| --- | --- | --- | --- | --- |
| S | `transfer` | 转让是否属于销售 | Is the transfer a sale? | 单选：`sale` 属于销售 / `notSale` 不属于销售；默认 `sale` |
| CA | `carryingAmount` | 资产账面价值 | Carrying amount of the asset | 0–999,999,999.99 |
| FV | `fairValue` | 资产公允价值 | Fair value of the asset | 0.01–999,999,999.99 |
| P | `price` | 转让价格 | Sale price | 0.01–999,999,999.99 |
| R | `annualRent` | 年租金（每年年末支付） | Annual rent (paid at each year-end) | 0.01–999,999,999.99 |
| n | `term` | 租回期（年） | Leaseback term (years) | 整数 1–30 |
| r | `discountRate` | 折现率（%） | Discount rate (%) | 0.01–99.99 |

- 单选项文字：“属于销售” / “Is a sale”，“不属于销售” / “Is not a sale”（与事实句的 {S} 同源：中文“属于销售”“不属于销售”，英文 “is a sale”“is not a sale”）。
- 字段组共两组：
  - “转让” / “The transfer”：S、CA、FV、P；
  - “租回” / “The leaseback”：R、n、r。
- 金额与折现率最多 2 位小数；折现率以百分数填写，内部存为万分之一（`5.00` → 500）。租回期只接受数字（`^\d+$`）。
- 先 trim 再查长度（20 字符规则：20 字符接受，21 字符为 `invalid`）；字段规范化照 FAMA-86。
- 6 个数字字段都**不带符号**：`-0` 与 `-1` 都为 `invalid`（照 FA-42 的不带符号字段）。
- **租回期取 1–30 年**：CPA 教材的租回期多为 3–20 年，30 年覆盖长期的房屋租回。
  - 系数最大为 29.9535（r 0.01、n 30），显示不超过 7 字符；
  - n ≤ 30 时，bigint 中间值 gⁿ（g = 10⁴ + r）不超过 120 位十进制数，运算量可以忽略。
  - 结果值的宽度由规则 3（L < P ≤ 999,999,999.99）限定，与 n 无关。
- **字段错误用例**：

  | # | 输入 | 结论 |
  | --- | --- | --- |
  | n1 | n = `0` | `term` 超出范围 |
  | n2 | n = `2.5` | `term` 格式错误（只接受整数） |
  | n3 | r = `0` | `discountRate` 超出范围 |
  | n4 | r = `100.00` | `discountRate` 超出范围 |
  | n5 | CA = `-0` | `carryingAmount` 格式错误（不带符号） |
  | n6 | P = `5,400,000` | `price` 格式错误（✦ 点名“转让价格”） |
  | n7 | R 清空 | `annualRent` 的 `required`（✦ 点名“年租金（每年年末支付）”） |
  | n8 | FV = `000000000005000000.00`（21 字符） | `fairValue` 格式错误；`00000000005000000.00`（20 字符）接受 |
  | n9 | R = `" 480000.00 "` | 有效，trim 后按 480,000.00 计算 |

- **整组规则**（处理照 FAMA-86 的整组规则；**只在 7 个字段都有效时判定**，有字段问题时只报字段问题；按下列顺序取第一条）：

  | 顺序 | 规则 | 条件 | 适用 | 中文文案 | 英文文案 |
  | --- | --- | --- | --- | --- | --- |
  | 1 | `fair_value_below_carrying` | FV < CA | 两个分支 | 资产公允价值低于账面价值，须先按资产减值处理，不在本页范围，先修改输入 | Fair value is below the carrying amount, so the asset needs an impairment first, which is outside this page; change the inputs |
  | 2 | `leaseback_not_positive` | M ≤ 0 | 只在“属于销售” | 额外融资不少于租赁付款额现值，按市场条款计算的租回付款额现值不为正，不在本页范围，先修改输入 | The extra financing is at least the lease present value, so the market-terms lease value is not positive, which is outside this page; change the inputs |
  | 3 | `leaseback_whole_asset` | M ≥ FV | 只在“属于销售” | 按市场条款计算的租回付款额现值不低于资产公允价值，卖方几乎保留了全部权利，这通常说明转让不属于销售，不在本页范围，先修改输入 | The market-terms lease value is not below fair value, so the seller keeps almost every right, which usually means the transfer is not a sale and is outside this page; change the inputs |

  - 违反时返回 `{ status: "invalid", issues: [{ path: [], code: <规则> }] }`，页面结果区只显示规则文案。
  - 规则 2 只可能在转让价格高于公允价值时触发（M = L − (P − FV)）。规则 3 等价于 L ≥ P（三种定价下 M ≥ FV 都化为 L ≥ P），它同时保证 L、M、使用权资产都不超过 999,999,999.99，所以不需要另设宽度规则。
  - 边界不违反：FV 恰等于 CA（r1′，利得 0）、M 恰为 0.01（r2′）、M 比 FV 小 0.01（r3″）。
  - “不属于销售”只判定规则 1（r1s）；年租金很高、按“属于销售”会触发规则 3 的输入，在“不属于销售”下合法（r3s）。

### 计算

金额以分表示，折现率以万分之一表示。rnd = 由精确分数按分四舍五入（半分远离零）；**每个显示值只舍入一次**。

“属于销售”：

| 符号 | 项目 | 公式 |
| --- | --- | --- |
| A | 年金现值系数 | (1 − (1 + r)⁻ⁿ) ÷ r，精确分数；显示为 rnd(A × 10⁴) ÷ 10⁴，四位小数 |
| L | 租赁付款额现值 | rnd(R × A)（用精确 A） |
| E | 非公允差额 | \|P − FV\|（高于时为额外融资，低于时为预付租金，相等时为 0） |
| M | 按市场条款计算的租回付款额现值 | 高于：L − E；低于：L + E；相等：L |
| ROU | 使用权资产 | rnd(CA × M ÷ FV) |
| K | 处置利得总额 | FV − CA |
| G | 确认的资产处置损益（转让给出租人的权利） | (FV − M) − (CA − ROU)（平衡数，等于 rnd(K × (FV − M) ÷ FV)） |
| RT | 保留部分（不确认） | K − G（= M − ROU） |
| LL | 租赁负债 | 高于：M；其余：L |
| LP | 长期应付款（额外融资） | 高于：E；其余：0 |
| Dr | 借方合计 | P + ROU |
| Cr | 贷方合计 | CA + LL + LP + G |

“不属于销售”：资产账面价值 CA 不变；金融负债 FL = P；分录借方合计 = 贷方合计 = P。

- **表内成立的关系**（契约单测与性质测试断言）：
  - Dr = Cr；K = G + RT；G ≥ 0、RT ≥ 0；0 ≤ ROU ≤ CA；0 < M < FV，且 L < P；
  - 高于公允价值时 LL + LP = L；其余 LL = L、LP = 0。
  - 代数验证：P + ROU − (CA + LL + LP) = FV − CA − (FV − M) + ROU − … 化简后恰为 G 的定义，故分录恒平衡。
- 只有 L、ROU 两处舍入；其余都是分的整数加减。年金现值系数只用于显示时舍入到四位小数。

### 样例 FA-43

输入（自编，不取自教材原题）：
- 转让：属于销售；资产账面价值 3,000,000.00，公允价值 5,000,000.00，转让价格 5,400,000.00；
- 租回：每年年末支付租金 480,000.00，租回 10 年，折现率 5.00%。

转让价格高于公允价值 400,000.00。“属于销售”的结果区三张表如下（**行名即页面行标签，逐字一致**；扣除行带“减：”，加项带“加：”，组成行带“其中：”）：

| 租回付款额现值 | 金额 |
| --- | --- |
| 年金现值系数 | 7.7217 |
| 租赁付款额现值 | 3,706,432.77 |
| 减：额外融资（转让价格高于公允价值的部分） | 400,000.00 |
| 按市场条款计算的租回付款额现值 | **3,306,432.77** |

- 只在转让价格高于公允价值时显示“减：额外融资（转让价格高于公允价值的部分）”。
- 低于时，改为显示“加：预付租金（转让价格低于公允价值的部分）”。
- 相等时两行都不显示，表为三行。

| 使用权资产与利得 | 金额 |
| --- | --- |
| 资产账面价值 | 3,000,000.00 |
| 使用权资产（账面价值 × 租回现值 ÷ 公允价值） | **1,983,859.66** |
| 资产公允价值 | 5,000,000.00 |
| 减：资产账面价值 | 3,000,000.00 |
| 处置利得总额 | 2,000,000.00 |
| 其中：确认的资产处置损益（转让给出租人的权利） | **677,426.89** |
| 其中：保留部分（不确认） | 1,322,573.11 |

| 会计分录 | 借方 | 贷方 |
| --- | --- | --- |
| 银行存款 | 5,400,000.00 | |
| 使用权资产 | 1,983,859.66 | |
| 固定资产（账面价值） | | 3,000,000.00 |
| 租赁负债 | | 3,306,432.77 |
| 长期应付款（额外融资） | | 400,000.00 |
| 资产处置损益 | | 677,426.89 |
| 合计 | **7,383,859.66** | **7,383,859.66** |

- “长期应付款（额外融资）”行只在转让价格高于公允价值时显示。
- 推导：
  - A = (1 − 1.05⁻¹⁰) ÷ 0.05 = 7.72173493…，L = 480,000 × A = 3,706,432.766… → 3,706,432.77。若按查表系数 7.7217 计算，结果是 3,706,416.00，差 16.77；本页用精确系数（口径第 3 条）。
  - M = 3,706,432.77 − 400,000.00 = 3,306,432.77；
  - ROU = 3,000,000 × 3,306,432.77 ÷ 5,000,000 = 1,983,859.662 → 1,983,859.66；
  - K = 2,000,000.00；G = (5,000,000 − 3,306,432.77) − (3,000,000 − 1,983,859.66) = 1,693,567.23 − 1,016,140.34 = 677,426.89。
  - 直接按比例：2,000,000 × 1,693,567.23 ÷ 5,000,000 = 677,426.892 → 677,426.89，两者相同。
  - RT = 1,322,573.11；LL = 3,306,432.77；LP = 400,000.00。
- 论断 `pricing = aboveFair`、`gainShare = mostDeferred`（M ÷ FV = 0.66 > 1/2）。

“不属于销售”（对照 i）的结果区两张表：

| 继续确认 | 金额 |
| --- | --- |
| 资产账面价值（继续确认） | 3,000,000.00 |
| 金融负债（收到的转让价款） | **5,400,000.00** |

| 会计分录 | 借方 | 贷方 |
| --- | --- | --- |
| 银行存款 | 5,400,000.00 | |
| 长期应付款（金融负债） | | 5,400,000.00 |
| 合计 | **5,400,000.00** | **5,400,000.00** |

- 两张表上方一行说明：“本次不计算租赁付款额现值与使用权资产。”（与结果句同文）。

英文行标签（与中文逐行对应；页面英文模式下逐字使用）：

| 表 | 英文行标签（自上而下） |
| --- | --- |
| Leaseback present value | Annuity factor；Present value of lease payments；Less: extra financing (price above fair value)；Add: prepaid rent (price below fair value)；Leaseback value at market terms |
| Right-of-use asset and gain | Carrying amount of the asset；Right-of-use asset (carrying amount × leaseback value ÷ fair value)；Fair value of the asset；Less: carrying amount of the asset；Total gain on the transfer；Of which: gain recognised (rights passed to the lessor)；Of which: retained (not recognised) |
| Journal entry（列：Account、Debit、Credit） | Cash at bank；Right-of-use asset；Property, plant and equipment (carrying amount)；Lease liability；Long-term payable (extra financing)；Gain on asset disposal；Total |
| Asset kept | Carrying amount of the asset (still recognised)；Financial liability (price received) |
| Journal entry（不属于销售） | Cash at bank；Long-term payable (financial liability)；Total |

### 对照用例

除注明外同样例。数字全部来自复算输出。

| # | 改动 | 结果 | 论断 / 规则 |
| --- | --- | --- | --- |
| a | R 200,000 | L 1,544,346.99；M 1,144,346.99；ROU 686,608.19；G 1,542,261.20；RT 457,738.80；合计 6,086,608.19 | `aboveFair` / `mostRecognized` |
| b | n 1、R 3,045,000 | A 0.9524；L 2,900,000.00；M 2,500,000.00；ROU 1,500,000.00；G 1,000,000.00；RT 1,000,000.00；合计 6,900,000.00 | `aboveFair` / `even` |
| c | P 4,600,000 | 预付租金 400,000.00；M 4,106,432.77；ROU 2,463,859.66；G 357,426.89；RT 1,642,573.11；LL 3,706,432.77；LP 0.00；合计 7,063,859.66 | `belowFair` / `mostDeferred` |
| d | P 4,600,000、R 200,000 | L 1,544,346.99；M 1,944,346.99；ROU 1,166,608.19；G 1,222,261.20；RT 777,738.80；合计 5,766,608.19 | `belowFair` / `mostRecognized` |
| e | P 4,600,000、n 1、R 2,205,000 | L 2,100,000.00；M 2,500,000.00；ROU 1,500,000.00；G 1,000,000.00；RT 1,000,000.00；合计 6,100,000.00 | `belowFair` / `even` |
| f | P 5,000,000 | M = L 3,706,432.77；ROU 2,223,859.66；G 517,426.89；RT 1,482,573.11；合计 7,223,859.66 | `atFair` / `mostDeferred` |
| g | P 5,000,000、R 200,000 | M = L 1,544,346.99；ROU 926,608.19；G 1,382,261.20；RT 617,738.80；合计 5,926,608.19 | `atFair` / `mostRecognized` |
| h | P 5,000,000、n 1、R 2,625,000 | M = L 2,500,000.00；ROU 1,500,000.00；G 1,000,000.00；RT 1,000,000.00；合计 6,500,000.00 | `atFair` / `even` |
| i | S 不属于销售 | 资产账面价值 3,000,000.00（继续确认）；金融负债 5,400,000.00；合计 5,400,000.00 | `notSale` / `notSale` |
| j | CA 0 | ROU 0.00；K 5,000,000.00；G 1,693,567.23；RT 3,306,432.77；合计 5,400,000.00 | `aboveFair` / `mostDeferred` |
| k | CA 0.01、FV 1,000,000、P 1,000,000、n 1、R 525,000 | L = M 500,000.00；ROU 0.01（0.005 进位）；K 999,999.99；G 500,000.00；RT 499,999.99；合计 1,000,000.01 | `atFair` / `even` |
| r1 | FV 2,999,999.99 | FV < CA | 整组规则 `fair_value_below_carrying` |
| r1′ | FV 3,000,000 | E 2,400,000.00；M = ROU 1,306,432.77；K 0.00；G 0.00；RT 0.00；LL 1,306,432.77；LP 2,400,000.00；合计 6,706,432.77 | `aboveFair` / `mostRecognized` |
| r1s | S 不属于销售、FV 2,999,999.99 | 规则 1 在两个分支都判定 | 整组规则 `fair_value_below_carrying` |
| r2 | n 1、R 1,050,000、P 6,000,000 | L 1,000,000.00，E 1,000,000.00，M 0.00 | 整组规则 `leaseback_not_positive` |
| r2′ | n 1、R 1,050,000、P 5,999,999.99 | E 999,999.99；M 0.01；ROU 0.01；G 2,000,000.00；RT 0.00；LL 0.01；LP 999,999.99；合计 6,000,000.00 | `aboveFair` / `mostRecognized` |
| r3 | R 750,000 | L > P，M ≥ FV | 整组规则 `leaseback_whole_asset` |
| r3′ | n 1、R 5,670,000 | L 5,400,000.00 = P，M 恰等于 FV | 整组规则 `leaseback_whole_asset` |
| r3″ | n 1、R 5,669,999.99 | L 5,399,999.99；M 4,999,999.99；ROU 2,999,999.99；G 0.00；RT 2,000,000.00；合计 8,399,999.99 | `aboveFair` / `mostDeferred` |
| r3s | S 不属于销售、R 750,000 | 合法：资产 3,000,000.00；金融负债 5,400,000.00 | `notSale` / `notSale` |
| r13 | FV 2,999,999.99、R 750,000 | 同时违反规则 1 与 3，按顺序报规则 1 | 整组规则 `fair_value_below_carrying` |
| w | CA = FV = P = R = 999,999,999.99、n 1、r 0.01 | A 0.9999；L = M = ROU 999,900,009.99；K 0.00；G 0.00；合计 **1,999,900,009.98**（16 字符） | `atFair` / `mostDeferred` |
| x | 租金改为每年年初支付（不在范围） | 样例的现值将为 3,891,754.40，而不是 3,706,432.77；本页只接受年末支付，不设付款时点字段 | — |

- **10 个组合的见证**（`notSale` 只与 `notSale` 组合，另外 9 个组合只在“属于销售”时出现）：

  | `pricing` \ `gainShare` | `mostRecognized` | `even` | `mostDeferred` | `notSale` |
  | --- | --- | --- | --- | --- |
  | `aboveFair` | a | b | 样例 | 不可达 |
  | `belowFair` | d | e | c | 不可达 |
  | `atFair` | g | h | f | 不可达 |
  | `notSale` | 不可达 | 不可达 | 不可达 | i |

- **边界**：
  - b、e、h、k：M 恰为 FV 的一半（`even`）；
  - f、g、h：转让价格恰等于公允价值（`atFair`）；
  - r1 / r1′：FV 比 CA 低 0.01 与恰等于 CA；r1s：规则 1 在“不属于销售”同样适用；
  - r2 / r2′：M 恰为 0 与 0.01；
  - r3′ / r3″：M 恰等于 FV 与比 FV 小 0.01；r3s：同样的租金在“不属于销售”下合法；
  - r13：规则顺序；
  - j：CA 为 0；k：ROU 半分进位；
  - 各有固定用例。

### 宽度

- 合法值最宽 **16 字符**：分录合计（w 的 `1,999,900,009.98`；网格中最宽为 `1,000,000,000.00`）。其余各项最宽 14 字符（`999,999,999.99` 以内），年金现值系数最宽 7 字符（`29.9535`）。
- 复算网格（各字段取极值）有 66 组合法，被规则拦下 258 组：`fair_value_below_carrying` 54、`leaseback_not_positive` 44、`leaseback_whole_asset` 160。最宽值如下：
  - L、M、ROU、K、FV − M、CA − ROU、G、RT、LL 都是 14；
  - E、LP 为 4（网格中 P 与 FV 同取极值）；
  - Dr、Cr 为 16。
- 复算随机段 20,000 组（种子 88）中，Dr = Cr、K = G + RT、G ≥ 0、RT ≥ 0、0 ≤ ROU ≤ CA、0 < M < FV、L < P 与 LL、LP 的关系都没有反例；平衡数 G 与直接按比例舍入的结果差异 0 行；随机值最宽 16 字符。
- 规则 28 布局与窄屏量测按 16 字符验证。“使用权资产与利得”表为 2 列（项目、金额）；分录表为 3 列（科目、借方、贷方），在 390 px 下按两列金额各 16 字符验证。

### 论断清单

| 论断 | 取值 | 判定（唯一在 `sale-leaseback-claims.ts`） |
| --- | --- | --- |
| `pricing` | `aboveFair` | 属于销售且 P > FV |
| | `belowFair` | 属于销售且 P < FV |
| | `atFair` | 属于销售且 P = FV |
| | `notSale` | 不属于销售 |
| `gainShare` | `mostRecognized` | 属于销售且 2M < FV（M ÷ FV < 1/2） |
| | `mostDeferred` | 属于销售且 2M > FV |
| | `even` | 属于销售且 2M = FV |
| | `notSale` | 不属于销售 |

- 判定都是整数精确比较（M、FV 都是分），不用浮点。

随机段计数（20,000 组，种子 88；约 10% 的行强制 n = 1 且 2M = FV，以保证 `even` 可达；约 10% 的行为“不属于销售”）：

| `pricing` \ `gainShare` | `mostRecognized` | `even` | `mostDeferred` |
| --- | --- | --- | --- |
| `aboveFair` | 2,623 | 976 | 2,539 |
| `belowFair` | 2,280 | 512 | 1,879 |
| `atFair` | 2,316 | 276 | 1,859 |

`notSale` / `notSale` 1,910。整组规则（不计算）：`fair_value_below_carrying` 1,029、`leaseback_not_positive` 504、`leaseback_whole_asset` 1,297。

### 三端措辞

- **说**：
  - 本页实际填入的 7 个输入（含转让是否属于销售）；
  - 属于销售时：年金现值系数、租赁付款额现值、使用权资产、租赁负债与确认的资产处置损益；
  - `pricing` 与 `gainShare` 两个论断（Claim 原文）；
  - 教学开关开时的 3 句原理。
- **不说**（演示回答、AI 指令都禁止；本页 `NEVER` 清单）：
  - 转让**是否应当**认定为销售（本页不判断控制权转移）；
  - 买方（出租人）的会计处理；
  - 后续计量：使用权资产折旧、租赁负债利息、金融负债按实际利率摊销；
  - 资产减值、所得税影响；
  - 是否“应当”售后租回、价格或租金是否合理，以及任何建议或保证。
- `NEVER` 词表（复算脚本同名常量，大小写不敏感；10 个组合 × 中英 × 教学开关的回答中命中 0 次）：减值、折旧、利息、摊销、实际利率、所得税、应当、建议、保证、impairment、depreciat、interest、amortis、amortiz、effective rate、income tax、should、recommend、guarantee。

### Claim 渲染清单

句子在 `sale-leaseback-claim-text.ts`（照 `packages/core/src/contracts/equity-method-transition-claim-text.ts`）。下表即复算脚本 D990 段计长度的原文（`recompute-fama88.py` 的 `PRICING`、`GAIN_SHARE`），实现须逐字一致。

- 金额都用 `demoAmount` 同款格式（`packages/infra/src/demo-ai-variance.ts:29`）。
- {E} = |P − FV|；本页所有金额非负，不出现负号。

`pricing`：

| 取值 | 中文 | 英文 |
| --- | --- | --- |
| aboveFair | 转让价格 {P} 高于资产公允价值，高出的 {E} 作为出租人提供的额外融资，确认为金融负债；按市场条款计算的租回付款额现值为 {M}。 | Price {P} exceeds fair value: the {E} excess is extra financing, a financial liability; market-terms lease value {M}. |
| belowFair | 转让价格 {P} 低于资产公允价值，差额 {E} 作为预付租金，计入使用权资产；按市场条款计算的租回付款额现值为 {M}。 | Price {P} is below fair value: the {E} gap is prepaid rent, added to the right-of-use asset; market-terms lease value {M}. |
| atFair | 转让价格 {P} 等于资产公允价值，无需调整；租回付款额现值 {M} 即按市场条款计算的金额。 | Price {P} equals fair value: no adjustment; the lease value {M} is already at market terms. |
| notSale | 转让不属于销售：继续确认该资产，账面价值 {CA} 不变；收到的 {P} 确认为金融负债。 | The transfer is not a sale: the asset stays at {CA}; the {P} received is a financial liability. |

`gainShare`：

| 取值 | 中文 | 英文 |
| --- | --- | --- |
| mostRecognized | 租回部分 {M} 低于公允价值的一半，转让给出租人的权利占多数：处置利得总额 {K} 中确认 {G}，其余 {RT} 属于保留部分，不确认。 | Leaseback {M} is under half of fair value, so most rights pass: of the {K} gain, {G} is recognised, {RT} retained. |
| mostDeferred | 租回部分 {M} 高于公允价值的一半，保留的权利占多数：处置利得总额 {K} 中只确认 {G}，其余 {RT} 属于保留部分，不确认。 | Leaseback {M} is over half of fair value, so most rights stay: of the {K} gain, only {G} is recognised, {RT} retained. |
| even | 租回部分 {M} 恰为公允价值的一半：处置利得总额 {K} 中确认 {G}，其余 {RT} 属于保留部分，不确认。 | Leaseback {M} is exactly half of fair value: of the {K} gain, {G} is recognised, {RT} retained. |
| notSale | 不终止确认资产，不确认使用权资产，也不确认处置利得。 | No derecognition, no right-of-use asset, no gain. |

- `pricing` 三句不念公允价值的金额（事实句已念）。这是为把英文 + 原理的结构上界控制在 1200 以内（见“D990”）。实现不得自行加回；要加回，须先重跑复算脚本并报 PO。
- 页面结果区在各表下依次显示这两句（本语言），再显示口径 6 条。

### 中英教学段

教学开关开时追加，3 句，逐句同义：

| # | 中文 | 英文 |
| --- | --- | --- |
| 1 | 售后租回中，转让是否属于销售按收入准则中控制权是否转移判断；不属于销售的，卖方继续确认该资产，收到的款项确认为金融负债。 | The sale test is the revenue standard's control test; if it fails, the seller keeps the asset and books the cash as a financial liability. |
| 2 | 属于销售的，卖方按原账面价值中与租回获得的使用权有关的部分计量使用权资产，只确认转让给出租人的权利有关的利得。 | If it is a sale, the right-of-use asset is the retained share of the carrying amount; only the gain on rights passed to the lessor is recognised. |
| 3 | 转让价格高于公允价值的部分作为额外融资，低于公允价值的部分作为预付租金，均先按市场条款调整后再计量。 | A price off fair value is adjusted first: any excess is extra financing, any shortfall prepaid rent. |

### 结果 JSON 与 ✦ `saleLeaseback`

- **新范围** `saleLeaseback`：追加在 `packages/core/src/contracts/ai-interpret.ts` 的末项 `projectSensitivity`（注释 `:457`，条目 `:458`–`:461`，`]);` 在 `:462`）之后，注释 `// FAMA-88 (D1336): FA-43's seven sale-and-leaseback inputs; the server swaps in its schema.`。
  - 本项单独合并后 `kind: z.literal(` 为 **107** 项；①② 都合并后为 108。
  - 回答上限 1200 字符（同文件 `:472`）。
  - 与已有范围 `leaseLiability`（FA-14）、`lessorLease`（FA-38）不同名，互不影响。
- **线上 `input`**：`core/src/contracts/sale-leaseback-schema.ts`，恰好 7 键的严格对象，值都是字符串（`transfer` 只接受 `"sale"` 或 `"notSale"`）。
  - 多键、少键、附带 `result`、字段错误 → 400，模型调用 0 次；
  - 整组规则 → 200 与 `invalid`，模型调用 0 次。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 按分支取严格白名单：
  - 属于销售，恰好 12 键：
    - 11 个数值键：`annuityFactor`（四位小数字符串）、`presentValue`、`offMarketAmount`、`marketValue`、`rightOfUseAsset`、`totalGain`、`recognisedGain`、`retainedGain`、`leaseLiability`、`extraFinancing`、`entryTotal`。金额都为 `fixed(cents, 2)` 字符串。
    - `claims`：恰好 2 键 `pricing`、`gainShare`。
  - 不属于销售，恰好 3 键：`financialLiability`、`entryTotal`、`claims`（两键都为 `"notSale"`）。
  - 7 个输入只在 `input` 中。
- **演示回答**（`infra/src/demo-ai-sale-leaseback.ts`，照 `packages/infra/src/demo-ai-equity-method-transition.ts`）：
  - 开头句同 FA-42（同文件 `:16`–`:19`）。
  - 正文 = 事实句 + 结果句 + `pricing` 的 Claim + `gainShare` 的 Claim。中文直接相接、英文以空格相接（照同文件 `separator`，`:43`）。教学开关开时追加 `"\n\n" + 原理段`。
  - 金额用 `demoAmount`。
  - 事实句（两个分支相同）：
    - 中文：“转让{S}；资产账面价值 {CA}、公允价值 {FV}，转让价格 {P}；租回 {N} 年，每年年末支付租金 {R}，折现率 {r}%。”
    - 英文：“The transfer {S}; carrying amount {CA}, fair value {FV}, price {P}; {N}-year leaseback, {R} a year in arrears at {r}%.”
    - {S}：中文“属于销售” / “不属于销售”，英文 “is a sale” / “is not a sale”；折现率两位小数，如 `5.00`。
  - 结果句：
    - 属于销售，中文：“年金现值系数 {A}，租赁付款额现值 {L}；使用权资产 {ROU}，租赁负债 {LL}，确认的资产处置损益 {G}。”
    - 属于销售，英文：“Annuity factor {A}, present value {L}; right-of-use asset {ROU}, lease liability {LL}, gain recognised {G}.”
    - 不属于销售，中文：“本次不计算租赁付款额现值与使用权资产。”；英文：“No lease present value or right-of-use asset is computed.”
  - 原理段：“会计原理：” + 教学段 3 句 + “本页只计算，不记账。” / “Accounting principles: ” + 3 句（空格相接）+ “ Nothing is posted.”（照 FA-42，同文件 `:47`–`:48`）。
  - 回答长度（教学开）：

    | 用例 | 中文 + 原理 | 英文 + 原理 |
    | --- | --- | --- |
    | 样例 | **601** | **1,105** |
    | c | 594 | 1,110 |
    | i | 423 | 893 |

    - 全文见复算输出 `== answers` 段。
- **D990**：
  - 登记照 FA-42；新文件 `demo-answer-cases-sale-leaseback.ts`（照 `packages/infra/test/support/demo-answer-cases-equity-method-transition.ts`，含本页 `NEVER` 清单）。
  - 搜索起点：样例、a–k、r1′、r2′、r3″、r3s、w；断言覆盖 10 个组合。
  - **结构上界**：范围为 10 个组合 × 中英 × 教学开关。占位取值：
    - 金额输入与 {L}、{E}、{M}、{ROU}、{K}、{G}、{RT}、{LL} 取 14 字符（`999,999,999.99`）；
    - {A} 取 `99.9999`，{N} 取 `30`，{r} 取 `99.99`；{S} 按组合取对应文字。
    - 每个占位都不窄于复算网格中该项的最宽合法值（脚本逐项检查）。
  - 结果：中文 462 / 中文 + 原理 644 / 英文 721 / **英文 + 原理 1,150**。中文最宽组合为 `aboveFair`/`mostRecognized`，英文最宽为 `belowFair`/`mostDeferred`。上限 1200，**余量 50**。
  - 四个上界写成精确断言；合法实测最大长度在 PR 中与结构上界分列。
  - 余量只有 50：措辞、开头句或原理段的任何加长都必须先重跑复算脚本。英文 + 原理超过 1200 即停下报 PO；**不得为凑上限而缩短用户可见文字**（S82 回顾），也不得截断回答或放宽上限。
- **登记**（都在 `projectSensitivity` 的对应行之后追加；开工时在实际 base 上重验）：

  | 文件 | `f5aafcd8` 上 `projectSensitivity` 末项所在行 |
  | --- | --- |
  | `packages/core/src/contracts/ai-interpret-request.ts` | 导入 `:84`、swap 注释 `:235`、联合 `:398` |
  | `packages/core/src/application/ai-interpret-scopes/calculator-instructions.ts` | `:67`、`:145` |
  | `packages/core/src/application/ai-interpret-scopes/registry.ts` | `:135`、`:359` |
  | `packages/core/src/application/ai-interpret-scopes/request-scope.ts` | `:152`（`;` 移到新行） |
  | `packages/core/src/application/ai-interpret-scopes/contexts.ts` | `:117` |
  | `packages/core/src/application/ai-interpret-scopes/index.ts` | `:117`、`:262`（`;` 移到新行） |
  | `packages/core/src/application/index.ts` | `:165` |
  | `packages/infra/src/demo-ai-interpret.ts` | 导入 `:96`、分派 `:238` |
  | `packages/web/src/ai-interpret/interpret-labels-calculators.ts` | `:72`、`:154`、`:235` |
  | `packages/infra/test/support/demo-answer-cases.ts` | 导入 `:74`、展开 `:162` |
  | `packages/infra/test/support/demo-answer-search-scopes.ts` | 导入 `:170`–`:172`；论断函数 `:407` 之后；条目 `:710`–`:718` 之后（`];` 在 `:719`）。**`splitSearchScopes`（`:726`–`:789`）**：把 `"saleLeaseback"` 追加在 `slow1` 末项 `"projectSensitivity"`（`:754`）之后（`]` 在 `:755`；见“冲突域”） |
  | `docs/user/ai.md` | 成本法转为权益法行 `:120` 之后加一行，写明：3 条整组规则的 200 与 `invalid`；7 个 `input` 键；两个分支的 `result` 键；与 `leaseLiability`（FA-14，`:53`）、`lessorLease`（FA-38，`:109`）的区别。范围总数写合并时实测值 |

  contracts 子路径三处登记，各在 project-sensitivity 之后：`packages/core/package.json`（`:225`–`:227`）、`scripts/check-boundaries-data.mjs`（`:269`–`:271` 与 `:480`–`:482`）、`packages/core/test/package-exports.test.ts`（`:228`–`:230`）。新子路径为 `sale-leaseback`、`sale-leaseback-claims`、`sale-leaseback-schema`。

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面** `web/src/sale-leaseback/SaleLeaseback.tsx`。文件拆分照 `packages/web/src/equity-method-transition/`：`-form`、`-inputs`、`-result`、`-labels`、`-labels-en`、`use-sale-leaseback`、`.css`；分录表另立 `sale-leaseback-journal.tsx`（参照 FA-14 的分录预览 `packages/web/src/lease/lease-liability-journal.tsx:5`–`:47`，只参照写法，不导入）。**不放进** FA-14 的 `web/src/lease/` 或 FA-38 的 `web/src/lessor-lease/`，以保持专属冲突域。
- **结果区标题**用 `slb.results`“计算结果” / “Results”，`id="slb-results"`。D1313 ②：`slb` 是单个词、不含连字符，`packages/web/test/results-heading.test.ts:29` 的 `/^[a-z]+$/` 过滤后，守护测试才会检查其键与文字；写法照 `EquityMethodTransition.tsx:102`–`:104`。
- **结果区内容**：
  1. 按分支显示表：“属于销售”三张（租回付款额现值、使用权资产与利得、会计分录）；“不属于销售”两张（继续确认、会计分录），上方一行说明。
     - 表名与行标签**逐字**照“样例 FA-43”一节的中英文。扣除行带“减：”/“Less:”，加项带“加：”/“Add:”，组成行带“其中：”/“Of which:”（S81 回顾：结果表行名须与样例表逐字一致）。
     - 组件测试逐行断言中英行标签，包括“减：额外融资”与“加：预付租金”只在对应定价下出现、“长期应付款（额外融资）”只在高于公允价值时出现。
  2. 表下依次是 `pricing` 与 `gainShare` 两句论断，再是固定说明（口径 6 条）。
  3. 违反整组规则时，结果区只显示规则文案。
- **✦ 入口**：一个 `InterpretButton`，在结果区标题旁。
  - `aria-label` 为“解读售后租回” / “Interpret the sale and leaseback”；`key = 公司`；`month: thisMonth()`（导入自 `packages/web/src/ui/this-month.ts:8`）。
  - 只用 D1106 `onPanel` 与 D1115 `onToggle`。面板初值用 `closedPanel`（导入自 `packages/web/src/ai-interpret/closed-panel.ts:7`）。
  - 阻断用共享 `blocked=` 传原因，**不手写 `disabled`**。原因顺序（照 `EquityMethodTransition.tsx:64`–`:73`）：

  ```text
  slb.pending（解读中） → 有结果则无原因 → 整组规则违反则 slb.outOfScope → firstFieldReason(state, t, "slb")（slb.fixField / slb.missingField）
  ```

  - `slb.pending`、`slb.outOfScope`、`slb.fixField`、`slb.missingField`、`slb.stale`、`slb.issue.*` 的中英文逐字照 FA-42 的 `emt.*` 同名键（`packages/web/src/equity-method-transition/equity-method-transition-labels.ts:37`–`:41`、`-labels-en.ts:32`–`:36`）；`slb.results` 照 `emt.results`（同两文件 `:50`、`:46`）。
  - 页面标题 `slb.title`：“售后租回（卖方承租人）” / “Sale and leaseback (seller-lessee)”。
- **换公司重置**：共享 `useResetOnCompanyChange`（FA-42 用法 `EquityMethodTransition.tsx:10`、`:94`）；自有延迟加载往返用例 `packages/web/test/sale-leaseback-loading.test.tsx`（照 `equity-method-transition-loading.test.tsx`）。
- **让回答过时的入口**：
  - 单选值变化；
  - 6 个数字字段中任一值的规范值或有效性变化；
  - 切换公司；
  - 载入样例或 `?sample=FA-43`；
  - 切换语言或教学开关，按 S59 共用表。
  - 除此之外不得有别的入口。
- **异步事件表**：S59 共用表 a–i 逐行验收。业务键 = 公司 + 单选值 + 6 个字段的有效性 + 有效字段的规范值（D1280 ③）。
  - **a′ 行**：
    - P 由 `5400000` 改为 `5400000.001` → 过时（`invalid`）；改为 `5400000.0` 或 `05400000` → 不过时；
    - n 由 `10` 改为 `010` → 不过时（规范值相同）。
  - **合法修改**：
    - P 改为 4,600,000（c）→ 第一张表的“减：额外融资”换成“加：预付租金”，分录表少了“长期应付款（额外融资）”行，`pricing` 换成 `belowFair` 的本语言句子；
    - 再把 R 改为 200,000（d）→ `gainShare` 换成 `mostRecognized`；
    - 单选改为“不属于销售”（i）→ 表换成“继续确认”与两行分录，两句论断换成 `notSale` 的句子。
  - **整组规则**：载入样例后 R 改为 750,000（r3）→ 结果区只显示 `leaseback_whole_asset` 文案，✦ `blocked`，原因 `slb.outOfScope`；再把单选改为“不属于销售”（r3s）→ 恢复计算。面板打开时发生，则面板随即关闭（D1273 ②），焦点回 ✦。
  - **第 i 行**：有回答且面板打开时清空 R：✦ 仍可关闭（点击与 Esc 各一个测试），关闭后焦点回 ✦，且为 `blocked`，原因点名“年租金（每年年末支付）”。
- **Tab 顺序**：单选组（Tab 只停一次，停在选中项；方向键切换）、CA、FV、P、R、n、r、“载入教学样例 FA-43”、✦，由组件测试断言。
- **输入方式**：CA、FV、P、R、r 为 `inputMode="decimal"`，n 为 `inputMode="numeric"`，由组件测试逐字段断言。
- **规则 28 布局**：照 FA-42；值列按 16 字符验证。
- **红绿主题**：本页金额都非负；借方与贷方、确认与保留不靠颜色区分，只用列头、行标签与论断句文字；颜色只取主题变量。
- **菜单搜索别名**：不加；nav-search ±0。
- **导航**：放在“财务会计专题”组的“负债与权益”子组（`heading` 在 `packages/web/src/app/navigation.ts:104`），位置在 `{ to: "/lease-liability" }`（`:106`）之后、`{ to: "/provisions" }`（`:107`）之前。
  - 理由：本页的会计主体是**卖方兼承租人**，结果是租赁负债与金融负债，与 FA-14 承租人页同属负债。紧挨 FA-14 便于对照：FA-14 讲租赁负债的后续摊销，本页讲售后租回的初始确认。
  - FA-38 出租人页在“资产”子组（`navigation.ts:84`），讲的是出租人，不放在它旁边。
  - 侧栏名 `shell.saleLeaseback`：“售后租回” / “Sale and leaseback”。加在 `labels.ts` 中文 `shell.leaseLiability`（`packages/web/src/ui/labels.ts:80`）、英文（`:246`）之后。
- **菜单图标**：按 D1292 ③，`packages/web/src/app/icons.tsx` 在 `"/lease-liability"`（`:97`–`:98`，钥匙）之后、`"/provisions"`（`:99`）之前加 `"/sale-leaseback"`。
  - 路径（“房屋与回转箭头”：左侧一座房屋，右侧一条从房屋出发、绕回房屋的箭头，表示卖出后租回）：

  ```text
  M3 11L8 7L13 11V20H3ZM13 9h4a3.5 3.5 0 0 1 0 7h-4M15 14l-2 2l2 2
  ```

  - 共 64 字符（≤ 90）。`git grep -n -F -e "a3.5 3.5 0 0 1 0 7h-4" f5aafcd8 -- packages/web/src/app/icons.tsx design/tasks/UI-23-evidence/nav-icons.json` 为 0 行，未与已有图标重复（复算脚本同样检查）。
  - `design/tasks/UI-23-evidence/nav-icons.json` 在 `"/lease-liability"`（`:224`–`:227`）之后同步加该键（`meaning`：“房屋与回转箭头 = 卖出资产后再租回使用”），否则 UI-23 的 t1 失败。
  - [UI-23](UI-23-site-and-nav-icons.md) 映射表末行（`:168`）之后追加第 120 行，并注明“FAMA-88 追加”。计数行（`:170`）同步改写：菜单项 102 → 103、共 119 → 120，括号内追加“第 120 行为 FAMA-88 追加”（与 ② 都追加时，后合并者 rebase 为 104 / 121）。
  - 若实现者或 QA 认为它与 FA-14 的钥匙、FA-38 的“钥匙加向外箭头”不易区分，停下报 PO 换图，不自行改。

### D1253 自查（两项都适用）

- **往返**：照 FAMA-86“D1253 自查”的冷路径与已加载路径；清空的字段改为 R。另加一次单选往返：改为“不属于销售”再改回，结果与样例逐值相同。
- **窄屏**：390 px，中、英各一次，用 w 与 n6（P = `5,400,000`）。量测项照 FAMA-86：
  - 两列表的项目列每格 ≥ 8rem；分录表科目列 ≥ 8rem，两列金额各按 16 字符验证；
  - 英文每个单词恰 1 个矩形（最长行标签 “Right-of-use asset (carrying amount × leaseback value ÷ fair value)”，最长字段标签 “Annual rent (paid at each year-end)”）；
  - 最宽值单元格（16 字符）1 个矩形，且 `scrollWidth ≤ clientWidth`；
  - `document.documentElement.scrollWidth ≤ 390`；
  - n6 的阻断原因“先修正“转让价格”。”在 ✦ `title` 与页面说明中一致；
  - 单选组两个选项在 390 px 下各占 1 行，不被截断。
  - PR 附量测值。

### 端到端场景

- **教学样例 E2E**（验收 #9）：新慢测 `packages/infra/test/http/textbook-sample-fa43-gui.slow.test.ts`（照 `textbook-sample-fa42-gui.slow.test.ts`），中文 / 红与英文 / 绿各一个用例：
  1. 生成教学公司后进公司页，在样例目录 FA 节“租赁”组的 FA-43 行（在 FA-38 行之后）点“打开”。落在 `#/sale-leaseback`，单选为“属于销售”，6 个字段已填好，地址里已没有 `sample`（断言写法以 ④ 合并后的为准）。
  2. 三张表与样例逐值相符：租赁付款额现值 3,706,432.77、按市场条款计算的租回付款额现值 3,306,432.77、使用权资产 1,983,859.66、确认的资产处置损益 677,426.89、分录合计 7,383,859.66 = 7,383,859.66；两句论断为 `aboveFair`、`mostDeferred` 的本语言句子。
  3. ✦ 可见、可聚焦、`aria-disabled` 不为 `true`；Enter 打开面板。回答以本语言引用 **7.7217、3,706,432.77、1,983,859.66、3,306,432.77、677,426.89、400,000.00、2,000,000.00、1,322,573.11**，含两句 Claim 原文；Esc 关闭，焦点回 ✦。
  4. **改变论断**：
     - P 改为 4,600,000（c）：第一张表出现“加：预付租金”400,000.00，使用权资产 2,463,859.66，论断句换成 `belowFair`。再开 ✦，回答引用 **4,106,432.77、2,463,859.66、357,426.89、1,642,573.11** 与“作为预付租金”/“prepaid rent”。
     - P 改回 5,400,000，单选改为“不属于销售”（i）：表换成“继续确认”，金融负债 5,400,000.00，论断句换成 `notSale`；再开 ✦，回答含“不属于销售”/“not a sale”，且不含“使用权资产 1,”/“right-of-use asset 1,”。
  5. **可见的阻断**：
     - 单选改回“属于销售”，R 改为 750,000（r3）：结果区只显示 `leaseback_whole_asset` 文案，✦ `aria-disabled="true"`，`title` 为本语言的“不在本页范围，先修改输入”；点击与 Enter 都不发 `/ai/interpret` 请求。
     - 再清空 R：原因变为“还缺“年租金（每年年末支付）”……”。
  6. 每步 `expectInView`（`packages/infra/test/support/ai-interpret-layout.ts:58`）与 `expectNoOverflow`（`:77`）。
- **GUI 走查慢测**（`packages/infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts`）：
  - 新增 `infra/test/support/textbook-walkthrough-fa43.ts`（照 `textbook-walkthrough-fa42.ts`），在 `textbook-walkthrough-samples.ts` 的 `walkFa42` 导出（`:52`）之后导出 `walkFa43`。
  - 按 D1134 **新开第八个用例** `walkthrough-fa-8`（下一个空闲编号；现有 `walkthrough-fa-7` 在 `:157`–`:171`，标题 `:159` 为 “FA-38, FA-39, FA-40, FA-41, FA-42, FA-2”）。做法：
    - 把 `fillFa2`（`:169`）移入新用例，新用例标题 “FA-43, FA-2”，先 `walkFa43` 再 `fillFa2`；
    - `walkthrough-fa-7` 标题改为 “FA-38, FA-39, FA-40, FA-41, FA-42”；
    - 这样仍满足文件头规则（`:5`–`:6`）：FA-2 留在最后一个用例的末尾。
    - 文件头 FAMA-86 说明（`:29`）之后加一行 `// FAMA-88 (D1336): FA-43 opens an eighth case before FA-2 (D1134), keeping the seventh well inside 60 s.`。
  - 步骤（只用键盘）：打开 FA-43 → 核对三张表 → ✦ 回答 → P 改为 4,600,000（c）→ P 改为 5,000,000（f）→ 方向键把单选改为“不属于销售”（i）→ 改回“属于销售”，R 改为 750,000（r3，整组规则）→ 清空 R。
  - 390 px 矩阵：w 中文 / 绿、w 英文 / 红、n6 中英各一次。金额比较按 D1228 调用 `money()`。
- **HTTP 端到端**（`infra/test/http/ai-interpret-fa-s83-sale-leaseback.test.ts`，照 `ai-interpret-fa-s82-equity-method-transition.test.ts`）：
  - 样例、a–k、r1′、r2′、r3″、r3s、w 得到完整回答，且只含对应组合的说法；
  - r1、r1s、r2、r3、r3′、r13 → 200 与 `invalid`，模型调用 0 次；
  - n1–n8 → 400，模型调用均 0 次；n9 正常回答；`transfer` 取 `"sale"`、`"notSale"` 以外的值 → 400；
  - 范围计数断言写合并时的实际值（本项单独合并 107，①② 都合并 108），并断言 `saleLeaseback` 紧跟 `projectSensitivity`；
  - 隐私断言同文件。
- **场景测试**：`infra/test/scenarios/textbook/fa43-sale-leaseback.test.ts`，照 `fa42-equity-method-transition.test.ts`：样例、c、i 的完整计算与论断。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `f5aafcd8` 计数 |
| --- | --- | --- | --- |
| P1 | 见“现状缺口”P1 的两条命令 | 没有已有实现 | 0 / 0 |
| P1′ | 见“现状缺口”P1′ | 同一主题（售后租回） | 5（都是 FA-38 “不说”；PR 在 head 上重跑，新增行逐条分类） |
| P1″ | 见“现状缺口”P1″ | 相近说法（额外融资、预付租金、资产处置损益） | 20（PR 在 head 上重跑，新增行逐条分类） |
| P3 | `git grep -n -I -e "toHaveLength(82)" -e "样例共 82" -e "82 行" -e "目录 82" <rev> -- packages docs/user scripts`（以实际 base 的样例数为准） | 样例数 +1，逐条分类 | PR 在实际 base 上重跑，逐条回应（历史行不改，另加本项新行） |
| P4 | `git grep -n -I -e "lease-liability" -e "lessor-lease" -e "/provisions" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录位置、导航位置与图标 | PR 逐文件回应 |
| P5 | `git grep -n -I -w -e "FA-14" -e "FA-38" -e "FA-42" -e "MA-40" -e "FA-37" <rev> -- packages/infra/test` | 教材契约顺序串、路由表、分组表、来源表与 FA 走查 | PR 逐文件回应 |
| P6 | `git grep -n -I -e "toHaveLength(106)" <rev> -- packages/infra/test/http` | ✦ 范围数断言 | 12 行（见“冲突域”） |

- **计数**（在实际 base 上重跑）：

  | 计数 | `f5aafcd8` | 本项单独合并后 | ①② 都合并后 | 位置 / 命令 |
  | --- | --- | --- | --- | --- |
  | 样例 | 82（FA 42） | 83（FA 43） | **84** | `demo-textbook.test.ts:199`；契约上限 `.max(100)`（`packages/core/src/contracts/demo-textbook.ts:180`）不触及 |
  | FA 分组数 | 29 | **29** | 29 | `demo-textbook.test.ts:278` `["FA", 42, 29]` → `["FA", 43, 29]`（MA 行由 ② 改） |
  | ✦ 范围 | 106 | 107 | **108** | 见 P2 命令 |
  | 导航 | 102 | 103 | **104** | 见 P2 命令 |
  | 迁移 | 039 | 039 | 039 | — |

- **目录位置与分组**：
  - **ID 顺序表** `packages/core/src/textbook/catalogue.ts`：`"FA-43"` 加在 `"MA-40"`（`:259`）之后、`"FA-37"`（`:260`）之前；② 的 `"MA-41"` 在 `"FA-43"` 之后。这照 FAMA-86/87 的做法：新页面样例按合并批次追加在 FA-37 账簿样例之前。
    - 契约顺序串（`demo-textbook.test.ts:75`）末尾因此为 “… MA-40 FA-43 MA-41 FA-37”（② 未合并时为 “… MA-40 FA-43 FA-37”）。
    - 路由联合在 `| "/equity-method-transition";`（`:154`）之后追加（`;` 移到新行），注释 `// FAMA-88 (D1336): FA-43 joins the lease group with FA-14 and FA-38.`。
  - **`catalogue-fa.ts`**（本项是 S83 唯一改它的项）：
    - 导入在 FA-42 导入（`:45`）之后、FA-37 导入（`:46`）之前；
    - figures 导入在 `fa42`（`:79`）之后；
    - 条目在 FA-42 条目（`:290`–`:295`）之后、FA-37 条目（`:296`–`:304`）之前。
  - **`references`**：写 `{ book: "cpa-kuaiji", chapters: ["租赁"] }`（与 FA-14、FA-38 相同：`packages/core/src/textbook/fa14-lease-liability.ts:58`、`fa38-lessor-lease.ts:99`）。FA-14、FA-38 另有 OpenStax “Long-term liabilities”（`:57`、`:98`）；OpenStax 没有售后租回，本项不写。
    - FA 节分组取 CPA《会计》章名，故 FA-43 **加入已有组“租赁”**，不开新组。组按目录中首次出现排序，位置不变；分组表 `demo-textbook.test.ts:227` 改为 `["FA", "租赁", ["FA-14", "FA-38", "FA-43"]]`（组内按目录顺序）。
    - 组名与组内顺序以 `textbookSampleGroups` 实际输出为准；不符时停下报 PO。
  - **`contracts/demo-textbook.ts`**：路由表在 `"/lessor-lease"`（`:155`，注释 `:154`）之后，注释 `// FAMA-88 (D1336): FA-43's page, in the lease group with FA-14 and FA-38.`。
  - **`textbook/index.ts`**：FA-42 块（`:753`–`:770`）之后、fa37 导出（`:771`）之前。
  - **路由表与来源表**：
    - 路由表在 MA-40 行（`demo-textbook.test.ts:183`）之后、`];`（`:184`）之前加 `["FA-43", "/sale-leaseback"]`；
    - 来源表在 MA-40 行（`:509`）之后加 `["FA-43", "/sale-leaseback", "/sale", "FAMA-88"]`。第三列照相邻行的前缀写法（如 FA-14 `:457` 的 `"/lease"`、FA-38 `:498` 的 `"/lessor"`），以实际 base 为准。

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateSaleLeaseback(" -e "saleLeasebackClaims(" <head> -- packages/web/src` 及输出。预期：页面的结果所有者只调用一次计算函数；`saleLeasebackClaims(` 为 0 处。

## AI 能力在界面上的体现

1. **在哪里、什么状态下看到 ✦，按下后看到什么**：
   - 位置：侧栏“财务会计专题” → “负债与权益”子组 → “售后租回”页（在租赁负债（承租人）之后、预计负债之前），结果区标题“计算结果”旁一个 ✦“解读售后租回”。
   - 7 个字段都有效且不违反整组规则时可按。
   - 按下后，面板先念页面上实际填的 7 个输入，再说租赁付款额现值、使用权资产、租赁负债与确认的利得，最后给两个论断。样例为：“转让价格 5,400,000.00 高于资产公允价值，高出的 400,000.00 作为出租人提供的额外融资，确认为金融负债……租回部分 3,306,432.77 高于公允价值的一半，保留的权利占多数：处置利得总额 2,000,000.00 中只确认 677,426.89，其余 1,322,573.11 属于保留部分，不确认。”
   - “不属于销售”时，回答说明继续确认资产、收到的款项为金融负债，不念现值与使用权资产。
   - 教学开关开时追加 3 句原理。
   - 公司页样例目录的 FA-43 行可直达本页（`?sample=FA-43`）。
2. **阻断时可聚焦、可读原因**：
   - 字段为空或有误时，点名**第一个出问题的字段**（D1280 ②）；违反整组规则时，说明“不在本页范围，先修改输入”。
   - 按钮仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于页面上的说明。
   - 由教学样例 E2E 步骤 5 与验收 #7 断言。
3. **同一组 claim 文字**：页面论断句、演示回答、AI 指令都取 `sale-leaseback-claim-text.ts` 的同一组句子（规则 31），判定只在 `sale-leaseback-claims.ts`。
4. **非 ✦ 情形**：本项新增 ✦；阻断来自字段与三条整组规则。

## 可读性

### 界面可读性（进入验收 #16）

1. **不截断**：以下文字都满足 `scrollWidth ≤ clientWidth + 1`：
   - 页面标题、两个字段组标题、单选组标题与两个选项、6 个字段标签；
   - 各结果表的列头与行标签、两句论断、规则文案、阻断说明；
   - 样例按钮、✦ 按钮文字。
   - 390 px 下页面与 `main` 不横向溢出（`expectNoOverflow`），在 w 的中英文（16 字符）上断言。
2. **在视口内**：1440 × 900 下，面板标题、✦ 与“租回付款额现值”表首行用 `expectInView` 断言；样例与 i 各一次。
3. **中英、红绿**：四种组合各一张自查截图（样例，面板打开），另附 i（不属于销售）与 r3（整组规则）各一张。CSS 中不出现字面色值（PR 附 `git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" <head> -- packages/web/src/sale-leaseback`，为 0 行）。
4. **答案长度**：结构上界英文 + 原理 1,150 ≤ 1200（余量 50）；合法实测最大值在 PR 中分列。
5. **键盘**：Tab 依次到达单选组、6 个字段、样例按钮、✦；单选组内方向键切换；Esc 收起后焦点回到 ✦。
6. **标签出处**：
   - PR 列出本页每个中英标签在 `-labels.ts` / `-labels-en.ts` 中的 `path:line`，与上文“输入”“样例 FA-43”“入口”三节逐字核对（S79 回顾行动项）。
   - **结果表行名与样例表逐字一致**，扣除行带“减：”/“Less:”、加项带“加：”/“Add:”（S81 回顾行动项 1）。

### 代码可读性（进入验收 #17）

照 FAMA-71“代码可读性”表，数值不变：
- 每个新增或改动的函数 ≤ 80 行、嵌套 ≤ 3 层；
- 每个新文件 ≤ 250 行（figures 另立 `figures-fa43.ts`）；
- 计算、论断、句子、字段、schema 分文件。

**测试文件 ≤ 250 行**（S82 回顾）。按 FA-42 的同类文件实测，以下文件预计超过 200 行，开工即按主题拆分，不要等到超限：

| 预计文件 | FA-42 对应文件行数（`f5aafcd8`） | 建议 |
| --- | --- | --- |
| `core/src/textbook/fa43-sale-leaseback-contrasts.ts` | 234（`fa42-equity-method-transition-contrasts.ts`） | 本项对照用例 23 个，多于 FA-42；超 250 行则把规则用例（r1–r13）另立 `fa43-sale-leaseback-rule-contrasts.ts` |
| `core/test/application/sale-leaseback-fields.test.ts` | 226 | n1–n9 与单选值各一组 |
| `core/test/application/sale-leaseback-interpret.test.ts` | 226 | 两个分支的白名单分开写 |
| `core/test/application/sale-leaseback-properties.test.ts` | 210 | — |
| `infra/test/demo-ai-sale-leaseback.test.ts` | 232 | 10 个组合；“不属于销售”另立文件 |
| `infra/test/http/ai-interpret-fa-s83-sale-leaseback.test.ts` | 222 | 规则用例与字段用例分开 |
| `web/test/sale-leaseback-claims.test.tsx` | 230 | — |
| `web/test/sale-leaseback-fields.test.tsx` | 228 | 单选的键盘用例另立 `sale-leaseback-transfer.test.tsx` |
| `web/test/sale-leaseback-support.tsx` | 233 | — |
| `web/test/sale-leaseback.test.tsx` | 226 | 两个分支的表格行标签分开写 |
| `web/test/sale-leaseback-state-paths.test.tsx` | （FA-42 同名文件） | 两个分支使路径加倍，预计超过 200 行 |

PR 正文列出所有超过 200 行的新文件及行数。

另加：

| 要求 | 规则 | 验收方式 |
| --- | --- | --- |
| 重复 | 格式化用 `fixed`；✦ 原因与深链只用 `management/calculator-page.ts`；`thisMonth` 与 `closedPanel` 只从共享模块导入；三张金额表共用一个“项目 / 金额”行渲染函数，分录表一个“科目 / 借方 / 贷方”行渲染函数；金额上限、折现率上限、租回期上限只定义一次 | PR 附 `git grep -c -e "export function firstFieldReason(" -e "export const closedPanel" -e "export function thisMonth" <head> -- packages` 前后对比（不增加）；`git grep -n -e "useSearchParams" -e "function firstFieldReason" -e "function thisMonth" -e "closedPanel: PanelState" <head> -- packages/web/src/sale-leaseback` 为 0 行 |
| 不导入他页计算 | 年金现值系数在本页 calc 文件中按闭式公式精确计算，不导入 MA-6 的 `capital-budgeting-exact.ts`、`capital-budgeting-irr.ts`（共享 chunk，D1328），也不导入 FA-14 的 `lease-liability-calc.ts` | PR 附 `git grep -n -e "capital-budgeting" -e "lease-liability-calc" <head> -- packages/core/src/contracts/sale-leaseback* packages/web/src/sale-leaseback`，为 0 行 |
| 共享常量 | 新增任何被两个以上路由导入的共享常量或模块，须先看 bundle 是否把它拆成新 chunk；若会拆，按 CHUNK-01（D974）加进 `packages/web/vite.config.ts` 的 `copyPerImporter` | PR 附读键 run 的 chunk 列表；无新共享 chunk |
| 命名 | 标识符前缀 `saleLeaseback`（类型 `SaleLeaseback*`），文件与目录 `sale-leaseback*`；页面文案键前缀 `slb.`，导航键 `shell.saleLeaseback`；字段键用上表英文业务名，不用 `CA`、`FV` 等缩写 | 组件测试断言 `slb.*` 中英键集合相同 |
| 精确计算 | 计算只在 calc 文件一处；金额为分、折现率为万分之一的 bigint 运算；L 与 ROU 两处舍入共用一个“分数按分半分远离零”函数；G 取平衡数 | PR 附 `git grep -n -E "toFixed|parseFloat|Math\.(round|pow)|\*\*" <head> -- packages/core/src/contracts/sale-leaseback*`，为 0 行（bigint 幂用循环或 `**` 时须在 PR 中说明只作用于 bigint） |

热点文件只追加，并在 PR 中写明。

## 冲突域

- **专属文件**：
  - 页面 `web/src/sale-leaseback/`；
  - 契约 `core/src/contracts/sale-leaseback*.ts`（`sale-leaseback`、`-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；
  - 应用层 `core/src/application/sale-leaseback.ts` 与 `ai-interpret-scopes/sale-leaseback.ts`；
  - 演示 `infra/src/demo-ai-sale-leaseback.ts`；
  - 标签 `web/src/ai-interpret/interpret-labels-sale-leaseback.ts`；
  - 样例 `core/src/textbook/fa43-sale-leaseback.ts`、`fa43-sale-leaseback-contrasts.ts`、`sale-leaseback-types.ts`、`figures-fa43.ts`；
  - D990 用例文件、E2E、走查支持文件 `textbook-walkthrough-fa43.ts`、HTTP、场景与页面测试。
- **共享追加文件**（都只追加）：
  - **教材**：
    - `catalogue.ts`：路由联合 `:154` 之后，ID 顺序表 `:259` 之后；
    - `catalogue-fa.ts`：见“目录位置与分组”（S83 中只有本项改它；② 改 `catalogue-ma.ts`）；
    - `textbook/index.ts`：FA-42 块（`:753`–`:770`）之后、fa37 导出（`:771`）之前；
    - `contracts/demo-textbook.ts`：`"/lessor-lease"`（`:155`）之后。
  - **路由与页面登记**：
    - `packages/web/src/app/routes.ts`：`["/lease-liability", Page.LeaseLiability]`（`:55`）之后；
    - `packages/web/src/app/lazy-pages.ts`：`LeaseLiability`（`:120`）之后；
    - `packages/web/test/app-route-table-baseline.ts`：路由块在 lease-liability 块（`:146`–`:153`）之后、FAMA-33 注释（`:154`）之前，注释 `// FAMA-88 (D1336): appended after lease-liability.`；导航行在 lease-liability 行（`:794`）之后、provisions 行（`:795`）之前。
  - **导航、标签与图标**：
    - `navigation.ts`：`:106` 之后；
    - `packages/web/src/ui/labels.ts`：中文 `:80`、英文 `:246` 之后；
    - `packages/web/test/App.test.tsx`：“负债与权益”子组断言（`:502` 起）中，`shell.leaseLiability`（`:504`）之后、`shell.provisions`（`:505`）之前；
    - `icons.tsx`、`nav-icons.json`、UI-23 映射表与计数行。
  - **测试与登记表**：
    - `demo-textbook.test.ts`：顺序串 `:75`、路由表 `:183` 之后、样例数 `:199`、分组表 `:227`、分节计数 `:278`、来源表 `:509` 之后；
    - “登记”表中各文件；contracts 子路径三处；`demo-answer-*` 两个支持文件（`splitSearchScopes` 除外，见下）；
    - 走查支持文件 `textbook-walkthrough-samples.ts` 与 FA 走查慢测；
    - `scripts/test-shard-weights.json` 末尾（末项 `:1322`、`}` `:1323`；D821）。
  - **✦ 范围数断言**：`f5aafcd8` 上有 **12 个** HTTP 测试断言 `toHaveLength(106)`：

    | 文件（`packages/infra/test/http/ai-interpret-…`） | 行 |
    | --- | --- |
    | `fa-s77-lessor-lease` | `:114` |
    | `fa-s79-business-combination` | `:118` |
    | `fa-s80-fair-value-measurement` | `:123` |
    | `fa-s81-defined-benefit-plan` | `:128` |
    | `fa-s82-equity-method-transition` | `:115` |
    | `ma-s78-lease-or-buy` | `:106` |
    | `ma-s78-option-valuation` | `:116` |
    | `ma-s79-short-term-financing` | `:108` |
    | `ma-s79-sustainable-growth` | `:101` |
    | `ma-s80-portfolio-risk` | `:100` |
    | `ma-s81-convertible-bond` | `:112` |
    | `ma-s82-project-sensitivity` | `:128`（`kinds[105]` 在 `:129`） |

    - **TL 决定（N2）**：①② 负责在 rebase 时把这些计数同步为实际值（本项单独合并 107，①② 都合并 108）。
    - 其中 `ai-interpret-ma-s81-convertible-bond.test.ts:112` 与 S83 ⑤（Backlog 40）相邻：⑤ 要改 `:110` 的用例标题。⑤ 只核对标题与 `:114` 的 `kinds[101]` 断言，不改 `:112`；`:112` 的计数由 ①② 改。同一文件冲突时，后合并者 rebase，保留双方改动。
    - `ma-s82-project-sensitivity.test.ts:129` 的 `kinds[105]`（`projectSensitivity`）不受本项影响，本项追加在其后。
  - **用户文档**：
    - `docs/user/teaching-samples.md`：
      - 在 FAMA-86 样例数行（`:110`）之后加“FAMA-88 / FA-43 起样例共 N 个”；
      - 在 FA-42 目录行（`:129`）之后加“FA-43 起公司页有 N 行样例目录”；
      - 表格在 FA-42 行（`:217`）之后、FA-37 行（`:218`）之前加 FA-43 行（N 为合并时实际值）。
    - `docs/user/ui-guide.md`：在 FAMA-86 行（`:243`）之后加一行。
    - `docs/user/ledger.md`：
      - 在成本法转为权益法节（`:387`–`:396`）之后、`## 成本结转过账`（`:398`）之前，加 `## 售后租回（FA-43，S83）`；
      - 写入口、输入、两个分支、三条整组规则、教学样例与对照（c、i、r3），并写一句与 FA-14 的区别（本页只算初始确认，后续摊销见 FA-14）；
      - FA-14 节（`:116`–`:120`）、FA-38 节（`:344` 起）不改。
    - `docs/user/ai.md`：见“登记”表。
    - **逐行检查句末不被截断**（S76/S77 MA-33 文档截断的教训）。
- **与位 A ③（Backlog 39，#1214 已合并）**：
  - ③ 把原 `slow` 清单拆成 `slow1`…`slow4`（`packages/infra/test/support/demo-answer-search-scopes.ts:743`–`:788`，对应 `demo-ai-answer-search-slow-1.test.ts` … `-slow-4.test.ts`），并在 `:743`–`:745` 写明：新范围加入耗时最少的文件；文件超过 12 s 时，先报告再加入。
  - PO/TL 已定：本项把 `"saleLeaseback"` 追加到 `slow1`（`:747`–`:755`，末项 `"projectSensitivity"` 在 `:754`），即 `demo-ai-answer-search-slow-1.test.ts`；② 追加到 `slow2`。
  - **12 s 判断只用 D1179 口径的有效 CI 耗时**，不用本地耗时。#1214 首次 CI 51355003486（有效样本）中 `slow-1` 为 6.6 s（同 PR 的 Full 为 14.9 s，仅供参考）。加入前以当时最新的有效 CI 耗时为准；若 `slow-1` 已超过 12 s，**停下报 PO/TL**，不加入。
  - PR 写出 `slow-1` 加入前后的耗时（S82 行动项 4）；若 CI 实测超过 15 s 预算，按规则 37 处理。
  - **不放进 `slower` 或 `slowest`**：`slower`（`:730`–`:742`）在 #1214 首次 CI 上为 18.3 s、Full 上为 20.6 s（与负载有关，Backlog 32 跟踪）。
- **与位 A ④（Backlog 42，`?sample=` 深链接偶发失败）**：
  - ④ 可能改 `useSampleDeepLink`（`packages/web/src/management/calculator-page.ts:35`–`:48`）或同模式的测试断言（约 20 个文件）。
  - 本页只**导入** `useSampleDeepLink`，不复制、不改。④ 合并后 rebase，本项的深链断言（E2E 步骤 1、组件测试）照 ④ 的写法。
- **与位 A ⑤（Backlog 40，评审 nit 清扫）**：只在 `ai-interpret-ma-s81-convertible-bond.test.ts` 相交，见上文“✦ 范围数断言”。
- **与 ②（FAMA-89，MA-41）**：
  - 两项**并行**，同一批共享文件都是**追加**。
  - 登记处顺序固定为 `projectSensitivity`、`saleLeaseback`、② 的范围；目录顺序 FA-43 在 MA-41 之前（都在 FA-37 之前）。
  - 导航（本项在“负债与权益”，② 在管理会计组）、图标位置与走查文件（本项 FA 走查，② MA 走查）预计不相邻（以 FAMA-89 为准）。
  - 后合并者 rebase，把以下计数改为实际值：样例、✦ 范围（含上表 12 个文件）、导航、UI-23 计数行、用户文档 N、权重末尾。两项都不加迁移，迁移号无冲突。
- **权重**：本项新键按 D821 追加在 `scripts/test-shard-weights.json` 末尾；与 ② 同时追加时，后合并者 rebase（③ 已合并，`slow-1`…`-4` 的键已在 `f5aafcd8` 上）。
- **不改**：
  - FA-14 页面与契约（`web/src/lease/`、`core/src/contracts/lease-liability*`）及其用户文档节；FA-38（`web/src/lessor-lease/`、`core/src/contracts/lessor-lease*`）；FA-31；
  - FA-38 的 `NEVER` 清单与 AI 指令中“售后租回”的条目（它们约束的是 `lessorLease` 的回答，仍然正确）；
  - `web/src/ai-interpret/` 共用代码（除追加本页登记）、`interpret-button.tsx`、`closed-panel.ts`；
  - `packages/web/src/ui/this-month.ts`（只导入 `thisMonth`）；
  - `management/calculator-page.ts`（接口不够用时停下报 PO，不改签名；④ 可能改它）；
  - `splitSearchScopes` 的其他清单与 `demo-ai-answer-search*.test.ts`（只往 `slow1` 追加本项一个范围）；
  - 已有页面；`docs/demo/**`。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例与 a–k、r1′、r2′、r3″、r3s、w 的结果与论断逐值相符。性质测试（固定种子）断言 Dr = Cr、K = G + RT、G ≥ 0、RT ≥ 0、0 ≤ ROU ≤ CA、0 < M < FV、L < P，高于公允价值时 LL + LP = L、其余 LL = L。舍入只有 L、ROU 两处，都为半分远离零（k 断言 ROU 0.005 → 0.01）；G 为平衡数，且等于直接按比例舍入的结果 | 契约单测 |
| 2 | **字段**：n1–n9 照上表；先 trim 再查长度（20 字符接受、21 字符 `invalid`）；6 个数字字段 `-0` 都为 `invalid`；CA 0–999,999,999.99，FV、P、R 0.01 起，n 整数 1–30，r 0.01–99.99；单选只接受 `sale` / `notSale`，默认 `sale`；页面与 schema 互相接受 | 契约单测、组件测试 |
| 3 | **整组规则与论断**：唯一判定在 `sale-leaseback-claims.ts`；10 个可达组合各有固定见证，其余组合不可达；r1 / r1′ / r1s、r2 / r2′、r3 / r3′ / r3″ / r3s、r13 各有用例；整组规则只在字段都有效时判定，按 `fair_value_below_carrying`、`leaseback_not_positive`、`leaseback_whole_asset` 顺序，后两条只在“属于销售”时判定 | 契约单测 |
| 4 | **三端措辞**：只含“说”的内容，不含“不说”清单与 `NEVER` 词表任一项；Claim 渲染清单中英逐行对应，与复算脚本逐字一致 | 组件测试、演示测试 |
| 5 | **✦ 与 HTTP**：新范围后共 107 项（② 先合并则 108），上表 12 个范围数断言同步为实际值；`input` 严格 7 键；字段错误 → 400，整组规则 → 200 与 `invalid`，模型调用都 0 次；`result` 白名单按分支 12 键 / 3 键；隐私断言 | HTTP 测试 |
| 6 | **D990**：搜索覆盖 10 个组合；结构上界精确断言（中 462 / 中 + 原理 644 / 英 721 / 英 + 原理 1,150）；合法实测最大长度在 PR 中分列；`"saleLeaseback"` 在 `slow1`；`slow-1` 加入前后的 CI 耗时写在 PR 中（加入前已超过 12 s 则先报 PO/TL） | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改（c、d、i）、整组规则（r3 → r3s）、第 i 行；Tab 顺序；单选组 Tab 停一次、方向键切换；5 个字段 `decimal`、n 为 `numeric`；Esc 回焦点；✦ 阻断用共享 `blocked=`，顺序 pending → 结果 → outOfScope → 点名第一个字段（D1280 ②），无手写 `disabled` | 组件测试 |
| 8 | **换公司重置**：共享 hook；自有延迟加载往返用例 | 组件测试 |
| 9 | **✦ AI 入口与 AI 解读**：页面结果区有可见的 ✦ 入口（Tab 可达、Enter 打开）。样例计算后打开面板得到 AI 解读，回答以本语言引用 7.7217、3,706,432.77、1,983,859.66、3,306,432.77、677,426.89、400,000.00、2,000,000.00、1,322,573.11，含两句 Claim 原文。步骤 4 改 P 后回答引用 4,106,432.77、2,463,859.66、357,426.89、1,642,573.11，`pricing` 由 `aboveFair` 变 `belowFair`；改为“不属于销售”后两论断都为 `notSale`。步骤 5 整组规则与点名字段的阻断可见。中文 / 红、英文 / 绿两个 E2E 用例全部步骤通过 | CI 链接 |
| 10 | **教材共享面**：以下各项按合并时实际值同步：目录条数、FA-43 位于“租赁”组 FA-38 之后、FA 组数仍 29、分节计数、顺序串、来源表、路由表、导航数与用户文档。P1′、P1″、P3–P6 逐条回应 | 契约测试、PR 正文 |
| 11 | **导航、图标与搜索**：“负债与权益”子组在租赁负债（承租人）之后新增一项；新图标在 `icons.tsx` 与 `nav-icons.json` 中一致（UI-23 t1 通过）；nav-search ±0 | App 测试、UI-23 测试、bundle 报告 |
| 12 | **走查慢测**：新用例 `walkthrough-fa-8`（FA-43、FA-2）与 `walkthrough-fa-7`（FA-38 至 FA-42）步骤与 390 px 矩阵在 CI 通过；单个用例不超过 60 s | CI 链接 |
| 13 | **D1253 自查**：往返（含单选往返）与窄屏量测结果附在 PR 正文 | PR 正文 |
| 14 | **预算**：预算串（含 `--first-screen-raw +600`）通过；附两次 run 链接（读键、带预算） | bundle 报告、PR 正文 |
| 15 | **独立 QA**：走查样例与 a–k、r1–r13、r1′、r2′、r3′、r3″、r1s、r3s、w、n6。确认以下说法正确：“额外融资”“预付租金”“按市场条款计算的租回付款额现值”“使用权资产”“处置利得总额”“确认的资产处置损益”“保留部分”“金融负债”。确认读者能看懂“利得只确认转让给出租人的权利部分”，以及“不属于销售时继续确认资产、不确认利得”；口径第 3、4 条（精确系数与查表系数的差、平衡数）读者能理解；侧栏新图标在浅色与深色下可辨，且能与 FA-14、FA-38 图标区分 | QA 回执 |
| 16 | **界面可读性 6 条** | 慢测、组件测试、PR 截图 |
| 17 | **代码可读性**：FAMA-71 表 + 本书补充（含测试文件 ≤ 250 行、超 200 行列出） | PR 正文、评审 |
| 18 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②）；PR 正文首次推送即有“## AC / DoD”一节 | PR 正文 |

## 性能·预算

- **性能**：纯计算；常数次 bigint 运算（n ≤ 30 次乘法求幂、两处分数舍入）；解读请求服务端 < 50 ms（不含 AI）。
- **预算**（D1324，每个页面项首屏 gzip Δ ≤ +200 B **且**原始 Δ ≤ +600 B；154,700 B 硬上限与 D1076 ④ 不变）。其余各项以 FA-42 实测为基础，约 ×1.05 向上取整。FA-42 实测（#1208，run [51278485657](https://github.com/lingshf/ai-native-erp/actions/runs/51278485657)）：
  - 首屏 gzip +77、原始 +415；
  - route `src/equity-method-transition/EquityMethodTransition.tsx` +46,781、chunk +8,519、CSS +488；
  - Companies +6；interpret-panel +343。

  | 项 | 预算 | 说明 |
  | --- | --- | --- |
  | 首屏 gzip | ≤ +200 B | D1324。导航一项 + 路由登记 + 标签键 + 图标路径（64 字符；FA-42 为 66 字符） |
  | 首屏原始 | ≤ +600 B | D1324。由 `--first-screen-raw +600` 判定（`scripts/measure/README.md:81`，判定规则 `:87`–`:88`） |
  | 新路由 `SaleLeaseback.tsx`（route） | ≤ +49,152 B | FA-42 +46,781 × 1.05 ≈ 49,120，向上取到 1 KiB 的整数倍 = 49,152（48 KiB）。本页 7 个字段（含单选）、两个分支共五张表，与 FA-42 的 10 个字段、四张表相当 |
  | 新路由 chunk | ≤ +10,240 B | FA-42 +8,519 × 1.05 ≈ 8,945，为两个分支与分录表预留到 10 KiB |
  | 页面 CSS chunk | ≤ +700 B | FA-42 +488 × 1.05 ≈ 513，为三列分录表与单选组预留 |
  | 公司页 `Companies.tsx`（route、chunk 各一） | ≤ +32 B | 目录一行（不开新组；FA-42 +6） |
  | 面板 `interpret-panel.tsx`（route、chunk 各一） | ≤ +450 B | 标签登记一行（FA-42 +343） |
  | nav-search | ±0 | 不加别名 |
  | 其他 | ±0 | 未列出的 route 与 chunk 一律 ±0（`scripts/measure/README.md:87`–`:88`）；实测有变的键须列入预算串并在 PR 中说明 |

- **预算串**：

  ```text
  --first-screen +200 --first-screen-raw +600 --route src/sale-leaseback/SaleLeaseback.tsx=+49152 --chunk src/sale-leaseback/SaleLeaseback.tsx=+10240 --chunk assets/SaleLeaseback.css=+700 --route src/companies/Companies.tsx=+32 --chunk src/companies/Companies.tsx=+32 --route src/ai-interpret/interpret-panel.tsx=+450 --chunk src/ai-interpret/interpret-panel.tsx=+450
  ```

  - 先不带预算跑一次读出准确键（那次即实测），再带预算跑；两次 run 链接贴进 PR。
  - 实测超过任一项即停下报 PO，报出实测值；不压缩路径、不删图标、不缩短用户可见文字、不调预算。
  - ② 或位 A 先合并时，首屏基线随之变化，仍按 +200 / +600 计本项增量；后合并者 rebase 后重跑。
- **基线命令**（本地，开工与提交前；Demo 窗口内只跑非 Vitest 项）：`npm run typecheck`、`node scripts/slot/preflight.mjs --root .`、`npm run check`、`node scripts/gen-decisions-index.mjs --check`。测试用 `npm run test:changed`。新测试文件在 `scripts/test-shard-weights.json` 末尾登记（`node scripts/ci.ts weights-check`，Demo 窗口内改由 CI 取证）。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python `fractions.Fraction`（金额为分、折现率为万分之一的整数）独立复算，只用标准库：

- **脚本与输出**：[`FAMA-88-evidence/recompute-fama88.py`](FAMA-88-evidence/recompute-fama88.py) 与 `recompute-fama88.out.txt`，**与本书同一 PR 入库**。
  - 复跑：Windows 先设 `PYTHONIOENCODING=utf-8`，在 `FAMA-88-evidence/` 下运行 `python recompute-fama88.py > recompute-fama88.out.txt`。
  - `git diff --no-index --ignore-cr-at-eol` 与入库版无差异；随机段种子 `random.Random(88)`；末行 `ALL MATCH`。
- **输出覆盖**：
  - 样例与对照用例 a–k、r1–r13、r1′、r1s、r2′、r3′、r3″、r3s、w 的结果、论断与整组规则；x（期初付款）的对照值；10 个组合的见证；n1–n9 的字段结论；
  - 极值网格（66 组合法、258 组被规则拦下）的各项最宽值与年金现值系数最大值；
  - 随机段 20,000 组的 10 个组合与 3 条规则计数、恒等式检查、平衡数与直接舍入的差异、宽度；
  - D990 结构上界（并检查每个占位不窄于网格最宽值）、`NEVER` 词表检查，以及样例、c、i 的回答长度与全文；
  - 图标路径、长度与在 `f5aafcd8` 上的唯一性；
  - 本书引用的上界、回答长度、随机计数、网格计数、最宽值与图标长度逐项比对（`BOOK`）。
- 随机段只证明可达取值与界值，不作测试依据；开发者的单测须独立实现，不复制脚本。实现措辞若改动，须同步改脚本并重跑。

## 不在范围

- 买方（出租人）的会计处理；
- 转让是否属于销售的判断（控制权转移由用户选择）；
- 后续计量：使用权资产折旧、租赁负债利息与摊销表（见 FA-14）、额外融资或“不属于销售”金融负债按实际利率摊销；
- 期初付款（对照 x）、可变租赁付款额、租回期内的租金变化、续租或购买选择权、租赁变更；
- 公允价值低于账面价值（先减值，规则 1 停下）、所得税影响；
- 多项资产或多期连算；
- FA-14、FA-38、FA-31（不改）；读账、生成凭证、过账；迁移。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1336 | FAMA-88 FA-43 售后租回（S83 ①，位 B）（TL 分配编号；题目与设计由 PO 决定，随本书 PR 评审）：<br>① **范围**：卖方兼承租人在售后租回交易日的初始确认。是否属于销售由用户选择（不计算）；属于销售时算非公允条款调整、使用权资产、利得中确认与保留的部分、租赁负债与分录，不属于销售时继续确认资产并把价款确认为金融负债。路由 `/sale-leaseback`，文案键前缀 `slb.`，结果区 `id="slb-results"`（D1313 ②）。导航在“负债与权益”子组，租赁负债（承租人）之后、预计负债之前，侧栏名“售后租回”；图标“房屋与回转箭头”（64 字符，D1292 ③）。样例 FA-43（账面价值 3,000,000、公允价值 5,000,000、转让价格 5,400,000、年末租金 480,000、10 年、5%，属于销售；L 3,706,432.77、额外融资 400,000、M 3,306,432.77、使用权资产 1,983,859.66、确认利得 677,426.89、保留 1,322,573.11、分录合计 7,383,859.66）加入已有 FA 组“租赁”（FA-38 之后；组名以 `textbookSampleGroups` 为准）。本项单独合并后样例 83、范围 107、导航 103；①② 都合并后 84 / 108 / 104；FA 组 29；不加迁移；<br>② **字段**：7 个，两个分支都必填。单选 `sale` / `notSale`，默认 `sale`（照 FA-30）；账面价值 0 起，公允价值、转让价格、年租金 0.01 起，上限都为 999,999,999.99；租回期整数 1–30；折现率 0.01–99.99；都不带符号，`-0` 为 `invalid`；<br>③ **整组规则**：依次为 `fair_value_below_carrying`（FV < CA，两个分支；FV = CA 合法）、`leaseback_not_positive`（M ≤ 0）、`leaseback_whole_asset`（M ≥ FV，等价于 L ≥ P；后两条只在属于销售时判定）；只在字段都有效时判定，返回 200 与 `invalid`；<br>④ **计算**：Fraction 精确运算；年金现值系数按闭式公式精确计算（显示四位小数，不导入 MA-6 模块，D1328）；L、ROU 两处各按分半分远离零舍入一次；确认利得取分录平衡数 (FV − M) − (CA − ROU)，已证明等于直接按比例舍入的结果，分录按显示值精确平衡；额外融资单列长期应付款，预付租金计入使用权资产；<br>⑤ **论断**：`pricing`（`aboveFair` / `belowFair` / `atFair` / `notSale`）× `gainShare`（`mostRecognized` / `mostDeferred` / `even` / `notSale`，按 2M 与 FV 精确比较），10 个可达组合各有固定见证；<br>⑥ **✦ 阻断顺序**：pending → 有结果无原因 → outOfScope → 点名第一个字段；只用 `calculator-page.ts` 的共享 helper（D1298），`thisMonth` 与 `closedPanel` 从共享模块导入，不改 `this-month.ts` 与 `calculator-page.ts`；结果表行名与样例表逐字一致，扣除行带“减：”、加项带“加：”；<br>⑦ **D990**：结构上界 中 462 / 中 + 原理 644 / 英 721 / 英 + 原理 1,150，余量 50；不为凑上限缩短用户可见文字；<br>⑧ **预算**（D1324）：首屏 gzip ≤ +200 B 且原始 ≤ +600 B（`--first-screen-raw +600`）；新路由 route ≤ +49,152 B、chunk ≤ +10,240 B、`assets/SaleLeaseback.css` ≤ +700 B；Companies ≤ +32 B；interpret-panel ≤ +450 B；其余 ±0；<br>⑨ 独立 QA 需要；D1253 ①② 都适用；可见 ✦ 入口与 AI 解读写入验收（#9）；教学样例 E2E 中英各一；走查按 D1134 新开 `walkthrough-fa-8`（FA-43、FA-2）；权重新键按 D821 追加在末尾；测试文件 ≤ 250 行，超 200 行在 PR 中列出；PR 首次推送即带“## AC / DoD”。与位 A（③④⑤）和 ② FAMA-89（MA-41）并行：登记顺序 `projectSensitivity`、`saleLeaseback`、② 的范围；③ 已合并（#1214），本项范围加入 `slow1`（② 加入 `slow2`），报 `slow-1` 加入前后的 CI 耗时，按 D1179 有效 CI 耗时已超过 12 s 时先报 PO/TL，不放 `slower` / `slowest`；④ 合并后深链断言照 ④；12 个 `toHaveLength(106)` 由 ①② 在 rebase 时同步为实际值，⑤ 只核对 convertible-bond 用例标题（`:110`）与 `kinds[101]`（`:114`）；<br>⑩ 不做买方处理、销售判断、后续计量、期初付款、可变付款、减值与所得税；不改 FA-14、FA-38、FA-31；<br>⑪ PO 已定 5 条（销售判断由用户选择且默认属于销售、两个分支字段都必填、FV = CA 合法且规则 1 两个分支都判定、账面价值下限 0、利得取平衡数）按本书取法开工，评审若改须同步改本书、复算与本行 | 场景 | 本书；`FAMA-88-evidence/`；[S83](S83.md) ①（D1335）；D1324；FA-14（FAMA-32，D1047）；FA-38（FAMA-75，D1309）；FAMA-86（D1331）；FAMA-87（D1332）；FA-30；D1298；D1280 ②；D1292 ③；D1313；D1328；D990；D1253；D1134；D821；D974 |
