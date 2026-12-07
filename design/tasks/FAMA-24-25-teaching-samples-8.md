# FAMA-24..25 第八批教学样例：限制资源下的产品组合、利润分配与留存收益（S45）

- Sprint：[S45](S45.md) 第 2、3 项（D987、D988）。依据：[FAMA 教学场景](FAMA-teaching-scenarios.md) §1 的基础章范围与 §2.1 的样例表。
  - 管理会计短期经营决策已有特殊订单（MA-9）、自制或外购（MA-10）、亏损产品是否停产（MA-11）。“限制资源下的产品组合”是同一章最后一个基础练习，D976 列为本 Sprint 候选。
  - 财务会计所有者权益一章没有演示：FA-1 只在结账时把损益结转到留存收益，不讲弥补亏损、提取盈余公积与向投资者分配。
  - 两项都不需要用户决定、不加迁移，用纯计算即可跑通。利润分配只做计算与分录预览，不记账，不涉及 OQ-08。
- 基线：main `6368215`。打包基线：Linux bundle-measure run [47872011211](https://github.com/lingshf/ai-native-erp/actions/runs/47872011211)（base = head = `6368215`，masked gzip-9），首屏 153,237 B（原始 504,365 B），公司页路由 15,690 B，共用解读面板路由 18,027 B，`_interpret-button.js` 583 B。
- 数据规则同 FAMA §1：样例全部自编，只记来源类型与教材章名，不复制教材文字与数字。
- 两项都**不加迁移**。任何一项实现中发现需要迁移或索引，停下报 PO 与 TL，不擅自加（D685）。

## 共同规则（D992）

沿用 [FAMA-22..23 共同规则](FAMA-22-23-teaching-samples-7.md#共同规则d978)（D978）及其引用的 D957、D946 全部条款：样例登记只追加、三层输入边界、纯计算放 `core/src/contracts/`、AI 触点界面可见、390 px 三步断言与键盘证据、可读性常设门槛、两层口径、预填作为初始状态。下面只写本批不同或新增的部分。

- **样例登记**：新增 `packages/core/src/textbook/ma12-product-mix.ts`、`fa10-profit-appropriation.ts`；手算引用数各放同级新文件 `figures-ma12.ts`、`figures-fa10.ts`；`catalogue.ts`（245 行）、`index.ts` 各追加一项。两个都是计算器样例（`kind: "calculator"`，`host: null`）。手算预期是常量（D841）。`catalogue.ts` 两项追加后若超过 250 行，由 FAMA-24 先把目录数组按 FA / MA 纯搬移拆成两个文件（文本不变，PR 附 `git diff --color-moved=plain`），FAMA-25 只追加。
- **教材契约：单一变更点，归 FAMA-24**（同 D946、D957、D978）。`TextbookRoute`（`core/src/textbook/catalogue.ts`）与 `textbookSampleSchema.route`（`core/src/contracts/demo-textbook.ts`）两处同改：
  - **FAMA-24 一次加入两个路由** `/management/product-mix` 与 `/profit-appropriation`；`view` 枚举不变；
  - 契约测试断言两个新路由都被接受，枚举外的路由仍被拒绝；
  - **FAMA-25 不改契约**，只追加 FA-10 的目录项；**必须在 FAMA-24 合并后 rebase 再合并**（硬性顺序，D988）。
  - 目录条数：现为 20；FAMA-24 合并后 21，两项都合并后 22。
- **`App.tsx`**：两项都在 [APP-ROUTES-01](APP-ROUTES-01-route-table.md) 合并后再合并；只在其拆出的懒加载注册、路由表与导航数据里各追加一项，不改 `App.tsx` 本身。APP-ROUTES-01 合并前只开发独占文件。
- **演示回答长度**：两项的演示文字各在 [AI-LEN-01](S45.md#ai-len-01-演示解读回答长度表测d990) 长度表追加用例：样例上下文与最大输入上下文（8 行、名称 40 码元、金额取上限）× 中英 × 教学开 / 关，≤ 1,200 字符（D990）。
- **整合验收**：由后合并的 FAMA-25 负责。
  1. HTTP 测试：`GET /api/v1/demo/textbook` 经严格 schema 解析通过，`samples` 共 22 项，最后两项是 MA-12、FA-10。
  2. 走查慢测：管理会计用例从公司页清单打开 MA-12，财务会计用例从清单打开 FA-10，两页都显示手算结果。
  3. 打包：每项只按本 PR 实际 base → head 报告单项增量；另须在 rebase 到最新 main 的待合并结果上实测首屏绝对值 ≤ 153,729 B，超出不合并；合并后 main 再复测（D988）。
- **走查慢测**：`infra/test/http/textbook-walkthrough-gui.slow.test.ts` 现 245 行。
  - 两项各在再导出文件 `textbook-walkthrough-samples.ts` 追加一行 `walkMa12` / `walkFa10`，在慢测用例里各加一次调用；新断言放同级支持文件 `textbook-walkthrough-ma12.ts`、`textbook-walkthrough-fa10.ts`。
  - MA-12 追加到管理会计用例、MA-11 之后（英文、绿色、鼠标，含 390 px 检查）；FA-10 追加到财务会计用例、FA-9 之后（中文、红色、只用键盘，含 390 px 检查；调用方式同 FA-9）。
  - 用例标题同步：管理会计用例改为 “MA-1 to MA-12”；财务会计用例在 FA-9 后加 “FA-10”。
  - 两项合并后慢测文件 ≤ 250 行；每个用例仍 ≤ 90 s（D891 ②），PR 附追加前后本机与 CI 耗时；超出时停下报 PO，不拆用例、不放宽。
- **首屏**：新页面完全懒加载。首屏只新增四样：懒加载注册一项、导航数据一项、路由表一项（回退沿用 `master.loading`）、`ui/labels.ts` 中英各一条导航文案。页面、hook、页面文案、契约与解读文案全部留在懒加载块内；首屏不得新增其他 import，不得引用 `core` 契约的值。PR 列出首屏新增的全部源码行。不得为凑预算缩短可见文案或删除无障碍属性；超出即停下报 TL。
- **导航位置**：MA-12 放“管理会计”组（`shell.nav.management`）、亏损产品是否停产之后；FA-10 放“总账”组（`shell.nav.ledger`）、坏账准备之后。
- **面板**：沿用 PANEL-01 的统一判据（D947）；本两项不为面板另加样式，走查在打开 ✦ 后追加该判据。

## FAMA-24 限制资源下的产品组合（MA-12）

**来由**：产能等资源受限时，应优先生产**单位约束资源边际贡献**最高的产品，而不是单位边际贡献最高的产品；固定成本在短期内不变，不影响排序。资源用完后，再多一小时资源可增加的边际贡献（资源的边际价值）是决定是否加班或外购产能的上限价格。所依教材：OpenStax V2 第 10 章 Short-Term Decision Making（Allocating Limited Resources）；人大《管理会计学》短期经营决策章（约束资源下的产品组合）；CPA《财务成本管理》短期经营决策章。

**设计**，见 D993：
- 新页面 `/management/product-mix`（`web/src/management/ProductMix.tsx`）。
  - 名称：“限制资源下的产品组合”（en “Product mix under a constrained resource”）；导航短键 `shell.productMix`。
  - `?sample=MA-12` 预填深链；预填作为初始状态。
- **假设**（页面注明）：只有一种约束资源（如机器工时）；各产品需求量是上限、产量取整数；单价、单位变动成本与单位耗用不随产量变化；固定成本在本期不变。
- **输入**：产品 1–8 行，每行五个字段；另有两个整组字段。

  | 键 | 中文 | 规则 |
  | --- | --- | --- |
  | `label` | 产品名称 | 1–40 个 UTF-16 码元 |
  | `unitPrice` | 单价 | 金额 0 ≤ x ≤ 1,000,000,000，最多 2 位小数 |
  | `unitVariableCost` | 单位变动成本 | 同上 |
  | `resourcePerUnit` | 单位产品耗用约束资源（小时） | 0 < x ≤ 10,000，最多 2 位小数 |
  | `maxDemand` | 最大需求量 | 整数 0 ≤ x ≤ 1,000,000 |
  | `capacity`（整组） | 可用约束资源（小时） | 0 < x ≤ 1,000,000，最多 2 位小数 |
  | `fixedCosts`（整组） | 固定成本 | 金额 0 ≤ x ≤ 1,000,000,000,000，最多 2 位小数 |

- **计算**（纯函数 `calculateProductMix`，与 schema 同在 `core/src/contracts/product-mix.ts`）：
  - 单位边际贡献 = 单价 − 单位变动成本（可为负）。
  - 单位资源边际贡献 = 单位边际贡献 / 单位耗用，按分与百分之一小时的整数做精确比较（交叉相乘，不用浮点）；展示四舍五入到 2 位。
  - 排序：单位边际贡献 > 0 的产品按单位资源边际贡献降序，相等保持输入行序；单位边际贡献 ≤ 0 的产品不参与排序、不生产，标 `negativeMargin: true`，排在最后。
  - 分配：按排序依次，产量 = min(最大需求量, floor(剩余产能 / 单位耗用))，剩余产能减去产量 × 单位耗用。
  - 合计：已用产能、闲置产能 = 产能 − 已用；总边际贡献 = Σ 产量 × 单位边际贡献；利润 = 总边际贡献 − 固定成本（可为负）。
  - 资源边际价值 `marginalValuePerHour`：排序中第一个产量 < 最大需求量的正边际贡献产品的单位资源边际贡献；全部满足需求时为 `null`（页面显示“产能有闲置，再多一小时不增加边际贡献”）。
  - 对照 `byUnitContribution`：同样的贪心分配，但按单位边际贡献降序（相等保持行序），给出各产品产量、总边际贡献、利润；差额 = 本方案利润 − 对照利润（≥ 0）。
  - 行数规则 `products_out_of_range`（1–8）只在核心；无其他整组规则。
- **样例 MA-12**（自编）：可用产能 1,000 小时，固定成本 12,000.00。

  | 产品 | 单价 | 单位变动成本 | 单位耗用（小时） | 最大需求量 | 单位边际贡献 | 单位资源边际贡献 |
  | --- | --- | --- | --- | --- | --- | --- |
  | A 台灯 | 120.00 | 70.00 | 2.50 | 300 | 50.00 | 20.00 |
  | B 风扇 | 200.00 | 120.00 | 5.00 | 150 | 80.00 | 16.00 |
  | C 插线板 | 45.00 | 25.00 | 0.80 | 500 | 20.00 | 25.00 |

  - 排序 C、A、B。C 生产 500 件，用 400 小时；A 生产 min(300, floor(600 / 2.5)) = 240 件，用 600 小时；B 0 件。
  - 总边际贡献 500 × 20 + 240 × 50 = 22,000.00；利润 10,000.00；闲置 0.00；资源边际价值 20.00（A 未满足需求）。
  - 对照（按单位边际贡献 B、A、C）：B 150 件 750 小时，A 100 件 250 小时，C 0 件；边际贡献 17,000.00，利润 5,000.00；差额 5,000.00。
- **对照用例**（单元测试与场景测试的常数）：
  1. 产能 3,000 小时：全部满足需求，已用 1,900、闲置 1,100.00；边际贡献 37,000.00、利润 25,000.00；`marginalValuePerHour: null`；对照方案相同、差额 0.00。
  2. 产能 999 小时：C 500（400 小时）、A 239（597.5 小时）、B 0，闲置 1.50；边际贡献 21,950.00、利润 9,950.00；资源边际价值 20.00。对照：B 150（750）、A 99（247.5）、C 1（0.8），闲置 0.70，边际贡献 16,970.00、利润 4,970.00；差额 4,980.00。
  3. 追加 D 行（单价 30.00、单位变动成本 32.00、单位耗用 1.00、需求 100）：D 单位边际贡献 −2.00，`negativeMargin: true`、产量 0、排在最后；其余结果与样例相同。
- **结果 JSON**（解读上下文 `result` 中的一行；金额与比率为字符串）：

  ```json
  { "label": "A 台灯", "unitContribution": "50.00", "contributionPerHour": "20.00", "rank": 2,
    "quantity": 240, "hoursUsed": "600.00", "contribution": "12000.00", "demandMet": false,
    "negativeMargin": false }
  ```

  另有 `totals`：`{ "hoursUsed": "1000.00", "idleHours": "0.00", "contribution": "22000.00", "fixedCosts": "12000.00", "profit": "10000.00", "marginalValuePerHour": "20.00" }` 与 `byUnitContribution`：`{ "quantities": [100, 150, 0], "contribution": "17000.00", "profit": "5000.00", "difference": "5000.00" }`（`quantities` 按输入行序）。输入不合规时 `result` 为 `{ "status": "invalid", "issues": [...] }`。键名与顺序以此为准。
- 演示回答（`infra/src/demo-ai-product-mix.ts`）：引用“22000.00”“10000.00”“20.00”与对照差额“5000.00”，说明按单位资源边际贡献而非单位边际贡献排序；有 `negativeMargin` 行时说明该产品不生产。教学模式开启时说明“约束资源”“单位约束资源边际贡献”与“资源的边际价值”。

**工具输入边界**（D900）：
- 字段规则 `productMixFieldIssue`（逐字段）三层共用；行数规则只在核心。请求体由固定字段、`z.string().max(40)` 与 16 行上限限制大小；多余字段 → 400。
- 每个边界三层各测 N 与 N+1：名称 40 与 41 码元、1 与 0 码元；金额上限与上限加 0.01、2 与 3 位小数；单位耗用 0.01 与 0、10,000 与 10,000.01；需求 1,000,000 与 1,000,001、整数与 1.5；行数 8 与 9（核心）、16 与 17（HTTP）。
- 发送：输入、计算结果。不发送：公司名称、科目、凭证、库存台账。

### 冲突域

- core：新 `contracts/product-mix.ts`；`core/package.json` 子路径与 `scripts/check-boundaries.mjs` 映射（只追加）；新 `ai-interpret-scopes/product-mix.ts`；解读登记、范围枚举、`contracts/ai-interpret.ts` 与 `contracts/ai-interpret-request.ts`（只追加 `productMix`）、OpenAPI（只追加）；`textbook/`（新 `ma12-product-mix.ts`、`figures-ma12.ts`，`catalogue.ts`、`index.ts` 追加；必要时目录纯搬移拆分）；**教材契约**（唯一修改者，一次加入两个路由）。
- infra：新演示模板 `demo-ai-product-mix.ts`，`demo-ai-interpret.ts` 分派只追加一行；AI-LEN-01 长度表追加用例；新 `infra/test/http/ai-interpret-ma-s45.test.ts`；新 `textbook-walkthrough-ma12.ts`；再导出文件追加一行；走查慢测加一次调用并更新用例标题。
- docs：`docs/user/teaching-samples.md` 追加 MA-12 行。
- web：新 `management/ProductMix.tsx`、`product-mix-*.ts(x)`、`use-product-mix.ts`、`product-mix.css`；APP-ROUTES-01 拆出的三个数据模块与 `ui/labels.ts`（只按“首屏”条款追加）；`web/test/App.test.tsx` 的侧栏分组用例（“管理会计”组列表与侧栏序列各追加一项）；解读文案（只追加）。
- 新测试文件在 `scripts/test-shard-weights.json` 追加权重（只追加，D821）。
- 不碰：`App.tsx` 本身、其他计算器页面、`ai-interpret.css` 与面板组件、迁移。

### 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | MA-12 手算常数：样例每格（排序表、生产计划、合计、对照）；三个对照用例每个键（含 `negativeMargin`、`marginalValuePerHour: null`、闲置 1.50 与对照 16,970.00） | 单元测试 + 场景测试 | Linux CI | 新增 `core/test/application/product-mix.test.ts`、`infra/test/scenarios/textbook/ma12-product-mix.test.ts` |
| 2 | 边界与精度：1 行与 8 行可算、0 行与 9 行 `products_out_of_range`；单位资源边际贡献相等时保持行序（专门用例：两行 20.00 / 小时）；所有金额与需求取上限、8 行时合计不溢出、不丢精度；单位耗用 0.01 时 floor 正确 | 单元测试 | Linux CI | 同 1 |
| 3 | 页面：<br>• 深链 `?sample=MA-12` 预填并显示排序表、生产计划、利润与对照四块；<br>• 不生产与未满足需求用文字加图标，不只靠颜色；<br>• 加行、删行只用键盘可完成，加行后焦点在新行首个字段；<br>• 错误显示在出错字段旁，由 `role="alert"` 朗读；<br>• 中英、红绿；缺键测试；字段边界 N/N+1 | 组件测试 | Linux CI | 新增 `web/test/product-mix.test.tsx`、`product-mix-keys.test.tsx` |
| 4 | 解读：<br>• 服务端上下文 `result` 与 MA-12 三行及 `totals`、`byUnitContribution` 逐键、逐值相等；<br>• 请求夹带 `result` 返回 400；<br>• 同一输入下页面每格与该 JSON 一致；<br>• 9–16 行返回 200 `invalid`，17 行返回 400；多余字段返回 400 | HTTP 测试（`aiHttpFixture`） | Linux CI | 新增 `ai-interpret-ma-s45.test.ts` |
| 5 | 演示回答引用“22000.00”“10000.00”“20.00”“5000.00”（中英各一）；有 D 行时提到该产品不生产；教学模式关闭时无“会计原理”；AI-LEN-01 长度表含 `productMix` 用例并通过 | 单元测试 | Linux CI | 新增；AI-LEN-01 表 |
| 6 | 零写入：解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 4 |
| 7 | 走查（E2E）：管理会计用例从公司页清单用鼠标打开 MA-12，页面显示 22,000.00 与 “C 500、A 240、B 0”，✦ 解读引用“22000.00”并满足 PANEL-01 统一判据；真实 Chrome 390 px：页面无横溢，排序表三步断言；用例 ≤ 90 s；慢测文件 ≤ 250 行 | 走查慢测 | Linux CI | 共同规则 |
| 8 | 教材契约：两个新路由被接受、枚举外路由被拒绝；目录 21 项 | 契约测试 + HTTP 测试 | Linux CI | 共同规则 |
| 9 | 打包：按下表，单项按本 PR 实际 base → head；列出首屏新增的全部源码行；待合并结果首屏 ≤ 153,729 B | bundle-measure | Linux CI | PR |

### 性能考虑

纯计算，至多 8 行；排序与分配各一次遍历，BigInt 交叉相乘比较。无数据库读取；解读沿用通用 Bench。

### 预期 bundle 增长（基线取自 run 47872011211）

| 项 | 预算 |
| --- | --- |
| 首屏（153,237 B） | ≤ +150 B（按本 PR 实际 base）；S45 总量见 D988 |
| 受影响路由 | • 新路由 `src/management/ProductMix.tsx` 合计 ≤ 20,480 B；<br>• 公司页 ≤ +128 B（教材契约两个新路由）；<br>• 其余路由 ±0 |
| 共用解读面板（路由 18,027 B）与 `_interpret-button.js` | 共用解读面板 ≤ +400 B；`_interpret-button.js` ±0 |

### 可读性

- 页面上方一句话：“资源有限时，优先生产每小时约束资源赚得边际贡献最多的产品。”
- 输入为一张可编辑表，每行一个产品；列头带口径说明（如“单位产品耗用约束资源（小时）”）；整组字段在表上方。
- 结果分四块：排序表（单位边际贡献、单位资源边际贡献、名次）；生产计划（产量、用时、是否满足需求）；利润（总边际贡献、固定成本、利润、闲置产能、资源边际价值）；对照（“按单位边际贡献排序：利润 5,000.00；按单位资源边际贡献排序：利润 10,000.00”并列，差额）。
- 教学模式开启时，“会计原理”解释约束资源、为什么固定成本不影响排序、资源边际价值的用途。
- 数字右对齐、千分位。390 px 下表格横向滚动、首列固定。

### R3 与迁移

**R3**：需要（界面）。证据：中、英各一张结果；产能有闲置一张；含不生产产品一张；字段错误一张；AI 解读面板一张；红绿主题各一张。

**迁移**：不加。

## FAMA-25 利润分配与留存收益（FA-10）

**来由**：年末本年利润转入“利润分配—未分配利润”后，先用以弥补以前年度亏损，再按比例提取法定盈余公积（累计达到注册资本一定比例后可不再提取）与任意盈余公积，剩余部分向投资者分配，余下为期末未分配利润。所依教材：OpenStax V1 第 14 章 Corporation Accounting（Retained Earnings、Dividends）；《初级会计实务》所有者权益章（留存收益）；CPA《会计》所有者权益章。中国《公司法》规定提取 10% 法定公积金、累计达注册资本 50% 以上可不再提取；本页的比例都是用户输入，10% 与 50% 只作预填参考；美国准则没有法定公积，页面注明。

**设计**，见 D994：
- 新页面 `/profit-appropriation`（`web/src/equity/ProfitAppropriation.tsx`）。
  - 名称：“利润分配与留存收益”（en “Profit appropriation and retained earnings”）；导航短键 `shell.profitAppropriation`。
  - `?sample=FA-10` 预填深链；预填作为初始状态。
- **假设**（页面注明）：以前年度亏损用本年税前利润弥补的年限与税务处理不在本页；用盈余公积弥补亏损、转增资本与股票股利不在本页；“应付股利”是本年宣告的现金股利。
- **输入**：八个固定字段。

  | 键 | 中文 | 规则 |
  | --- | --- | --- |
  | `openingRetained` | 期初未分配利润（亏损为负） | 金额 −1,000,000,000,000 ≤ x ≤ 1,000,000,000,000，最多 2 位小数 |
  | `netProfit` | 本年净利润（亏损为负） | 同上 |
  | `statutoryRate` | 法定盈余公积提取比例（%） | 0 ≤ x ≤ 100，最多 2 位小数 |
  | `statutoryCapRatio` | 法定盈余公积累计上限（占注册资本 %） | 同上 |
  | `statutoryReserveBalance` | 法定盈余公积期初余额 | 金额 0 ≤ x ≤ 1,000,000,000,000，最多 2 位小数 |
  | `registeredCapital` | 注册资本 | 金额 0 < x ≤ 1,000,000,000,000，最多 2 位小数 |
  | `discretionaryRate` | 任意盈余公积提取比例（%） | 0 ≤ x ≤ 100，最多 2 位小数 |
  | `dividends` | 本年宣告的现金股利 | 金额 0 ≤ x ≤ 1,000,000,000,000，最多 2 位小数 |

- **计算**（纯函数 `calculateProfitAppropriation`，与 schema 同在 `core/src/contracts/profit-appropriation.ts`；金额按分整数计算，乘比例后四舍五入到分）：
  - 弥补以前年度亏损 `lossRecovered` = min(max(0, 净利润), max(0, −期初未分配利润))。
  - 提取基数 `appropriationBase` = max(0, 净利润 + min(0, 期初未分配利润))。
  - 法定盈余公积上限余量 `statutoryRoom` = max(0, 上限比例 × 注册资本 − 期初余额)。
  - 法定盈余公积 = min(round(基数 × 法定比例), 上限余量)；后者更小时 `statutoryCapped: true`。
  - 任意盈余公积 = round(基数 × 任意比例)。
  - 可供分配利润 `distributable` = 期初未分配利润 + 净利润（可为负）。
  - 可供投资者分配 `availableToInvestors` = 可供分配利润 − 法定盈余公积 − 任意盈余公积。
  - 整组规则 `dividends_exceed_distributable`：应付股利 > max(0, 可供投资者分配)；路径 `["dividends"]`，只在核心。
  - 期末未分配利润 `endingRetained` = 可供投资者分配 − 应付股利。
  - 分录预览（不记账）：结转本年利润（净利润为负时方向相反）；提取法定盈余公积；提取任意盈余公积；宣告现金股利；把“利润分配”各明细转入“未分配利润”。金额为 0 的分录不列。科目只写名称（中英），不用科目代码。
- **样例 FA-10**（自编）：期初未分配利润 −20,000.00；本年净利润 150,000.00；法定比例 10%；上限 50%；法定盈余公积期初余额 180,000.00；注册资本 400,000.00；任意比例 5%；应付股利 60,000.00。
  - 弥补亏损 20,000.00；提取基数 130,000.00；上限余量 20,000.00；法定盈余公积 13,000.00（未受限）；任意盈余公积 6,500.00。
  - 可供分配利润 130,000.00；可供投资者分配 110,500.00；期末未分配利润 50,500.00。
  - 分录预览：
    1. 借 本年利润 150,000.00 / 贷 利润分配—未分配利润 150,000.00；
    2. 借 利润分配—提取法定盈余公积 13,000.00 / 贷 盈余公积—法定盈余公积 13,000.00；
    3. 借 利润分配—提取任意盈余公积 6,500.00 / 贷 盈余公积—任意盈余公积 6,500.00；
    4. 借 利润分配—应付现金股利 60,000.00 / 贷 应付股利 60,000.00；
    5. 借 利润分配—未分配利润 79,500.00 / 贷 利润分配—提取法定盈余公积 13,000.00、—提取任意盈余公积 6,500.00、—应付现金股利 60,000.00。
- **对照用例**（单元测试与场景测试的常数）：
  1. 法定盈余公积期初余额 195,000.00：上限余量 5,000.00，法定 5,000.00、`statutoryCapped: true`；可供投资者分配 118,500.00；期末 58,500.00。
  2. 期初未分配利润 −200,000.00：弥补亏损 150,000.00、基数 0.00，两项公积 0.00；可供分配 −50,000.00；应付股利 60,000.00 → `invalid`/`dividends_exceed_distributable`；应付股利 0.00 → 期末 −50,000.00。
  3. 期初未分配利润 30,000.00：弥补亏损 0.00、基数 150,000.00；法定 15,000.00、任意 7,500.00；可供分配 180,000.00；可供投资者分配 157,500.00；期末 97,500.00。
  4. 本年净利润 −10,000.00、期初 30,000.00、应付股利 0.00：基数 0.00；可供分配 20,000.00；期末 20,000.00；分录 1 方向为借 利润分配—未分配利润 / 贷 本年利润。
- **结果 JSON**（解读上下文 `result`；金额为字符串）：

  ```json
  { "lossRecovered": "20000.00", "appropriationBase": "130000.00", "statutoryRoom": "20000.00",
    "statutoryReserve": "13000.00", "statutoryCapped": false, "discretionaryReserve": "6500.00",
    "distributable": "130000.00", "availableToInvestors": "110500.00", "dividends": "60000.00",
    "endingRetained": "50500.00" }
  ```

  另有 `entries`（分录预览，按上列顺序，每条 `{ "kind", "lines": [{ "account", "debit", "credit" }] }`，`account` 为固定枚举键，界面按语言显示名称）。输入不合规时 `result` 为 `{ "status": "invalid", "issues": [...] }`。键名与顺序以此为准。
- 演示回答（`infra/src/demo-ai-profit-appropriation.ts`）：引用“130000.00”“13000.00”“6500.00”“50500.00”，说明先弥补亏损再提取公积；`statutoryCapped` 时说明已达上限。教学模式开启时说明“弥补亏损”“法定与任意盈余公积”“未分配利润”。

**工具输入边界**（D900）：
- 字段规则 `profitAppropriationFieldIssue`（逐字段）三层共用；整组规则只在核心。请求体由八个固定字段与 `z.string().max(40)` 限制大小；多余字段 → 400。
- 每个边界三层各测 N 与 N+1：金额上限与上限加 0.01、下限与下限减 0.01、2 与 3 位小数；比例 100 与 100.01、0 与 −0.01；注册资本 0.01 与 0。
- 发送：输入、计算结果。不发送：公司名称、科目代码、凭证、账簿余额。

### 冲突域

- core：新 `contracts/profit-appropriation.ts`；`core/package.json` 子路径与 `scripts/check-boundaries.mjs` 映射（只追加）；新 `ai-interpret-scopes/profit-appropriation.ts`；解读登记、范围枚举、`contracts/ai-interpret.ts` 与 `contracts/ai-interpret-request.ts`（只追加 `profitAppropriation`）、OpenAPI（只追加）；`textbook/`（新 `fa10-profit-appropriation.ts`、`figures-fa10.ts`，目录与 `index.ts` 追加）。**不改教材契约**。
- infra：新演示模板 `demo-ai-profit-appropriation.ts`，`demo-ai-interpret.ts` 分派只追加一行；AI-LEN-01 长度表追加用例；新 `infra/test/http/ai-interpret-fa-s45.test.ts`；新 `textbook-walkthrough-fa10.ts`；再导出文件追加一行；走查慢测加一次调用并更新用例标题；整合验收的目录 22 项断言。
- docs：`docs/user/teaching-samples.md` 追加 FA-10 行。
- web：新 `equity/ProfitAppropriation.tsx`、`profit-appropriation-*.ts(x)`、`use-profit-appropriation.ts`、`profit-appropriation.css`；APP-ROUTES-01 拆出的三个数据模块与 `ui/labels.ts`（只按“首屏”条款追加）；`web/test/App.test.tsx` 的侧栏分组用例（“总账”组列表与侧栏序列各追加一项）；解读文案（只追加）。
- 新测试文件在 `scripts/test-shard-weights.json` 追加权重（只追加，D821）。
- 不碰：`App.tsx` 本身、期末结账与账簿报表、其他计算器页面、`ai-interpret.css` 与面板组件、迁移。

### 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | FA-10 手算常数：样例每个键与五条分录；四个对照用例每个键（含 `statutoryCapped: true`、`dividends_exceed_distributable` 与亏损年度的分录方向） | 单元测试 + 场景测试 | Linux CI | 新增 `core/test/application/profit-appropriation.test.ts`、`infra/test/scenarios/textbook/fa10-profit-appropriation.test.ts` |
| 2 | 边界与精度：所有金额取上下限时不溢出、不丢精度；比例乘积在半分处四舍五入（专门用例：基数 0.05 × 10% = 0.01）；应付股利等于可供投资者分配可算、多 0.01 报整组规则 | 单元测试 | Linux CI | 同 1 |
| 3 | 页面：<br>• 深链 `?sample=FA-10` 预填并显示逐行计算、分录预览与注明；<br>• 已达上限、弥补亏损用文字加图标，不只靠颜色；<br>• 只用键盘可完成全部输入；<br>• 错误显示在出错字段旁，由 `role="alert"` 朗读；<br>• 中英、红绿；缺键测试；字段边界 N/N+1 | 组件测试 | Linux CI | 新增 `web/test/profit-appropriation.test.tsx`、`profit-appropriation-keys.test.tsx` |
| 4 | 解读：<br>• 服务端上下文 `result` 与 FA-10 逐键、逐值相等；<br>• 请求夹带 `result` 返回 400；<br>• 同一输入下页面每格与该 JSON 一致；<br>• 应付股利超出时返回 200 `invalid`；多余字段返回 400 | HTTP 测试（`aiHttpFixture`） | Linux CI | 新增 `ai-interpret-fa-s45.test.ts` |
| 5 | 演示回答引用“130000.00”“13000.00”“6500.00”“50500.00”（中英各一）；对照用例 1 下提到已达上限；教学模式关闭时无“会计原理”；AI-LEN-01 长度表含 `profitAppropriation` 用例并通过 | 单元测试 | Linux CI | 新增；AI-LEN-01 表 |
| 6 | 零写入：解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 4 |
| 7 | 走查（E2E）：财务会计用例从公司页清单只用键盘打开 FA-10，页面显示 50,500.00 与 13,000.00，✦ 解读引用“50500.00”并满足 PANEL-01 统一判据；真实 Chrome 390 px：页面无横溢，分录预览三步断言；用例 ≤ 90 s；慢测文件 ≤ 250 行 | 走查慢测 | Linux CI | 共同规则 |
| 8 | 整合：目录 22 项、最后两项 MA-12、FA-10；走查从清单打开两页 | HTTP 测试 + 走查慢测 | Linux CI | 共同规则 |
| 9 | 打包：按下表，单项按本 PR 实际 base → head；列出首屏新增的全部源码行；待合并结果首屏 ≤ 153,729 B | bundle-measure | Linux CI | PR |

### 性能考虑

纯计算，常数次十进制运算。无数据库读取；解读沿用通用 Bench。

### 预期 bundle 增长（基线取自 run 47872011211）

| 项 | 预算 |
| --- | --- |
| 首屏（153,237 B） | ≤ +150 B（按本 PR 实际 base）；S45 总量见 D988 |
| 受影响路由 | • 新路由 `src/equity/ProfitAppropriation.tsx` 合计 ≤ 20,480 B；<br>• 公司页 ≤ +64 B；<br>• 其余路由 ±0 |
| 共用解读面板（路由 18,027 B）与 `_interpret-button.js` | 共用解读面板 ≤ +400 B；`_interpret-button.js` ±0 |

### 可读性

- 页面上方一句话：“本年利润先弥补以前年度亏损，再提取盈余公积，剩余部分可向投资者分配。”
- 输入分两组：利润（期初未分配利润、本年净利润、应付股利）；公积（比例、上限、期初余额、注册资本）。每个字段带口径说明。
- 结果按“弥补亏损 → 提取基数 → 法定盈余公积 → 任意盈余公积 → 可供分配 → 向投资者分配 → 期末未分配”逐行，每行一句口径说明；随后是分录预览。
- 教学模式开启时，“会计原理”解释弥补亏损的先后、法定公积的上限与中美差异。
- 数字右对齐、千分位；负数按既有格式显示。390 px 下分录表横向滚动、首列固定。

### R3 与迁移

**R3**：需要（界面）。证据：中、英各一张结果；已达上限一张；期初累计亏损一张；股利超出错误一张；AI 解读面板一张；红绿主题各一张。

**迁移**：不加。

## 不在范围

- 产品组合：多种约束资源（线性规划）、产量可为小数、需求下限与合同最低量、加班成本。
- 利润分配：用盈余公积弥补亏损、转增资本、股票股利、以前年度损益调整、利润分配的实际记账。
- 把两项接入账簿或生成真实凭证。

## 设计自查

- 两项都是计算器，不读账簿、不写数据、不加迁移；教材契约单一变更点在 FAMA-24。
- 每个手算数字都有计算过程，可由评审独立复算；对照用例覆盖排序与上限的边界。
- 发送给 AI 的只有输入与计算结果；演示回答长度受 AI-LEN-01 约束。
- 首屏增量限定为四样追加；页面与契约都在懒加载块内。
