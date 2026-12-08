# FAMA-26 第九批教学样例：投资中心业绩评价（MA-13，S46）

- Sprint：[S46](S46.md) 第 1 项（D1005、D1006）。设计见 D1007。依据：[FAMA 教学场景](FAMA-teaching-scenarios.md) §1 的基础章范围与 §2.1 的样例表。
- 基线：main `948a4c1`。打包基线：首屏 153,549 B（`615f98a`，Linux artifact 16112947352；`615f98a..948a4c1` 不改 `packages/web`、`packages/core` 与依赖清单，因此视同不变）。**本项 PR 的第一次 bundle-measure 须在 base `948a4c1` 上实测首屏；若不等于 153,549 B，停下报 TL**，不按假定基线计算。
- 依赖：[CHECK-BOUND-01](S46.md#check-bound-01-拆分-check-boundariesmjsd1009) 先合并（本项在其拆出的数据模块追加子路径映射）。不加迁移；实现中发现需要迁移或索引，停下报 PO 与 TL（D685）。
- 数据规则同 FAMA §1：样例全部自编，只记来源类型与教材章名，不复制教材文字与数字。

## 来由

管理会计的业绩评价一章还没有演示。学员已经在 FA-5 看过杜邦分解（净资产收益率 = 销售净利率 × 资产周转率 × 权益乘数），但没有练过责任中心里最典型的问题：**投资中心经理按投资报酬率（ROI）考核时，会拒绝一个对公司有利的项目**。剩余收益（RI）用金额考核，可以避免这种目标不一致。这是该章的基础练习，用纯计算即可跑通，不需要用户决定。

所依教材：OpenStax《Principles of Accounting, Volume 2》Ch. 9.3 “Describe the Types of Responsibility Centers”（投资中心、ROI 与剩余收益）；人大《管理会计学》业绩评价章；CPA《财务成本管理》业绩评价章（投资中心的投资报酬率与剩余收益）。

## 现状（main `948a4c1`）

- 教学样例 22 个（FA-1..FA-10、MA-1..MA-12），全部在走查慢测 `infra/test/http/textbook-walkthrough-gui.slow.test.ts`（247 行，上限 250）中；管理会计用例标题 “MA-1 to MA-12”，MA-12 由 `infra/test/support/textbook-walkthrough-samples.ts` 再导出的 `walkMa12` 调用。
- 管理会计目录 `core/src/textbook/catalogue-ma.ts`（82 行），最后一项为 MA-12；教材契约路由枚举在 `core/src/contracts/demo-textbook.ts`（`textbookSampleSchema.route`）与 `core/src/textbook/catalogue.ts` 的 `TextbookRoute` 两处。
- 路由与导航已是数据：`web/src/app/lazy-pages.ts`、`routes.ts`、`navigation.ts`（APP-ROUTES-01，D991）；MA-12 在 `navigation.ts:86` 与 `routes.ts:46`。
- 解读范围 28 个（`core/src/contracts/ai-interpret.ts`）；长度守卫 `infra/test/demo-ai-answer-limit.test.ts` 的完整性断言要求每个范围都有用例（D990）。
- 页面与计算器先例：MA-12 `core/src/contracts/product-mix.ts`（纯计算与 schema）、`core/src/application/ai-interpret-scopes/product-mix.ts`、`web/src/management/ProductMix.tsx` 与 `product-mix-*.ts(x)`。

## 设计（D1007）

- 新页面 `/management/investment-center`（`web/src/management/InvestmentCenter.tsx`）。
  - 名称：“投资中心业绩评价：投资报酬率与剩余收益”（en “Investment centre performance: ROI and residual income”）；导航短键 `shell.investmentCenter`，放“管理会计”组、产品组合之后。
  - `?sample=MA-13` 预填深链；预填作为初始状态。
- **页面一句话**：“投资报酬率看比率，剩余收益看金额；同一项目两种指标可能给出相反的决定。”
- **假设**（页面注明）：营业利润与平均经营资产均取同一投资中心、同一期间；项目的投资额全部计入平均经营资产，项目利润全部计入营业利润；要求的最低报酬率由公司给定，对现有资产与新项目相同。
- **输入**（全部为整组字段，无行）：

  | 键 | 中文 | 规则 |
  | --- | --- | --- |
  | `sales` | 销售收入 | 金额 0 < x ≤ 1,000,000,000,000，最多 2 位小数 |
  | `operatingIncome` | 营业利润 | 金额，带符号，\|x\| ≤ 1,000,000,000,000，最多 2 位小数 |
  | `averageAssets` | 平均经营资产 | 金额 0 < x ≤ 1,000,000,000,000，最多 2 位小数 |
  | `requiredRate` | 要求的最低报酬率（%） | 0 ≤ x ≤ 100，最多 2 位小数 |
  | `projectInvestment` | 项目投资额（可空） | 空，或 0 < x ≤ 1,000,000,000,000，最多 2 位小数 |
  | `projectIncome` | 项目营业利润（可空） | 空，或带符号 \|x\| ≤ 1,000,000,000,000，最多 2 位小数 |

  整组规则 `project_incomplete`：两个项目字段须同时为空或同时有值。
- **计算**（纯函数 `calculateInvestmentCenter`，与 schema 同在新 `core/src/contracts/investment-center.ts`）：全部按分与万分之一百分点的整数做**精确有理数**运算（BigInt 分子分母，不用浮点），只在输出时舍入。
  - 销售利润率 `margin` = 营业利润 / 销售收入；资产周转率 `turnover` = 销售收入 / 平均经营资产；`roi` = 营业利润 / 平均经营资产（恒等于 margin × turnover，单元测试断言精确相等）。
  - 要求的报酬 `requiredReturn` = 平均经营资产 × 要求的最低报酬率；剩余收益 `residualIncome` = 营业利润 − 要求的报酬。
  - 有项目时：项目 ROI = 项目利润 / 项目投资；项目要求的报酬 = 项目投资 × 要求的最低报酬率；项目剩余收益 = 项目利润 − 项目要求的报酬。接受后：营业利润与平均经营资产各加上项目数，按同一公式算 ROI、要求的报酬与剩余收益；`roiChange` = 接受后 ROI − 现 ROI；`residualIncomeChange` = 接受后剩余收益 − 现剩余收益（恒等于项目剩余收益，单元测试断言）。
  - **决定**：按 ROI，接受后 ROI ≥ 现 ROI 即接受（相等接受）；按剩余收益，项目剩余收益 ≥ 0 即接受（为 0 接受）。两者不同时 `goalConflict: true`。比较一律用精确值，不用展示值。
  - **展示舍入**：每个输出值由精确值独立四舍五入（半分进位）到 2 位；百分比为百分数 2 位（`"20.00"` 表示 20.00 %）；周转率 2 位（“次”）。因此展示的“要求的报酬 + 剩余收益”可能与展示的营业利润差 0.01，这是独立舍入的结果，页面与演示不得用展示值相减（精度用例）。
  - 无项目时 `project`、`after`、`decision` 均为 `null`。
- **样例 MA-13**（自编）：销售收入 2,000,000.00，营业利润 200,000.00，平均经营资产 1,000,000.00，要求的最低报酬率 15.00 %；项目投资 300,000.00，项目营业利润 54,000.00。

  | 项 | 现状 | 项目 | 接受后 | 变化 |
  | --- | --- | --- | --- | --- |
  | 销售利润率 | 10.00 % | — | — | — |
  | 资产周转率 | 2.00 次 | — | — | — |
  | 营业利润 | 200,000.00 | 54,000.00 | 254,000.00 | — |
  | 平均经营资产 | 1,000,000.00 | 300,000.00 | 1,300,000.00 | — |
  | 投资报酬率 | 20.00 % | 18.00 % | 19.54 % | −0.46 |
  | 要求的报酬 | 150,000.00 | 45,000.00 | 195,000.00 | — |
  | 剩余收益 | 50,000.00 | 9,000.00 | 59,000.00 | +9,000.00 |

  - 决定：按 ROI **拒绝**（19.54 % < 20.00 %），按剩余收益**接受**（9,000.00 ≥ 0），`goalConflict: true`。项目自身 18 % 高于公司要求的 15 %，对公司有利；只因低于本中心现有 20 %，ROI 考核的经理会拒绝。
- **对照用例**（单元测试与场景测试的常数；除注明外与样例的现状相同）：

  | 用例 | 项目投资 / 项目利润 | 项目 ROI / 剩余收益 | 接受后 ROI（变化） / 剩余收益（变化） | 按 ROI | 按剩余收益 | 冲突 |
  | --- | --- | --- | --- | --- | --- | --- |
  | 1 | 300,000.00 / 66,000.00 | 22.00 % / 21,000.00 | 20.46 %（+0.46） / 71,000.00（+21,000.00） | 接受 | 接受 | 否 |
  | 2 | 300,000.00 / 36,000.00 | 12.00 % / −9,000.00 | 18.15 %（−1.85） / 41,000.00（−9,000.00） | 拒绝 | 拒绝 | 否 |
  | 3 | 300,000.00 / 60,000.00 | 20.00 % / 15,000.00 | 20.00 %（0.00） / 65,000.00（+15,000.00） | 接受（相等） | 接受 | 否 |
  | 4 | 300,000.00 / 45,000.00 | 15.00 % / 0.00 | 18.85 %（−1.15） / 50,000.00（0.00） | 拒绝 | 接受（为 0） | 是 |
  | 6 | 营业利润改为 100,000.00；300,000.00 / 36,000.00 | 12.00 % / −9,000.00 | 10.46 %（+0.46） / −59,000.00（−9,000.00） | 接受 | 拒绝 | 是（反向） |

  5. **亏损中心，无项目**：营业利润 −50,000.00，其余同样例的现状：销售利润率 −2.50 %，资产周转率 2.00，ROI −5.00 %，要求的报酬 150,000.00，剩余收益 −200,000.00；`project`、`after`、`decision` 均为 `null`。
  6. 见上表：现 ROI 10.00 %、剩余收益 −50,000.00、销售利润率 5.00 %。说明冲突有两个方向：低 ROI 中心的经理会接受一个低于公司要求的项目。
  7. **精度**：销售收入 1,000.00，营业利润 100.00，平均经营资产 333.33，要求的最低报酬率 15.00 %，无项目：精确要求的报酬 49.9995、剩余收益 50.0005，展示均为 50.00（两者展示之和 100.00 恰好相等，但单元测试断言精确值而非展示值）；ROI 展示 30.00 %，资产周转率 3.00。另一组平均经营资产 300.00：ROI = 1/3，展示 33.33 %，`roi` 与 `margin × turnover` 精确相等。
  8. **整组规则**：只填项目投资或只填项目利润 → `invalid`，`issues` 为 `project_incomplete`；两者皆空可算。
- **结果 JSON**（解读上下文 `result`；金额、比率为字符串，百分比为百分数 2 位）：

  ```json
  {
    "current": { "margin": "10.00", "turnover": "2.00", "roi": "20.00",
                 "requiredReturn": "150000.00", "residualIncome": "50000.00" },
    "project": { "roi": "18.00", "requiredReturn": "45000.00", "residualIncome": "9000.00" },
    "after": { "operatingIncome": "254000.00", "averageAssets": "1300000.00", "roi": "19.54",
               "requiredReturn": "195000.00", "residualIncome": "59000.00",
               "roiChange": "-0.46", "residualIncomeChange": "9000.00" },
    "decision": { "byRoi": "reject", "byResidualIncome": "accept", "goalConflict": true }
  }
  ```

  无项目时 `project`、`after`、`decision` 为 `null`。输入不合规时 `result` 为 `{ "status": "invalid", "issues": [...] }`。键名与顺序以此为准。
- **演示回答**（`infra/src/demo-ai-investment-center.ts`）：引用“20.00”“50000.00”“19.54”“9000.00”，说明按 ROI 拒绝、按剩余收益接受与目标不一致；无项目时只说明现状；冲突反向（用例 6）时说明低 ROI 中心会接受低于公司要求的项目。教学模式开启时说明“投资中心”“投资报酬率 = 销售利润率 × 资产周转率”（并提 FA-5 的杜邦分解）“剩余收益”，以及为什么剩余收益能避免目标不一致、它的局限（金额受规模影响，不宜跨规模比较）。
- **解读范围** `investmentCenter`：`{ kind: "investmentCenter", inputs }`，服务端用同一纯函数重算；请求夹带 `result` → 400。发送：输入与计算结果。不发送：公司名称、科目、凭证、任何台账数据。

**工具输入边界**（D900）：
- 字段规则 `investmentCenterFieldIssue`（逐字段）三层共用；`project_incomplete` 只在核心。请求体为固定字段，多余字段 → 400。
- 每个边界三层各测 N 与 N+1：销售收入 0.01 与 0、上限与上限加 0.01；营业利润 ±上限与 ±(上限 + 0.01)；平均经营资产 0.01 与 0；比率 0 与 100、100.01 与 −0.01；2 与 3 位小数；项目投资 0.01 与 0。

## 冲突域

- core：新 `contracts/investment-center.ts`；`core/package.json` 子路径与 CHECK-BOUND-01 拆出的边界数据模块（只追加 `@erp/core/contracts/investment-center` 的 `coreEntries` 与 `applicationContracts` 两行）；新 `application/ai-interpret-scopes/investment-center.ts`；解读登记、范围枚举、`contracts/ai-interpret.ts` 与 `contracts/ai-interpret-request.ts`（只追加 `investmentCenter`）、OpenAPI（只追加）；`textbook/`（新 `ma13-investment-center.ts`、`figures-ma13.ts`，`catalogue-ma.ts`、`index.ts` 各追加一项）；**教材契约**（`demo-textbook.ts` 路由枚举与 `TextbookRoute` 各追加 `/management/investment-center`，本 Sprint 唯一修改者）。
- infra：新演示模板 `demo-ai-investment-center.ts`，`demo-ai-interpret.ts` 分派只追加一行；D990 长度表追加用例；新 `infra/test/http/ai-interpret-ma-s46.test.ts`；新 `infra/test/support/textbook-walkthrough-ma13.ts`；`textbook-walkthrough-samples.ts` 追加一行 `walkMa13`；走查慢测管理会计用例在 MA-12 之后加一次调用并把标题改为 “MA-1 to MA-13”。
- docs：`docs/user/teaching-samples.md` 追加 MA-13 行；[FAMA 教学场景](FAMA-teaching-scenarios.md) §2.1 的 MA-13 行“系统现状”改为已交付（实现 PR 内）。
- web：新 `management/InvestmentCenter.tsx`、`investment-center-*.ts(x)`、`use-investment-center.ts`、`investment-center.css`；`web/src/app/` 三个数据模块与 `ui/labels.ts`（只按“首屏”条款追加）；`web/test/App.test.tsx` 侧栏序列（只追加一项）；解读文案（只追加）。
- 新测试文件在 `scripts/test-shard-weights.json` 追加权重（只追加，D821）。
- 不碰：`App.tsx`、其他计算器页面与其契约、`ai-interpret.css` 与面板组件、交易订单页（AI-16 的冲突域）、迁移。与 AI-16 共同的只追加文件：范围枚举、解读登记、OpenAPI、演示分派、长度表、解读文案、`test-shard-weights.json`；后合并者 rebase 后只解决追加行冲突。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | MA-13 手算常数：样例表每格与 `decision`；对照用例 1–8 每个键（含用例 3 相等接受、用例 4 剩余收益为 0 接受、用例 5 三个 `null`、用例 6 反向冲突、用例 8 `project_incomplete`）；`roi` 与 `margin × turnover` 精确相等、`residualIncomeChange` 与项目剩余收益精确相等 | 单元测试 + 场景测试 | Linux CI | 新增 `core/test/application/investment-center.test.ts`、`infra/test/scenarios/textbook/ma13-investment-center.test.ts` |
| 2 | 精度与边界：用例 7 的精确值 49.9995 / 50.0005 与展示值 50.00 / 50.00、ROI 1/3 展示 33.33；全部字段取上限时不溢出、不丢精度；字段边界 N / N+1 三层 | 单元测试 | Linux CI | 同 1 |
| 3 | 页面：<br>• 深链 `?sample=MA-13` 预填并显示“现状 / 项目 / 接受后 / 变化”四列表与决定；<br>• 决定用文字加图标（接受 / 拒绝 / 目标不一致），不只靠颜色；<br>• 项目两字段可清空，清空后只显示现状、无决定；只填一个时错误显示在项目字段旁，由 `role="alert"` 朗读；<br>• 只用键盘可完成全部输入；<br>• 中英、红绿；缺键测试 | 组件测试 | Linux CI | 新增 `web/test/investment-center.test.tsx` |
| 4 | 解读：服务端上下文 `result` 与样例 JSON 逐键、逐值相等；无项目时三个 `null`；请求夹带 `result` 400；多余字段 400；同一输入下页面每格与该 JSON 一致 | HTTP 测试（`aiHttpFixture`） | Linux CI | 新增 `ai-interpret-ma-s46.test.ts` |
| 5 | 演示回答引用“20.00”“50000.00”“19.54”“9000.00”并说明目标不一致（中英各一）；用例 6 说明反向冲突；教学模式关闭时无“会计原理”；D990 长度表含 `investmentCenter` 的样例、全部对照用例与最坏上下文（全部字段取上下限、有项目且冲突的分支）× 中英 × 教学开 / 关，≤ 1,200 字符 | 单元测试 | Linux CI | 新增；D990 长度表 |
| 6 | 零写入：解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 4 |
| 7 | 走查（E2E）：管理会计用例在 MA-12 之后从公司页清单用鼠标打开 MA-13，页面显示 19.54 % 与 59,000.00 和“目标不一致”，✦ 解读引用“19.54”并满足 PANEL-01 统一判据；真实 Chrome 390 px：页面无横溢，四列表三步断言；管理会计用例 ≤ 90 s；慢测文件 ≤ 250 行 | 走查慢测 | Linux CI | 现有走查慢测 |
| 8 | 教材契约：新路由被接受、枚举外路由被拒绝；`GET /api/v1/demo/textbook` 经严格 schema 解析通过，`samples` 共 23 项，最后一项为 MA-13 | 契约测试 + HTTP 测试 | Linux CI | 既有契约与目录测试追加 |
| 9 | 打包：base `948a4c1` 首屏实测等于 153,549 B（否则停下报 TL）；按下表，单项按本 PR 实际 base → head；列出首屏新增的全部源码行；待合并结果首屏 ≤ 153,699 B | bundle-measure | Linux CI | PR |
| 10 | 独立 QA（D989）：在合并候选 head 上复跑验收 3、7 与 R3，回执写明 40 位 head、命令或场景原文与原始产物链接 | QA 回执 | Linux CI + Windows Chrome | QA |

## 性能考虑

纯计算，固定 6 个输入，常数次 BigInt 运算；无数据库读取。解读沿用通用 Bench，不另设。

## 预期 bundle 增长

| 项 | 预算 |
| --- | --- |
| 首屏（153,549 B） | ≤ +150 B（按本 PR 实际 base）；S46 总量 ≤ 153,699 B（D1006） |
| 受影响路由 | • 新路由 `src/management/InvestmentCenter.tsx` 合计 ≤ 20,480 B；<br>• 公司页 ≤ +128 B（教材契约一个新路由）；<br>• 其余路由 ±0 |
| 共用解读面板与 `_interpret-button.js` | 共用解读面板 ≤ +400 B；`_interpret-button.js` ±0 |

首屏只新增四样：懒加载注册一项、导航数据一项、路由表一项、`ui/labels.ts` 中英各一条导航文案；首屏不得新增其他 import，不得引用 `core` 契约的值。不得为凑预算缩短可见文案或删除无障碍属性；超出即停下报 TL。

## 可读性

- 页面上方一句话（见“设计”）；输入分“本中心”与“拟投资项目（可空）”两组，字段旁写口径（如“平均经营资产：期初与期末经营资产的平均数”）。
- 结果一张四列表（现状 / 项目 / 接受后 / 变化），行序固定：销售利润率、资产周转率、营业利润、平均经营资产、投资报酬率、要求的报酬、剩余收益；表下两行决定：“按投资报酬率：拒绝（接受后 19.54 % < 现在 20.00 %）”“按剩余收益：接受（项目剩余收益 9,000.00 ≥ 0）”，冲突时再加一句“两种指标给出相反的决定：项目报酬率 18.00 % 高于公司要求 15.00 %，对公司有利”。
- 教学模式开启时，“会计原理”解释 ROI 的分解（与 FA-5 杜邦分解对照）、剩余收益的含义与局限。
- 数字右对齐、千分位；390 px 下四列表横向滚动、首列固定。
- 代码：计算拆成具名函数（现状、项目、接受后、决定、展示舍入），每个 ≤ 80 行、嵌套 ≤ 3；新文件各 ≤ 250 行；PR 列出改动文件中最长的三个文件与三个函数（D940）。

## R3 与迁移

**R3**：需要（界面）。证据：中、英各一张样例结果；无项目一张；用例 6 反向冲突一张；项目字段错误一张；AI 解读面板一张；红绿主题各一张；390 px 一张。

**迁移**：不加。

## 不在范围

- 经济增加值（EVA）、多期或多中心比较、转移定价、平衡计分卡：业绩评价章的后续练习，另立候选。
- 从总账自动取数：本页是计算器，营业利润与资产由学员输入。
- 净资产收益率与 FA-5 的联动：只在教学说明里对照，不共享数据。

## 设计自查

- 一个页面、一个纯函数、一个解读范围；路由、导航、目录各追加一项。
- 所有决定用精确值；展示独立舍入的差 0.01 有专门用例，不会让学员误以为算错。
- 样例同时展示“按 ROI 拒绝、按剩余收益接受”，对照用例覆盖一致接受、一致拒绝、相等、为 0、亏损与反向冲突六种情况。
- 走查慢测追加后约 248 行；若超过 250 行或管理会计用例超过 90 s，停下报 PO，不拆用例、不放宽（D11）。
