# FAMA-18..19 第五批教学样例：应收款项坏账准备、特殊订单决策（S42）

- Sprint：[S42](S42.md) 第 1、2 项（D943）。依据：[FAMA 教学场景](FAMA-teaching-scenarios.md) §1 的基础章范围与 §2.1 的样例表。
  - 财务会计的应收款项一章还没有样例。《初级会计实务》第三章与 OpenStax V1 第 9 章都以账龄分析法计提坏账准备为核心练习。系统有账龄表（M1），但没有“按账龄估计损失、算出本期计提或转回”的演示。
  - 管理会计还缺教材必讲的短期经营决策。本量利（MA-1）讲的是总量关系，资本预算（MA-6）讲的是长期投资；短期决策的“相关成本、机会成本、无关的固定成本”没有样例。
  - 两项都不需要用户决定、不加迁移，用纯计算即可跑通。
- 基线：main `101dd8f`（S41 三项全部合并）。打包基线：Linux bundle-measure run [47596614129](https://github.com/lingshf/ai-native-erp/actions/runs/47596614129)（base = head = `101dd8f80959191444928d6826a70e8ea700ab5a`，masked gzip-9）。下文字节数取自该 run；派发后以开发者 PR 中同一 base 的 Linux 数字为准。
- 数据规则同 FAMA §1：样例全部自编，只记来源类型与教材章名，不复制教材文字与数字。
- 两项都**不加迁移**。任何一项实现中发现需要迁移或索引，停下报 PO，不擅自加（D685）。

## 共同规则（D946）

- **样例登记**（每项只追加，后合并者 rebase）：
  - 在 `packages/core/src/textbook/` 新增各自的样例文件：`fa7-bad-debt-allowance.ts`、`ma9-special-order.ts`。
  - 在 `catalogue.ts`、`figures.ts`、`index.ts` 各追加一项。
  - 两个都是计算器样例：`kind: "calculator"`，`host: null`，与 MA-5..MA-8、FA-6 同法。
  - 手算预期是常量，不由被测代码算出（D841）。
  - 样例清单由服务端目录提供，web 不加逐样例文案键（D905）。
- **教材契约：单一变更点，归 FAMA-18**，先例 D905 ⑥、D922 ⑩、D938。路由枚举有两处：`core/src/textbook/catalogue.ts` 的 `TextbookRoute`，以及 `core/src/contracts/demo-textbook.ts` 的 `textbookSampleSchema.route`（OpenAPI 由该 schema 生成）。
  - **FAMA-18 一次加入两个路由** `/bad-debt-allowance` 与 `/management/special-order`，两处同改。`view` 枚举不变。
  - 契约测试断言两个新路由都被接受，枚举外的路由仍被拒绝。
  - **FAMA-19 不改契约**，只追加 MA-9 的目录项。**FAMA-19 必须在 FAMA-18 合并后 rebase 再合并**（硬性顺序）。FAMA-19 的 PR 若先就绪，等待而不自行加枚举值。
  - 现有断言目录条数（14）的测试，由各项按追加后的数目更新。两项都合并后为 16；后合并者以 rebase 后的实际数目为准。
- **整合验收**：两项中最后合并者负责，按硬性顺序为 FAMA-19。
  1. HTTP 测试：生成后 `GET /api/v1/demo/textbook` 经严格 schema 解析通过。`samples` 共 16 项，按 FAMA §2.1 顺序，最后两项是 FA-7、MA-9。
  2. 走查慢测：财务会计用例从公司页清单打开 FA-7，管理会计用例从清单打开 MA-9，两页都显示手算结果。
  3. 公司页打包：核对 `101dd8f` → 最终 head 的累计增量（≤ +128 B）。
  - `scenario` 解读范围随目录自动覆盖新样例。每个样例 `steps` ≤ 30、`figures` ≤ 20（现有上限）。
- **走查慢测**：`infra/test/http/textbook-walkthrough-gui.slow.test.ts` 现 **248 行**，两项各加一行导入与一次调用就会超过 250 行（D926 ⑤）。
  - **FAMA-18 先腾行**：新建同级支持文件 `infra/test/support/textbook-walkthrough-samples.ts`，只做再导出：`walkFa5`、`walkFa6`、`walkMa5`、`walkMa6`、`walkMa7`、`walkMa8` 与本项的 `walkFa7`。慢测文件第 54–59 行的六条导入合成一条从该文件的导入。不改任何走查逻辑，不改断言。
  - 新断言放同级支持文件：FA-7 放 `textbook-walkthrough-fa7.ts`，MA-9 放 `textbook-walkthrough-ma9.ts`；两项各在再导出文件追加一行，在慢测文件的合并导入里加一个名字、在用例里加一次调用。
  - FA-7 追加到财务会计用例（中文、红色、只用键盘，含 390 px 检查）；MA-9 追加到管理会计用例（英文、绿色、鼠标，含 390 px 检查，D933）。
  - 两项合并后慢测文件 ≤ 250 行。
  - 每个用例仍 ≤ 90 s（D891 ②）。PR 附追加前后本机耗时与 CI 耗时。超出时停下报 PO，不拆用例、不放宽。
- **AI 触点界面可见**，依据 D848：两项各新加一个只读 ✦ 解读范围，按钮放在结果区标题旁，与分步法、作业成本法页相同。
  - 演示回答从上下文取数（D892），中英两份，带演示声明。
  - 教学模式关闭时没有“会计原理”一节。
  - 公司页清单上已有的 ✦ “解读这个样例”（`scenario` 范围）自动覆盖两个新样例，不另加。
  - 面板打开时不遮挡结果表的数值列由 PANEL-01 统一解决（D947）；本两项不为面板另加样式。若 PANEL-01 先合并，本两项的走查在打开 ✦ 后追加 PANEL-01 的统一判据（见 PANEL-01 验收 1）。
- **纯计算的位置**，先例 D903 ①、D905 ⑦：web 只能导入 `@erp/core/contracts/*`。
  - 纯函数与 schema 放 `core/src/contracts/bad-debt-allowance.ts`、`core/src/contracts/special-order.ts`。
  - 需要 application 层入口的只做再导出。
  - `core/package.json` 追加对应 `./contracts/...` 子路径，`scripts/check-boundaries.mjs` 追加映射（只追加）。
  - worker 不得导入这两个文件（FLAKE-12 守卫已覆盖 contracts 桶；新子路径不进 worker 模块图）。
  - 解读时服务端用同一函数重算。请求里不能带结果：浏览器只发 `inputs`，夹带 `result` 返回 400。
- **三层输入边界**，先例 D911、D912、D937 ⑧。每项的字段规则函数只写一处，三层共用：
  - **页面**：调用字段函数与整组函数，逐字段、逐行显示错误。有错误时“计算”与 ✦ 解读按钮都禁用。页面只是方便用户，不是唯一防线。
  - **HTTP**：严格请求 schema（`ai-interpret-request.ts` 只引用它，D911 ②）**只校验字段与请求上限**。
    - 所有数字都是字符串（`z.string().max(40)`），在 `superRefine` 中只调用字段函数。
    - 文本字段长度按 **UTF-16 码元**计：用 `.refine((s) => s.length <= N)`，不用 Zod `.max`（锁定版按码点计，见 FAMA-16 勘误）。
    - 字段不合规 → 400；超出请求上限的数组 → 400；多余字段 → 400，包括页面夹带的 `result`。AI 上下文中的 `result` 只来自服务端重算。
    - schema **不调用**整组函数。
  - **核心（服务端执行整组规则）**：计算函数调用整组函数。解读时服务端在 schema 通过后调用；整组不合规时范围返回 `invalid`（行数超限为 `scope_too_large`）、HTTP 200，不调用模型、不抛错、不截断。
  - 上限按文本比较，不经 `Number`（D911 ①）。每个字段边界在三层各测一次 N 与 N+1：
    - 组件测试：页面显示错误、按钮禁用；
    - HTTP 测试：绕过页面直接发请求得 400；
    - 单元测试：计算函数返回 `invalid` 并指出字段。
- **390 px 与键盘的证据**，同 D940 ⑤：
  - 390 px 布局只认真实 Chrome 中的断言（走查慢测），不以 jsdom 布局代替。统一判据：视口 390 px 时 `document.documentElement.scrollWidth ≤ 390`（页面无横溢）；固定列按顺序断言三步——先断言表格滚动容器确实可横向滚动（`scrollWidth > clientWidth`），再滚到最右并断言 `scrollLeft` 确实变大，最后断言固定列的单元格仍在容器可见范围内。
  - 键盘：FA-7 由财务会计走查（全程键盘）与组件测试覆盖；MA-9 的走查是鼠标用例，键盘证据由组件测试“只用键盘”一例承担（Tab 到字段、输入、Tab 到 ✦ 并按 Enter 打开面板、Esc 关闭后焦点回到 ✦；不用鼠标事件）。
- **可读性适用范围**，同 D940 ⑤：按 [`design/roadmap.md`](../roadmap.md) 可读性完成定义（第 89–96 行，唯一口径）：本 PR 所有新写和改动的产品代码、测试、走查支持文件与脚本都适用，沿用常设门槛：**文件 ≤ 250 行、函数 ≤ 80 行**（不计空行与只有注释的行）、**嵌套 ≤ 3 层**。PR 列出新写或改动的文件中最长的三个文件与三个函数，及其行数与最大嵌套。走查慢测文件的 ≤ 250 行（D926 ⑤）同属此门槛。
- **打包口径**：单项预算按本 PR **实际 base → head** 的 bundle-measure 计；表中括号里的字节数是 `101dd8f` 参考值。累计预算按 `101dd8f` → 最终 head 计，由后合并的 FAMA-19 报告。PANEL-01 只改面板 CSS，若先合并，其增量计入共用面板累计，另列一行，不占本两项的 +400 B。
- **两层口径**，先例 D904 ①：中间计算一律用 BigInt 精确有理数，不舍入；只在展示层对每个值各舍入一次（四舍五入、远离零）。验收断言写明比较的是精确层还是展示层。

## FAMA-18 应收款项坏账准备（FA-7）

**来由**：教材用备抵法核算应收款项减值：期末按账龄把应收余额分组，各组乘以估计损失率，得出坏账准备应有的期末余额；再与调整前的坏账准备余额比较，差额就是本期应计提（或转回）的金额。所依教材：OpenStax V1 第 9 章 Accounting for Receivables（Balance Sheet Aging of Receivables Method）；初级 第三章 流动资产（应收款项减值）；CPA《会计》金融工具章（预期信用损失、应收款项的简化方法）。

**与业务功能的边界**：系统已有账龄表（M1，`/trade-reports`），但不估计损失、不计提。本项只是**教学计算器**：学员手工录入各账龄组余额与损失率、调整前的坏账准备余额。不读公司账簿、不读账龄表、不生成凭证。从账龄表直接带入数据、生成计提凭证留作下个 Sprint 候选。

**设计**，见 D944：
- 新页面 `/bad-debt-allowance`（`web/src/receivables/BadDebtAllowance.tsx`，新目录 `web/src/receivables/`）。
  - 导航放“总账与结账”组（`shell.nav.ledger`）末尾、银行存款余额调节表之后。
  - 名称：“坏账准备（账龄分析法）”（en “Bad debt allowance (aging method)”）。
  - `?sample=FA-7` 预填深链。
- **输入**：
  - 账龄组 1–8 行，每行三个字段：

    | 键 | 中文 | 规则 |
    | --- | --- | --- |
    | `label` | 账龄组名称 | 1–40 个 UTF-16 码元；去掉首尾空白后不能为空 |
    | `balance` | 应收余额 | 金额 0 ≤ x ≤ 1,000,000,000,000，最多 2 位小数 |
    | `rate` | 估计损失率（%） | 0 ≤ x ≤ 100，最多 2 位小数 |

  - `existingAllowance`：调整前坏账准备余额。贷方余额为正；借方余额（本期核销超过原有准备）为负。−1,000,000,000,000 ≤ x ≤ 1,000,000,000,000，最多 2 位小数。
- **计算**（纯函数 `calculateBadDebtAllowance`，与 schema 同在 `core/src/contracts/bad-debt-allowance.ts`）：
  - 每组估计损失 = 应收余额 × 损失率 ÷ 100（精确层）。
  - 应收余额合计 = Σ 应收余额。
  - 坏账准备应有余额 = Σ 每组估计损失（精确层求和，展示层舍入一次）。
  - 本期调整 = 应有余额 − 调整前余额（精确层）。
    - \> 0：`direction: "provision"`，计提。分录预览：借 信用减值损失，贷 坏账准备（en: Dr Bad debt expense, Cr Allowance for doubtful accounts）。
    - < 0：`direction: "reversal"`，转回，金额取绝对值。分录预览：借 坏账准备，贷 信用减值损失。
    - = 0：`direction: "none"`，金额 0.00，页面显示“无需调整”，不显示分录。
  - 应收款项账面价值 = 应收余额合计 − 应有余额。
  - 准备占应收比例 = 应有余额 ÷ 应收余额合计 × 100，展示 2 位小数。应收余额合计为 0 时为 `{ status: "notApplicable", reason: "noReceivables" }`，页面显示“应收余额为 0，不适用”（en “No receivables; not applicable”）。
  - 分录只是页面上的文字预览，不写入账簿。
- **不适用与错误**（各一条规则，不加开关）：
  - 账龄组为 0 行或超过 8 行 → 整组 `invalid`，错误 `buckets_out_of_range`。
  - 损失率不要求随账龄递增；不递增是有效输入（教学上可由 AI 解读指出）。
- **两层口径**：
  - 每组估计损失、应有余额、本期调整、账面价值在精确层都是有限小数，展示层各舍入一次到 2 位。
  - 页面注明“各项四舍五入，合计按未舍入值计算”。

**FA-7 样例与手算预期**（“一家批发企业的年末坏账准备”，自编）：

| 账龄组 | 应收余额 | 损失率 | 估计损失（精确） | 估计损失（展示） |
| --- | --- | --- | --- | --- |
| 未逾期 | 180,000.00 | 1.50% | 2,700 | 2,700.00 |
| 逾期 1–30 天 | 64,250.00 | 3.00% | 1,927.5 | 1,927.50 |
| 逾期 31–90 天 | 23,333.40 | 7.50% | 1,750.005 | 1,750.01 |
| 逾期 91–180 天 | 9,876.55 | 20.00% | 1,975.31 | 1,975.31 |
| 逾期 180 天以上 | 4,117.70 | 45.00% | 1,852.965 | 1,852.97 |

- 应收余额合计 281,577.65。
- 坏账准备应有余额：精确 10,205.78，展示 10,205.78。
- 调整前余额 6,800.00（贷方）→ 本期计提 3,405.78。分录预览：借 信用减值损失 3,405.78，贷 坏账准备 3,405.78。
- 账面价值 271,371.87；准备占应收比例 3.62%。
- **两层对照**：五组展示值相加为 10,205.79，而应有余额（精确层求和后舍入）为 10,205.78。测试同时断言两者并注明层；页面合计行显示 10,205.78。
- **对照用例**（自编，账龄组不变）：
  - 转回：调整前余额 12,000.00 → `reversal`，1,794.22。
  - 借方余额：调整前余额 −500.00 → `provision`，10,705.78。
  - 无需调整：调整前余额 10,205.78 → `none`，0.00。
  - 零应收：一行，余额 0.00、损失率 5.00%，调整前余额 0.00 → 应有余额 0.00、`none`、比例 `notApplicable`/`noReceivables`。

**解读范围 `badDebtAllowance`**：
- 上下文接口 `BadDebtAllowanceContext` 放新文件 `core/src/application/ai-interpret-scopes/bad-debt-allowance.ts`，同形 `{ scope, teaching, language, inputs, result }`。
- `inputs` 就是请求中通过 `badDebtAllowanceInputSchema` 的原文。`result` 由服务端用 `calculateBadDebtAllowance` 重算；请求夹带 `result` 返回 400。
- 不发公司数据。
- `result` 的固定键，以 FA-7 为例（展示层字符串，不带千分位）：

  ```json
  "result": {
    "status": "value",
    "buckets": [
      { "label": "未逾期", "balance": "180000.00", "rate": "1.50", "estimatedLoss": "2700.00" },
      { "label": "逾期 1–30 天", "balance": "64250.00", "rate": "3.00", "estimatedLoss": "1927.50" },
      { "label": "逾期 31–90 天", "balance": "23333.40", "rate": "7.50", "estimatedLoss": "1750.01" },
      { "label": "逾期 91–180 天", "balance": "9876.55", "rate": "20.00", "estimatedLoss": "1975.31" },
      { "label": "逾期 180 天以上", "balance": "4117.70", "rate": "45.00", "estimatedLoss": "1852.97" }
    ],
    "totalReceivables": "281577.65",
    "requiredAllowance": "10205.78",
    "existingAllowance": "6800.00",
    "adjustment": { "direction": "provision", "amount": "3405.78" },
    "netReceivables": "271371.87",
    "allowanceRatio": { "status": "value", "value": "3.62" }
  }
  ```

- 零应收时 `allowanceRatio` 为 `{ "status": "notApplicable", "reason": "noReceivables" }`。输入不合规时 `result` 为 `{ "status": "invalid", "issues": [...] }`。键名与顺序以此为准。
- 演示回答（`infra/src/demo-ai-bad-debt-allowance.ts`）：引用“10205.78”“3405.78”“271371.87”，并说明应有余额与本期计提不是同一个数。转回时引用“转回”与金额；无需调整时说明“应有余额与调整前余额相等”。教学模式开启时说明备抵法的原理（先估计、后核销，核销不影响损益），并对照：初级教材的科目“信用减值损失”，OpenStax 的 “Bad Debt Expense”；直接转销法不符合准则要求。

**工具输入边界**（D900）：
- 字段规则 `badDebtAllowanceFieldIssue`（逐字段）；整组规则 `badDebtAllowanceIssues`（`buckets_out_of_range`）只在核心执行。都在 `core/src/contracts/bad-debt-allowance.ts`，三层分工按“共同规则”。
- 行数分层（先例 D935 ⑥）：核心判定 1–8 行；严格请求 schema 的 `buckets` 数组上限 16 行。9–16 行通过 schema、返回 200、结果 `invalid`/`scope_too_large`，拒绝不截断；17 行返回 400；0 行通过 schema、返回 200、结果 `invalid`（`buckets_out_of_range`）。
- 每个边界三层各测 N 与 N+1：
  - 名称 40 与 41 个码元（含一个代理对字符：39 个汉字 + 1 个 emoji = 41 码元 → 拒绝）；全空白名称拒绝；
  - 余额上限与上限加 0.01、2 与 3 位小数、0 与 −0.01；
  - 损失率 100 与 100.01、0 与 −0.01、2 与 3 位小数；
  - 调整前余额正负上限与越界 0.01。
- 发送：输入、计算结果。不发送：公司名称、科目、凭证、往来单位、账龄表数据。

### 冲突域

- core：
  - 新 `contracts/bad-debt-allowance.ts`；
  - `core/package.json` 子路径与 `scripts/check-boundaries.mjs` 映射（只追加）；
  - 新 `ai-interpret-scopes/bad-debt-allowance.ts`；
  - 解读登记、范围枚举、`contracts/ai-interpret.ts` 与 `contracts/ai-interpret-request.ts`（只追加 `badDebtAllowance` 成员）、OpenAPI（只追加）；
  - **教材契约**（`TextbookRoute` 与 `contracts/demo-textbook.ts` 路由枚举，唯一修改者，一次加入两个路由）；
  - `textbook/`（追加 FA-7）。
- infra：
  - 新演示模板 `demo-ai-bad-debt-allowance.ts`，`demo-ai-scripts.ts` 只追加一环；
  - 新 `infra/test/http/ai-interpret-fa-s42.test.ts`；
  - 新 `textbook-walkthrough-samples.ts`（再导出，腾行）与 `textbook-walkthrough-fa7.ts`；
  - 走查慢测（合并六条导入；加一个名字与一次调用）。
- docs：`docs/user/teaching-samples.md` 追加 FA-7 行与样例数说明。
- web：
  - 新 `receivables/BadDebtAllowance.tsx`、`bad-debt-allowance-labels.ts`、`use-bad-debt-allowance.ts`；
  - `App.tsx`（只追加一项路由与导航）；
  - `interpret-labels.ts`（只追加）。
  - 复用 `management/company-page.tsx` 与 `page-text.ts`，不复制。
- 不碰：`ai-interpret.css` 与面板组件（归 PANEL-01）、账龄表页与 `trade-reports` 端点、迁移。

### 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | FA-7 手算常数：<br>• 上表每组估计损失（展示层）；<br>• 应收合计 281,577.65、应有余额 10,205.78、计提 3,405.78、账面价值 271,371.87、比例 3.62%（展示层）；<br>• 两层对照：五组展示值之和 10,205.79 ≠ 应有余额 10,205.78（断言注明层）；<br>• 四个对照用例（转回、借方余额、无需调整、零应收）每个键 | 单元测试 + 场景测试 | Linux CI | 新增 `core/test/application/bad-debt-allowance.test.ts`、`infra/test/scenarios/textbook/fa7-bad-debt-allowance.test.ts` |
| 2 | 边界：<br>• 1 行与 8 行可算；0 行与 9 行 → `buckets_out_of_range`；<br>• 损失率不递增的输入可算、不报错；<br>• 余额与损失率都取上限、8 行时不溢出、不丢精度；<br>• 调整前余额取正负上限时本期调整精确 | 单元测试 | Linux CI | 同 1 |
| 3 | 页面：<br>• 深链 `?sample=FA-7` 预填并显示结果与分录预览；<br>• 计提、转回、无需调整三种状态的文字与分录方向正确，转回金额显示为正数并标“转回”；<br>• 零应收时比例格显示“应收余额为 0，不适用”，不显示 0.00%；<br>• 可增删账龄组行，达到 8 行时“添加”按钮禁用并有说明；<br>• 错误显示在出错的字段旁，并由 `role="alert"` 朗读；<br>• 中英、红绿；缺键测试；<br>• 只用键盘一例：Tab 到字段、输入、Tab 到 ✦ 并按 Enter 打开面板，Esc 关闭后焦点回到 ✦；<br>• 字段边界 N/N+1 | 组件测试 | Linux CI | 新增 `web/test/bad-debt-allowance.test.tsx` |
| 4 | 解读：<br>• 服务端上下文 `result` 与上面 FA-7 JSON 逐键、逐值相等（服务端重算）；<br>• 请求夹带 `result` 字段返回 400；<br>• 同一输入下页面每格与该 JSON 一致；<br>• 0 行、9–16 行各返回 200 且 `invalid`（9–16 行为 `scope_too_large`），17 行返回 400；<br>• 零应收输入返回 200，`allowanceRatio` 为 `notApplicable`/`noReceivables`；<br>• 字段边界在 HTTP 层 N 通过、N+1 返回 400；<br>• 多余字段返回 400 | HTTP 测试（`aiHttpFixture`） | Linux CI | 新增 `ai-interpret-fa-s42.test.ts` |
| 5 | 演示回答引用“10205.78”“3405.78”“271371.87”（中英各一）；转回输入下引用“转回”与“1794.22”；教学模式关闭时无“会计原理” | 单元测试 | Linux CI | 新增 |
| 6 | 零写入：解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 4 |
| 7 | 走查（财务会计用例，中文、红色、只用键盘）：<br>• 从公司页清单经 Tab 与 Enter 打开 FA-7，页面显示 10,205.78 与 3,405.78；<br>• ✦ 解读引用“3405.78”；<br>• 真实 Chrome 390 px：页面无横溢；账龄组表滚动容器先断言 `scrollWidth > clientWidth`，滚到最右后断言 `scrollLeft` 变大，再断言首列（账龄组名称）单元格仍可见；<br>• 慢测文件先腾行（六条导入合为一条），PR 写明腾行前后行数；<br>• 用例 ≤ 90 s，附前后耗时 | 走查慢测 | Linux CI | `textbook-walkthrough-fa7.ts` |
| 8 | 教材契约：两个新路由被接受，枚举外路由仍被拒绝；目录条数断言更新为 15 | 单元测试 | Linux CI | 契约测试 |
| 9 | 打包：按下表，附 bundle-measure 结果（本 PR 实际 base → head） | bundle-measure | Linux CI | PR |

### 性能考虑

纯计算，最多 8 行的有理数加乘，常数时间。无数据库读取；解读沿用通用 Bench。

### 预期 bundle 增长（参考值取自 run 47596614129）

| 项 | 预算 |
| --- | --- |
| 首屏（152,650 B） | ≤ +120 B（新路由一项与导航文案） |
| 受影响路由 | • 新路由 `src/receivables/BadDebtAllowance.tsx` 合计 ≤ 20,480 B；<br>• 公司页（14,572 B）≤ +128 B（契约枚举两个新值）；<br>• 其余路由 ±0 |
| 共用解读面板与 `InterpretButton` | `_interpret-button.js` 计入新路由合计；共用解读面板块 ≤ +400 B |
| 共享契约块 | 只追加 `contracts/ai-interpret.ts` 的轻量成员；严格 schema 只在 `ai-interpret-request.ts`，不进首屏与 `_interpret-button.js` |
| 自动加载的闭包 | 不适用 |

### 可读性

- 页面上方一句话说明账龄分析法：“按账龄分组估计损失，算出坏账准备应有余额，与调整前余额比较得出本期计提或转回。”
- 输入分两块：账龄组表（名称、余额、损失率），调整前坏账准备余额（旁注“借方余额填负数”）。
- 结果分三块：各组估计损失与合计（表格）；本期调整（大号数字 + “计提 / 转回 / 无需调整”文字，不只靠正负号或颜色表达方向）；分录预览（两行借贷，注明“仅预览，不记账”）。
- 账面价值与准备比例放在结果末尾一行。
- 教学模式开启时，结果下的“会计原理”解释应有余额与本期计提的区别、借方余额为什么计提更多。
- 数字右对齐、千分位。390 px 下账龄组表横向滚动、首列固定。

### R3 与迁移

**R3**：需要（界面）。证据：中、英各一张结果；转回一张；零应收一张；`buckets_out_of_range` 错误一张；AI 解读面板一张；红绿主题各一张。

**迁移**：不加。

## FAMA-19 特殊订单决策（MA-9）

**来由**：短期经营决策的核心是差量分析：只比较“接受”与“不接受”之间有差别的收入与成本。固定成本不受影响，是无关成本；订单挤占正常销售时，失去的边际贡献是机会成本。所依教材：OpenStax V2 第 10 章 Short-Term Decision Making（Special Order Decisions）；人大《管理会计学》短期经营决策章；CPA《财务成本管理》短期经营决策章（特殊订单是否接受）。系统没有任何短期决策的计算或演示。

**设计**，见 D945：
- 新页面 `/management/special-order`（`web/src/management/SpecialOrder.tsx`）。
  - 导航放“报表与分析”组（`reports.group`）、分步法之后。
  - 名称：“特殊订单决策”（en “Special order decision”）。
  - `?sample=MA-9` 预填深链。
- **假设**（页面注明）：单一产品；单位变动成本在产能内不变；固定成本在产能内不变（与是否接受订单无关）；订单必须整单接受；超出剩余产能的部分挤占正常销售。
- **输入**：八个固定字段，没有行数组。

  | 键 | 中文 | 规则 |
  | --- | --- | --- |
  | `capacityUnits` | 正常生产能力 | 整数 0 ≤ x ≤ 1,000,000,000 |
  | `regularUnits` | 正常销量 | 同上 |
  | `regularPrice` | 正常单价 | 金额 0 ≤ x ≤ 1,000,000,000,000，最多 2 位小数 |
  | `unitVariableCost` | 单位变动成本 | 同上 |
  | `fixedCost` | 固定成本总额 | 同上 |
  | `orderUnits` | 特殊订单数量 | 整数 0 ≤ x ≤ 1,000,000,000 |
  | `orderPrice` | 特殊订单单价 | 金额，同上 |
  | `specificFixedCost` | 专属成本（为该订单新增的固定成本） | 金额，同上 |

- **计算**（纯函数 `calculateSpecialOrder`，与 schema 同在 `core/src/contracts/special-order.ts`）：
  - 剩余产能 = 正常生产能力 − 正常销量。
  - 被挤占的正常销量 = max(0, 订单数量 − 剩余产能)。
  - 差量：
    - 差量收入 = 订单数量 × 订单单价；
    - 差量变动成本 = 订单数量 × 单位变动成本；
    - 专属成本；
    - 机会成本 = 被挤占的正常销量 × (正常单价 − 单位变动成本)，即失去的边际贡献。正常单位边际贡献为负时机会成本为负（挤占亏损销售反而少亏），照公式算，页面说明“为负表示挤占的正常销售本来就亏损”；
    - 差量利润 = 差量收入 − 差量变动成本 − 专属成本 − 机会成本。
  - 决定：差量利润 > 0 → `accept`；< 0 → `reject`；= 0 → `indifferent`（“接受与否利润相同”）。
  - 最低可接受单价 = (差量变动成本 + 专属成本 + 机会成本) ÷ 订单数量（精确有理数，展示 2 位小数）。
  - 利润对照（显示固定成本是无关成本）：不接受时利润 = 正常销量 × (正常单价 − 单位变动成本) − 固定成本；接受时利润 = 不接受时利润 + 差量利润；两栏的固定成本相同。
- **不适用与错误**（各一条规则，不加开关）：
  - 正常销量 > 正常生产能力 → 整组 `invalid`，错误 `regular_exceeds_capacity`。
  - 订单数量为 0 → 整组 `invalid`，错误 `zero_order_units`。
  - 订单数量 > 正常生产能力（挤占量将超过正常销量）→ 整组 `invalid`，错误 `order_exceeds_capacity`。
- **两层口径**：差量各项与利润都是两位小数的整数倍，精确层与展示层相同；只有最低可接受单价是有理数，展示层舍入一次。页面注明“最低可接受单价已四舍五入”。

**MA-9 样例与手算预期**（“一家家具厂的特殊订单”，自编）：
- 正常生产能力 10,000 件；正常销量 8,500 件，单价 300.00；单位变动成本 180.00；固定成本 600,000.00。
- 特殊订单 2,100 件，单价 220.00；专属成本（专用模具）15,000.00。

| 项 | 金额 |
| --- | --- |
| 剩余产能 / 被挤占的正常销量 | 1,500 件 / 600 件 |
| 差量收入 | 462,000.00 |
| 差量变动成本 | 378,000.00 |
| 专属成本 | 15,000.00 |
| 机会成本（600 × 120.00） | 72,000.00 |
| 差量利润 | −3,000.00 |
| 决定 | 拒绝（`reject`） |
| 最低可接受单价 | 精确 465,000 ÷ 2,100；展示 221.43 |
| 利润：不接受 / 接受（固定成本都为 600,000.00） | 420,000.00 / 417,000.00 |

- 教学要点：订单单价 220.00 高于单位变动成本 180.00，看似有利；但订单超出剩余产能 600 件，失去的边际贡献 72,000.00 使差量利润为负。
- **两层对照**：最低可接受单价展示 221.43；用展示值回算 221.43 × 2,100 = 465,003.00 ≠ 465,000.00。测试同时断言两者并注明层。
- **对照用例**（自编，其余不变）：
  - 不挤占：订单 1,500 件 → 被挤占 0、机会成本 0.00、差量利润 45,000.00、`accept`、最低单价 190.00、接受时利润 465,000.00。
  - 无差别：订单 2,000 件、单价 217.50 → 被挤占 500、机会成本 60,000.00、差量利润 0.00、`indifferent`、最低单价 217.50。
  - 负边际贡献：正常单价 170.00、订单 2,100 件 → 机会成本 −6,000.00，差量利润 75,000.00，`accept`。
  - 三条整组规则各一例。

**解读范围 `specialOrder`**：
- 上下文接口 `SpecialOrderContext` 放新文件 `core/src/application/ai-interpret-scopes/special-order.ts`，同形 `{ scope, teaching, language, inputs, result }`。
- `inputs` 就是请求中通过 `specialOrderInputSchema` 的原文。`result` 由服务端用 `calculateSpecialOrder` 重算；请求夹带 `result` 返回 400。
- 不发公司数据。
- `result` 的固定键，以 MA-9 为例（展示层字符串，不带千分位）：

  ```json
  "result": {
    "status": "value",
    "spareCapacity": "1500",
    "displacedUnits": "600",
    "incremental": {
      "revenue": "462000.00",
      "variableCost": "378000.00",
      "specificFixedCost": "15000.00",
      "opportunityCost": "72000.00",
      "profit": "-3000.00"
    },
    "decision": "reject",
    "minimumPrice": "221.43",
    "profit": { "fixedCost": "600000.00", "withoutOrder": "420000.00", "withOrder": "417000.00" }
  }
  ```

- 输入不合规时 `result` 为 `{ "status": "invalid", "issues": [...] }`。键名与顺序以此为准。
- 演示回答（`infra/src/demo-ai-special-order.ts`）：引用“-3000.00”“72000.00”“221.43”，说明拒绝的原因是机会成本。`accept` 与 `indifferent` 各有对应句式。教学模式开启时说明相关成本与无关成本：固定成本 600000.00 在两栏相同，不影响决定。

**工具输入边界**（D900）：
- 字段规则 `specialOrderFieldIssue`（逐字段）；整组规则 `specialOrderIssues`（`regular_exceeds_capacity`、`zero_order_units`、`order_exceeds_capacity`）只在核心执行。都在 `core/src/contracts/special-order.ts`，三层分工按“共同规则”。
- 每个边界三层各测 N 与 N+1：
  - 数量上限与上限加 1、整数与 0.5（小数拒绝）、0 与 −1；
  - 金额上限与上限加 0.01、2 与 3 位小数、0 与 −0.01。
- 没有行数组，不设行数上限。请求体由固定字段与 `z.string().max(40)` 限制大小；多余字段 → 400。
- 整组规则对照：三条各一例，都通过 schema、返回 200 且结果 `invalid`（schema 不判定）。字段 N+1 返回 400。
- 发送：输入、计算结果。不发送：公司名称、科目、凭证、往来单位。

### 冲突域

- core：
  - 新 `contracts/special-order.ts`；
  - `core/package.json` 子路径与 `scripts/check-boundaries.mjs` 映射（只追加）；
  - 新 `ai-interpret-scopes/special-order.ts`；
  - 解读登记、范围枚举、`contracts/ai-interpret.ts` 与 `contracts/ai-interpret-request.ts`（只追加 `specialOrder` 成员）、OpenAPI（只追加）；
  - `textbook/`（追加 MA-9）。
- infra：
  - 新演示模板 `demo-ai-special-order.ts`，`demo-ai-scripts.ts` 只追加一环；
  - 新 `infra/test/http/ai-interpret-ma-s42.test.ts`；
  - 新 `textbook-walkthrough-ma9.ts`；再导出文件与走查慢测各加一个名字、慢测加一次调用。
- docs：`docs/user/teaching-samples.md` 追加 MA-9 行与样例数说明（rebase 到 FAMA-18 的改动之后）。
- web：
  - 新 `management/SpecialOrder.tsx`、`special-order-labels.ts`、`use-special-order.ts`；
  - `App.tsx`（只追加一项）；首屏处理按 D949 预先定好：
    - 首屏只新增四样：一行默认导出的懒加载注册 `lazy(() => import("./management/SpecialOrder.tsx"))`、一个 `NavLink`、一个 `Route`（`Suspense` 回退沿用 `master.loading`）、`ui/labels.ts` 中英各一条导航文案（短键 `shell.specialOrder`）；
    - 页面、hook、页面文案、契约与解读文案全部留在懒加载块内；首屏不得新增 import，也不得引用 `core` 契约的值；
    - 沿用 #680 的做法：页面默认导出；导入顺序与同组的 `ProcessCosting` 一致，使预加载列表可被 gzip 复用；
    - 不得为凑预算缩短用户可见的导航文案、删除无障碍属性或改动其他首屏代码；超过 +150 B 即停下报 TL，不自行放宽；
  - `interpret-labels.ts`（只追加）。
  - 复用 `management/company-page.tsx` 与 `page-text.ts`，不复制。
- 不碰：教材契约（由 FAMA-18 一并加入 `/management/special-order`，本项在其后 rebase 合并）、`ai-interpret.css` 与面板组件、其他管理会计页面与端点、迁移。

### 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | MA-9 手算常数：<br>• 上表每格（展示层字符串）；<br>• 两层对照 221.43 × 2,100 = 465,003.00 ≠ 465,000.00（断言注明层）；<br>• 利润对照两栏固定成本相同，接受时利润 − 不接受时利润 = 差量利润（精确层）；<br>• 三个对照用例（不挤占、无差别、负边际贡献）每个键 | 单元测试 + 场景测试 | Linux CI | 新增 `core/test/application/special-order.test.ts`、`infra/test/scenarios/textbook/ma9-special-order.test.ts` |
| 2 | 边界：<br>• 订单数量 = 剩余产能时被挤占 0；多 1 件时被挤占 1；<br>• 订单数量 = 正常生产能力时可算；多 1 件 → `order_exceeds_capacity`；<br>• 正常销量 = 产能可算；多 1 件 → `regular_exceeds_capacity`；<br>• 订单 0 → `zero_order_units`；<br>• 所有字段取上限时不溢出、不丢精度 | 单元测试 | Linux CI | 同 1 |
| 3 | 页面：<br>• 深链 `?sample=MA-9` 预填并显示差量表、决定与利润对照；<br>• 决定用文字（“接受 / 拒绝 / 无差别”）加图标表示，不只靠颜色；<br>• 机会成本为负时显示说明文字；<br>• 利润对照两栏的固定成本行相同并标“无关成本”；<br>• 错误显示在出错的字段旁，并由 `role="alert"` 朗读；<br>• 中英、红绿；缺键测试；<br>• 只用键盘一例（同共同规则）；<br>• 字段边界 N/N+1 | 组件测试 | Linux CI | 新增 `web/test/special-order.test.tsx` |
| 4 | 解读：<br>• 服务端上下文 `result` 与上面 MA-9 JSON 逐键、逐值相等（服务端重算）；<br>• 请求夹带 `result` 字段返回 400；<br>• 同一输入下页面每格与该 JSON 一致；<br>• 三条整组规则各返回 200 且 `invalid`；<br>• 字段边界在 HTTP 层 N 通过、N+1 返回 400；<br>• 多余字段返回 400 | HTTP 测试（`aiHttpFixture`） | Linux CI | 新增 `ai-interpret-ma-s42.test.ts` |
| 5 | 演示回答引用“-3000.00”“72000.00”“221.43”（中英各一）；不挤占输入下引用“接受”与“45000.00”；教学模式关闭时无“会计原理” | 单元测试 | Linux CI | 新增 |
| 6 | 零写入：解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 4 |
| 7 | 整合验收（见“共同规则”）：<br>• 目录严格解析 16 项、顺序正确；<br>• 管理会计用例从清单用鼠标打开 MA-9，页面显示 −3,000.00 与“拒绝”，✦ 解读引用“72000.00”；<br>• MA-9 在真实 Chrome 390 px 下：页面无横溢；利润对照表滚动容器先断言 `scrollWidth > clientWidth`，滚到最右后断言 `scrollLeft` 变大，再断言首列单元格仍可见；<br>• 两个用例各 ≤ 90 s；<br>• 慢测文件 ≤ 250 行 | HTTP 测试 + 走查慢测 | Linux CI | rebase 到 FAMA-18 之后 |
| 8 | 打包：按下表，附 bundle-measure 结果（单项按本 PR 实际 base → head）；同时报告首屏、共用解读面板、公司页 `101dd8f` → 本 PR head 的累计增量（≤ +270 B、≤ +800 B、≤ +128 B；PANEL-01 若已合并，其面板增量另列）；首屏按 D949：单项 ≤ +150 B，并在 PR 中列出首屏新增的全部源码行，证明只有 D949 ① 允许的注册项 | bundle-measure | Linux CI | PR |

### 性能考虑

纯计算，固定八个字段的有理数运算，常数时间。无数据库读取；解读沿用通用 Bench。

### 预期 bundle 增长（参考值取自 run 47596614129）

| 项 | 预算 |
| --- | --- |
| 首屏（152,650 B） | ≤ +150 B（D949：只含懒加载注册一行、导航一项、路由一项与中英导航文案各一条）；`101dd8f` → 最终 head 与 FAMA-18 累计 ≤ +270 B |
| 受影响路由 | • 新路由 `src/management/SpecialOrder.tsx` 合计 ≤ 20,480 B；<br>• 公司页单项 ±0（不改契约）；`101dd8f` → 最终 head 累计 ≤ +128 B；<br>• 其余路由 ±0 |
| 共用解读面板与 `InterpretButton` | `_interpret-button.js` 计入新路由合计；共用解读面板块 ≤ +400 B，与 FAMA-18 累计 ≤ +800 B |
| 共享契约块 | 同 FAMA-18 |
| 自动加载的闭包 | 不适用 |

### 可读性

- 页面上方一句话说明差量分析：“只比较接受与不接受之间有差别的收入和成本。”
- 输入分两块：正常经营（产能、销量、单价、单位变动成本、固定成本），特殊订单（数量、单价、专属成本）。
- 结果分三块：
  - 差量表：差量收入、差量变动成本、专属成本、机会成本、差量利润，每行一句口径说明；
  - 决定：大号文字“接受 / 拒绝 / 无差别”与最低可接受单价；
  - 利润对照：不接受、接受两栏，固定成本行标“无关成本”。
- 被挤占销量大于 0 时，在差量表上方用一句话提示“订单超出剩余产能 N 件，挤占正常销售”。
- 教学模式开启时，“会计原理”解释相关成本、机会成本与无关成本。
- 数字右对齐、千分位。390 px 下利润对照表横向滚动、首列固定。

### R3 与迁移

**R3**：需要（界面）。证据：中、英各一张结果（拒绝）；接受一张；无差别一张；`order_exceeds_capacity` 错误一张；AI 解读面板一张；红绿主题各一张。

**迁移**：不加。

## 不在范围

- 从账龄表带入余额、按公司数据计提、生成坏账准备凭证；坏账核销与收回已核销的应收款；按销售百分比法（利润表法）估计坏账。
- 自制或外购、亏损产品是否停产、限制资源下的产品组合等其他短期决策（下个 Sprint 候选）；多产品、产能可扩张的特殊订单。
- 解读面板的布局（归 PANEL-01）；账簿报表页、账龄表页本身的改动。

## 设计自查

- 简单：每个样例一份数据、一条场景测试、一个 AI 触点；两项都不加迁移、不加写路径、不加端点。
- 一致：两个计算器沿用 FA-6、MA-8 的页面骨架、三层边界与解读形状；FA-7 的方向文字与分录预览写明口径；MA-9 的假设与教材一致并在页面注明。
- 性能先于实现：两项都是纯计算，不加查询；打包按 run 47596614129 的 base 给出预算，并写明累计口径。
- 走查慢测已在 248 行，先腾行再追加，写进 FAMA-18 的验收。
