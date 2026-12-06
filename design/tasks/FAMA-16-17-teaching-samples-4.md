# FAMA-16..17 第四批教学样例：银行存款余额调节表、分步法（S41）

- Sprint：[S41](S41.md) 第 1、2 项（D934）。依据：[FAMA 教学场景](FAMA-teaching-scenarios.md) §1 的基础章范围与 §2.1 的样例表。财务会计的货币资金一章还没有样例：《初级会计实务》第三章与 OpenStax V1 第 8 章都以银行存款余额调节表为核心练习。管理会计的成本计算只有标准成本（MA-2、MA-5）与作业成本法（MA-7），还缺教材必讲的分步法约当产量。两项都不需要用户决定、不加迁移，用纯计算即可跑通。FAMA-16 同时收口 S40 候选“FA-3、FA-4 从清单直达现金流量视图、FA-4 走查改为只用键盘”。
- 基线：main `e975f01`（S40 三项全部合并）。打包基线：Linux bundle-measure run [47485626026](https://github.com/lingshf/ai-native-erp/actions/runs/47485626026)（base = head = `e975f01c0f752d4e655d80613ab4a5ba4dbe0d53`，masked gzip-9）。下文字节数取自该 run；派发后以开发者 PR 中同一 base 的 Linux 数字为准。
- 数据规则同 FAMA §1：样例全部自编，只记来源类型与教材章名，不复制教材文字与数字。
- 两项都**不加迁移**。任何一项实现中发现需要迁移或索引，停下报 PO，不擅自加（D685）。

## 共同规则（D938）

- **样例登记**（每项只追加，后合并者 rebase）：
  - 在 `packages/core/src/textbook/` 新增各自的样例文件：`fa6-bank-reconciliation.ts`、`ma8-process-costing.ts`。
  - 在 `catalogue.ts`、`figures.ts`、`index.ts` 各追加一项。
  - 两个都是计算器样例：`kind: "calculator"`，`host: null`，与 MA-5..MA-7 同法。
  - 手算预期是常量，不由被测代码算出（D841）。
  - 样例清单由服务端目录提供，web 不加逐样例文案键（D905）。
- **教材契约：单一变更点，归 FAMA-16**，先例 D905 ⑥、D922 ⑩。路由枚举有两处：`core/src/textbook/catalogue.ts:32` 的 `TextbookRoute`，以及 `core/src/contracts/demo-textbook.ts:15` 的 `textbookSampleSchema.route`（OpenAPI 由该 schema 生成）。
  - **FAMA-16 一次加入两个路由** `/bank-reconciliation` 与 `/management/process-costing`，两处同改。
  - **FAMA-16 同时把 `view` 枚举扩为 `["ratios", "cash-flow"]`**，两处同改：`catalogue.ts:61` 的 `TextbookCatalogueEntry.view` 与 `demo-textbook.ts:31`。
  - 契约测试断言新路由与 `cash-flow` 都被接受，枚举外的路由与视图仍被拒绝。
  - 目录项改动由 FAMA-16 负责，包括：追加 FA-6；FA-3、FA-4 两项改 `route` 与 `view`（见 FAMA-16 第二部分）。
  - **FAMA-17 不改契约**，只追加 MA-8 的目录项。**FAMA-17 必须在 FAMA-16 合并后 rebase 再合并**（硬性顺序）。FAMA-17 的 PR 若先就绪，等待而不自行加枚举值。
  - 现有断言目录条数（12）的测试，由各项按追加后的数目更新。两项都合并后为 14；后合并者以 rebase 后的实际数目为准。
- **整合验收**：两项中最后合并者负责，按硬性顺序为 FAMA-17。
  1. HTTP 测试：生成后 `GET /api/v1/demo/textbook` 经严格 schema 解析通过。`samples` 共 14 项，按 FAMA §2.1 顺序，最后两项是 FA-6、MA-8。FA-3、FA-4 为 `route: "/ledger-reports"`、`view: "cash-flow"`。
  2. 走查慢测：财务会计用例从公司页清单打开 FA-6，管理会计用例从清单打开 MA-8，两页都显示手算结果。
  3. 公司页打包：核对 `e975f01` → 最终 head 的累计增量（≤ +128 B）。
  - `scenario` 解读范围随目录自动覆盖新样例。每个样例 `steps` ≤ 30、`figures` ≤ 20（现有上限）。
- **走查慢测**：在 `infra/test/http/textbook-walkthrough-gui.slow.test.ts`（现 245 行）追加，不新开慢测文件。
  - 新断言放同级支持文件：FA-6 放 `infra/test/support/textbook-walkthrough-fa6.ts`，MA-8 放 `infra/test/support/textbook-walkthrough-ma8.ts`。
  - 慢测文件每项只加一行导入、一次调用。
  - FA-6 追加到财务会计用例（中文、红色、只用键盘，含 390 px 检查）；MA-8 追加到管理会计用例（英文、绿色、鼠标，含 390 px 检查，D933）。
  - 两项合并后慢测文件仍 ≤ 250 行（D926 ⑤）。超过时，由后合并者把已有导入移到支持文件，不加长。
  - 每个用例仍 ≤ 90 s（D891 ②）。PR 附追加前后本机耗时。超出时停下报 PO，不拆用例、不放宽。
- **AI 触点界面可见**，依据 D848：两项各新加一个只读 ✦ 解读范围，按钮放在结果区标题旁，与弹性预算、资本预算、作业成本法页相同。
  - 演示回答从上下文取数（D892），中英两份，带演示声明。
  - 教学模式关闭时没有“会计原理”一节。
  - 公司页清单上已有的 ✦ “解读这个样例”（`scenario` 范围）自动覆盖两个新样例，不另加。
- **纯计算的位置**，先例 D903 ①、D905 ⑦：web 只能导入 `@erp/core/contracts/*`。
  - 纯函数与 schema 放 `core/src/contracts/bank-reconciliation.ts`、`core/src/contracts/process-costing.ts`。
  - 需要 application 层入口的只做再导出。
  - `core/package.json` 追加对应 `./contracts/...` 子路径，`scripts/check-boundaries.mjs` 追加映射（只追加）。
  - 解读时服务端用同一函数重算。请求里不能带结果：浏览器只发 `inputs`，夹带 `result` 返回 400（见下条）。
- **三层输入边界**，先例 D911、D912。每项的字段规则函数只写一处，三层共用：
  - **页面**：调用字段函数与整组函数，逐字段、逐行显示错误。有错误时“计算”与 ✦ 解读按钮都禁用。页面只是方便用户，不是唯一防线。
  - **HTTP**：严格请求 schema（`ai-interpret-request.ts` 只引用它，D911 ②）**只校验字段与请求上限**。
    - 所有数字都是字符串（`z.string().max(40)`），在 `superRefine` 中只调用字段函数。
    - 字段不合规 → 400；超出请求上限的数组 → 400；多余字段 → 400，包括页面夹带的 `result`。AI 上下文中的 `result` 只来自服务端重算。
    - schema **不调用**整组函数。
  - **核心（服务端执行整组规则）**：计算函数调用整组函数。解读时服务端在 schema 通过后调用；整组不合规时范围返回 `invalid`（行数超限为 `scope_too_large`）、HTTP 200，不调用模型、不抛错、不截断。
  - 上限按文本比较，不经 `Number`（D911 ①）。每个字段边界在三层各测一次 N 与 N+1：
    - 组件测试：页面显示错误、按钮禁用；
    - HTTP 测试：绕过页面直接发请求得 400；
    - 单元测试：计算函数返回 `invalid` 并指出字段。
- **390 px 与键盘的证据**，见 D940 ⑤：
  - 390 px 布局只认真实 Chrome 中的断言（走查慢测），不以 jsdom 布局代替。统一判据：视口 390 px 时 `document.documentElement.scrollWidth ≤ 390`（页面无横溢）；固定列按顺序断言三步——先断言表格滚动容器确实可横向滚动（`scrollWidth > clientWidth`），再滚到最右并断言 `scrollLeft` 确实变大，最后断言固定列的单元格仍在容器可见范围内。各项的具体断言写在各自验收里。
  - 键盘：FA-6 由财务会计走查（全程键盘）与组件测试覆盖；MA-8 的走查是鼠标用例，键盘证据由组件测试“只用键盘”一例承担。
- **可读性适用范围**，见 D940 ⑤：按 [`design/roadmap.md`](../roadmap.md) 可读性完成定义（第 89–92 行，唯一口径）：本 PR 所有新写和改动的产品代码、测试、走查支持文件与脚本都适用，沿用常设门槛：**文件 ≤ 250 行、函数 ≤ 80 行**（不计空行与只有注释的行）、**嵌套 ≤ 3 层**。PR 列出新写或改动的文件中最长的三个文件与三个函数，及其行数与最大嵌套。走查慢测文件的 ≤ 250 行（D926 ⑤）同属此门槛。
- **打包口径**，见 D940 ⑤：单项预算按本 PR **实际 base → head** 的 bundle-measure 计；表中括号里的字节数是 `e975f01` 参考值。累计预算按 `e975f01` → 最终 head 计，由后合并的 FAMA-17 报告。
- **两层口径**，先例 D904 ①：中间计算一律用 BigInt 精确有理数，不舍入；只在展示层对每个值各舍入一次（四舍五入、远离零）。验收断言写明比较的是精确层还是展示层。

## FAMA-16 银行存款余额调节表（FA-6）与 FA-3、FA-4 直达

### 第一部分：银行存款余额调节表

**来由**：教材用银行存款余额调节表核对企业银行存款日记账与银行对账单。四类未达账项分别是：银行已收企业未收、银行已付企业未付、企业已收银行未收、企业已付银行未付。调节后两边余额应相等，不等说明有记账错误。所依教材：OpenStax V1 第 8 章 Fraud, Internal Controls, and Cash；初级 第三章 流动资产（货币资金）；CPA《会计》金融资产章（货币资金）。系统有总账与明细账，但没有调节表的计算或演示。

**与 FG-26 的边界**：FG-26（导入银行流水、自动匹配、批准差异）是业务功能，需要银行子账（FG-25），仍未排期。本项只是**教学计算器**：学员手工录入两边余额与未达账项。不导入流水、不读公司账簿、不匹配、不生成凭证。

**设计**，见 D935：
- 新页面 `/bank-reconciliation`（`web/src/bank/BankReconciliation.tsx`）。
  - 导航放“总账与结账”组（`shell.nav.ledger`，`App.tsx:286-293`）末尾，即“结账”之后。
  - 名称：“银行存款余额调节表”（en “Bank reconciliation”）。
  - `?sample=FA-6` 预填深链。
  - 复用 `management/company-page.tsx` 与 `page-text.ts`（共享块 `_page-text.js`，D910），不复制。
- **输入**：
  - 企业银行存款日记账余额、银行对账单余额：各一个金额，可为负（表示透支）。
  - 四张未达账项表，每张 0–10 行，可加减；到 10 行时该表“加一行”禁用。每行一个摘要、一个金额。
  - 四张表的键与名称：

    | 键 | 中文 | English | 调节到 |
    | --- | --- | --- | --- |
    | `bankCreditsNotBooked` | 银行已收、企业未收 | Bank credits not yet recorded by the company | 企业一侧加 |
    | `bankDebitsNotBooked` | 银行已付、企业未付 | Bank debits not yet recorded by the company | 企业一侧减 |
    | `depositsInTransit` | 企业已收、银行未收 | Deposits in transit | 银行一侧加 |
    | `outstandingPayments` | 企业已付、银行未付 | Outstanding checks and payments | 银行一侧减 |

- **计算**（纯函数 `calculateBankReconciliation`，与 schema 同在 `core/src/contracts/bank-reconciliation.ts`）：
  - 调节后企业余额 = 日记账余额 + 银行已收企业未收合计 − 银行已付企业未付合计。
  - 调节后银行余额 = 对账单余额 + 企业已收银行未收合计 − 企业已付银行未付合计。
  - 两者相等 → `verdict: "balanced"`；不等 → `verdict: "unbalanced"`。
  - 差额 `difference` = 调节后银行余额 − 调节后企业余额，相等时为 0.00。
  - `unbalanced` 是**有效结果**，不是输入错误。页面显示“仍有差额 −50.00，请检查记账错误或遗漏的未达账项”（en “Still differs by -50.00: check for recording errors or a missed reconciling item”）。
  - 全部是两位小数的加减，以分计的 BigInt 运算，精确层与展示层相同，**不设两层对照**。
- **会计原理**（教学模式开启时显示，关闭时隐藏）：
  - 按初级教材口径，调节表只用于核对，**不能作为记账依据**；企业一侧的未达账项，要等收到银行的收付款凭证后才入账。
  - OpenStax 的做法是：对企业一侧的调节项（银行代收、利息、手续费等）直接补记分录。
  - 页面并列这两种做法，**不生成任何凭证**。
- 不做：多账户、多币种、对账单导入、逐笔勾对、期末错账更正。

**FA-6 样例与手算预期**（“月末银行对账”，自编）：企业日记账余额 52,000.00，银行对账单余额 60,300.00。

| 类别 | 摘要 | 金额 |
| --- | --- | --- |
| 银行已收、企业未收 | 银行代收货款 | 12,000.00 |
| 银行已收、企业未收 | 存款利息 | 300.00 |
| 银行已付、企业未付 | 代扣水电费 | 2,100.00 |
| 银行已付、企业未付 | 手续费 | 200.00 |
| 企业已收、银行未收 | 送存转账支票 | 8,000.00 |
| 企业已付、银行未付 | 开出支票 No.101 | 4,500.00 |
| 企业已付、银行未付 | 开出支票 No.102 | 1,800.00 |

| 一侧 | 余额 | 加 | 减 | 调节后 |
| --- | --- | --- | --- | --- |
| 企业日记账 | 52,000.00 | 12,300.00 | 2,300.00 | **62,000.00** |
| 银行对账单 | 60,300.00 | 8,000.00 | 6,300.00 | **62,000.00** |

- 判定 `balanced`，差额 0.00。
- **未平衡对照用例**（自编）：其余不变，银行对账单余额改为 60,250.00。调节后银行余额 61,950.00，差额 −50.00，判定 `unbalanced`。

**解读范围 `bankReconciliation`**：
- 上下文接口 `BankReconciliationContext` 放新文件 `core/src/application/ai-interpret-scopes/bank-reconciliation.ts`，与 `flexible-budget.ts` 同形：`{ scope, teaching, language, inputs, result }`。
- `inputs` 就是请求中通过 `bankReconciliationInputSchema` 的原文。`result` 由服务端用 `calculateBankReconciliation` 重算；请求夹带 `result` 返回 400。
- 不发公司数据。
- `result` 的固定键，以 FA-6 为例（展示层字符串，不带千分位）：

  ```json
  "result": {
    "status": "value",
    "book": { "balance": "52000.00", "add": "12300.00", "less": "2300.00", "adjusted": "62000.00" },
    "bank": { "balance": "60300.00", "add": "8000.00", "less": "6300.00", "adjusted": "62000.00" },
    "verdict": "balanced",
    "difference": "0.00"
  }
  ```

- 未平衡时 `verdict` 为 `"unbalanced"`，`difference` 带符号（如 `"-50.00"`）。输入不合规时 `result` 为 `{ "status": "invalid", "issues": [...] }`，形状同弹性预算。键名与顺序以此为准。
- 演示回答（`infra/src/demo-ai-bank-reconciliation.ts`）：
  - 引用“62000.00”与“已平衡”（en “balanced”）；未平衡时引用差额。
  - 教学模式开启时加一句“调节表不作记账依据”的提醒。

**工具输入边界**（D900）：
- 字段规则 `bankReconciliationFieldIssue`（逐字段），整组规则 `bankReconciliationIssues`（四表各 0–10 行），都在 `core/src/contracts/bank-reconciliation.ts`。三层分工按“共同规则”。
- 页面字段：
  - 两个余额：−1,000,000,000,000 ≤ x ≤ 1,000,000,000,000，最多 2 位小数。
  - 未达账项金额：0 < x ≤ 1,000,000,000,000，最多 2 位小数。
  - 摘要：按**原文**（不先去空格）计，计数单位是 Unicode 码点（`Array.from(text).length`），1–40；去首尾空格后必须非空。同表内允许重复（两张同额支票是常见情形）。上下文中的 `inputs` 照传原文，不改写。
  - 摘要的传输上限：严格 schema 限 160 个 UTF-16 码元，用 `.refine((memo) => memo.length <= 160)` 判定（容得下 40 个 BMP 外码点；锁定版 Zod 的 `.max` 按码点计，不能用来表达此上限），40 码点的判定在 `superRefine` 中调用同一字段函数。三层同判，页面允许的摘要 HTTP 一定接受，不出现页面允许、HTTP 400 的分歧（D933 ⑦ 的教训）。
- 每个边界三层各测 N 与 N+1：
  - 余额上限与上限加 0.01、下限与下限减 0.01；
  - 2 与 3 位小数；
  - 金额 0.01 与 0、负数；
  - 摘要原文 40 与 41 个码点（各含一例首尾带空格、一例含 BMP 外字符）、全空格。
- 行数：
  - 四表各 0–10 行，由计算函数判定（`items_out_of_range`，指出哪张表）；页面到 10 行禁用“加一行”。
  - 严格请求 schema 每张表另设 20 行的请求上限，只为限制请求体大小；21 行 → 400。
  - 11–20 行通过 schema 后，由范围返回 `invalid`/`scope_too_large`，**拒绝不截断**（截断会改变调节结果），分层同 D912。
  - 每张表各一组对照：10 行通过；11 行与 **20 行**都通过 schema、返回 200 且结果为 `invalid`/`scope_too_large`；**21 行** 400。
- 发送：输入、调节结果。不发送：公司名称、科目、凭证、往来单位。

### 第二部分：FA-3、FA-4 直达现金流量视图，FA-4 走查只用键盘（D936）

**现状**：
- FA-3（直接法）、FA-4（间接法）目录项的 `route` 是 `/reports`（`catalogue.ts:130,159`），`ReportIndex` 重定向到 `/reports/trial`（`web/src/Reports.tsx:121`）。学员落在旧试算页，还要自己找到账簿报表页的现金流量视图。
- FA-4 走查（`infra/test/support/textbook-walkthrough-keys.ts:116-136` 的 `openFa4`）的步骤是：等 `#/reports/trial`，经导航进入账簿报表页，再对期间、视图、阶段三个下拉框用 `select.selectOption`。这一步不是纯键盘操作。
- FA-3 走查不从清单进入，用 `page.goto` 拼好的地址（`textbook-walkthrough-gui.slow.test.ts:109`）。
- 账簿报表页按地址的 `view`、`month`、`stage` 选择视图（`web/src/ledger-reports/company-reports.tsx:63-64`）。不带 `month` 时落在最新期间；承载 FA-1 的公司有 12 个期间，最新的不是样例月份 2026-01。

**设计**：
- FA-3、FA-4 目录项改为 `route: "/ledger-reports"`、`view: "cash-flow"`。路由枚举里的 `/reports` **保留不删**，旧链接与旧数据仍可解析。
- `web/src/companies/textbook-sample-row.tsx` 的 `sampleLink`（:11-17）对带 `view` 的样例再加 `month=<目录项 month>`。修订 D926 ④ 中“清单链接不加月份参数”一句，原因见上面现状最后一条。
- 阶段不加参数，页面默认 `adjusted`。查询串参数顺序固定为 `company`、`sample`、`view`、`month`。
- 三个带 `view` 的样例链接：

  | 样例 | 链接 |
  | --- | --- |
  | FA-3、FA-4 | `/ledger-reports?company=<FA-1 承载公司>&view=cash-flow&month=2026-01` |
  | FA-5 | `/ledger-reports?company=<FA-2 承载公司>&view=ratios&month=<FA-5 目录项 month>` |

  其余样例的链接逐字不变。
- **走查**：
  - FA-3 从清单的“打开 FA-3”用 Tab 与 Enter 打开，断言地址为上表，然后照旧 ✦ 解读，不再 `page.goto`。
  - FA-4 同样从清单打开，断言地址，并断言期间、视图、阶段三个下拉框的值已是 `2026-01`、`cash-flow`、`adjusted`；不再操作下拉框，不再经导航。
  - 财务会计用例的支持文件不得再调用 `selectOption`：`textbook-walkthrough-keys.ts`、`textbook-walkthrough-fa5.ts`、新 `textbook-walkthrough-fa6.ts`。
  - FA-5 从清单打开后，先断言地址为上表（`view=ratios`、`month=2026-01`），并断言期间、视图、阶段三个下拉框的初值为 `2026-01`、`ratios`、`adjusted`；然后照旧演示用 Home 与方向键重新选中“比率分析”（D922 ⑩）。月份已由链接带上，删去用方向键选月的一步。
- **用户文档**，本项同 PR 更新，见 D940 ③：`docs/user/teaching-samples.md` 的 FA-4、FA-5 行删去“重定向到试算表、手动进入总账报表、选一月、选阶段”与“需把期间改选一月”，改为直达说明；FA-3 行若写了落地页同改；加 FA-6 行与样例数说明。`docs/flows/cash-flow-indirect-flow.md` 第 3、9 行的落地页 `#/reports` 改为 `#/ledger-reports` 的现金流量视图。
- 界面不新增元素，只改落地页；页面本身不改。
- 链接数：基线 12 项中 FA-3、FA-4、FA-5 三个链接改变，其余 **9** 个逐字不变；FA-6 是新增的第 13 项，没有基线链接可比。

### 冲突域

- core：
  - 新 `contracts/bank-reconciliation.ts`；
  - `core/package.json` 子路径与 `scripts/check-boundaries.mjs` 映射（只追加）；
  - 新 `ai-interpret-scopes/bank-reconciliation.ts`；
  - 解读登记、范围枚举、`contracts/ai-interpret.ts` 与 `contracts/ai-interpret-request.ts`（只追加 `bankReconciliation` 成员，D911 ② 的分层）、OpenAPI（只追加）；
  - **教材契约**：`textbook/catalogue.ts` 的 `TextbookRoute` 与 `view` 类型、`contracts/demo-textbook.ts` 的两个枚举（本项是唯一修改者）；
  - `textbook/`：追加 FA-6，修改 FA-3、FA-4 的 `route` 与 `view`。
- infra：
  - 新演示模板 `demo-ai-bank-reconciliation.ts`，`demo-ai-scripts.ts` 只追加一环；
  - 新 `infra/test/http/ai-interpret-fa-s41.test.ts`；
  - `infra/test/support/textbook-walkthrough-keys.ts`（`interpretFa3`、`openFa4`）、`textbook-walkthrough-fa5.ts`（删去选月）、新 `textbook-walkthrough-fa6.ts`；
  - 走查慢测（每项只加导入与一次调用）。
- docs：`docs/user/teaching-samples.md`、`docs/flows/cash-flow-indirect-flow.md`（见第二部分“用户文档”）。
- web：
  - 新 `bank/BankReconciliation.tsx`、`bank/bank-reconciliation-labels.ts`、`bank/use-bank-reconciliation.ts`；
  - `App.tsx`（只追加一个路由与导航项）；
  - `interpret-labels.ts`（只追加）；
  - `companies/textbook-sample-row.tsx`（`sampleLink`）。
- 不碰：账簿报表页本身、现金流量计算与 `statements` 范围、迁移。

### 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | FA-6 手算常数：两张表每格（展示层字符串）；判定 `balanced`、差额 0.00；未平衡对照用例差额 −50.00、判定 `unbalanced` | 单元测试 + 场景测试 | Linux CI | 新增 `core/test/application/bank-reconciliation.test.ts`、`infra/test/scenarios/textbook/fa6-bank-reconciliation.test.ts` |
| 2 | 边界：<br>• 四表都为空时，余额相等判定 `balanced`、不等判定 `unbalanced`；<br>• 日记账余额为负（透支）时照常调节；<br>• 同表摘要重复合法；<br>• 四表各 10 行、金额与余额都取上限时不溢出、不丢分；<br>• 差额符号为“银行一侧 − 企业一侧”，企业一侧大时为负 | 单元测试 | Linux CI | 同 1 |
| 3 | 页面：<br>• 深链 `?sample=FA-6` 预填并显示调节表；<br>• 各表到 10 行时“加一行”禁用；<br>• 错误显示在出错的行旁，并由 `role="alert"` 朗读；<br>• 判定用文字显示（“已平衡”/“仍有差额 −50.00 …”），不只靠颜色；<br>• 教学模式开启时有两种口径的“会计原理”，关闭时没有；<br>• 390 px 布局见验收 9（真实 Chrome）；<br>• 中英、红绿；缺键测试；<br>• 只用键盘：组件测试用 Tab、Enter、Space 加一行、删一行、编辑金额并打开 ✦，不用鼠标事件；<br>• 字段边界 N/N+1 | 组件测试 + 走查慢测（FA 用例） | Linux CI | 新增 `web/test/bank-reconciliation.test.tsx`；走查慢测追加 |
| 4 | 解读：<br>• 服务端上下文 `result` 与上面 FA-6 JSON 逐键、逐值相等（服务端重算）；<br>• 请求夹带 `result` 字段返回 400（浏览器只发 `inputs`）；<br>• 同一输入下页面调节表每格与该 JSON 一致；<br>• 每张表 10 行通过，11 行与 20 行返回 200 且 `invalid`/`scope_too_large`，21 行返回 400（schema 只设请求上限，整组规则由服务端核心执行）；<br>• 字段边界在 HTTP 层 N 通过、N+1 返回 400；<br>• 摘要原文 40 码点（首尾带空格一例、BMP 外字符一例）返回 200，41 码点返回 400，全空格返回 400；<br>• 四表都为空：余额相等返回 200 且 `balanced`；FA-6 两个余额（52,000.00 / 60,300.00）配四张空表返回 200、`unbalanced`、差额 `8300.00`，演示回答照常生成并引用该差额（不平衡仍可解读）；<br>• 多余字段返回 400 | HTTP 测试（`aiHttpFixture`） | Linux CI | 新增 `ai-interpret-fa-s41.test.ts` |
| 5 | 演示回答：<br>• 引用“62000.00”与“已平衡”（中英各一）；<br>• 未平衡输入下引用“-50.00”；<br>• 教学模式开启时含“不作记账依据”提醒，关闭时没有“会计原理” | 单元测试 | Linux CI | 新增 |
| 6 | 零写入：解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 4 |
| 7 | 教材契约：<br>• 两个新路由与 `cash-flow` 视图被接受；<br>• 枚举外的路由与视图仍被拒绝；<br>• `/reports` 仍被接受；<br>• FA-3、FA-4 目录项为 `/ledger-reports` + `cash-flow` | 契约测试 + 单元测试 | Linux CI | 现有 demo-textbook 契约测试追加 |
| 8 | 清单链接：<br>• 组件测试逐字断言 FA-3、FA-4、FA-5 的链接如上表；<br>• FA-6 链接为 `/bank-reconciliation?company=<活动公司>&sample=FA-6`；<br>• 其余 9 个样例（基线 12 项减去 FA-3、FA-4、FA-5）的链接与 `e975f01` 逐字相同；FA-6 是新增项，没有基线可比 | 组件测试 | Linux CI | 现有 companies 测试追加 |
| 9 | 走查：<br>• 财务会计用例从清单用 Tab 与 Enter 打开 FA-3，落在 `#/ledger-reports?company=…&view=cash-flow&month=2026-01` 并完成 ✦ 解读；<br>• 打开 FA-4 时，断言三个下拉框已是 `2026-01`、`cash-flow`、`adjusted`，间接法补充资料表照旧显示手算数并完成 ✦ 解读；<br>• 打开 FA-5 时，断言地址含 `view=ratios&month=2026-01`，三个下拉框初值为 `2026-01`、`ratios`、`adjusted`，然后才演示方向键；<br>• 打开 FA-6 后填好的样例显示 62,000.00 与“已平衡”，✦ 解读引用“62000.00”；<br>• FA-6 在真实 Chrome 390 px 下：页面无横溢（共同规则判据）；银行一栏的上边 ≥ 企业一栏的下边（上下排列）；未达账项表滚动容器先断言 `scrollWidth > clientWidth`，滚到最右后断言 `scrollLeft` 变大，再断言摘要列单元格仍可见；<br>• 财务会计用例的支持文件中 `selectOption` 出现 0 次（PR 附 `rg -c selectOption` 输出）；<br>• 用例 ≤ 90 s | 走查慢测 | Linux CI | `textbook-walkthrough-gui.slow.test.ts` 与支持文件 |
| 10 | 打包：按下表，附 bundle-measure 结果（单项按本 PR 实际 base → head） | bundle-measure | Linux CI | PR |
| 11 | 用户文档：第二部分“用户文档”所列各处已改；`docs/user/teaching-samples.md` 中不再出现要求手动选月或经试算表进入的步骤 | 文档评审 | — | PR |

### 性能考虑

纯计算，最坏 4 × 10 行的整数加减，常数时间。无数据库读取；解读沿用通用 Bench。直达改动只改链接，不加请求。

### 预期 bundle 增长（参考值取自 run 47485626026）

单项按本 PR 实际 base → head 计，累计按 `e975f01` → 最终 head 计（共同规则“打包口径”）。

| 项 | 预算 |
| --- | --- |
| 首屏（152,444 B） | ≤ +120 B（新路由一项与导航文案，D857 先例） |
| 受影响路由 | • 新路由 `src/bank/BankReconciliation.tsx` 合计 ≤ 20,480 B（参照作业成本法 17,253 B、弹性预算 15,182 B）；<br>• 公司页（参考 14,530 B）单项 ≤ +128 B，来自契约枚举与 `sampleLink` 的 `month`，本项是公司页的唯一增量来源；<br>• `LedgerReports`（26,894 B）±0，页面不改；有变化时 PR 说明来源并报 TL；<br>• 其余路由 ±0 |
| 共用解读面板与 `InterpretButton` | `_interpret-button.js`（1.11 kB 原始 / 0.67 kB gzip）计入新路由合计；共用解读面板块（15,432 B）≤ +400 B（一个范围的文案，D903 先例） |
| 共享契约块 | 只追加 `contracts/ai-interpret.ts` 的轻量成员与 `demo-textbook.ts` 的两个枚举值；严格 schema 只在 `ai-interpret-request.ts`（D911 ②），不进首屏与 `_interpret-button.js` |
| 自动加载的闭包 | 不适用（新路由懒加载，不自动预载） |

### 可读性

- 结果用教材的“双栏调节表”版式：左栏企业日记账，右栏银行对账单。每栏依次为余额、加项、减项、调节后余额，调节后余额加粗。
- 表头上方一句话：“把两边各自没记的账补上，调节后余额应相等”（en “Add each side's unrecorded items; the adjusted balances should agree”）。
- 判定用文字，不只靠颜色，红绿主题下都可读。
- 四张未达账项表的标题直接写类别全称与“企业一侧加 / 减”“银行一侧加 / 减”。
- 数字右对齐、千分位。
- 390 px 下两栏上下排列，未达账项表横向滚动、摘要列固定。

### R3 与迁移

**R3**：需要（界面）。证据：中、英各一张调节结果；未平衡判定一张；`items_out_of_range` 错误一张；AI 解读面板一张；红绿主题各一张；FA-3 从清单直达现金流量视图一张。

**迁移**：不加。

## FAMA-17 分步法（MA-8）

**来由**：教材用分步法的约当产量计算，把本月生产成本分配到完工产品与月末在产品，并比较加权平均法与先进先出法。所依教材：OpenStax V2 第 5 章 Process Costing；初级 第九章 产品成本核算（约当产量比例法）；CPA《财务成本管理》产品成本计算章。系统没有约当产量的计算或演示。分步法、分批法原列在 FAMA §1 的“以后再做”。本项照作业成本法的先例（D923 ①），只做**计算器**，不接入账簿与凭证；分批法与账簿接入仍留作数据模型提案。

**设计**，见 D937：
- 新页面 `/management/process-costing`（`web/src/management/ProcessCosting.tsx`）。
  - 导航放“报表与分析”组（`reports.group`）、作业成本法之后。
  - 名称：“分步法（约当产量）”（en “Process costing (equivalent units)”）。
  - `?sample=MA-8` 预填深链。
- **假设**（页面注明）：单一生产步骤；直接材料在开工时一次投入；加工成本（直接人工 + 制造费用）随加工进度均匀发生。
- **输入**：九个固定字段，没有行数组。

  | 键 | 中文 | 单位 |
  | --- | --- | --- |
  | `openingUnits` | 月初在产品数量 | 数量 |
  | `openingCompletion` | 月初在产品完工程度（%） | 百分数 |
  | `openingMaterials` | 月初在产品直接材料成本 | 金额 |
  | `openingConversion` | 月初在产品加工成本 | 金额 |
  | `unitsStarted` | 本月投产数量 | 数量 |
  | `unitsCompleted` | 本月完工数量 | 数量 |
  | `endingCompletion` | 月末在产品完工程度（%） | 百分数 |
  | `currentMaterials` | 本月直接材料成本 | 金额 |
  | `currentConversion` | 本月加工成本 | 金额 |

- **计算**（纯函数 `calculateProcessCosting`，与 schema 同在 `core/src/contracts/process-costing.ts`）：
  - 月末在产品数量 = 月初在产品 + 本月投产 − 本月完工，由函数算出。
  - 成本合计 = 月初材料 + 月初加工 + 本月材料 + 本月加工。
  - **加权平均法**：
    - 约当产量：材料 = 完工 + 月末在产品；加工 = 完工 + 月末在产品 × 月末完工程度。
    - 单位成本 = (月初成本 + 本月成本) ÷ 约当产量，材料、加工分别算。
    - 完工产品成本 = 完工数量 × 单位成本合计；月末在产品成本 = 月末在产品材料约当 × 材料单位成本 + 加工约当 × 加工单位成本。
  - **先进先出法**：月初在产品先完工。
    - 约当产量：材料 = 本月投产并完工 + 月末在产品；加工 = 月初在产品 × (1 − 月初完工程度) + 本月投产并完工 + 月末在产品 × 月末完工程度。
    - 本月投产并完工 = 完工 − 月初在产品。
    - 单位成本 = 本月成本 ÷ 约当产量，材料、加工分别算。
    - 完工产品成本 = 月初在产品成本 + 月初在产品本月续做的加工成本 + 本月投产并完工 × 单位成本合计。
    - 月末在产品成本同加权平均法的公式，用先进先出法的单位成本。
  - **对照**：两法完工产品成本之差、月末在产品成本之差（加权平均法 − 先进先出法）。两差额精确层互为相反数。
  - **两种单位成本，分两行**，见 D940 ①：
    - `unitCost`，约当产量单位成本：加权平均法含月初成本，先进先出法只含本月成本。样例 49.00 / 51.00。
    - `completed.averageUnitCost`，完工产品平均单位成本 = 完工产品成本 ÷ 完工数量。样例 49.00 / 48.53。
    - 页面对照表把两者放在两行，各自注明口径；差额列对这两行显示“—”。不把 51.00 与 48.53 放在同一行比较。
  - **守恒**（精确层）：每种方法下，完工产品成本 + 月末在产品成本 = 成本合计，恒等。
- **不适用与错误**（各一条规则，不加开关）：
  - 本月完工 > 月初在产品 + 本月投产 → 整组 `invalid`，错误 `completed_exceeds_available`。
  - 月初在产品数量为 0 而月初成本 > 0 → 整组 `invalid`，错误 `opening_cost_without_units`。
  - 加权平均法任一约当产量为 0 → 整组 `invalid`，错误 `zero_equivalent_units`（指出材料或加工）。
  - 先进先出法块单独判定，加权平均法照常算：
    - 完工 < 月初在产品时，整块为 `{ status: "notApplicable", reason: "openingNotCompleted" }`；本计算器不处理“月初在产品未全部完工”。
    - 任一约当产量为 0（例如本月投产为 0）时，整块为 `{ status: "notApplicable", reason: "zeroEquivalentUnits" }`。
    - 先进先出法不适用时，对照块为 `{ status: "notApplicable", reason: "fifoNotApplicable" }`。
  - **本月完工为 0 是合法输入**（例如月初 0、投产 10、完工 0、月末 50%）：两种方法都可算，只有完工产品平均单位成本是 0/0。两种方法的 `completed.averageUnitCost` 都为 `{ status: "notApplicable", reason: "noUnitsCompleted" }`；其余格照常，完工产品成本 0.00 是有效值；块的 `status` 不变，不触发异常。
  - 页面在这些格显示原因文字，不显示 0。零完工时平均单位成本格显示“本月无完工产品，不适用”（en “No units completed this month; not applicable”）。
- **两层口径**：
  - 单位成本、完工产品成本、月末在产品成本在精确层都是有理数，展示层各舍入一次。
  - 数量与约当产量展示时去掉末尾的 0，最多 6 位小数；金额与单位成本展示 2 位小数。
  - 页面注明“各项四舍五入，合计按未舍入值计算”。
- 不做：多步骤（逐步结转、平行结转）、损耗、分批法、成本结转凭证。

**MA-8 样例与手算预期**（“一个车间的月末成本分配”，自编）：
- 月初在产品 200 件、完工程度 50%，月初材料 4,000.00、加工 1,480.00。
- 本月投产 1,000 件，完工 900 件。月末在产品 300 件、完工程度 40%。
- 本月材料 26,000.00、加工 23,000.00。成本合计 54,480.00。

| 方法 | 约当产量（材料 / 加工） | 单位成本（材料 / 加工 / 合计） | 完工产品成本 | 月末在产品成本（材料 + 加工） |
| --- | --- | --- | --- | --- |
| 加权平均法 | 1,200 / 1,020 | 25.00 / 24.00 / 49.00 | 44,100.00 | 7,500.00 + 2,880.00 = 10,380.00 |
| 先进先出法 | 1,000 / 920 | 26.00 / 25.00 / 51.00 | 43,680.00 | 7,800.00 + 3,000.00 = 10,800.00 |

- 先进先出法完工产品成本的构成：月初在产品成本 5,480.00；续做加工 100 × 25.00 = 2,500.00；本月投产并完工 700 × 51.00 = 35,700.00。三项合计 43,680.00。
- 完工产品平均单位成本：加权平均法 44,100 ÷ 900 = 49.00；先进先出法 43,680 ÷ 900，展示 48.53。
- 两种方法的完工产品成本 + 月末在产品成本都等于 54,480.00（精确层）。
- 对照：完工产品 +420.00，月末在产品 −420.00。
- **两层对照**：先进先出法完工产品单位成本精确为 43,680 ÷ 900，展示 48.53。用展示值回算 48.53 × 900 = 43,677.00 ≠ 43,680.00。测试同时断言两者并注明层。
- **不适用对照用例**（自编）：其余不变，本月完工改为 150 件（少于月初 200 件）。先进先出法块为 `notApplicable`/`openingNotCompleted`，加权平均法照常算，守恒仍成立。
- **零完工对照用例**（自编）：月初在产品 0 件、月初成本 0；本月投产 10 件、完工 0 件；月末完工程度 50%；本月材料 1,000.00、加工 500.00。两种方法约当产量都是 10 / 5，单位成本 100.00 / 100.00 / 200.00，完工产品成本 0.00，月末在产品 1,000.00 + 500.00 = 1,500.00；两种方法的 `averageUnitCost` 都为 `notApplicable`/`noUnitsCompleted`；对照差额 0.00 / 0.00。

**解读范围 `processCosting`**：
- 上下文接口 `ProcessCostingContext` 放新文件 `core/src/application/ai-interpret-scopes/process-costing.ts`，同形 `{ scope, teaching, language, inputs, result }`。
- `inputs` 就是请求中通过 `processCostingInputSchema` 的原文。`result` 由服务端用 `calculateProcessCosting` 重算；请求夹带 `result` 返回 400。
- 不发公司数据。
- `result` 的固定键，以 MA-8 为例（展示层字符串，不带千分位）：

  ```json
  "result": {
    "status": "value",
    "endingUnits": "300",
    "totalCost": "54480.00",
    "weightedAverage": {
      "equivalentUnits": { "materials": "1200", "conversion": "1020" },
      "unitCost": { "materials": "25.00", "conversion": "24.00", "total": "49.00" },
      "completed": { "total": "44100.00", "averageUnitCost": { "status": "value", "value": "49.00" } },
      "endingWip": { "materials": "7500.00", "conversion": "2880.00", "total": "10380.00" }
    },
    "fifo": {
      "status": "value",
      "equivalentUnits": { "materials": "1000", "conversion": "920" },
      "unitCost": { "materials": "26.00", "conversion": "25.00", "total": "51.00" },
      "completed": { "openingCost": "5480.00", "toFinishOpening": "2500.00", "startedAndCompleted": "35700.00", "total": "43680.00", "averageUnitCost": { "status": "value", "value": "48.53" } },
      "endingWip": { "materials": "7800.00", "conversion": "3000.00", "total": "10800.00" }
    },
    "difference": { "status": "value", "completed": "420.00", "endingWip": "-420.00" }
  }
  ```

- 先进先出法不适用时，`fifo` 为 `{ "status": "notApplicable", "reason": "openingNotCompleted" | "zeroEquivalentUnits" }`，`difference` 为 `{ "status": "notApplicable", "reason": "fifoNotApplicable" }`。
- 本月完工为 0 时，两种方法的 `completed.averageUnitCost` 都为 `{ "status": "notApplicable", "reason": "noUnitsCompleted" }`，其余键照常。
- 输入不合规时 `result` 为 `{ "status": "invalid", "issues": [...] }`。键名与顺序以此为准。
- 演示回答（`infra/src/demo-ai-process-costing.ts`）：引用“49.00”“48.53”与“10380.00 / 10800.00”，并说明 51.00 与 48.53 口径不同。零完工时不引用平均单位成本，改为引用“本月无完工产品”与月末在产品成本“1500.00”。教学模式开启时说明两种方法差在“月初在产品成本是否与本月成本混合平均”。

**工具输入边界**（D900）：
- 字段规则 `processCostingFieldIssue`（逐字段）；整组规则 `processCostingIssues`（`completed_exceeds_available`、`opening_cost_without_units`、`zero_equivalent_units`）只在核心执行。都在 `core/src/contracts/process-costing.ts`，三层分工按“共同规则”。
- 页面字段：
  - 完工程度 0 ≤ x ≤ 100，最多 2 位小数。
  - 数量 0 ≤ x ≤ 1,000,000,000，最多 6 位小数。
  - 金额 0 ≤ x ≤ 1,000,000,000,000，最多 2 位小数。
- 每个边界三层各测 N 与 N+1：
  - 完工程度 100 与 100.01、0 与 −0.01、2 与 3 位小数；
  - 数量上限与上限加 0.000001、6 与 7 位小数；
  - 金额上限与上限加 0.01、2 与 3 位小数。
- 没有行数组，不设行数上限。请求体由固定字段与 `z.string().max(40)` 限制大小；多余字段 → 400。
- 整组规则对照：`completed_exceeds_available`、`opening_cost_without_units`、`zero_equivalent_units` 各一例，都通过 schema、返回 200 且结果 `invalid`（schema 不判定）。字段 N+1 返回 400。
- 先进先出法 `notApplicable` 是有效结果，返回 200 且 `status: "value"`。
- 发送：输入、两种方法的结果。不发送：公司名称、科目、凭证、往来单位。

### 冲突域

- core：
  - 新 `contracts/process-costing.ts`；
  - `core/package.json` 子路径与 `scripts/check-boundaries.mjs` 映射（只追加）；
  - 新 `ai-interpret-scopes/process-costing.ts`；
  - 解读登记、范围枚举、`contracts/ai-interpret.ts` 与 `contracts/ai-interpret-request.ts`（只追加 `processCosting` 成员）、OpenAPI（只追加）；
  - `textbook/`（追加 MA-8）。
- infra：
  - 新演示模板 `demo-ai-process-costing.ts`，`demo-ai-scripts.ts` 只追加一环；
  - 新 `infra/test/http/ai-interpret-ma-s41.test.ts`；
  - 新 `textbook-walkthrough-ma8.ts`；
  - 走查慢测（每项只加导入与一次调用）。
- docs：`docs/user/teaching-samples.md` 追加 MA-8 行与样例数说明（rebase 到 FAMA-16 的改动之后）。
- web：
  - 新 `management/ProcessCosting.tsx`、`process-costing-labels.ts`、`use-process-costing.ts`；
  - `App.tsx`（只追加一项）；
  - `interpret-labels.ts`（只追加）。
  - 复用 `management/company-page.tsx` 与 `page-text.ts`，不复制。
- 不碰：教材契约（由 FAMA-16 一并加入 `/management/process-costing`，本项在其后 rebase 合并）、`textbook-sample-row.tsx`、其他管理会计页面与端点、迁移。

### 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | MA-8 手算常数：<br>• 上表每格（展示层字符串）；<br>• 两种方法守恒 54,480.00（精确层）；<br>• 对照 +420.00 / −420.00；<br>• 两层对照 48.53 × 900 = 43,677.00 ≠ 43,680.00（断言注明层）；<br>• 完工产品平均单位成本 49.00 / 48.53 与约当产量单位成本 49.00 / 51.00 分别断言（展示层） | 单元测试 + 场景测试 | Linux CI | 新增 `core/test/application/process-costing.test.ts`、`infra/test/scenarios/textbook/ma8-process-costing.test.ts` |
| 2 | 边界：<br>• 完工 = 月初 + 投产（月末在产品 0）时，加权平均法与先进先出法都可算、守恒；<br>• 完工超出 1 件 → `completed_exceeds_available`；<br>• 月初数量 0、成本 > 0 → `opening_cost_without_units`；<br>• 月初数量与成本都为 0 时，先进先出法与加权平均法结果相同；<br>• 完工 150 < 月初 200 → 先进先出法 `openingNotCompleted`，加权平均法照常；<br>• 本月投产 0 → 先进先出法 `zeroEquivalentUnits`；<br>• 加工约当产量为 0（完工 0、月末完工程度 0）→ `zero_equivalent_units`；<br>• 零完工对照用例：不抛错，每格等于上面手算值，两种方法 `averageUnitCost` 为 `notApplicable`/`noUnitsCompleted`，守恒 1,500.00（精确层）；<br>• 数量与金额都取上限时不溢出、不丢精度 | 单元测试 | Linux CI | 同 1 |
| 3 | 页面：<br>• 深链 `?sample=MA-8` 预填并显示两种方法的结果；<br>• 错误显示在出错的字段旁，并由 `role="alert"` 朗读；<br>• 先进先出法不适用时显示原因文字，不显示 0；<br>• 约当产量单位成本与完工产品平均单位成本分两行，差额列为“—”；零完工时平均单位成本格显示“本月无完工产品，不适用”，不显示 0.00；<br>• 390 px 布局见验收 7（真实 Chrome）；<br>• 中英、红绿；缺键测试；<br>• 只用键盘：“只用键盘”一例用 Tab 到字段、输入、Tab 到 ✦ 并按 Enter 打开面板，不用鼠标事件（走查是鼠标用例，不承担键盘证据）；<br>• 字段边界 N/N+1 | 组件测试 + 走查慢测（MA 用例） | Linux CI | 新增 `web/test/process-costing.test.tsx`；走查慢测追加 |
| 4 | 解读：<br>• 服务端上下文 `result` 与上面 MA-8 JSON 逐键、逐值相等（服务端重算）；<br>• 请求夹带 `result` 字段返回 400（浏览器只发 `inputs`）；<br>• 同一输入下页面每格与该 JSON 一致；<br>• 三条整组规则各返回 200 且 `invalid`（schema 不判定）；<br>• 先进先出法不适用的输入返回 200 且 `fifo.status` 为 `notApplicable`；<br>• 零完工输入返回 200，`result.status` 为 `value`，两种方法 `completed.averageUnitCost` 为 `notApplicable`/`noUnitsCompleted`；<br>• 字段边界在 HTTP 层 N 通过、N+1 返回 400；<br>• 多余字段返回 400 | HTTP 测试（`aiHttpFixture`） | Linux CI | 新增 `ai-interpret-ma-s41.test.ts` |
| 5 | 演示回答引用“49.00”“48.53”“10380.00”“10800.00”（中英各一）；零完工输入下不出现平均单位成本数字，引用“本月无完工产品”与“1500.00”；教学模式关闭时无“会计原理” | 单元测试 | Linux CI | 新增 |
| 6 | 零写入：解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 4 |
| 7 | 整合验收（见“共同规则”）：<br>• 目录严格解析 14 项、顺序与 FA-3/FA-4 字段正确；<br>• 管理会计用例从清单用鼠标打开 MA-8，页面显示 49.00 与 48.53，✦ 解读引用“48.53”；<br>• MA-8 在真实 Chrome 390 px 下：页面无横溢（共同规则判据）；对照表滚动容器先断言 `scrollWidth > clientWidth`，滚到最右后断言 `scrollLeft` 变大，再断言首列单元格仍可见；<br>• 两个用例各 ≤ 90 s；<br>• 慢测文件 ≤ 250 行 | HTTP 测试 + 走查慢测 | Linux CI | rebase 到 FAMA-16 之后 |
| 8 | 打包：按下表，附 bundle-measure 结果（单项按本 PR 实际 base → head）；同时报告首屏、共用解读面板、公司页 `e975f01` → 本 PR head 的累计增量（≤ +240 B、≤ +800 B、≤ +128 B） | bundle-measure | Linux CI | PR |

### 性能考虑

纯计算，固定九个字段的有理数运算，常数时间。无数据库读取；解读沿用通用 Bench。

### 预期 bundle 增长（参考值取自 run 47485626026）

单项按本 PR 实际 base → head 计，累计按 `e975f01` → 最终 head 计（共同规则“打包口径”）。

| 项 | 预算 |
| --- | --- |
| 首屏（152,444 B） | ≤ +120 B（新路由一项与导航文案）；与 FAMA-16 累计 ≤ +240 B |
| 受影响路由 | • 新路由 `src/management/ProcessCosting.tsx` 合计 ≤ 20,480 B；<br>• 公司页单项 ±0（本 PR 的实际 base 已含 FAMA-16；不改契约）；`e975f01` → 最终 head 累计 ≤ +128 B；<br>• 其余路由 ±0 |
| 共用解读面板与 `InterpretButton` | `_interpret-button.js` 计入新路由合计；共用解读面板块 ≤ +400 B，与 FAMA-16 累计 ≤ +800 B |
| 共享契约块 | 只追加 `contracts/ai-interpret.ts` 的轻量成员；严格 schema 只在 `ai-interpret-request.ts`，不进首屏与 `_interpret-button.js` |
| 自动加载的闭包 | 不适用 |

### 可读性

- 输入分三块：月初在产品、本月生产、本月成本。每块上方一句话说明。
- 结果用一张对照表：行为约当产量、约当产量单位成本、完工产品成本、完工产品平均单位成本、月末在产品成本；列为加权平均法、先进先出法、差额。两种单位成本各一行并注明口径，差额列对这两行为“—”。
- 先进先出法的完工产品成本可展开为三项构成（月初成本、续做加工、本月投产并完工）。
- 差额列用文字说明方向：“加权平均法较高 / 较低”。
- 教学模式开启时，结果下的“会计原理”解释两种方法的差别：在于月初在产品成本是否与本月成本混合平均，以及单位成本为什么不同。
- 数字右对齐、千分位。390 px 下表格横向滚动、首列固定。

### R3 与迁移

**R3**：需要（界面）。证据：中、英各一张结果；先进先出法不适用一张；`completed_exceeds_available` 错误一张；AI 解读面板一张；红绿主题各一张。

**迁移**：不加。

## 不在范围

- 银行流水导入、自动匹配、银行子账（FG-25、FG-26）；多账户、多币种调节；根据调节表生成补记凭证。
- 分步法的多步骤结转、损耗、账簿接入与成本结转凭证；分批法（仍是 FAMA §1“以后再做”，需数据模型提案）。
- 账簿报表页本身的改动；FA-3、FA-4 的计算口径。

## 设计自查

- 简单：每个样例一份数据、一条场景测试、一个 AI 触点；两项都不加迁移、不加写路径、不加端点。直达只改目录项与清单链接。
- 一致：两个计算器沿用 MA-5..MA-7 的页面骨架、三层边界与解读形状；FA-6 的判定与差额符号写明口径；MA-8 的约当产量假设与教材一致并在页面注明。
- 性能先于实现：两项都是纯计算，不加查询；打包按 run 47485626026 的 base 给出预算，并写明累计口径。
- 独立对照：所有预期是手算常量；MA-8 的精确层与展示层差异写明并断言；FA-6 只有分，写明不设两层对照。
- 未决问题：无。
