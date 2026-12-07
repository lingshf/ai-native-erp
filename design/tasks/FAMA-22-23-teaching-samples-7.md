# FAMA-22..23 第七批教学样例：存货跌价准备、亏损产品是否停产（S44）

- Sprint：[S44](S44.md) 第 1、2 项（D976、D977）。依据：[FAMA 教学场景](FAMA-teaching-scenarios.md) §1 的基础章范围与 §2.1 的样例表。
  - 财务会计存货一章只做了发出计价（FA-8）。期末计量“成本与可变现净值孰低”是同一章的第二个核心练习：逐项算可变现净值，计提或转回存货跌价准备。系统没有这一演示。
  - 管理会计短期经营决策已有特殊订单（MA-9）与自制或外购（MA-10）。[FAMA-20..21 不在范围](FAMA-20-21-teaching-samples-6.md#不在范围) 留下的“亏损产品是否停产”是同一章必讲的第三个决策。
  - 两项都不需要用户决定、不加迁移，用纯计算即可跑通。存货跌价准备不涉及 OQ-08（固定资产与租赁的资本化、折旧与减值政策）。
- 基线：main `55bc75e`（S43 全部合并）。打包基线：Linux bundle-measure run [47777307914](https://github.com/lingshf/ai-native-erp/actions/runs/47777307914)（base = head = `55bc75e`，masked gzip-9），首屏 153,001 B（原始 502,945 B），公司页路由 15,671 B，共用解读面板路由 17,089 B，`_interpret-button.js` 583 B。
- 数据规则同 FAMA §1：样例全部自编，只记来源类型与教材章名，不复制教材文字与数字。
- 两项都**不加迁移**。任何一项实现中发现需要迁移或索引，停下报 PO 与 TL，不擅自加（D685）。

## 共同规则（D978）

沿用 [FAMA-20..21 共同规则](FAMA-20-21-teaching-samples-6.md#共同规则d957)（D957）与其引用的 D946 全部条款：样例登记只追加、三层输入边界、纯计算放 `core/src/contracts/`、AI 触点界面可见、390 px 三步断言与键盘证据、可读性常设门槛、两层口径、预填作为初始状态。下面只写本批不同或新增的部分。

- **样例登记**：新增 `packages/core/src/textbook/fa9-inventory-write-down.ts`、`ma11-keep-or-drop.ts`；手算引用数各放同级新文件 `figures-fa9.ts`、`figures-ma11.ts`（同 `figures-ma10.ts`，`figures.ts` 现 243 行，不再追加）；`catalogue.ts`、`index.ts` 各追加一项。两个都是计算器样例（`kind: "calculator"`，`host: null`）。手算预期是常量（D841）。
- **教材契约：单一变更点，归 FAMA-22**（同 D946、D957）。`TextbookRoute`（`core/src/textbook/catalogue.ts`）与 `textbookSampleSchema.route`（`core/src/contracts/demo-textbook.ts`）两处同改：
  - **FAMA-22 一次加入两个路由** `/inventory-write-down` 与 `/management/keep-or-drop`；`view` 枚举不变；
  - 契约测试断言两个新路由都被接受，枚举外的路由仍被拒绝；
  - **FAMA-23 不改契约**，只追加 MA-11 的目录项；**必须在 FAMA-22 合并后 rebase 再合并**（硬性顺序，D977）。
  - 目录条数：现为 18；FAMA-22 合并后 19，两项都合并后 20。
- **共用文件腾行**：解读与演示的几个共用文件已接近 250 行（`core/src/application/ai-interpret.ts` 248、`ai-interpret-scopes/index.ts` 249、`infra/src/demo-ai-scripts.ts` 246、`web/src/ai-interpret/interpret-labels.ts` 249）。本 Sprint 三项新增解读范围（FAMA-22、FAMA-23、AI-14）都要在这些文件登记，统一由 [S44 第 0 项 SPLIT-S44](S44.md#有序-backlogd976) 先做纯搬移；FAMA-22、FAMA-23 只在搬移后的文件里追加，不各自另拆。
- **整合验收**：由后合并的 FAMA-23 负责。
  1. HTTP 测试：`GET /api/v1/demo/textbook` 经严格 schema 解析通过，`samples` 共 20 项，最后两项是 FA-9、MA-11。
  2. 走查慢测：财务会计用例从公司页清单打开 FA-9，管理会计用例从清单打开 MA-11，两页都显示手算结果。
  3. 打包：每项只按本 PR 实际 base → head 报告单项增量；另须在 rebase 到最新 main 的待合并结果上实测首屏绝对值 ≤ 153,429 B，超出不合并；合并后 main 再复测（D977）。
- **走查慢测**：`infra/test/http/textbook-walkthrough-gui.slow.test.ts` 现 243 行。
  - 两项各在再导出文件 `textbook-walkthrough-samples.ts` 追加一行 `walkFa9` / `walkMa11`，在慢测用例里各加一次调用；新断言放同级支持文件 `textbook-walkthrough-fa9.ts`、`textbook-walkthrough-ma11.ts`。
  - FA-9 追加到财务会计用例、FA-8 之后（中文、红色、只用键盘，含 390 px 检查）；MA-11 追加到管理会计用例、MA-10 之后（英文、绿色、鼠标，含 390 px 检查）。
  - 两个用例标题同步列出所走样例：财务会计用例加 “FA-9”；管理会计用例改为 “MA-1 to MA-11”（现标题写 “MA-1 to MA-9”，但已走到 MA-10，由 FAMA-23 一并更正）。
  - 两项合并后慢测文件 ≤ 250 行；每个用例仍 ≤ 90 s（D891 ②），PR 附追加前后本机与 CI 耗时；超出时停下报 PO，不拆用例、不放宽。
- **首屏**：新页面完全懒加载。首屏只新增四样：一行懒加载注册、一个 `NavLink`、一个 `Route`（`Suspense` 回退沿用 `master.loading`）、`ui/labels.ts` 中英各一条导航文案。页面、hook、页面文案、契约与解读文案全部留在懒加载块内；首屏不得新增其他 import，不得引用 `core` 契约的值。PR 列出首屏新增的全部源码行。不得为凑预算缩短可见文案或删除无障碍属性；超出即停下报 TL。
- **导航位置**：FA-9 放“贸易与库存”组（`shell.nav.trade`）、存货发出计价之后；MA-11 放管理会计页所在组、自制或外购之后。UI-15（S44 第 4 项）若先合并，管理会计页所在组即新的“管理会计”组；FAMA-23 若先合并，由 UI-15 rebase 时一并移入（只追加，后合并者 rebase）。
- **面板**：✦ 面板不遮挡数值列已由 PANEL-01 统一解决（D947）；本两项不为面板另加样式，走查在打开 ✦ 后追加 PANEL-01 的统一判据。

## FAMA-22 存货跌价准备（FA-9）

**来由**：期末存货按成本与可变现净值孰低计量。可变现净值 = 估计售价 − 至完工估计将要发生的成本 − 估计的销售费用和相关税费；成本高于可变现净值的差额计提存货跌价准备。准备按**单个存货项目**计提，不能用总成本与总可变现净值相抵；以前减记的因素消失时，在原已计提的金额内转回（中国企业会计准则与 IFRS 允许转回；美国准则不允许，页面注明）。所依教材：OpenStax V1 第 10 章 Inventory（Lower-of-Cost-or-Market / Net Realizable Value）；《初级会计实务》流动资产（存货期末计量）；CPA《会计》第二章 存货（期末计量）。

**设计**，见 D979：
- 新页面 `/inventory-write-down`（`web/src/inventory/InventoryWriteDown.tsx`）。
  - 名称：“存货跌价准备”（en “Inventory write-down (lower of cost and NRV)”）；导航短键 `shell.inventoryWriteDown`。
  - `?sample=FA-9` 预填深链；预填作为初始状态（FLAKE-15/16 的做法）。
- **假设**（页面注明）：逐个存货项目计提；估计售价、完工成本与销售费用已由企业估计；不区分有合同与无合同部分；用于生产的材料按其产成品判断，本页不做。
- **输入**：存货项目 1–8 行；每行六个字段。

  | 键 | 中文 | 规则 |
  | --- | --- | --- |
  | `label` | 存货项目名称 | 1–40 个 UTF-16 码元 |
  | `cost` | 期末账面成本 | 金额 0 ≤ x ≤ 1,000,000,000,000，最多 2 位小数 |
  | `sellingPrice` | 估计售价 | 同上 |
  | `costToComplete` | 至完工估计将要发生的成本 | 同上 |
  | `sellingCosts` | 估计的销售费用和相关税费 | 同上 |
  | `existingAllowance` | 该项已有跌价准备余额 | 同上；**行规则**：≤ 该项成本 |

- **计算**（纯函数 `calculateInventoryWriteDown`，与 schema 同在 `core/src/contracts/inventory-write-down.ts`）：
  - 可变现净值 = 估计售价 − 至完工成本 − 销售费用（可为负）。
  - 应有准备 = min(成本, max(0, 成本 − 可变现净值))。可变现净值为负时，账面价值减至 0 为止，页面在该行注明“可变现净值为负，减记以成本为限”。
  - 本期调整 = 应有准备 − 已有准备；方向 `provision`（> 0）、`reversal`（< 0，金额取绝对值）、`none`（= 0）。转回不会超过已有准备，因为应有准备 ≥ 0。
  - 期末账面价值 = 成本 − 应有准备。
  - 合计：成本、可变现净值、应有准备、已有准备、期末账面价值各自求和；合计调整 = 合计应有准备 − 合计已有准备，方向同上。
  - 总额比较对照（只作对照，说明为什么不能总额相抵）：`aggregateShortfall` = max(0, 合计成本 − 合计可变现净值)。
  - 分录预览（不记账）：每个非 `none` 的项目一行：计提为“借：资产减值损失 / 贷：存货跌价准备”，转回方向相反；科目只写名称文字，不读公司科目表。
- **不适用与错误**：行规则 `allowance_exceeds_cost`（已有准备 > 该项成本）与行数规则 `items_out_of_range`（0 行或 > 8 行）只在核心执行，解读返回 200 且 `invalid`；严格请求 schema 上限 16 行，9–16 行解读返回 `invalid`/`scope_too_large`，17 行返回 400（D912 分层，同 FA-7）。
- **两层口径**：全部金额是两位小数的加减与取大取小，两层相同；不另加有理数显示。

**FA-9 样例与手算预期**（“一家文具批发商的年末存货”，自编）：

| 项目 | 成本 | 估计售价 | 至完工成本 | 销售费用 | 已有准备 |
| --- | --- | --- | --- | --- | --- |
| 钢笔礼盒 | 48,000.00 | 60,000.00 | 0.00 | 3,000.00 | 0.00 |
| 过季台历 | 36,000.00 | 30,000.00 | 0.00 | 1,836.45 | 2,000.00 |
| 待装订笔记本 | 25,000.00 | 32,000.00 | 4,500.00 | 1,600.00 | 3,000.00 |

| 项目 | 可变现净值 | 应有准备 | 本期调整 | 期末账面价值 |
| --- | --- | --- | --- | --- |
| 钢笔礼盒 | 57,000.00 | 0.00 | 无（`none`）0.00 | 48,000.00 |
| 过季台历 | 28,163.55 | 7,836.45 | 计提 5,836.45 | 28,163.55 |
| 待装订笔记本 | 25,900.00 | 0.00 | 转回 3,000.00 | 25,000.00 |
| **合计** | **111,063.55** | **7,836.45** | **计提 2,836.45**（已有 5,000.00） | **101,163.55** |

- 合计成本 109,000.00；`aggregateShortfall` 0.00。
- **教学要点**：按总额比较，可变现净值 111,063.55 高于成本 109,000.00，看起来不必计提；逐项比较，过季台历须计提 7,836.45。待装订笔记本的减记因素消失，原计提的 3,000.00 全部转回。本期利润净减少 2,836.45。
- **分录预览**：过季台历“借：资产减值损失 5,836.45 / 贷：存货跌价准备 5,836.45”；待装订笔记本“借：存货跌价准备 3,000.00 / 贷：资产减值损失 3,000.00”。
- **对照用例**（自编，其余不变）：
  - 全部转回：过季台历估计售价改为 40,000.00 → 该项可变现净值 38,163.55、应有准备 0.00、转回 2,000.00；合计可变现净值 121,063.55、应有准备 0.00、合计调整转回 5,000.00、期末账面价值 109,000.00。
  - 可变现净值为负：追加第 4 行“残损样品”成本 5,000.00、售价 1,000.00、至完工成本 800.00、销售费用 400.00、已有准备 0.00 → 该项可变现净值 −200.00、应有准备 5,000.00（以成本为限）、计提 5,000.00、账面价值 0.00；合计成本 114,000.00、可变现净值 110,863.55、应有准备 12,836.45、合计调整计提 7,836.45、期末账面价值 101,163.55、`aggregateShortfall` 3,136.45。
  - 无需调整：只留过季台历一行，已有准备改为 7,836.45 → 调整 `none` 0.00。
  - 行规则：过季台历已有准备改为 36,000.01 → `invalid`，指出第 2 行 `allowance_exceeds_cost`。

**解读范围 `inventoryWriteDown`**：
- 上下文接口 `InventoryWriteDownContext` 放新文件 `core/src/application/ai-interpret-scopes/inventory-write-down.ts`，同形 `{ scope, teaching, language, inputs, result }`。`result` 由服务端用 `calculateInventoryWriteDown` 重算；请求夹带 `result` 返回 400。不发公司数据。
- `result` 的固定键，以 FA-9 为例（展示层字符串，不带千分位；`items` 只列一行，其余同形）：

  ```json
  "result": {
    "status": "value",
    "items": [
      {
        "label": "过季台历",
        "cost": "36000.00",
        "netRealizableValue": "28163.55",
        "requiredAllowance": "7836.45",
        "existingAllowance": "2000.00",
        "adjustment": { "direction": "provision", "amount": "5836.45" },
        "carryingAmount": "28163.55",
        "nrvBelowZero": false
      }
    ],
    "totals": {
      "cost": "109000.00",
      "netRealizableValue": "111063.55",
      "requiredAllowance": "7836.45",
      "existingAllowance": "5000.00",
      "adjustment": { "direction": "provision", "amount": "2836.45" },
      "carryingAmount": "101163.55"
    },
    "aggregateShortfall": "0.00"
  }
  ```

- 输入不合规时 `result` 为 `{ "status": "invalid", "issues": [...] }`。键名与顺序以此为准。
- 演示回答（`infra/src/demo-ai-inventory-write-down.ts`）：引用“7836.45”“2836.45”“111063.55”，说明总额比较不需计提而逐项须计提；有转回时引用转回金额。教学模式开启时说明“成本与可变现净值孰低”“逐项计提”与“在原计提金额内转回”。

**工具输入边界**（D900）：
- 字段规则 `inventoryWriteDownFieldIssue`（逐字段）三层共用；行规则与行数规则只在核心。请求体由固定字段、`z.string().max(40)` 与 16 行上限限制大小；多余字段 → 400。
- 每个边界三层各测 N 与 N+1：名称 40 与 41 码元、1 与 0 码元；金额上限与上限加 0.01、2 与 3 位小数、0 与 −0.01；行数 8 与 9（核心）、16 与 17（HTTP）。
- 发送：输入、计算结果。不发送：公司名称、科目、凭证、库存台账。

### 冲突域

- core：新 `contracts/inventory-write-down.ts`；`core/package.json` 子路径与 `scripts/check-boundaries.mjs` 映射（只追加）；新 `ai-interpret-scopes/inventory-write-down.ts`；解读登记、范围枚举、`contracts/ai-interpret.ts` 与 `contracts/ai-interpret-request.ts`（只追加 `inventoryWriteDown`）、OpenAPI（只追加）；`textbook/`（新 `fa9-inventory-write-down.ts`、`figures-fa9.ts`，`catalogue.ts`、`index.ts` 追加）；**教材契约**（唯一修改者，一次加入两个路由）。
- infra：新演示模板 `demo-ai-inventory-write-down.ts`，演示脚本表只追加一环；新 `infra/test/http/ai-interpret-fa-s44.test.ts`；新 `textbook-walkthrough-fa9.ts`；再导出文件追加一行；走查慢测加一次调用并更新用例标题。
- docs：`docs/user/teaching-samples.md` 追加 FA-9 行。
- web：新 `inventory/InventoryWriteDown.tsx`、`inventory-write-down-*.ts(x)`、`use-inventory-write-down.ts`、`inventory-write-down.css`；`App.tsx` 与 `ui/labels.ts`（只按“首屏”条款追加）；`web/test/App.test.tsx` 的 UI-14 分组用例（“贸易往来”组列表与侧栏序列各追加一项）；解读文案（只追加，放 SPLIT-S44 搬移后的计算器文案文件）。
- 新测试文件在 `scripts/test-shard-weights.json` 追加权重（只追加，D821）。
- 不碰：库存台账页 `/inventory` 与存货发出计价页、`ai-interpret.css` 与面板组件、其他计算器页面、迁移。

### 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | FA-9 手算常数：<br>• 两张表每格（展示层）与分录预览两行；<br>• `aggregateShortfall` 0.00 而合计应有准备 7,836.45；<br>• 四个对照用例每个键（含 `nrvBelowZero: true` 与第 2 行 `allowance_exceeds_cost`） | 单元测试 + 场景测试 | Linux CI | 新增 `core/test/application/inventory-write-down.test.ts`、`infra/test/scenarios/textbook/fa9-inventory-write-down.test.ts` |
| 2 | 边界：1 行与 8 行可算、0 行与 9 行 `items_out_of_range`；所有金额取上限、8 行时合计不溢出、不丢精度；已有准备等于成本可算、多 0.01 报行规则 | 单元测试 | Linux CI | 同 1 |
| 3 | 页面：<br>• 深链 `?sample=FA-9` 预填并显示逐项表、合计、总额比较对照与分录预览；<br>• 计提 / 转回 / 无用文字加图标，不只靠颜色；<br>• 可变现净值为负的行有注明；<br>• 加行、删行只用键盘可完成，加行后焦点在新行首个字段；<br>• 错误显示在出错字段旁，由 `role="alert"` 朗读；<br>• 中英、红绿；缺键测试；字段边界 N/N+1 | 组件测试 | Linux CI | 新增 `web/test/inventory-write-down.test.tsx`、`inventory-write-down-keys.test.tsx` |
| 4 | 解读：<br>• 服务端上下文 `result` 与 FA-9 全部三行逐键、逐值相等（上面 JSON 为其中一行）；<br>• 请求夹带 `result` 返回 400；<br>• 同一输入下页面每格与该 JSON 一致；<br>• 9–16 行返回 200 `invalid`/`scope_too_large`，17 行返回 400；多余字段返回 400 | HTTP 测试（`aiHttpFixture`） | Linux CI | 新增 `ai-interpret-fa-s44.test.ts` |
| 5 | 演示回答引用“7836.45”“2836.45”“111063.55”（中英各一）；全部转回输入下引用“5000.00”与“转回 / reversal”；教学模式关闭时无“会计原理” | 单元测试 | Linux CI | 新增 |
| 6 | 零写入：解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 4 |
| 7 | 走查（E2E）：财务会计用例从公司页清单只用键盘打开 FA-9，页面显示 7,836.45 与“计提 2,836.45”，✦ 解读引用“7836.45”并满足 PANEL-01 统一判据；真实 Chrome 390 px：页面无横溢，逐项表三步断言；用例 ≤ 90 s；慢测文件 ≤ 250 行 | 走查慢测 | Linux CI | 共同规则 |
| 8 | 打包：按下表，单项按本 PR 实际 base → head；列出首屏新增的全部源码行 | bundle-measure | Linux CI | PR |

### 性能考虑

纯计算，至多 8 行、每行常数次十进制加减。无数据库读取；解读沿用通用 Bench。

### 预期 bundle 增长（基线取自 run 47777307914）

| 项 | 预算 |
| --- | --- |
| 首屏（153,001 B） | ≤ +150 B（按本 PR 实际 base）；S44 总量见 D977 |
| 受影响路由 | • 新路由 `src/inventory/InventoryWriteDown.tsx` 合计 ≤ 20,480 B；<br>• 公司页 ≤ +128 B（教材契约两个新路由）；<br>• 其余路由 ±0 |
| 共用解读面板（路由 17,089 B）与 `_interpret-button.js` | 共用解读面板 ≤ +400 B；`_interpret-button.js` ±0 |

### 可读性

- 页面上方一句话：“存货按成本与可变现净值孰低计量；逐项比较，不能用总额相抵。”
- 输入为一张可编辑表，每行一个存货项目；列头带口径说明（如“至完工估计将要发生的成本”）。
- 结果分四块：逐项表（可变现净值、应有准备、本期调整、期末账面价值）；合计；总额比较对照（“按总额比较：差额 0.00；逐项比较：应有准备 7,836.45”并列）；分录预览。
- 教学模式开启时，“会计原理”解释可变现净值、逐项计提与转回上限，并注明美国准则不允许转回。
- 数字右对齐、千分位。390 px 下逐项表横向滚动、首列固定。

### R3 与迁移

**R3**：需要（界面）。证据：中、英各一张结果（计提）；全部转回一张；可变现净值为负一张；行规则错误一张；AI 解读面板一张；红绿主题各一张。

**迁移**：不加。

## FAMA-23 亏损产品是否停产（MA-11）

**来由**：按完全成本算出的“亏损产品”不一定该停产。停产后失去的是该产品的边际贡献；省下的只有可避免的专属固定成本；分摊给它的共同固定成本照样发生，转由其他产品承担；腾出的产能若另有用途，其收益是继续生产的机会成本。所依教材：OpenStax V2 第 10 章 Short-Term Decision Making（Keep or Discontinue a Segment or Product）；人大《管理会计学》短期经营决策章（亏损产品是否停产）；CPA《财务成本管理》短期经营决策章。

**设计**，见 D980：
- 新页面 `/management/keep-or-drop`（`web/src/management/KeepOrDrop.tsx`）。
  - 名称：“亏损产品是否停产”（en “Keep or drop a product line”）；导航短键 `shell.keepOrDrop`。
  - `?sample=MA-11` 预填深链；预填作为初始状态。
- **假设**（页面注明）：停产不影响其他产品的销量；可避免的专属固定成本停产后全部消失；共同固定成本总额不变；腾出产能的用途只有一种，收益已知。
- **输入**：六个固定字段，没有行数组。

  | 键 | 中文 | 规则 |
  | --- | --- | --- |
  | `revenue` | 该产品销售收入 | 金额 0 ≤ x ≤ 1,000,000,000,000，最多 2 位小数 |
  | `variableCost` | 该产品变动成本总额 | 同上 |
  | `avoidableFixedCost` | 停产后可避免的专属固定成本 | 同上 |
  | `allocatedFixedCost` | 分摊给该产品的共同固定成本（停产后照样发生） | 同上 |
  | `alternativeIncome` | 停产后腾出产能的收益（如出租） | 同上 |
  | `otherProductsProfit` | 其余产品的营业利润（已承担现行分摊） | 金额 −1,000,000,000,000 ≤ x ≤ 1,000,000,000,000，最多 2 位小数 |

- **计算**（纯函数 `calculateKeepOrDrop`，与 schema 同在 `core/src/contracts/keep-or-drop.ts`）：
  - 边际贡献 = 收入 − 变动成本（可为负）。
  - 专属利润（产品贡献） = 边际贡献 − 可避免的专属固定成本。
  - 该产品营业利润（完全成本口径） = 专属利润 − 分摊的共同固定成本。只作对照，不参与决定。
  - 停产影响 = 腾出产能收益 − 专属利润（停产后公司利润的变化）。
  - 决定：停产影响 > 0 → `drop`；< 0 → `keep`；= 0 → `indifferent`（“停产与否利润相同”）。
  - 公司利润：继续生产 = 其余产品利润 + 该产品营业利润；停产 = 其余产品利润 − 分摊的共同固定成本 + 腾出产能收益。两者之差恒等于停产影响，测试断言这一恒等式。
- **不适用与错误**：所有限制都是字段规则；没有整组规则。核心收到不合规输入时返回 `invalid` 并指出字段。
- **两层口径**：全部金额是两位小数的加减，两层相同。

**MA-11 样例与手算预期**（“一家家具厂的餐椅线”，自编）：
- 餐椅销售收入 420,000.00；变动成本 273,437.50；可避免的专属固定成本（专用模具租金与生产线工长薪酬）96,000.00；分摊的共同固定成本（厂房折旧与管理费用）75,000.00；腾出产能的收益 0.00；其余产品营业利润 186,000.00。

| 项 | 金额 |
| --- | --- |
| 边际贡献（420,000.00 − 273,437.50） | 146,562.50 |
| 专属利润（− 96,000.00） | 50,562.50 |
| 该产品营业利润（− 75,000.00） | −24,437.50 |
| 停产影响（0.00 − 50,562.50） | −50,562.50 |
| 决定 | 继续生产（`keep`） |
| 公司利润：继续生产 / 停产 | 161,562.50 / 111,000.00 |

- **教学要点**：餐椅账面亏损 24,437.50，但停产后公司利润反而减少 50,562.50：失去的专属利润是 50,562.50，分摊的 75,000.00 停产后仍要由其余产品承担。
- **对照用例**（自编，其余不变）：
  - 腾出车间可出租：腾出产能收益 60,000.00 → 停产影响 +9,437.50、`drop`；公司利润停产 171,000.00。
  - 无差别：腾出产能收益 50,562.50 → 停产影响 0.00、`indifferent`；公司利润两者都是 161,562.50。
  - 专属利润为负：可避免的专属固定成本 160,000.00、收益 0.00 → 专属利润 −13,437.50、该产品营业利润 −88,437.50、停产影响 +13,437.50、`drop`；公司利润继续生产 97,562.50、停产 111,000.00。

**解读范围 `keepOrDrop`**：
- 上下文接口 `KeepOrDropContext` 放新文件 `core/src/application/ai-interpret-scopes/keep-or-drop.ts`，同形 `{ scope, teaching, language, inputs, result }`。`result` 由服务端用 `calculateKeepOrDrop` 重算；请求夹带 `result` 返回 400。不发公司数据。
- `result` 的固定键，以 MA-11 为例：

  ```json
  "result": {
    "status": "value",
    "product": {
      "revenue": "420000.00",
      "variableCost": "273437.50",
      "contributionMargin": "146562.50",
      "avoidableFixedCost": "96000.00",
      "segmentMargin": "50562.50",
      "allocatedFixedCost": "75000.00",
      "operatingProfit": "-24437.50"
    },
    "alternativeIncome": "0.00",
    "change": "-50562.50",
    "decision": "keep",
    "companyProfit": { "keep": "161562.50", "drop": "111000.00" }
  }
  ```

- 输入不合规时 `result` 为 `{ "status": "invalid", "issues": [...] }`。键名与顺序以此为准。
- 演示回答（`infra/src/demo-ai-keep-or-drop.ts`）：引用“-24437.50”“50562.50”“-50562.50”，说明账面亏损不等于应停产。`drop` 与 `indifferent` 各有对应句式。教学模式开启时说明专属利润、可避免与不可避免的固定成本、机会成本：分摊的“75000.00”停产后仍发生。

**工具输入边界**（D900）：
- 字段规则 `keepOrDropFieldIssue`（逐字段）三层共用；没有整组规则，不设行数上限。请求体由固定字段与 `z.string().max(40)` 限制大小；多余字段 → 400。
- 每个边界三层各测 N 与 N+1：金额上限与上限加 0.01、2 与 3 位小数、0 与 −0.01；`otherProductsProfit` 的下限与下限减 0.01。
- 发送：输入、计算结果。不发送：公司名称、科目、凭证、往来单位。

### 冲突域

- core：新 `contracts/keep-or-drop.ts`；`core/package.json` 子路径与 `scripts/check-boundaries.mjs` 映射（只追加）；新 `ai-interpret-scopes/keep-or-drop.ts`；解读登记、范围枚举、`contracts/ai-interpret.ts` 与 `contracts/ai-interpret-request.ts`（只追加 `keepOrDrop`）、OpenAPI（只追加）；`textbook/`（新 `ma11-keep-or-drop.ts`、`figures-ma11.ts`，`catalogue.ts`、`index.ts` 追加 MA-11）。
- infra：新演示模板 `demo-ai-keep-or-drop.ts`，演示脚本表只追加一环；新 `infra/test/http/ai-interpret-ma-s44.test.ts`；新 `textbook-walkthrough-ma11.ts`；再导出文件追加一行；走查慢测加一次调用并更正管理会计用例标题；目录 HTTP 测试的条数与末两项。
- docs：`docs/user/teaching-samples.md` 追加 MA-11 行（rebase 到 FAMA-22 之后）。
- web：新 `management/KeepOrDrop.tsx`、`keep-or-drop-*.ts(x)`、`use-keep-or-drop.ts`、`keep-or-drop.css`；`App.tsx` 与 `ui/labels.ts`（只按“首屏”条款追加）；`web/test/App.test.tsx` 的 UI-14 分组用例（管理会计链接所在组列表与侧栏序列各追加一项，见 [UI-15](UI-15-management-nav-group.md) 设计 5）；解读文案（只追加）。
- 新测试文件在 `scripts/test-shard-weights.json` 追加权重（只追加）。
- 不碰：教材契约（由 FAMA-22 一并加入）、`ai-interpret.css` 与面板组件、其他管理会计页面与 hook、迁移。

### 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | MA-11 手算常数：<br>• 上表每格；<br>• 三个对照用例每个键；<br>• 四个用例都满足“停产公司利润 − 继续生产公司利润 = 停产影响” | 单元测试 + 场景测试 | Linux CI | 新增 `core/test/application/keep-or-drop.test.ts`、`infra/test/scenarios/textbook/ma11-keep-or-drop.test.ts` |
| 2 | 边界：收入低于变动成本（边际贡献为负）可算；所有字段取上限或下限时不溢出、不丢精度；分摊的共同固定成本从 0 改为上限时决定与停产影响不变 | 单元测试 | Linux CI | 同 1 |
| 3 | 页面：<br>• 深链 `?sample=MA-11` 预填并显示产品损益（完全成本与专属利润两行对照）、决定与两种方案的公司利润；<br>• 决定用文字（“继续生产 / 停产 / 无差别”）加图标，不只靠颜色；<br>• 分摊的共同固定成本行标“停产后仍发生”；<br>• 错误显示在出错字段旁，由 `role="alert"` 朗读；<br>• 中英、红绿；缺键测试；只用键盘一例；字段边界 N/N+1 | 组件测试 | Linux CI | 新增 `web/test/keep-or-drop.test.tsx` |
| 4 | 解读：<br>• 服务端上下文 `result` 与上面 MA-11 JSON 逐键、逐值相等；<br>• 请求夹带 `result` 返回 400；<br>• 同一输入下页面每格与该 JSON 一致；<br>• 字段边界 HTTP 层 N 通过、N+1 返回 400；多余字段返回 400 | HTTP 测试（`aiHttpFixture`） | Linux CI | 新增 `ai-interpret-ma-s44.test.ts` |
| 5 | 演示回答引用“-24437.50”“50562.50”“-50562.50”（中英各一）；出租输入下引用“停产 / drop”与“9437.50”；教学模式关闭时无“会计原理” | 单元测试 | Linux CI | 新增 |
| 6 | 零写入：解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 4 |
| 7 | 整合验收与走查（E2E，见“共同规则”）：<br>• 目录严格解析 20 项、顺序正确；<br>• 管理会计用例从清单用鼠标打开 MA-11，页面显示 −50,562.50 与“继续生产”，✦ 解读引用“50562.50”并满足 PANEL-01 统一判据；<br>• 真实 Chrome 390 px：页面无横溢；产品损益表三步断言；<br>• 两个用例各 ≤ 90 s；慢测文件 ≤ 250 行；两个用例标题与所走样例一致 | HTTP 测试 + 走查慢测 | Linux CI | rebase 到 FAMA-22 之后 |
| 8 | 打包：按下表，单项按本 PR 实际 base → head；列出首屏新增的全部源码行 | bundle-measure | Linux CI | PR |

### 性能考虑

纯计算，固定六个字段的十进制加减，常数时间。无数据库读取；解读沿用通用 Bench。

### 预期 bundle 增长（基线取自 run 47777307914）

| 项 | 预算 |
| --- | --- |
| 首屏（153,001 B） | ≤ +150 B（按本 PR 实际 base）；S44 总量见 D977 |
| 受影响路由 | • 新路由 `src/management/KeepOrDrop.tsx` 合计 ≤ 20,480 B；<br>• 公司页 ±0（不改契约）；<br>• 其余路由 ±0 |
| 共用解读面板与 `_interpret-button.js` | 共用解读面板 ≤ +400 B；`_interpret-button.js` ±0 |

### 可读性

- 页面上方一句话：“比较停产后失去的专属利润与省下、换来的收益；分摊进来的共同固定成本停产后照样发生。”
- 输入分三块：该产品（收入、变动成本、可避免的专属固定成本、分摊的共同固定成本），停产后的替代用途（收益），其余产品（营业利润）。
- 结果分三块：
  - 产品损益：边际贡献 → 专属利润 → 营业利润逐行，每行一句口径说明；专属利润行加粗，营业利润行注明“含停产后仍发生的分摊”；
  - 决定：大号文字“继续生产 / 停产 / 无差别”与停产影响；
  - 公司利润：继续生产、停产两栏并列。
- 教学模式开启时，“会计原理”解释专属利润、可避免成本与机会成本。
- 数字右对齐、千分位。390 px 下产品损益表横向滚动、首列固定。

### R3 与迁移

**R3**：需要（界面）。证据：中、英各一张结果（继续生产）；停产一张；无差别一张；字段错误一张；AI 解读面板一张；红绿主题各一张。

**迁移**：不加。

## 不在范围

- 存货跌价准备接入账簿：从库存台账带入成本、按公司数据计提并生成凭证；有合同与无合同部分分别计提；用于生产的材料按产成品判断；亏损合同的预计负债；固定资产、无形资产等长期资产减值（与 OQ-08 相关，待用户决定）。
- 限制资源下的产品组合等其他短期决策；停产对其他产品销量的连带影响；多产品同时停产。
- 解读面板的布局（归 PANEL-01）；库存页、存货发出计价页与其他管理会计页面本身的改动；导航分组（归 UI-15）。

## 设计自查

- 简单：每个样例一份数据、一条场景测试、一条走查、一个 AI 触点；两项都不加迁移、不加写路径、不加端点。
- 一致：沿用 FA-7（行表 + 计提 / 转回方向）与 MA-10（固定字段 + 三态决定）的页面骨架、三层边界与解读形状；预填作为初始状态，避免 FLAKE-15/16 的竞态。
- 性能先于实现：两项都是纯计算，不加查询；首屏处理与打包预算按 run 47777307914 事先定好；共用文件腾行由 SPLIT-S44 统一先做，避免三项各自拆分同一文件。
