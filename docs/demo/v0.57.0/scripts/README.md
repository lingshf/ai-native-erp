# v0.57.0 Demo 脚本（派生自 v0.56.0 脚本，main `a43bb3b0` 之上的 RC）

本目录是 `docs/demo/v0.56.0/scripts/` 的副本，版本字符串改为 0.57.0（`capture-v0.57.0.mjs`、`run-v0.57.0.ps1`、`steps-v0.57.0.ps1`）；下文凡写 `v0.56.0` 及更早版本的小节保留为历史记录。

## v0.57.0 的增量（场景 152–155）

- 场景 152 / 152b（FA-47 合同成本：样例；清空增量取得成本后 ✦ 阻断）、153 / 153b（MA-45 寿命期不同的互斥项目：清空项目 A 原始投资后阻断）、154 / 154b（MA-46 资本结构决策：清空息税前利润后阻断）、155 / 155b（FA-48 重大融资成分：清空合同对价后阻断）；`capture/s88-scenes.mjs`（`s86-scenes.mjs` 原样保留）。
- 目录行数 90 → 94（`CATALOGUE_ROWS`）；共 218 个场景函数、假浏览器自测 528 张 = 512 + 8 × 2。场景 110 的两组之和须等于 94（预期 FA 48、MA 46）。
- 选择器与字段 id（`.ccs-/ulp-/csd-/sfc-results-body`、`#ccs-incrementalCost`、`#ulp-investmentA`、`#csd-ebit`、`#sfc-consideration`）与文案来自 `packages/web/src/{contract-costs,unequal-life-projects,capital-structure,significant-financing}`（四页都用共享的 `management/calculator-results.tsx` 骨架）；数字取自用户文档与 PR 正文。**这些选择器与数字已由真 Chrome 的 browser-dry 证明（528 张，exit 0）；slot-run 尚未证明**（见 [../README.md](../README.md)）。FA-48 没有整组规则，所以它的阻断场景靠清空字段，不靠规则。
- `fake-browser.mjs` 补了：✦ 按钮名与阻断路由、样例链接、演示回答、阻断字段、目录分组计数 48 / 46。
- 其余逻辑与 v0.56.0 相同（含 D1366 的 `Invoke-Native`）。
## v0.56.0 的增量（场景 150–151）

- 场景 150 / 150b（FA-46 附退货条款的销售：样例；清空退货期满实际退货数量后 ✦ 阻断）、151 / 151b（MA-44 陆续供应与自制外购：清空年需要量后阻断）；`capture/s86-scenes.mjs`。
- 目录行数 88 → 90（`CATALOGUE_ROWS`）；共 210 个场景函数、假浏览器自测 512 张 = 504 + 4 × 2。场景 110 的两组之和须等于 90（预期 FA 46、MA 44）。
- 选择器与字段 id（`.swr-/gs-results-body`、`#swr-unitsReturned`、`#gs-annualDemand`）与文案来自 `packages/web/src/{sales-with-right-of-return,gradual-supply}`（两页都用共享的 `management/calculator-results.tsx` 骨架，类名规则与 S85 相同）；数字取自 `packages/infra/test/support/textbook-walkthrough-{fa46,ma44}.ts` 的说明与 PR 正文。**这些选择器与数字已由真 Chrome 的 browser-dry 证明（512 张，exit 0）；slot-run 尚未证明**（见 [../README.md](../README.md)）。
- `fake-browser.mjs` 为新页补了：✦ 按钮名与阻断路由（`sales-with-right-of-return` 不在 `management/` 之下，`gradual-supply` 在其下）、样例链接、演示回答、阻断字段、目录分组计数 46 / 44。
- 其余逻辑与 v0.55.0 相同。
## v0.55.0 的增量（场景 146–149）

- 场景 146 / 146b（FA-44 可变对价：样例；清空限制上限后 ✦ 阻断）、147 / 147b（MA-42 营运资本筹资策略：清空股东权益后阻断）、148 / 148b（FA-45 奖励积分：清空合同价款后阻断）、149 / 149b（MA-43 保险储备：清空年订货次数后阻断）；`capture/s85-scenes.mjs`。
- 目录行数 84 → 88（`CATALOGUE_ROWS`）；共 206 个场景函数、假浏览器自测 504 张 = 488 + 8 × 2。场景 110 的两组之和须等于 88（预期 FA 45、MA 43）。
- 选择器与字段 id（`.vc-/wcf-/clp-/ss-results-body`、`#vc-constraintAmount`、`#wcf-equity`、`#clp-contractPrice`、`#ss-ordersPerYear`）与文案来自 `packages/web/src/{variable-consideration,working-capital-financing,customer-loyalty-points,safety-stock}`；数字取自 `packages/infra/test/support/textbook-walkthrough-{fa44,ma42,fa45,ma43}.ts` 的说明。这些选择器和数字已在 2026-12-23 窗口的真 Chrome browser-dry（504 张）中证明；slot-run 未证明（见 [../README.md](../README.md)）。
- 其余逻辑与 v0.54.0 相同。

## v0.54.0 的增量（场景 140–145）

- 场景 140 / 140b（FA-41 设定受益计划：样例；清空当期服务成本后 ✦ 阻断）、141 / 141b（MA-39 可转换债券筹资：清空转换比例后阻断）、142 / 142b（MA-40 投资项目敏感分析：清空价格后阻断）、143 / 143b（FA-42 成本法转为权益法：清空处置比例后阻断）、144 / 144b（FA-43 售后租回：清空年租金后阻断）、145 / 145b（MA-41 管理用财务报表分析：清空本年利息后阻断）；`capture/s83-scenes.mjs`。
- 目录行数 78 → 84（`CATALOGUE_ROWS`）；共 198 个场景函数、假浏览器自测 488 张 = 464 + 12 × 2。场景 110 的两组之和须等于 84（期望 FA 43、MA 41）。
- 选择器与字段 id（`.dbp-/cvb-/pjs-/emt-/slb-/msa-results-body`、`#dbp-currentServiceCost`、`#cvb-conversionRatio`、`#pjs-price`、`#emt-disposedPercent`、`#slb-annualRent`、`#msa-currentInterest`）与文案来自 `packages/web/src/{defined-benefit-plan,convertible-bond,project-sensitivity,equity-method-transition,sale-leaseback,managerial-statement-analysis}`；数字取自 `packages/infra/test/support/textbook-walkthrough-{fa41,ma39,ma40,fa42,fa43,ma41}.ts` 的说明。**这些选择器和数字尚未在真实浏览器中证明**（RC 阶段未开浏览器；假浏览器自测只证明接线）。
- 其余逻辑与 v0.53.0 在 f9c169ab 的状态相同（含 #1203 的定位修正）。

## v0.53.0 的增量（场景 138–139）

- 场景 138 / 138b（FA-40 公允价值计量：样例；市场 A 价格 5 使净额为 0、整组规则不满足时 ✦ 阻断）、139 / 139b（MA-38 投资组合的风险与报酬：样例；清空相关系数后阻断）；`capture/s80-scenes.mjs`。
- 目录行数 76 → 78（`CATALOGUE_ROWS`）；共 186 个场景函数、假浏览器自测 464 张 = 456 + 4 × 2。场景 110 的两组之和须等于 78（期望 FA 40、MA 38）。
- 选择器与字段 id（`.fvm-results-body`、`#fvm-priceA`、`.ptf-results-body`、`#ptf-correlation`）与文案来自 `packages/web/src/{fair-value-measurement,portfolio-risk}`；答案中的数字 21.00 / 22.00 / 23.00 与 14.00 / 12.65 / 16.00 来自 PR 正文，均待真实浏览器证明。
- 定位修正（第 5 次运行，场景 138 en-green-1440）：`.fvm-results-body` 高 856 px，视口 900 px，应用栏 48 px（`scroll-padding-top`）；`revealTop` 把它「安顿」到 y 44，顶边在栏下，`mustBeOnScreen` 的顶边探针命中栏。页面本身没问题（页面按窗口滚动，栏是 sticky）。现在高度超过「视口 − 栏」的元素按 tall 处理（滚到 `REVEAL_MARGIN`，断言标题与首行），能放下的元素顶边至少在栏高处。自测 `screen.selftest.mjs` 增加了 856 px 的用例（修正前失败）；单场景真实浏览器探针两种语言均通过，标题 Results 可见。
- 其余逻辑与 v0.52.0 在 `c7a6b765` 的状态相同；下面的 v0.52.0 小节保留为历史记录。

## v0.52.0 的增量（场景 133–137）

- 场景 133 / 133b（MA-34 租赁或购买：样例；租期 9 年超过税法折旧年限 8 年时 ✦ 阻断）、134 / 134b（MA-35 期权价值评估：样例；无风险利率 30 % 不低于上行幅度时阻断）、135 / 135b（MA-36 可持续增长率：样例；清空销售净利率后阻断）、136 / 136b（FA-39 企业合并：样例；清空合并成本后阻断）、137 / 137b（MA-37 短期筹资决策：样例；信用期 10 天不晚于折扣期时阻断）；`capture/s79-scenes.mjs`。
- 目录行数 71 → 76（`CATALOGUE_ROWS`）；共 182 个场景函数、假浏览器自测 456 张 = 436 + 10 × 2。场景 110 的两组之和须等于 76（期望 FA 39、MA 37）。
- 选择器、字段 id（`#lb-leaseTerm`、`#ov-riskFreeRate`、`#sg-profitMargin`、`#bcm-consideration`、`#stf-creditDays`）与文案来自 `packages/web/src` 和 `packages/infra/test/demo-ai-*.test.ts` 的样例答案，已在 2026-12-22 的正式运行中由真实浏览器证明（场景 133–137b 全部通过）。FA-39 与 MA-36 的越界取清空必填字段，因为它们的范围越界是否走阻断说明当时未经证明；运行中两者都显示缺字段提示且不出结果。
- 其余逻辑（定位辅助、`ERP_CAPTURE_SURVEY` 排查模式、窗口脚本）与 v0.51.0 在 2fb0502f 的状态相同；下面的 v0.51.0 小节保留为历史记录。

## v0.51.0 的增量（场景 130–132，app 树 4a01f68）

- 场景 130 / 130b（MA-32 企业价值评估：样例；g 12 % 不低于 WACC 时越界、✦ 阻断）、131 / 131b（MA-33 产品定价：样例；清空直接材料后 ✦ 阻断）、132 / 132b（FA-38 出租人租赁：样例；期数 7 超过使用寿命 6 时越界、✦ 阻断）；`capture/s77-scenes.mjs`。FA-37 不单设场景：其宿主公司随一键生成的 4 家公司出现，场景 01 与 110 数样例行。
- 目录行数 67 → 71（`CATALOGUE_ROWS`）；共 172 个场景、假浏览器自测 436 张 = 424 + 6 × 2。
- D1305 ② 场景 110 不再写死 36 / 31：分组标题里的数字必须等于其下数到的样例行数，两组之和必须等于 `CATALOGUE_ROWS`（71，期望 FA 38、MA 33）。目录行数的来源命令（在被测提交上、无浏览器）：`node --input-type=module -e "import('./packages/core/src/textbook/catalogue.ts').then(m=>console.log(m.textbookCatalogue.length))"`。
- D1305 ③ `placementProblem`：元素高于视口时明说“element taller than the viewport … assert its title or first item”，不再报一个场景无法修复的“不在视口内”；新场景断言标题、首行或首个图标。
- 选择器与文案来自 `packages/web/src`，门 2 前未经真实浏览器证明。D1305 ④–⑥（窗口脚本的 `@erp` 联接与预检、窗口请求列出常驻进程）见 `window-commands.ps1` 与 [../README.md](../README.md)。
- 门 2 的三次失败修复了定位辅助（#1175、#1177、#1182，原因见 [../run-through.md](../run-through.md)）：不能完整放进视口的表，把表头滚到视口顶部，只断言表头和第一行数据；放得下的元素用 `min(120, 视口高 − 高)` 的边距并整体断言；高于视口的非表格元素断言首个子元素（标题）和第一行数据；`revealTop` 内部落位后再校验，并探测元素上沿 2 px 没有被固定顶栏遮住；`revealBottom`（`capture/placement.mjs`）用 `bottomRevealMargin` 按可用空间收紧下边距，顶栏高度取自 `html` 的 `scroll-padding-top`。
- **排查模式 `ERP_CAPTURE_SURVEY=1`**：只用于 dry 排查，不是证据运行。某个场景失败时记录下来并继续，一次列出两种语言的全部失败场景，写 `survey-failures.json`（路径已换成占位），最后仍以失败退出；可与 `ERP_CAPTURE_SCENES` 合用。正式窗口运行不得设置它（也不得设置 `ERP_CAPTURE_SCENES`）。自测 `survey mode lists every failing scene …` 覆盖：失败场景在两种语言下都被列出、通过的场景仍被拍下、运行仍失败。

## v0.50.0 的增量（场景 121–124，app 树 7314448）

- 场景 121 / 121b / 121c（MA-29 资金需要量预测：样例、改 F 后的失效提示、销售额超过 2 倍基期的越界输入使 ✦ 阻断；`capture/s74-scenes.mjs`）、122（UI-18 第 8 步：FA-6 银行对账无结果时 ✦ `aria-disabled`）、123 / 123b（D1280：FA-36 缺少字段与不合法字段的提示点名字段）、124 / 124b / 124c（D1279：应用栏在 390 / 679 px 为两行、680 px 为一行）。
- 目录行数 65 → 67（`CATALOGUE_ROWS`）；共 169 个场景（新增 125–129）、假浏览器自测 424 张 = 402 + 11 × 2。
- 选择器与文案来自 `packages/web/src`，门 2 前未经真实浏览器证明（尤其 123b 的 `12abc` 是否被 FA-36 判为不合法）。
- 从 v0.50.0 起，`capture.selftest.mjs` 不进 CI，是发布候选清单的必做项（D1282 ⑧，须在规则 16 窗口内本地运行）；CI 的 `demo-selftest` 只跑 screen、shoot-guard、window-commands。

## v0.48.0 的增量（场景 116–120，app 树 7a6a741）

- 场景 116 / 116b / 116c / 116d（FA-36 会计政策变更：样例、不能用未来适用法、✦ 阻断、失效态）：真页面的英文结果块高 794 px，场景开头把视口设为 1000 px 高。
- 场景 117（UI-22：长答案滚动时标题、演示徽标与关闭按钮留在面板顶部）、118（UI-18 第 7 步：投资中心、转移定价的 ✦ 阻断）、119（④d：面板已开时输入变无效，面板立即关闭、焦点留在输入框）、120（公司页 1440 / 390 px、FA-26 英文 1440 px 6 列、投资中心 1440 / 1180 / 390 px；`lastColumn` 内先 `revealTop`，截图用 `keepScroll`、`badgeOptional`）。现金预测例外（D1273 ⑨）不拍，由单元测试覆盖。
- 产品行为自 v0.47.0 起的变化，脚本与假浏览器按真页面改：输入无效时已开的 ✦ 面板自行关闭，所以场景 57b、67（MA-21 并列）、77（FA-27 年限超限）改为等待面板数为 0 且 ✦ `aria-disabled=true`，不再点收起；67 的负例自测改为“并列时面板仍开着则失败”（`ERP_FAKE_TIEOPEN`）；假浏览器在 `ipInvalid` 时 `aside.ai-interpret` 计数为 0，`aria-disabled` 的匹配也认 `role(button,/?…` 形式。
- 目录行数改为 64（36 FA + 28 MA，`01-catalogue-64-*`）；场景 01 的 en 目录先把视口设为 `ceil(表高)+400` 再 `revealTop`。
- 等待：`generate()` 末尾轮询 ✦ 解读入口变为可用（最多约 120 s），MA-4 状态等待 120 s，`WAIT_MS` 由 30 s 升到 90 s（满载机器上的瞬时慢）。
- 74c / 74d：假浏览器不再默认让 en FA-26 表超出外框（#1113 之后英文表头折行），张数差消失；`ERP_FAKE_GGOVERFLOW` 仍可强制溢出以自检。
- 共 155 个场景；截图 384 张（358 基线 + 场景 116–120 的 13 个截图 × 2 种语言），假浏览器与真 Chrome 一致。

## v0.47.0 的增量（场景 111–115，app 树 6c89ae0）

- 场景 111 / 111b（FA-34 资产负债表日后事项）、112 / 112b（FA-35 前期差错更正）、113 / 113b（MA-28 股利政策）：样例、✦ 解读，各带一个失效态（`staleAfterEdit`，`region` 必填，#1093）。
- 评审补拍：111c（FA-34 非调整事项）、112c（FA-35 不重要差错）、111d / 112d（两页清空一个输入后 ✦ 阻断；阻断说明是 `section.*-results` 的首个 `p.*-note`）。115e 在 390 px 下先把目录卡滚到粘性侧栏横条之下、再滚到末列，断言 ✦ 表头与首个 ✦ 按钮在屏且未被覆盖；115c–e 文件名后缀为真实宽度。`placementProblem` 容许 0.5 px 子像素。
- 场景 114a–h（UI-18 第 5、6 步，8 个页面各清空一个输入后 ✦ 阻断，由 `STEP56` 表驱动）。
- 场景 115 / 115b–e（UI-21 公司页 ✦ 列：1440 px 面板展开与收起、1024 px 面板收起与展开、390 px；`shoot` 增加 `width` 与 `badgeOptional` 选项）。
- 目录行数改为 63（`01-catalogue-63-*`）；场景 110 的分组标题为 35 FA / 28 MA。
- 共 149 个场景、假浏览器自测 360 张，与真实 Chrome 门 2 每阶段的张数一致。FA-26 最宽输入的表在 en 下超出外框（表头更长）、在 zh 下放得下，所以只有 en-green 多出 74c / 74d 两张滚动图；v0.47.0 发布后在 S72 ③ 中修正，假浏览器改为按此建模（`ERP_FAKE_GGFIT` 强制放得下，`ERP_FAKE_GGOVERFLOW` 强制两种语言都超出），此前它默认不超出，因而少 2 张（v0.45.0 起的张数差异，根因即此；这里的“不是缺陷”指张数差异，不指表超出外框本身）。

## v0.46.0 的增量（场景 103–110，app 树 c62ed8e）

- 场景 103 / 103b（FA-31 非货币性资产交换；成本 810,000.00、差额 150,000.00、补价比例 6.25%；103b 把相关税费改为 20,000.00，成本 820,000.00，出现“输入已更改”）。
- 场景 104 / 104b（FA-32 外币报表折算；净利润 1,057,500.00、期末未分配利润 1,402,500.00、折算差额 165,000.00；104b 把平均汇率改为 7.0000，净利润 1,050,000.00、期末未分配利润 1,395,000.00）。
- 场景 105 / 105b（FA-33 持有待售资产；减记 50,000.00、转回 25,000.00、期末 525,000.00；105b 把期末公允价值改为 560,000.00，期末净额 545,000.00）。
- 场景 106 / 106b（MA-27 财务杠杆与无差别点；息税前利润 1,600,000.00、DOL 1.88、每股收益 0.8125 / 0.8250、无差别点 1,500,000.00；106b 把税率改为 40.00，每股收益 0.6375 / 0.6450）。
- 场景 107 / 107b（UI-18 第 3 步：FA-14 租赁负债、FA-10 利润分配，各清空一个输入后 ✦ 阻断）；108 / 108b（第 4 步：FA-11 会计利润填 -5,000,000.00（应纳税所得额为负）、FA-7 坏账准备清空调整前余额）。
- 场景 109（UI-19：MA-27 先阻断，换到 DEFAULT 账套再换回，✦ 仍阻断、面板与解读不回来；用 `page.goto` 改 `?company=`，不用应用栏下拉）；场景 110（UI-20：目录按 FA / MA 与章节分组，两个分组标题含 33 / 27 个样例，章节标题行含“外币折算”，样例行仍为 60）。
- 目录行数改为 60（`01-catalogue-60-*`）；分组后目录表里有分组与章节标题行，行数只数带行标题的样例行（`tbody tr:has(> th[scope="row"])`）。
- 共 126 个场景（新增 12 个场景函数）、假浏览器自测 312 张图 = 284 + 14 个截图 × 2 种语言（28）。选择器与文案来自 `packages/web/src`，门 2 前未经真实浏览器证明（含各 stale 的 `after` 数值、109 的换账套方式、110 的章节标题文字）。

## D1237 范围 A 的增量（v0.45.0，app 树 f1b29d5）

- 场景 100d–100j（UI-18 第 2 步，7 个财务页）：FA-15 债权投资、FA-16 其他债权投资、FA-17 公允价值投资、FA-18 预期信用损失、FA-19 可转债、FA-12 权益法、FA-13 合并抵销，各清空一个输入后 ✦ 阻断（沿用 `uiBlocked`）。
- 场景 101 / 101b（MA-25 信用政策决策；101b 把拟改方案的收款天数改为 40，利息 240,000.00、拟改税前损益 10,410,000.00，出现“输入已更改”）；场景 102 / 102b（MA-26 最佳现金持有量；102b 把现行持有量改为 40,000.00，现行总成本 3,900.00）。
- 共 114 个场景、假浏览器自测 284 张图（18 个场景 × 2 种语言 = 36 张属 v0.45.0）；目录行数改为 56（`01-catalogue-56-*`）。选择器与文案来自 f1b29d5 的 `packages/web/src`，门 2 前未经真实浏览器证明；101b / 102b 的“旧答案仍在”断言同为门 2 才能证明。

## S69 的变化（v0.45.0，FAMA-59 债务重组与 UI-18 第 1 步）

- 场景 97–100c（新增 7 个场景，共 103 个场景，自测共 262 张图）：97 FA-30 样例（以资产清偿）、98 债务转为权益工具、98b 跨字段错误（✦ 阻断）、99 ✦ 解读债务重组、100 / 100b / 100c 固定资产折旧、存货计价、存货跌价输入有误时 ✦ 阻断（`aria-disabled`、标题等于可见理由、点击不打开面板）。选择器与文案来自 `packages/web/src`，门 2 前未经真实浏览器证明。
- 场景 01 的目录行数在 S69 时为 54，范围 A 后为 56。
- 以下各节为 v0.44.0 的说明（沿用）。


本目录是 [v0.42.0 脚本](../../v0.42.0/scripts/README.md) 的副本，版本字符串改为 0.44.0，各版本目录自包含（不跨目录 import）。窗口流程、门 1 / 门 2、D1019 / D1022 规则、已知视口问题沿用 v0.41.0 / v0.42.0 的 README，不在此重复。场景清单与数字见 [../README.md](../README.md)。

## S66 的变化（v0.44.0，FG32-B 应计与自动冲回）

- `seed-s66.mjs`（新）：在 `seed-s65.mjs` 之后由 `run-v0.45.0.ps1` 调用（调用前再做一次 `Assert-Owner`），经公开接口建 zh / en 各 4 个虚构账套（`ACP*` 成对、`ACY*` 年末、`ACA*` ✦ 入口、`ACB*` 关账拦截），科目含 6610 电费、2241 应付费用、1132、6111、1123 预付费用（报表组 prepayments，预付类计划只接受此组）、6602 摊销费用；`ACY*` 的 2026-01..11 月为冻结（年度模式十二月结账要求前期不再开放，门 2 第 4 次运行 91d 发现）；`ACB*` 的 5 月为冻结并有一笔待冲回的 4 月电费应计；`ACA*` 有 2026-01 成对应计、12,000.00 的预付来源凭证与按月摊销计划。账套与 id 写入种子 id 文件的 `accrualCompanies` / `accrualIds`。
- 场景 90–96（共 96 个场景，自测共 248 张图）：见 [../README.md](../README.md)。
- 假浏览器与桩服务器补充应计、期末结账与 ✦ 入口；`capture.selftest.mjs` 增加 S66 用例；`stub-rehearsal.ps1` 校验 25 个账套、4 笔应计与 2 个摊销计划写入。
- **（历史说明，v0.47.0 起沿用）未在真实浏览器与真实服务器验证**：选择器、种子的期间默认值（按月教学账套）、期间“冻结”语义及关账是否另有其他阻塞，均待门 2。门 1 的桩演练（`stub-rehearsal.ps1`）本 PR 未运行（规则 16 范围内只批准了自测）。

## 相对 v0.42.0 的变化

- 目录行数改为 53（`01-catalogue-53-*`；FAMA-57 MA-24 与 FAMA-58 FA-29 使目录由 51 行增至 53 行）。
- 新增场景 76–89（zh / en 各一遍，1440 px；沿用 v0.42.0 惯例不补 390 px），共 89 个场景：
  - 76 FA-27 投资性房地产（76b 改输入后的“输入已更改”）；77 FA-27 年限超限；78 FA-28 资产组减值；79 MA-23 资本成本（79b 改 g 后“输入已更改，请重新解读”）；
  - 80 / 81 / 82 现金预测（基础、缺口、逾期项排除）；83 / 83b 导入预览与已导入，84 / 84b 期末 / 期初余额不符的导入拒绝；85 / 85b / 85c 自动匹配、手工匹配对话框、已匹配；86 / 86b / 86c 调整与更正预览、对账平衡；87 / 87b / 87c / 87d 3 月 / 4 月完成、重开原因、4 月重开；88 / 88b 完成前拒绝与冲销预览；89 ✦ 解读对账单；89b 已作废对账单（额外一张，无 ✦ 按钮）。文件名前缀以 `capture-v0.45.0.mjs` 的 `shoot(...)` 为准。
  - 每个场景的数字只取自页面实际显示的文字；现金预测的缺口 / 排除项说明与银行对账单的差额块用容忍的正则（金额中的小数点、尾随逗号）和“等待明确文字条件”而不是固定睡眠。
- `seed-s65.mjs`（新）：在 `seed-docs.mjs` 之后由 `run-v0.45.0.ps1` 调用（调用前再做一次 `Assert-Owner`），建虚构账套：`FC27`（现金预测；起始月 2026-03，现金 50,000.00）与 8 种起始状态的银行账套 `BK*`（空、已登记、已导入、已自动匹配、已匹配、已作废等，zh / en 各一份）。FG-26 起始数据：现金银行账户，开户余额 50,000.00（2026-01-15），凭证 B1–B10，3 月 / 4 月对账单；3 月终态 B 端 57,777.34、在途 350.00、超前 600.00、差额 0.00。DEFAULT 账套不能用于场景 85–88（需要按账套播种）。
- 路径占位：`capture-log.json` 与证据中的绝对路径一律换成 `<app>`、`<tool>`、`<evidence>`、`%TEMP%`；每张截图记 sha256（`capture-log.json` 的 `sha256`）。原始机器证据（如 `cleanup-evidence.txt`、runner 日志）仍含本机路径，属于机器原始记录，摘要才做占位。
- `window-commands.ps1`：第 1 步前把本机已有的 `node.exe` 进程（pid、ppid、开始时间，不含命令行）写入 `node-processes-before.tsv`，供窗口事后核对外部 Node；外部进程占用批准端口仍由 runner 的 `Assert-Owner` 中止（行为不变）。
- `window-commands.selftest.mjs`：首个样本的等待期限在“只需要看到样本 / 立即失败”的模式下放宽到 30–45 s，只有证明“期限内无样本”的三个模式保持 3 s（可用 `ERP_SELFTEST_SCALE` 放大）；被测的 `window-commands.ps1` 语义不变。自测监听端口改为 6798（v0.42.0 用 4999）。
- `screen.selftest.mjs` 的 TDZ 守卫改为检查 `await main();` 之后没有顶层声明（场景循环现在在 `main()` 中）。
- 假浏览器（`fake-browser.mjs`）补充 FA-27 / FA-28 / MA-23 / 现金预测 / 银行对账单页面，并能写出确定性的 PNG 字节（算 sha256）；失败注入变量 `ERP_FAKE_BADRECON`、`ERP_FAKE_BANKBADGE`，自测对应加负例。
- 桩服务器（`stub-server.mjs`）补充 S65 种子的写入路由；`stub-rehearsal.ps1` 的案例 A 校验 17 个账套、14 个银行账户、12 张对账单与 2 次作废都到达桩。
- ✦ 面板固定且会挡住点击，所以对账单页只在场景末尾打开它；登记 / 导入 / 对话框 / 已作废 / 打开前的截图用 `noBadge`（断言徽标不存在）。

## 捕获脚本结构

`capture-v0.47.0.mjs` 只是入口；场景代码按场景族拆在 `capture/`（`runner.mjs` 驱动，`scenes.mjs` 按运行顺序登记全部场景，顺序即证据的一部分）。自测经 `capture-source.mjs` 读取入口与 `capture/` 的全部文件。拆分是纯搬移（逐声明 AST 比对一致），见 `capture/README.md`。

## 命令

```powershell
# 门 1：桩演练（端口自选 6xxx–7xxx，OutDir 须为新建的空目录；不开浏览器）
pwsh -NoProfile -File docs/demo/v0.47.0/scripts/stub-rehearsal.ps1 -Port 6711 -OutDir <新目录>

# 自测（不被 Vitest 收集；不开端口，窗口自测用 6798）
node --test docs/demo/v0.47.0/scripts/capture.selftest.mjs        # 假浏览器整套 126 个场景
node --test docs/demo/v0.47.0/scripts/screen.selftest.mjs docs/demo/v0.47.0/scripts/shoot-guard.selftest.mjs docs/demo/v0.47.0/scripts/window-commands.selftest.mjs

# 门 2 / 正式窗口：在应用树（已检出产品 SHA）里运行，端口由窗口给定，不得是 4173 / 4392 / 4393
pwsh -NoProfile -File docs/demo/v0.47.0/scripts/window-commands.ps1 -AppRoot <应用树> -ToolRoot <工具树> -OutDir <新目录> -Port <窗口端口>
```

`run-v0.47.0.ps1` 只在新建的临时演示库上运行（`prepare.mjs` 从应用树加载产品代码，不连接真实账套或 `.bak`），结束后由辅助脚本删除账户目录并留下收据（`account-receipt.txt`、`cleanup-evidence.txt`）。

## 门 1（本地）

v0.47.0 的门 1（2026-12-16，规则 16 窗口内）：`capture.selftest.mjs` 84 / 84，`screen`、`shoot-guard`、`window-commands` 各 selftest 通过，`stub-rehearsal.ps1` 输出 `REHEARSAL PASSED`（端口 6711）。门 2 见 [run-through](../run-through.md)。下面是 v0.45.0 的历史记录。

| 检查 | 结果（v0.45.0 历史） |
| --- | --- |
| 四个 `*.selftest.mjs`（`node --test`，一次运行，最终 head） | 111 / 111 通过，0 失败（含假浏览器整套 114 个场景、284 张截图的计数）。此前一次运行 110 通过、1 失败：“97-100c”用例没有选入新场景，已改为选入 100d–102b 并更名为“97-102b”，随后在最终 head 上全套重跑 |
| `stub-rehearsal.ps1`（端口 6743） | `REHEARSAL PASSED`，退出码 0（未记录 ok 项总数） |

截图数：假浏览器整套 284 张（114 个场景）；真实 Chrome（门 2 第 4 次运行）286 张，见 [run-through](../run-through.md)；多出的 2 张是 74c/74d 的 en-green 滚动图，假浏览器只在设置 `ERP_FAKE_GGOVERFLOW` 时才产生。
