# 变更日志

本文件遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [SemVer](https://semver.org/lang/zh-CN/)，tag 写法为 `vX.Y.Z`。内容依据 `main` 上已合并 PR 的标题和正文整理，条目后括号内为 PR 编号。

文档与实现不一致时以代码和测试为准；差异由版本管理角色报告，不在此处修饰。

## [Unreleased]

`a43bb3b0`（[#1253](https://github.com/lingshf/ai-native-erp/pull/1253)）之后尚无新的产品合并。

## [0.57.0] - 待定

> **状态：候选（未打 tag、未发 Release）。** 拟定发布日待定。**Demo 部分证明（端口 4412）**：四个 selftest 文件通过；build 通过；browser-dry 通过（528 张 PNG）；**slot-run 未证明**（本次按 TL 指示跳过，窗口仍进入 slot 并在 preflight 中止，原因是工具树缺 `node_modules`；打 tag 前补证）。结果记入 [Demo 记录](docs/demo/v0.57.0/README.md)。视觉目检未做。
>
> **版本号**：minor（0.56.0 → 0.57.0）：0.x 阶段，有新的用户可见功能（FA-47、MA-45、FA-48、MA-46），**没有数据库迁移**（仍是 039）。本版覆盖 Sprint S87 与 S88。
>
> **范围**：自 v0.56.0 产品终点 `5c2e5a22` 到 `a43bb3b0`。
>
> | PR | 项 | 提交 |
> | --- | --- | --- |
> | [#1250](https://github.com/lingshf/ai-native-erp/pull/1250) | Backlog 48 S86 评审小问题清扫（无用户可见变化） | `7e90d459` |
> | [#1247](https://github.com/lingshf/ai-native-erp/pull/1247) | FAMA-96 FA-47 合同取得成本与合同履约成本（D1361） | `b23065d3` |
> | [#1248](https://github.com/lingshf/ai-native-erp/pull/1248) | FAMA-97 MA-45 寿命期不同的互斥项目（D1362） | `a4c10d45` |
> | [#1252](https://github.com/lingshf/ai-native-erp/pull/1252) | Backlog 49 S87 小问题清扫（合同成本范围说明“合计”改“累计”） | `f0d7a94d` |
> | [#1254](https://github.com/lingshf/ai-native-erp/pull/1254) | FAMA-99 MA-46 资本结构决策（D1365） | `48f1a6c1` |
> | [#1253](https://github.com/lingshf/ai-native-erp/pull/1253) | FAMA-98 FA-48 合同中存在的重大融资成分（D1364、D1367） | `a43bb3b0` |
>
> 另有文档 PR（计划、复盘、v0.56.0 RC）：[#1246](https://github.com/lingshf/ai-native-erp/pull/1246)、[#1251](https://github.com/lingshf/ai-native-erp/pull/1251)（D1363）、[#1255](https://github.com/lingshf/ai-native-erp/pull/1255)、[#1249](https://github.com/lingshf/ai-native-erp/pull/1249)。
>
> **迁移与依赖**：**没有数据库迁移**（核对：`git diff --name-only 5c2e5a22 a43bb3b0 -- packages/infra/migrations` 无输出）。
>
> **QA 说明**：各 PR 的评审 APPROVE：[#1247](https://github.com/lingshf/ai-native-erp/pull/1247#pullrequestreview-6493072302)、[#1248](https://github.com/lingshf/ai-native-erp/pull/1248#pullrequestreview-6493529046)、[#1250](https://github.com/lingshf/ai-native-erp/pull/1250#pullrequestreview-6492978400)、[#1252](https://github.com/lingshf/ai-native-erp/pull/1252#pullrequestreview-6508458759)、[#1254](https://github.com/lingshf/ai-native-erp/pull/1254#pullrequestreview-6508848567)、[#1253](https://github.com/lingshf/ai-native-erp/pull/1253#pullrequestreview-6509088973)。#1247、#1253、#1254 的评审含评审者在自己构建上的独立 UI QA；**本 RC 未做实时浏览器走查**。可引用的 CI：#1247 Full 运行 51534639098；#1248 Full 运行 51539716313；首屏 135,242 B 来自 Bundle 运行 51812725364（head）。
>
> **tag 目标（建议，TL 定）**：产品终点 `a43bb3b0`（`git log -1 -- packages` 为 `a43bb3b0`）。若本 RC 的文档 PR 合并前 main 又有 `packages/*/src` 改动，则按 D1345 的方法改用本 PR 的 head，并保留分支 `lingshf-v0.57.0-rc`。打 tag 等用户授权。

### Added（用户可见）

四个新页面都只在浏览器里计算，不读账簿、不生成凭证；每页有 ✦ 解读（阻断态下不调用模型）和教学样例，改输入后提示“输入已更改”。数字来自用户文档与 PR 正文，不是本 RC 重新测量。

- **合同取得成本与合同履约成本 FA-47**（[#1247](https://github.com/lingshf/ai-native-erp/pull/1247)，D1361）：财务会计专题 → 收入、所得税与坏账（`#/contract-costs`），在附退货条款的销售之后、递延所得税之前。8 个输入分三组（取得合同、履行合同、摊销与减值测试），按摊销期逐月直线摊销并做合并减值测试；整组规则：已摊销月数不超过摊销期，否则 ✦ 阻断。样例：资本化金额 120,000 + 360,000 = 480,000，减去 12 个月累计摊销 96,000，减值前账面价值合计 384,000.00；剩余对价 − 估计将要发生的成本 = 300,000.00，减值 84,000.00；每月摊销 2,000 / 6,000（取得成本 / 履约成本）。窄屏表格内边距收窄（与 FA-48 同法）。
- **寿命期不同的互斥项目 MA-45**（[#1248](https://github.com/lingshf/ai-native-erp/pull/1248)，D1362）：管理会计 → 预算与规划（`#/management/unequal-life-projects`），在投资项目敏感分析之后。7 个输入；按共同年限法和等额年金法比较；两个寿命相同时只显示规则说明（✦ 阻断）。样例：净现值 11,908.34 / 14,210.43，等额年金 4,788.52 / 3,262.82，共同年限净现值 20,855.25；选择项目 A。
- **资本结构决策 MA-46**（[#1254](https://github.com/lingshf/ai-native-erp/pull/1254)，D1365）：管理会计 → 预算与规划（`#/management/capital-structure`），在财务杠杆与无差别点之后。13 个输入，比较三个债务方案的企业价值与加权平均资本成本；整组规则：市场平均报酬率须高于无风险报酬率、各方案利息须低于息税前利润。样例：企业价值 34,722,222.22 / 38,125,000.00 / 37,045,454.55，加权平均资本成本 10.80% / 9.84% / 10.12%，选方案二。
- **合同中存在的重大融资成分 FA-48**（[#1253](https://github.com/lingshf/ai-native-erp/pull/1253)，D1364、D1367）：财务会计专题 → 收入、所得税与坏账（`#/significant-financing`），在合同成本之后。4 个输入（付款方式单选、合同对价、间隔年数、折现率），交易价格表与实际利率法逐年明细（间隔 1 年时采用简化处理，不显示明细）；**没有整组规则**。样例（延期收款，1,210,000，2 年，10%）：交易价格 1,000,000.00，融资成分 210,000.00，利息收入 100,000.00 与 110,000.00。D1367：表 2（逐年明细）单元格横向内边距 12→4 px（`var(--space-1)`，无条件规则，不限宽度，仅此一表）。
- **教学样例与计数**（核对自代码与测试，以及用户文档）：样例 90 → 94（FA 46 → 48、MA 44 → 46），✦ 范围 114 → 118，导航 110 → 114。
合计改为累计。
“合计”改为“累计”。
- **用户文档与流程图**：[财务会计总账](docs/user/ledger.md)、[管理会计](docs/user/management-accounting.md)、[教学样例](docs/user/teaching-samples.md)、[界面指南](docs/user/ui-guide.md)、[AI 功能](docs/user/ai.md)已随各 PR 更新；新增流程图[总览](docs/flows/s88-calculators-overview.md)、[财务会计一页](docs/flows/s88-fa-calculator-flow.md)、[管理会计一页](docs/flows/s88-ma-calculator-flow.md)。

### 内部（无用户可见变化）

- Backlog 48（#1250）：S86 评审的小问题清扫。
- Backlog 49（#1252）：S87 的小问题清扫（测试文件头与注释换行为主；含一处 FA-47 文案“合计”→“累计”，FA-47 本版才首次发布，对已发布内容无可见变化）。

### 已知限制 / 未证明

- 未做实时浏览器走查（见 QA 说明）；Demo 的 slot-run（打 tag 前补证）与视觉目检未证明；build 与 browser-dry（528 张）已证明，见 [Demo 记录](docs/demo/v0.57.0/README.md)。
- v0.56.0 的 slot-run 补证仍等用户批准停 4393；4393 被 SR-C2 计数同样会影响本版 slot-run。
- v0.57.0 的 Release 说明草稿：[docs/release/v0.57.0-release-notes.md](docs/release/v0.57.0-release-notes.md)。
## [0.56.0] - 待定

> **状态：候选（未打 tag、未发 Release）。** 拟定发布日待定。**Demo 部分证明（D1366 修复后的正式窗口，端口 4412）**：四个 selftest 文件（capture 94、screen 22、shoot-guard 3、window-commands 24）通过；build 通过；browser-dry 通过（512 张 PNG）。**slot-run 未证明**：precheck 15 分钟超时，原因是 4393 部署被门禁按 SR-C2 计数（SR-C2 规则不改）；打 tag 前补证。结果记入 [Demo 记录](docs/demo/v0.56.0/README.md)。视觉目检未做。
>
> **版本号**：minor（0.55.0 → 0.56.0）：0.x 阶段，有新的用户可见功能（FA-46、MA-44），**没有数据库迁移**（仍是 039）。本版覆盖 Sprint S86。
>
> **范围**：自 v0.55.0 产品终点 `836feb54` 到 `5c2e5a22`。
>
> | PR | 项 | 提交 |
> | --- | --- | --- |
> | [#1241](https://github.com/lingshf/ai-native-erp/pull/1241) | Backlog 47 慢搜索分片重排（slow-5、slow-6；D1354–D1356；只改测试） | `0ff705fb` |
> | [#1243](https://github.com/lingshf/ai-native-erp/pull/1243) | Backlog 46 S84–S85 小问题清扫（页面无变化；保险储备的再订货点改为元组） | `6336a3eb` |
> | [#1244](https://github.com/lingshf/ai-native-erp/pull/1244) | FAMA-94 FA-46 附退货条款的销售（D1352、D1359） | `77a46e34` |
> | [#1242](https://github.com/lingshf/ai-native-erp/pull/1242) | FAMA-95 MA-44 陆续供应与自制外购（D1353、D1358） | `5c2e5a22` |
>
> 另有文档 PR（计划、复盘、v0.55.0 RC）：[#1240](https://github.com/lingshf/ai-native-erp/pull/1240)、[#1245](https://github.com/lingshf/ai-native-erp/pull/1245)、[#1239](https://github.com/lingshf/ai-native-erp/pull/1239)。
>
> **迁移与依赖**：**没有数据库迁移**（核对：`git diff --name-only 836feb54 5c2e5a22 -- packages/infra/migrations` 无输出）。
>
> **QA 说明**：独立 QA：[#1244 评审（APPROVE @ `0d26294c`）](https://github.com/lingshf/ai-native-erp/pull/1244#pullrequestreview-6491065540)与 [#1242 评审（APPROVE @ `9f0d5acf`）](https://github.com/lingshf/ai-native-erp/pull/1242#pullrequestreview-6491349761)均有评审者 QA 结论，基于代码、CI 与 390 px 截图；**未做实时浏览器走查**。 可引用的 CI 真浏览器慢测：FA-46 Full 运行 51510128336（`0d26294c`）；MA-44 Full 运行 51513878462（`9f0d5acf`）。
>
> **tag 目标（建议，TL 定）**：产品终点 `5c2e5a22`。若本 RC 的文档 PR 合并前 main 又有 `packages/*/src` 改动，则按 D1345 的方法改用本 PR 的 head，并保留分支 `lingshf-v0.56.0-rc`；判据 `git diff --name-only 5c2e5a22 <目标> -- 'packages/*/src'` 无输出（测试与支持文件可能不同）。打 tag 等用户授权。

### Added（用户可见）

两个新页面都只在浏览器里计算，不读账簿、不生成凭证；每页有 ✦ 解读（阻断态下不调用模型）和教学样例，改输入后提示“输入已更改”。数字来自 PR 正文、用户文档和代码里的 walkthrough 注释，不是本 RC 重新测量。

- **附退货条款的销售 FA-46**（[#1244](https://github.com/lingshf/ai-native-erp/pull/1244)，D1352）：财务会计专题 → 收入、所得税与坏账（`#/sales-with-right-of-return`），在奖励积分之后、递延所得税之前。6 个输入（销售数量、单位售价、单位成本、预计退货率、修订退货率、实际退货数量），两张表（应付退货款与应收退货成本；收入与成本）、重估与结算两句论断、舍入脚注；1 条整组规则（实际退货数量不超过销售数量，命中时 ✦ 阻断）。样例（5,000 件、售价 500、成本 400，退货率 20% 改 15%、实际退 600 件）：销售时应付退货款 500,000.00、应收退货成本 400,000.00；累计收入 2,200,000.00、成本 1,760,000.00。 窄屏（390 px）下表格单元格左右内边距收窄为 `var(--space-1)`，避免 CI 字体下溢出（D1359）。
- **陆续供应与自制外购 MA-44**（[#1242](https://github.com/lingshf/ai-native-erp/pull/1242)，D1353、D1358）：管理会计 → 预算与规划（`#/management/gradual-supply`），在保险储备之后。8 个输入，一张“自制 / 外购”对照表（经济批量、最高库存、平均库存、年批次、每批送货天数、存货相关总成本、购置成本、总成本），两句论断（只说“低于 / 相同”，不说“最优”）；1 条整组规则（日产量须高于每日耗用量）。样例：自制总成本 12,240.00，外购 14,640.00；自制的存货相关总成本 1,440.00，外购 240.00。D1358：✦ 只发送输入与结果，不含公司名、余额、凭证或登记簿数据。
- **教学样例与计数**（核对自代码与测试）：样例 88 → 90（FA 46、MA 44），✦ 范围 112 → 114，导航 108 → 110。
- **用户文档与流程图**：[财务会计总账](docs/user/ledger.md)、[管理会计](docs/user/management-accounting.md)、[教学样例](docs/user/teaching-samples.md)、[界面指南](docs/user/ui-guide.md)、[AI 功能](docs/user/ai.md)已随各 PR 更新；新增流程图[总览](docs/flows/s86-calculators-overview.md)、[财务会计一页](docs/flows/s86-fa-calculator-flow.md)、[管理会计一页](docs/flows/s86-ma-calculator-flow.md)。

### 内部（无用户可见变化）

- Backlog 46（#1243）：S84–S85 的小问题清扫，保险储备再订货点改用元组，页面无变化。
- Backlog 47（#1241）：慢搜索测试重排为 slow-5、slow-6，只改测试文件。

### 已知限制 / 未证明

- 未做实时浏览器走查（见 QA 说明）；Demo 的 slot-run（4393 被 SR-C2 计数，precheck 超时，打 tag 前补证）与视觉目检未证明；build 与 browser-dry（512 张）已证明。
- v0.55.0 的 tag 目标是 `b7a296a7`（见 `[0.55.0]`），v0.56.0 的 Release 说明草稿：[docs/release/v0.56.0-release-notes.md](docs/release/v0.56.0-release-notes.md)。

## [0.55.0] - 待定

> **状态：候选（未打 tag、未发 Release）。** 拟定发布日待定。**Demo 已证明（D1357，整机静默窗口补证，2026-12-23）**：四个 selftest 文件（capture、screen、shoot-guard、window-commands）通过；browser-dry 通过（端口 4412，504 张）；**slot-run 补证通过**：exit 0，约 53 分钟，504 张 PNG，`counted-after=0`，门快照 `errors=0`（应用树 `836feb54`、工具树 `b7a296a7`（即本 RC 的 PR head）；新场景 146–149b 的选择器与数字已在真 Chrome 中证明，截图不入库）。此前 3 次失败（工具树未 `npm ci`、漏设 `ERP_DEMO_PORT`、被 SR-C2 中止）见 [Demo 记录](docs/demo/v0.55.0/README.md)。**仍未做：视觉目检**（截图不入库，没有 QA 目检）。产品终点是 [#1237](https://github.com/lingshf/ai-native-erp/pull/1237)（`836feb54`）。
>
> **版本号**：minor（0.54.0 → 0.55.0）：0.x 阶段，有新的用户可见功能（FA-44、FA-45、MA-42、MA-43），**没有数据库迁移**。**TL 已确认（D1357）**：S84 没有单独出 RC（v0.54.0 的 tag 目标是 `fb1ceef1` 之前的 #1230 head `102d7f41`，见 D1345），所以本版一次覆盖 Sprint S84 与 S85。
>
> **范围**：自 v0.54.0 产品终点 `fb1ceef1` 到 `836feb54`：`git log --first-parent --oneline fb1ceef1..836feb54` 共 16 个提交。产品提交如下；[#1224](https://github.com/lingshf/ai-native-erp/pull/1224)、[#1227](https://github.com/lingshf/ai-native-erp/pull/1227)、[#1236](https://github.com/lingshf/ai-native-erp/pull/1236) 是测试或内部重构，其余是文档与任务书。
>
> | PR | 项 | 提交 |
> | --- | --- | --- |
> | [#1231](https://github.com/lingshf/ai-native-erp/pull/1231) | FAMA-90 FA-44 可变对价（D1340、D1343） | `3a591547` |
> | [#1228](https://github.com/lingshf/ai-native-erp/pull/1228) | FAMA-91 MA-42 营运资本筹资策略（D1341、D1344） | `d0b3dae7` |
> | [#1236](https://github.com/lingshf/ai-native-erp/pull/1236) | ✦ 解读页骨架抽取（Backlog 45，D1349） | `952f8505` |
> | [#1238](https://github.com/lingshf/ai-native-erp/pull/1238) | FAMA-93 MA-43 保险储备（D1348） | `d48586f3` |
> | [#1237](https://github.com/lingshf/ai-native-erp/pull/1237) | FAMA-92 FA-45 奖励积分（D1347） | `836feb54` |
>
> **迁移与依赖**：**没有数据库迁移**（仍是 039；核对：`git diff --name-only fb1ceef1 836feb54 -- packages/infra/migrations package.json package-lock.json` 无输出）。
>
> **tag 目标（TL 定）**：`b7a296a7`（[#1239](https://github.com/lingshf/ai-native-erp/pull/1239) 的 PR head，按 D1345 同法处理）。依据：合并提交 `d1516357` 之后 main 已含 S86 的 FA-46 / MA-44 等 `packages/*/src` 改动，所以 tag 不能打在合并提交上；`b7a296a7` 的 `packages/*/src` 与产品终点 `836feb54` 一致（判据 `git diff --name-only 836feb54 b7a296a7 -- 'packages/*/src'` 无输出；`packages` 下只多 #1241 的三个测试文件）。**`lingshf-v0.55.0-rc` 分支须保留到打 tag 之后。** 打 tag 仍待用户授权。

### Added（用户可见）

四个新页面都只在浏览器里计算，不读账簿、不生成凭证；每页有 ✦ 解读（阻断态下不调用模型）和教学样例，改输入后提示“输入已更改”。字段与样例数字见用户文档；数字来自 PR 正文和代码里的 walkthrough 注释，不是本 RC 重新测量。

- **可变对价 FA-44**（[#1231](https://github.com/lingshf/ai-native-erp/pull/1231)，D1340、D1343）：财务会计专题 → 收入、所得税与坏账（`#/variable-consideration`），在收入确认之后。9 个输入（固定对价、三个结果的金额与概率、估计方法、限制上限），2 条整组规则（概率之和须为 100%；最大概率的金额须唯一）；样例引用期望值 130,000.00、最可能金额 200,000.00、计入 100,000.00、交易价格 1,100,000.00。独立 QA 通过（[#1231 评论](https://github.com/lingshf/ai-native-erp/pull/1231#issuecomment-8008003597)）。
- **营运资本筹资策略 MA-42**（[#1228](https://github.com/lingshf/ai-native-erp/pull/1228)，D1341、D1344）：管理会计 → 预算与规划（`#/management/working-capital-financing`），在短期筹资之后。6 个输入、2 张表、2 条整组规则（长期资产须被长期资金来源覆盖；易变现率不超过 100）；样例引用长期资金来源 7,500,000.00、易变现率 1.25 / 0.50、闲置资金 500,000.00、高峰临时负债 2,500,000.00。本页只判断类型，不推荐策略。独立 QA 通过（[#1228 评论](https://github.com/lingshf/ai-native-erp/pull/1228#issuecomment-8008123088)）。
- **奖励积分 FA-45**（[#1237](https://github.com/lingshf/ai-native-erp/pull/1237)，D1347）：财务会计专题 → 收入、所得税与坏账（`#/customer-loyalty-points`），在可变对价之后。8 个输入（合同与分摊、期末兑换两组）、2 张表、3 条整组规则（预计兑换总数不超过授予数；已兑换不超过预计总数；以前期间收入不超过累计应确认）；样例引用已兑换 9,500.00、分摊至商品 91,324.20 / 积分 8,675.80、本期积分收入 4,109.59、合同负债 4,566.21。浏览器 QA（AC 15）由评审在 PR 评审中完成（中文红 1440、英文绿 1440、中文绿 390、英文红 390）。
- **保险储备 MA-43**（[#1238](https://github.com/lingshf/ai-native-erp/pull/1238)，D1348）：管理会计 → 预算与规划（`#/management/safety-stock`），在经济订货量之后。13 个输入（订货与成本三项、五档需求与概率）、2 张表、2 条整组规则（五档概率之和须为 100%；需求量须严格递增）；样例引用平均需求 100.00、再订货点 110.00、年缺货成本 24.00、年储存成本 30.00、总成本 54.00、保险储备 10.00；总成本并列时取保险储备较小者并加脚注。浏览器 QA（AC 15）由评审在 PR 评审中完成。
- **教学样例与计数**（核对自代码与测试）：样例 84 → 88（`packages/infra/test/http/demo-textbook.test.ts` 断言 88），✦ 范围 108 → 112，导航 104 → 108（`packages/web/src/app/navigation.ts` 共 108 项）。
- **用户文档与流程图**：[财务会计总账](docs/user/ledger.md)、[管理会计](docs/user/management-accounting.md)、[教学样例](docs/user/teaching-samples.md)、[界面指南](docs/user/ui-guide.md)、[AI 功能](docs/user/ai.md)已随各 PR 更新；新增流程图[总览](docs/flows/s84-s85-calculators-overview.md)、[财务会计两页](docs/flows/s84-s85-fa-calculators-flow.md)、[管理会计两页](docs/flows/s84-s85-ma-calculators-flow.md)。

### Changed

- **✦ 解读页骨架抽取**（[#1236](https://github.com/lingshf/ai-native-erp/pull/1236)，Backlog 45，D1349）：15 个计算器页共用 `management/calculator-results.tsx` 的结果区骨架，新页面直接复用；纯重构，没有用户可见变化。

### 流程与内部（无用户可见变化）

- [#1224](https://github.com/lingshf/ai-native-erp/pull/1224)（Backlog 43，拆分 MA walkthrough 慢测试）、[#1227](https://github.com/lingshf/ai-native-erp/pull/1227)（Backlog 44，S83 评审 nit）。
- 文档与任务书：[#1223](https://github.com/lingshf/ai-native-erp/pull/1223)、[#1225](https://github.com/lingshf/ai-native-erp/pull/1225)、[#1226](https://github.com/lingshf/ai-native-erp/pull/1226)、[#1229](https://github.com/lingshf/ai-native-erp/pull/1229)、[#1232](https://github.com/lingshf/ai-native-erp/pull/1232)、[#1234](https://github.com/lingshf/ai-native-erp/pull/1234)、[#1235](https://github.com/lingshf/ai-native-erp/pull/1235)；v0.54.0 的发布材料 [#1230](https://github.com/lingshf/ai-native-erp/pull/1230)、[#1233](https://github.com/lingshf/ai-native-erp/pull/1233)。
- 文档措辞：v0.54.0 Demo README 第 3 行“截图证据尚未入库”改为“不入库”（Demo 截图本来就不入库）。

### 已知限制

- 四个新页面只在浏览器里计算，不读账簿、不生成凭证。
- **Demo**：dry 通过，slot-run 未证明（见状态）；截图不入库，也无 QA 目检。
- 版本归属：本版同时覆盖 S84 与 S85（TL 已确认，D1357）。

## [0.54.0] - 待定

> **状态：候选（未打 tag、未发 Release）。** 拟定发布日待定。**Demo 已通过**（窗口 D1253 第二次运行，端口 4412，工具树 `88022ba9`，`failed=none`）：browser-dry 与 slot-run 各 488 张，0 FAILED，含新场景 140–145b 的 24 张。第一次运行的 slot-run 因环境故障（ERR_NO_BUFFER_SPACE，ma29 zh-red-1440）未通过，按规则未立即重试，经 TL 裁定后在新窗口重跑，第二次未再出现。截图证据不入库，未经 QA 目检。三个 selftest 通过（136 个用例）。产品终点是 [#1220](https://github.com/lingshf/ai-native-erp/pull/1220)（`fb1ceef18432913064f014ee18ee6c85d63491b2`，开本 RC PR 时的 main）；**tag 目标（D1345）：#1230 的 head `102d7f41c9edaead5e4308de614458af223ba3a8`**（`fb1ceef1` 的 `packages/*/src` 加 release 文档，已核对 `git diff --name-only fb1ceef1 102d7f41 -- packages` 为空）；合并提交 `ca149952` 本身已含 S84 的 FA-44、MA-42，不能作 tag 目标，也不能打在 main 最新提交上；该 head 在分支 `lingshf-v0.54.0-rc` 上，该分支须保留到打 tag 之后。tag 与 Release 须用户授权；v0.40.0 至 v0.53.0 也尚未打 tag（v0.53.0 目标 `ff20fc8f`）。
>
> **版本号**：minor（0.53.0 → 0.54.0）：0.x 阶段，有新的用户可见功能（FA-41、FA-42、FA-43、MA-39、MA-40、MA-41）和一处用户可见修复（默认日期），**没有数据库迁移**。
>
> **范围**：自 v0.53.0 tag 目标 `ff20fc8f` 到 `fb1ceef1`：`git log --first-parent --oneline ff20fc8f..fb1ceef1` 共 23 个提交（Sprint S81–S83）。产品提交如下；[#1214](https://github.com/lingshf/ai-native-erp/pull/1214)、[#1215](https://github.com/lingshf/ai-native-erp/pull/1215)、[#1217](https://github.com/lingshf/ai-native-erp/pull/1217)、[#1218](https://github.com/lingshf/ai-native-erp/pull/1218) 是测试或内部重构，[#1203](https://github.com/lingshf/ai-native-erp/pull/1203) 是 Demo 工具（v0.53.0 已记录），其余只改文档或任务书，都没有用户可见变化。
>
> | PR | 项 | 提交 |
> | --- | --- | --- |
> | [#1201](https://github.com/lingshf/ai-native-erp/pull/1201) | FAMA-84 FA-41 设定受益计划（D1326） | `f954711f` |
> | [#1199](https://github.com/lingshf/ai-native-erp/pull/1199) | FAMA-85 MA-39 可转换债券筹资（D1327） | `6fd2da4f` |
> | [#1202](https://github.com/lingshf/ai-native-erp/pull/1202) | “本月”与面板关闭态各只定义一次（Backlog 34，D1323） | `c287ae1e` |
> | [#1205](https://github.com/lingshf/ai-native-erp/pull/1205) | 默认日期按本地日期取今天（D1329） | `0dbdeb65` |
> | [#1206](https://github.com/lingshf/ai-native-erp/pull/1206) | 结果表可读性（Backlog 36、37） | `4275c599` |
> | [#1207](https://github.com/lingshf/ai-native-erp/pull/1207) | FAMA-87 MA-40 投资项目敏感分析（D1332） | `c662f7c3` |
> | [#1208](https://github.com/lingshf/ai-native-erp/pull/1208) | FAMA-86 FA-42 成本法转为权益法（D1331） | `1baf03ba` |
> | [#1220](https://github.com/lingshf/ai-native-erp/pull/1220) | FAMA-88 FA-43 售后租回（D1336） | `fb1ceef1` |
> | [#1221](https://github.com/lingshf/ai-native-erp/pull/1221) | FAMA-89 MA-41 管理用财务报表分析（D1337） | `982cb79c` |
>
> **迁移与依赖**：**没有数据库迁移**（仍是 039；核对：`git diff --name-only ff20fc8f fb1ceef1 -- packages/infra/migrations package.json package-lock.json` 无输出）。

### Added（用户可见）

六个新页面都只在浏览器里计算，不读账簿、不生成凭证；每页有 ✦ 解读（阻断态下不调用模型）和教学样例，改输入后提示“输入已更改”。字段与样例数字见用户文档，数字来自 PR 正文，不是本 RC 重新测量。

- **设定受益计划 FA-41**（[#1201](https://github.com/lingshf/ai-native-erp/pull/1201)，D1326）：财务会计专题 → 负债与权益（`#/defined-benefit-plan`），在股份支付之后。三张表，2 条整组规则；样例引用 130.00、10.00、50.00、40.00、280.00。
- **可转换债券筹资 MA-39**（[#1199](https://github.com/lingshf/ai-native-erp/pull/1199)，D1327）：管理会计 → 预算与规划（`#/management/convertible-bond`）。12 个输入、4 条整组规则；样例引用 1,402.59、13.14、20.00。
- **投资项目敏感分析 MA-40**（[#1207](https://github.com/lingshf/ai-native-erp/pull/1207)，D1332）：管理会计（`#/management/project-sensitivity`）。8 个输入、3 张表；样例净现值 82,341.62，单价临界值 97.10、敏感系数 34.53。
- **成本法转为权益法 FA-42**（[#1208](https://github.com/lingshf/ai-native-erp/pull/1208)，D1331）：财务会计专题（`#/equity-method-transition`）。4 组共 10 个输入、4 张表、3 条整组规则；样例引用 600,000.00、4,760,000.00、800,000.00。
- **售后租回 FA-43**（[#1220](https://github.com/lingshf/ai-native-erp/pull/1220)，D1336）：财务会计专题 → 负债与权益（`#/sale-leaseback`），在租赁负债（承租人）之后、预计负债之前。7 个输入（含“属于销售 / 不属于销售”单选）、3 条整组规则、分录表；样例引用 3,706,432.77、1,983,859.66、677,426.89。
- **管理用财务报表分析 MA-41**（[#1221](https://github.com/lingshf/ai-native-erp/pull/1221)，D1337）：管理会计 → 预算与规划（`#/management/managerial-statement-analysis`），在可持续增长率之后。10 个输入、3 张表；样例 ROE 19.50 / 19.60，各因素影响 −1.50 / −0.50 / 2.10。
- **教学样例与计数**（来自 PR 正文）：样例 78 → 84（FA 43、MA 41），✦ 范围 102 → 108，导航 98 → 104，UI-23 图标映射表 121 行。
- **用户文档与流程图**：[财务会计总账](docs/user/ledger.md)、[管理会计](docs/user/management-accounting.md)、[教学样例](docs/user/teaching-samples.md)、[界面指南](docs/user/ui-guide.md)、[AI 功能](docs/user/ai.md)已随各 PR 更新；新增流程图[总览](docs/flows/s81-s83-calculators-overview.md)、[财务会计三页](docs/flows/s81-s83-fa-calculators-flow.md)、[管理会计三页](docs/flows/s81-s83-ma-calculators-flow.md)。

### Fixed

- **默认日期按本地日期**（[#1205](https://github.com/lingshf/ai-native-erp/pull/1205)，D1329）：新建单据、汇率与库存/发票/订单 ✦ 的默认日期原先按 UTC 取“今天”，在晚上或凌晨会差一天，现改为本地日期。
- **结果表可读性**（[#1206](https://github.com/lingshf/ai-native-erp/pull/1206)）：FA-41 结果行加“加：/减：”前缀；MA-39 表头按词换行。

### 流程与内部（无用户可见变化）

- [#1202](https://github.com/lingshf/ai-native-erp/pull/1202)（“本月”与面板关闭态只定义一次）、[#1214](https://github.com/lingshf/ai-native-erp/pull/1214)、[#1215](https://github.com/lingshf/ai-native-erp/pull/1215)、[#1217](https://github.com/lingshf/ai-native-erp/pull/1217)、[#1218](https://github.com/lingshf/ai-native-erp/pull/1218)：测试拆分、等待条件、范围命名、公约数只定义一次。
- 文档与任务书：[#1204](https://github.com/lingshf/ai-native-erp/pull/1204)、[#1209](https://github.com/lingshf/ai-native-erp/pull/1209)、[#1210](https://github.com/lingshf/ai-native-erp/pull/1210)、[#1212](https://github.com/lingshf/ai-native-erp/pull/1212)、[#1213](https://github.com/lingshf/ai-native-erp/pull/1213)、[#1216](https://github.com/lingshf/ai-native-erp/pull/1216)、[#1219](https://github.com/lingshf/ai-native-erp/pull/1219)（MA-41 勘误 x2′）、[#1222](https://github.com/lingshf/ai-native-erp/pull/1222)。

### 已知限制

- 六个新页面只在浏览器里计算，不读账簿、不生成凭证。
- **Demo**：第二次窗口 dry 与 slot-run 均通过（488 张，0 FAILED）；第一次的 slot-run 失败属环境故障（ERR_NO_BUFFER_SPACE）。截图证据未入库，未经 QA 目检。
- 独立 QA（AC 15）：FA-41（[#1201](https://github.com/lingshf/ai-native-erp/pull/1201) 评论）、MA-39（[#1199](https://github.com/lingshf/ai-native-erp/pull/1199) 评论）、FA-43（[#1220](https://github.com/lingshf/ai-native-erp/pull/1220) 评审）、MA-41（[#1221](https://github.com/lingshf/ai-native-erp/pull/1221) 评审）已有通过记录；MA-40（[#1207 评论](https://github.com/lingshf/ai-native-erp/pull/1207#issuecomment-8005342235)）与 FA-42（[#1208 评论](https://github.com/lingshf/ai-native-erp/pull/1208#issuecomment-8005342913)）的浏览器 QA 也已通过。

## [0.53.0] - 2026-12-23

> **状态：候选（未打 tag、未发 Release）。** 拟定发布日待定。**Demo 已运行**（2026-12-22 第 3 次正式运行通过，dry 与 slot 各 464 张截图，见 [Demo 证据](docs/demo/v0.53.0/run-through.md)；前 2 次失败原因都不在产品，已披露；目检由评审负责）。产品终点是 [#1191](https://github.com/lingshf/ai-native-erp/pull/1191)（`034e64641527d580f28f6a831b19414ec320fb63`，开本 RC PR 时的 main）；**tag 目标是 RC PR [#1194](https://github.com/lingshf/ai-native-erp/pull/1194) 的合并提交 `ff20fc8f94f0b9e9cd092976d296d7027b795b91`**；其 `packages/*/src` 与 `034e6464` 相同（`git diff --name-only 034e6464 ff20fc8f -- packages` 只有测试文件 `packages/infra/test/tooling/bundle-compare.test.ts`，来自 [#1197](https://github.com/lingshf/ai-native-erp/pull/1197)）。main 之后的提交不属本版，不能把 tag 打在 main 最新提交上。tag 与 Release 须用户授权；v0.40.0 至 v0.52.0 也尚未打 tag（v0.52.0 目标 `c7a6b765`）。
>
> **版本号**：minor（0.52.0 → 0.53.0）：0.x 阶段，有新的用户可见功能（FA-40、MA-38），**没有数据库迁移**。
>
> **范围**：自 v0.52.0 tag 目标 `c7a6b765` 到 `034e6464`：`git log --first-parent --oneline c7a6b765..034e6464` 共 3 个提交，其中 [#1193](https://github.com/lingshf/ai-native-erp/pull/1193) 只是 v0.52.0 的 Demo 证据（文档）。
>
> | PR | 项 | 提交 |
> | --- | --- | --- |
> | [#1192](https://github.com/lingshf/ai-native-erp/pull/1192) | FAMA-82 FA-40 公允价值计量（D1321） | `a434d6d8` |
> | [#1191](https://github.com/lingshf/ai-native-erp/pull/1191) | FAMA-83 MA-38 投资组合的风险与报酬（D1322） | `034e6464` |
>
> **迁移与依赖**：**没有数据库迁移**（核对：`git diff --name-only c7a6b765 034e6464 -- packages/infra/migrations package.json package-lock.json` 无输出）。`packages/core/package.json` 只新增两组契约子路径导出。

### Added（用户可见）

- **公允价值计量 FA-40**（FAMA-82，[#1192](https://github.com/lingshf/ai-native-erp/pull/1192)，D1321）：财务会计专题 → 金融工具与长期投资（`#/fair-value-measurement`），在 FVOCI 权益之后，配新图标。7 个字段：主要市场（无 / A / B），以及市场 A、B 各自的价格、交易费用、运输费用。表“两个市场的比较”列出净额 N = P − T − C 与扣除运输费用后的价格 F = P − C；表“公允价值计量”给出所用市场与公允价值 FV；选了主要市场就用它，否则用净额较高的最有利市场；另有一句论断（四种依据）和 6 条固定说明。整组规则：某市场净额不为正，或无主要市场而两个市场净额相等时只显示“先修改输入”，✦ 阻断（HTTP 200 `invalid`，模型调用 0 次）。只在浏览器里算，不读账簿、不生成凭证。✦“解读公允价值计量”（范围 `fairValueMeasurement`）。样例 FA-40：NA 21、NB 22，选市场 B，FV 23。
- **投资组合的风险与报酬 MA-38**（FAMA-83，[#1191](https://github.com/lingshf/ai-native-erp/pull/1191)，D1322）：管理会计 → 预算与规划（`#/management/portfolio-risk`），在可持续增长率之后，配新图标。6 个输入：证券 A、B 的预期报酬率与标准差、投资于 A 的比例（0–100 的百分数），以及相关系数（−1 到 1，可带负号）。结果表给出投资于 B 的比例、组合预期报酬率、组合标准差、加权平均标准差；一句方法句加论断判定三种情形（没有分散风险；低于两种证券中较低的标准差；分散了一部分风险），按精确值比较。没有整组规则。✦“解读投资组合的风险与报酬”（范围 `portfolioRisk`）。样例 MA-38：组合标准差 12.65，引用 14.00、12.65、16.00。
- **教学样例**：FA 节新组“公允价值计量”（唯一一行 FA-40），MA 节新组“价值评估基础”（唯一一行 MA-38）；页面按钮“载入教学样例 FA-40 / MA-38”。
- **计数**（来自 PR 正文，不是我方重新测量）：样例 76 → 78；✦ 范围 100 → 102；导航 96 → 98；FA 组 28 → 29，MA 组 20 → 21；UI-23 图标映射表新增两行（FA-40、MA-38）。
- **用户文档与流程图**：[财务会计总账](docs/user/ledger.md)、[管理会计](docs/user/management-accounting.md)、[教学样例](docs/user/teaching-samples.md)、[界面指南](docs/user/ui-guide.md)、[AI 功能](docs/user/ai.md)已随两个 PR 更新；新增[流程图](docs/flows/fair-value-portfolio-risk-flow.md)。

### 流程（无用户可见变化）

- [#1193](https://github.com/lingshf/ai-native-erp/pull/1193)：v0.52.0 Demo 证据与 CHANGELOG、Release 说明定稿。S80 任务书与评审随 [#1189](https://github.com/lingshf/ai-native-erp/pull/1189) 在 v0.52.0 范围内已合入。

### 已知限制

- FA-40 与 MA-38 只在浏览器里计算，不读账簿、不生成凭证。
- MA-38 只覆盖两种证券的组合；FA-40 只比较两个市场、不含公允价值层次与估值技术。
- 目检由评审负责；我只抽查了 138b、139b 的桌面截图，两者都显示阻断态（无结果、无 ✦ 解读结论）。
- MA-38 独立 QA 已通过（[#1191 评论](https://github.com/lingshf/ai-native-erp/pull/1191#issuecomment-7974439076)）；#1191 合并时正文里的 AC 15 没来得及勾，以评论为准。

## [0.52.0] - 2026-12-22

> **状态：待发布（未打 tag、未发 Release）。** 拟定发布日待定。**Demo 已运行**（2026-12-22 正式运行通过，dry 与 slot 各 456 张截图，见 [Demo 证据](docs/demo/v0.52.0/run-through.md)；第 1 次因本机 `ERR_NO_BUFFER_SPACE` 使 MA-14 页面空白而失败，已披露；目检由评审负责）。产品终点是 [#1187](https://github.com/lingshf/ai-native-erp/pull/1187)（`87af2e4ec44825a37eb26f2b696d2fa8cfd5acc3`）；**tag 目标是 RC PR [#1188](https://github.com/lingshf/ai-native-erp/pull/1188) 的合并提交 `c7a6b765080bbb81c7bc48637f40d7c4751377c9`**；其 `packages` 与 `87af2e4e` 只差 [#1190](https://github.com/lingshf/ai-native-erp/pull/1190) 的重构（短期筹资常量 `ONE`、`DAYS_IN_YEAR` 只定义一次，无行为变化）。tag 与 Release 须用户授权；v0.40.0 至 v0.51.0 也尚未打 tag（v0.51.0 目标 `76051f09`）。
>
> **版本号**：minor（0.51.0 → 0.52.0）：0.x 阶段，有新的用户可见功能（MA-34、MA-35、MA-36、MA-37、FA-39），**没有数据库迁移**。
>
> **范围**：自 v0.51.0 tag 目标 `76051f09` 到 `87af2e4e`：`git log --first-parent --oneline 76051f09..87af2e4e` 共 16 个提交。产品与测试支持提交如下；其余只改文档或 Demo 工具（[#1175](https://github.com/lingshf/ai-native-erp/pull/1175)、[#1176](https://github.com/lingshf/ai-native-erp/pull/1176)、[#1177](https://github.com/lingshf/ai-native-erp/pull/1177)、[#1178](https://github.com/lingshf/ai-native-erp/pull/1178)、[#1182](https://github.com/lingshf/ai-native-erp/pull/1182)、[#1183](https://github.com/lingshf/ai-native-erp/pull/1183)、[#1184](https://github.com/lingshf/ai-native-erp/pull/1184)、[#1186](https://github.com/lingshf/ai-native-erp/pull/1186)），没有用户可见变化。
>
> | PR | 项 | 提交 |
> | --- | --- | --- |
> | [#1173](https://github.com/lingshf/ai-native-erp/pull/1173) | FAMA-77 MA-34 租赁或购买决策（D1311） | `8ec9af68` |
> | [#1172](https://github.com/lingshf/ai-native-erp/pull/1172) | B30 计算器结果区标题改为“计算结果”（D1313） | `10d22fa8` |
> | [#1174](https://github.com/lingshf/ai-native-erp/pull/1174) | FAMA-78 MA-35 期权价值评估（D1312） | `45dab9cc` |
> | [#1179](https://github.com/lingshf/ai-native-erp/pull/1179) | B31 估值明细小标题（D1314） | `30aad299` |
> | [#1180](https://github.com/lingshf/ai-native-erp/pull/1180) | FAMA-80 MA-36 可持续增长率（D1316） | `09e84a2d` |
> | [#1181](https://github.com/lingshf/ai-native-erp/pull/1181) | FAMA-79 FA-39 企业合并（D1315） | `626bb678` |
> | [#1185](https://github.com/lingshf/ai-native-erp/pull/1185) | CI：分片权重全表重标（D1317，仅 CI 工具） | `8d829df4` |
> | [#1187](https://github.com/lingshf/ai-native-erp/pull/1187) | FAMA-81 MA-37 短期筹资决策（D1319） | `87af2e4e` |
>
> **迁移与依赖**：**没有数据库迁移**（核对：`git diff --name-only 76051f09 87af2e4e -- packages/infra/migrations package.json package-lock.json` 无输出）。

### Added（用户可见）

- **租赁或购买决策 MA-34**（FAMA-77，[#1173](https://github.com/lingshf/ai-native-erp/pull/1173)，D1311）：管理会计 → 预算与规划（`#/management/lease-or-buy`）。输入购置成本、税法折旧年限、租期、每年年末租金、期末残值变现、所得税率、借款税前利率、残值折现率；三张结果表（折现参数、购买方案、租赁方案）加决策、残值税务、明细三句论断。租期长于税法折旧年限时只显示“先修改输入”，✦ 阻断。✦ 范围 `leaseOrBuy`。样例 MA-34：净租赁优势 53,382.00，税后租金现值 848,234.25，购买净成本现值 901,616.25，租赁更划算。
- **期权价值评估 MA-35**（FAMA-78，[#1174](https://github.com/lingshf/ai-native-erp/pull/1174)，D1312）：管理会计 → 预算与规划（`#/management/option-valuation`），单期二叉树。输入 S0、u%、d%、K、r%；结果含 Su、Sd、Cu、Cd、套期保值比率、借款、看涨与看跌期权价值、风险中性概率、内在价值与时间价值；r 不低于 u 时报错。只在浏览器里算；✦ 范围 `optionValuation`。样例 MA-35：Su 75.00、Sd 48.00、Cu 13.00、Cd 0.00、H 0.4815、B 22.44、C 6.45、p 0.5111、P 6.65、IV 0.00、TV 6.45。
- **可持续增长率 MA-36**（FAMA-80，[#1180](https://github.com/lingshf/ai-native-erp/pull/1180)，D1316）：管理会计 → 预算与规划（`#/management/sustainable-growth`）。输入销售净利率、期末总资产周转次数、期末权益乘数、利润留存率、计划增长率；结果给出权益净利率、可持续增长率与所需留存率，并判定三种情形（不超过；提高留存即可；只提高留存做不到）。ROE × b ≥ 100% 时只显示“不在本页范围，先修改输入”。✦ 范围 `sustainableGrowth`。样例引用 20.00、8.70、53.57。
- **短期筹资决策 MA-37**（FAMA-81，[#1187](https://github.com/lingshf/ai-native-erp/pull/1187)，D1319）：管理会计 → 预算与规划（`#/management/short-term-financing`），在最佳现金持有量之后。输入现金折扣率、折扣期、信用期、短期借款名义年利率、补偿性余额比例；比较放弃现金折扣的成本与短期借款实际利率（收款法），判定借款、放弃折扣或相同。信用期不晚于折扣期时只显示“先修改输入”。✦ 范围 `shortTermFinancing`。样例引用 36.73 和 15.00。
- **企业合并 FA-39**（FAMA-79，[#1181](https://github.com/lingshf/ai-native-erp/pull/1181)，D1315）：金融工具与长期投资（`#/business-combination`），在长期股权投资（权益法）之后。6 个字段：合并类型（非同一控制或同一控制）、对价、取得股权比例、被合并方账面净资产、可辨认净资产公允价值、合并方资本公积；结果为合并成本与商誉（或初始投资成本与差额）、合并日分录（只显示，不过账）与两句论断。只在浏览器里算；✦ 范围 `businessCombination`。样例引用 9,000,000.00、8,000,000.00、1,000,000.00、2,000,000.00。
- **计数**：教学样例目录 71 → 76 行；✦ 范围 95 → 100；导航 91 → 96；MA 节 37 个样例、20 组；FA 组 28。数字来自 PR 正文（[#1173](https://github.com/lingshf/ai-native-erp/pull/1173)、[#1174](https://github.com/lingshf/ai-native-erp/pull/1174)、[#1180](https://github.com/lingshf/ai-native-erp/pull/1180)、[#1181](https://github.com/lingshf/ai-native-erp/pull/1181)、[#1187](https://github.com/lingshf/ai-native-erp/pull/1187)），不是我方重新测量。

### Changed

- **结果区标题**（B30，[#1172](https://github.com/lingshf/ai-native-erp/pull/1172)，D1313）：26 个计算器页面的结果区三级标题由页面名改为“计算结果” / “Results”，读屏按标题跳转时页面名不再出现两次；数值与行为不变。
- **估值明细**（B31，[#1179](https://github.com/lingshf/ai-native-erp/pull/1179)，D1314）：债券、企业、股票价值评估三页结果表的小标题和表格读屏名称改为“估值明细” / “Valuation details”。

### 流程（无用户可见变化）

- [#1185](https://github.com/lingshf/ai-native-erp/pull/1185)（D1317）按两次 main Full 的均值重标 `scripts/test-shard-weights.json`：键不增不减，改写 190 个键。
- Demo 工具修复（[#1175](https://github.com/lingshf/ai-native-erp/pull/1175)、[#1177](https://github.com/lingshf/ai-native-erp/pull/1177)、[#1182](https://github.com/lingshf/ai-native-erp/pull/1182)）与 v0.51.0 Demo 证据（[#1183](https://github.com/lingshf/ai-native-erp/pull/1183)、[#1184](https://github.com/lingshf/ai-native-erp/pull/1184)）已并入 main；其余为 S78 评审与回顾（[#1176](https://github.com/lingshf/ai-native-erp/pull/1176)）、S79 任务书（[#1178](https://github.com/lingshf/ai-native-erp/pull/1178)、[#1186](https://github.com/lingshf/ai-native-erp/pull/1186)）。

### 已知限制

- MA-35、MA-36、MA-37、FA-39 和 MA-34 只在浏览器里计算，不读账簿、不生成凭证。
- MA-37 不含贴现法、加息法、周转信贷与承诺费；FA-39 只算控股合并在合并日的初始计量。

## [0.51.0] - 2026-12-21

> **状态：待发布（未打 tag、未发 Release）。** 拟定发布日 2026-12-21。**Demo 已运行**（2026-12-21 第 4 次运行通过，dry 与 slot 各 436 张截图，见 [Demo 证据](docs/demo/v0.51.0/run-through.md)；前 3 次失败都是脚本问题，已披露；目检由评审负责）。产品终点是 [#1169](https://github.com/lingshf/ai-native-erp/pull/1169)（`f11deef9`）；**tag 目标是 RC [#1170](https://github.com/lingshf/ai-native-erp/pull/1170) 的合并提交 `76051f09e0760782f359a50642c670ff2ebedf2b`**，其 `packages` 内容与 `f11deef9` 相同（已核对：`git diff --name-only f11deef9 76051f09 -- packages` 无输出）。tag 与 Release 须用户授权；v0.40.0 至 v0.50.0 也尚未打 tag。该提交之后 main 的 S78、S79 产品提交不属本版，不能把 tag 打在 main 最新提交上。
>
> **版本号**：minor（0.50.0 → 0.51.0）：0.x 阶段，有新的用户可见功能（MA-32、MA-33、FA-37、FA-38），**没有数据库迁移**。
>
> **范围**：自 v0.50.0 RC 合并提交 `32192ce` 到 `4a01f686`：`git log --first-parent --oneline 32192ce..4a01f686` 共 14 个提交。产品与测试支持提交如下，其余只改文档（[#1157](https://github.com/lingshf/ai-native-erp/pull/1157)、[#1158](https://github.com/lingshf/ai-native-erp/pull/1158)、[#1161](https://github.com/lingshf/ai-native-erp/pull/1161)、[#1162](https://github.com/lingshf/ai-native-erp/pull/1162)、[#1163](https://github.com/lingshf/ai-native-erp/pull/1163)、[#1167](https://github.com/lingshf/ai-native-erp/pull/1167)），没有用户可见变化。
>
> | PR | 项 | 提交 |
> | --- | --- | --- |
> | [#1156](https://github.com/lingshf/ai-native-erp/pull/1156) | FAMA-73 MA-32 企业价值评估；`FieldState` 重命名（D1299、D1302） | `14b82da` |
> | [#1159](https://github.com/lingshf/ai-native-erp/pull/1159) | S76 ⑤ 带符号字段手机键盘，再覆盖 5 页（D1303） | `7c08f07` |
> | [#1160](https://github.com/lingshf/ai-native-erp/pull/1160) | FA-37 职工薪酬（D1304） | `4817efd` |
> | [#1164](https://github.com/lingshf/ai-native-erp/pull/1164) | 清理 companies.css 重复选择器（Backlog 17，D1307，无可见变化） | `ae95cb2` |
> | [#1166](https://github.com/lingshf/ai-native-erp/pull/1166) | CI：受影响测试超过 380 个改走 5 个分片（B26，D1306） | `05bca2d` |
> | [#1168](https://github.com/lingshf/ai-native-erp/pull/1168) | FAMA-76 MA-33 产品定价（D1310） | `c4a95ba` |
> | [#1169](https://github.com/lingshf/ai-native-erp/pull/1169) | FAMA-75 FA-38 出租人租赁（D1309） | `f11deef9` |
> | [#1165](https://github.com/lingshf/ai-native-erp/pull/1165) | S76 ⑦ 分片权重重标（B29，D1308，仅 CI 工具） | `4a01f686` |
>
> **迁移与依赖**：**没有数据库迁移**（核对：`git diff --name-only 3085b5ab 4a01f686 -- packages/infra/migrations package.json package-lock.json` 无输出）。

### Added（用户可见）

- **企业价值评估 MA-32**（FAMA-73，[#1156](https://github.com/lingshf/ai-native-erp/pull/1156)，D1299）：管理会计 → 预算与规划，在“股票价值评估”之后（`#/management/enterprise-valuation`）。输入前三年实体现金流量 F1–F3、加权平均资本成本 w%、永续增长率 g% 与净债务 ND；9 行结果表与两句论断；g 不低于 w 时只显示“不适用”。只在浏览器里算，不读账簿、不生成凭证；✦ 解读范围 `enterpriseValuation`。样例 MA-32：预测期现金流量现值 1,725.01、终值 16,800.00、终值现值 12,622.09、企业价值 14,347.10、股权价值 11,347.10。
- **产品定价 MA-33**（FAMA-76，[#1168](https://github.com/lingshf/ai-native-erp/pull/1168)，D1310）：管理会计 → 短期经营决策，在“产品组合”之后（`#/management/product-pricing`）。输入单位成本（DM、DL、VOH、FOH、Q）、成本加成 m1、m2 与目标成本 TP、tm；结果为完全成本加成价格、变动成本加成价格与目标成本、成本差距，外加两句论断；销售和管理费用不计入单位成本（教学简化，页面写明）。只在浏览器里算；✦ 范围 `productPricing`。样例 MA-33：单位制造成本 140.00、完全成本加成价 182.00、变动成本加成价 170.00、目标成本 131.25、成本差距 8.75。
- **职工薪酬 FA-37**（FAMA-74，[#1160](https://github.com/lingshf/ai-native-erp/pull/1160)，D1304）：财务会计专题新增“职工薪酬”组，教学样例为分录走查（月度工资计提、发放，调整分录 A1 累积带薪缺勤 4,800 与 A2 辞退福利 30,000）。“一键生成教学样例公司”现在生成 **4** 家公司，TBnn+3 为 FA-37；公司页说明不再写公司数。过账后的 A1 可用已有 ✦ AI-14 解读。
- **出租人租赁 FA-38**（FAMA-75，[#1169](https://github.com/lingshf/ai-native-erp/pull/1169)，D1309）：财务会计专题 → 资产，在“持有待售资产”之后（`#/lessor-lease`），与承租人页 FA-14 对应。输入每期租金、租赁期、内含利率、未担保余值与使用寿命，按“租赁期 ≥ 使用寿命 75%”与“收款额现值 ≥ 公允价值 90%”两条标准分类：融资租赁显示租赁投资总额、净额、未实现融资收益和逐期利息收入表（最多 60 行）；经营租赁显示每期租金收入。租赁期长于使用寿命时先要求改输入。只在浏览器里算；✦ 范围 `lessorLease`。样例 FA-38：收款额现值 421,236.38、租赁投资净额 436,181.54、总额 520,000.00、未实现融资收益 83,818.46。
- **计数**：教学样例目录 67 → 71 行；✦ 范围 92 → 95；导航 88 → 91；MA 组 17 → 18（MA-32 新增一组，MA-33 并入“短期经营决策”）；FA-38 并入“租赁”组，FA-37 新增“职工薪酬”组。数字来自 PR 正文（[#1156](https://github.com/lingshf/ai-native-erp/pull/1156)、[#1160](https://github.com/lingshf/ai-native-erp/pull/1160)、[#1168](https://github.com/lingshf/ai-native-erp/pull/1168)、[#1169](https://github.com/lingshf/ai-native-erp/pull/1169)），并在 Demo 场景 110 由页面计数核对，不是我方重新测量。

### Changed

- **带符号字段键盘**（S76 ⑤，[#1159](https://github.com/lingshf/ai-native-erp/pull/1159)，D1303）：业务事件数量、资本预算现金流量、保留或放弃、投资中心、EVA 5 个页面的带符号字段在手机上可输入负号（与 v0.50.0 的 6 页合计 11 页）。

### 流程（无用户可见变化）

- [#1164](https://github.com/lingshf/ai-native-erp/pull/1164)（D1307）清理 `companies.css` 的重复选择器，不改外观；[#1156](https://github.com/lingshf/ai-native-erp/pull/1156) 把 `FieldState` 重命名（D1302），仍是纯重构。
- [#1166](https://github.com/lingshf/ai-native-erp/pull/1166)（B26，D1306）：受影响测试文件超过 380 个时，PR 的 `plan` 改走 5 个并行分片（常量 `AFFECTED_SHARD_THRESHOLD`），取代 D1291 的做法；`plan` 摘要新增受影响文件数。
- [#1165](https://github.com/lingshf/ai-native-erp/pull/1165)（B29，D1308）重标 `scripts/test-shard-weights.json` 的 5 个键，两次样本取均值；键不增不减。
- 其余为文档：S75 评审与回顾（D1305）、S76（D1297–D1304、D1306–D1308）、S77（D1309–D1310）、v0.50.0 Demo 证据（[#1161](https://github.com/lingshf/ai-native-erp/pull/1161)）。

### 已知限制

- MA-32、MA-33、FA-38 只在浏览器里计算，不读账簿、不生成凭证。
- MA-33 不把销售和管理费用计入单位成本（教学简化）；FA-38 不涉及期初收款、初始直接费用、担保余值、可变租赁付款额、购买选择权与其他分类标准。
- Demo 的截图是我方运行证据，没有对全部 436 张的视觉验收；高于视口的结果块（MA-33、FA-38）只保证标题和第一行数据在视口内。

### 破坏性变化 / 升级影响

0.x 阶段 minor 版本可含不兼容变更。

- **数据库**：无迁移，升级不改库结构。
- **`ai-interpret`**：请求联合类型新增 `enterpriseValuation`、`productPricing`、`lessorLease`；对联合做穷尽匹配的调用方须补上。
- **路由**：`/management/enterprise-valuation`、`/management/product-pricing`、`/lessor-lease`。
- **包导出**：`@erp/core` 新增 9 个子路径：`./contracts/enterprise-valuation`、`product-pricing`、`lessor-lease` 及各自的 `-claims`、`-schema`（`git diff 3085b5ab 4a01f686 -- packages/core/package.json` 已核对）。
- **教学样例公司**：“一键生成”由 3 家变 4 家，依赖公司数量的脚本或测试须调整。

## [0.50.0] - 2026-12-20

> **状态：待发布（未打 tag、未发 Release）。** 拟定发布日 2026-12-20。**Demo 已运行**（对 RC 合并提交 `32192ce` 的完整运行通过，dry 与 slot 各 424 张截图，见 [Demo 证据](docs/demo/v0.50.0/run-through.md)；目检由评审负责）。产品终点是 [#1153](https://github.com/lingshf/ai-native-erp/pull/1153)（`3085b5ab`，含 [#1152](https://github.com/lingshf/ai-native-erp/pull/1152) 重构）；tag 目标是本版 release-docs 合并提交，其 `packages` 内容应与 `3085b5ab` 相同（核对：`git diff --name-only 3085b5ab <tag 目标> -- packages` 应无输出）。
>
> **版本号**：minor（0.49.0 → 0.50.0）：0.x 阶段，有新的用户可见功能（MA-30、MA-31）与外观变化（菜单图标、站点标志），**没有数据库迁移**。
>
> **范围**：自 v0.49.0 应用树 `ec52483` 到 RC 基线 `3085b5ab`：`git log --first-parent --oneline ec524835..3085b5ab` 共 20 个提交（含 v0.49.0 RC [#1134](https://github.com/lingshf/ai-native-erp/pull/1134) 本身）。产品与测试支持提交如下，其余只改文档（[#1135](https://github.com/lingshf/ai-native-erp/pull/1135)、[#1138](https://github.com/lingshf/ai-native-erp/pull/1138)、[#1139](https://github.com/lingshf/ai-native-erp/pull/1139)、[#1141](https://github.com/lingshf/ai-native-erp/pull/1141)、[#1142](https://github.com/lingshf/ai-native-erp/pull/1142)、[#1144](https://github.com/lingshf/ai-native-erp/pull/1144)、[#1146](https://github.com/lingshf/ai-native-erp/pull/1146)、[#1147](https://github.com/lingshf/ai-native-erp/pull/1147)、[#1149](https://github.com/lingshf/ai-native-erp/pull/1149)、[#1150](https://github.com/lingshf/ai-native-erp/pull/1150)、[#1151](https://github.com/lingshf/ai-native-erp/pull/1151)）或是 v0.49.0 发布材料（[#1134](https://github.com/lingshf/ai-native-erp/pull/1134)），没有用户可见变化。
>
> | PR | 项 | 提交 |
> | --- | --- | --- |
> | [#1133](https://github.com/lingshf/ai-native-erp/pull/1133) | FAMA-71 MA-30 债券价值评估（D1285） | `5dea266c` |
> | [#1136](https://github.com/lingshf/ai-native-erp/pull/1136) | S75 ④ FAMA-70 原因句与 F = RE = 0 措辞（D1288） | `e3c8386d` |
> | [#1137](https://github.com/lingshf/ai-native-erp/pull/1137) | S75 ⑤ 带符号字段手机键盘（D1289） | `862ff609` |
> | [#1140](https://github.com/lingshf/ai-native-erp/pull/1140) | FAMA-72 MA-31 股票价值评估（D1290） | `f0d222da` |
> | [#1143](https://github.com/lingshf/ai-native-erp/pull/1143) | UI-23a 菜单图标（D1292） | `ae493cf7` |
> | [#1145](https://github.com/lingshf/ai-native-erp/pull/1145) | UI-23b 站点图标、联产品图标、单一图标间距（D1292、D1293） | `1acd3f06` |
> | [#1152](https://github.com/lingshf/ai-native-erp/pull/1152) | S76 ①a MA 计算器页面共用辅助函数（D1298，纯重构，无用户可见变化） | `91298d57` |
> | [#1153](https://github.com/lingshf/ai-native-erp/pull/1153) | S76 ④ 窄屏导航带不再粘顶（D1301，Backlog 23） | `3085b5ab` |
>
> **迁移与依赖**：**没有数据库迁移**（最新仍是 `039-accruals.sql`；核对命令：`git diff --name-only ec524835 3085b5ab -- packages/infra/migrations package.json package-lock.json` 无输出）。

### Added（用户可见）

- **债券价值评估 MA-30**（FAMA-71，[#1133](https://github.com/lingshf/ai-native-erp/pull/1133)，D1285）：管理会计 → 预算与规划，在“资金需要量预测”之后（`#/management/bond-valuation`）。每年付息、到期还本的固定利率债券：输入面值 M、票面利率 c%、折现率 r%、期限 n 年（整数 1–30）与市场价格 P；结果行为每年利息、利息现值、本金现值、债券价值 V、减：市场价格、价值减价格。样例（`?sample=MA-30`）：M 1,000.00、c 8%、r 10%、n 5、P 920.00，V 924.18（利息现值 303.26、本金现值 620.92），比价格高 4.18，值得购买；页面说明按精确折现计算，与查表结果可差几分。没有计算按钮，结果随输入变化；✦ 解读由服务端用 5 个原始输入重新计算，格式不对的请求返回 400。数字来自 PR 正文与 `packages/core/src/textbook/ma30-bond-valuation.ts` 的样例。
- **股票价值评估 MA-31**（FAMA-72，[#1140](https://github.com/lingshf/ai-native-erp/pull/1140)，D1290）：同组，在 MA-30 之后（`#/management/stock-valuation`）。股利零增长或固定增长的普通股：输入最近一期每股股利 D0、增长率 g%、必要报酬率 rs% 与市场价格 P；结果行为下一年股利 D1、每股价值 V、减：市场价格、价值减价格。样例（`?sample=MA-31`）：D0 2.00、g 5%、rs 10%、P 40.00，D1 2.10、V 42.00，比价格高 2.00，值得购买。g 不低于 rs 时只显示“不适用”，✦ 阻断并点名原因。
- **菜单图标**（UI-23a，[#1143](https://github.com/lingshf/ai-native-erp/pull/1143)，D1292）：侧栏菜单项前 20 px 图标、分组标题前 16 px 图标，窄屏标签带与菜单搜索结果也带图标；图标为装饰（`aria-hidden`、不入 Tab 顺序），✦ 仍只表示 AI。图标集在 `packages/web/src/app/icons.tsx`（`navIcons`）。
- **站点标志**（UI-23b，[#1145](https://github.com/lingshf/ai-native-erp/pull/1145)，D1292、D1293）：顶栏左侧标志由三条横线换成账簿加 ✦ 的图形（`svg.brand-mark`，28 px），浏览器标签图标换成同一图形（深色底，带 `<title>`）；联产品页图标重画；图标与文字的间距统一为一个 8 px 的 `--space-2`。
- **窄屏导航带不再粘顶**（S76 ④，[#1153](https://github.com/lingshf/ai-native-erp/pull/1153)，D1301，Backlog 23）：≤ 760 px 时顶栏下的横向导航带（117 px 高）随页面滚走，不再粘顶遮挡滚入的目标；阅读区多出约 117 px，用 Tab / Shift+Tab、点击跳转或 `scrollIntoView` 回到的字段停在顶栏下方。代价：在页中要用导航须先回到页顶；顶栏（☆、✦、公司切换）仍粘顶。≥ 761 px 的左栏侧栏仍粘顶，首次加载版面、✦ 面板位置与 JS 不变。只改 `packages/web/src/theme/shell.css`（`.sidebar` 加 `position: static`）。
- **计数**：教学样例目录 65 → 67 行；✦ 范围 90 → 92；导航 86 → 88（新增 MA-30、MA-31 两项）；MA 组 16 → 17（MA-30 新增“债券、股票价值评估”组，MA-31 并入同组，所以组数只增 1，导航项增 2）。数字来自 [#1133](https://github.com/lingshf/ai-native-erp/pull/1133)、[#1140](https://github.com/lingshf/ai-native-erp/pull/1140) 正文。

### Changed

- **FAMA-70 措辞**（S75 ④，[#1136](https://github.com/lingshf/ai-native-erp/pull/1136)，D1288）：销售下降但仍需外部融资时，结果多一句“经营负债减少得更多，净经营资产反而增加。”（✦ 解读同样会说）；F = RE = 0 时，融资总需求句改为“全部需外部融资”，资金剩余句与“外部融资额为 0.00”各有对应说法。
- **带符号字段键盘**（S75 ⑤，[#1137](https://github.com/lingshf/ai-native-erp/pull/1137)，D1289）：每股收益、坏账准备、利润分配、递延所得税、权益法、合并抵销 6 个页面的带符号字段用 `inputMode="text"`，手机上可输入负号。首屏体积无变化，各页面增加 11–36 B（数字来自 #1137 正文）。
- **首屏体积**：UI-23a 首屏 +5,516 B（预算 +5,600），UI-23b 首屏 +373 B（预算 +400，D1293），MA-31 首屏 +70 B、路由块 +44,264 B。数字来自各 PR 正文，不是我方测量。

### 流程（无用户可见变化）

- [#1152](https://github.com/lingshf/ai-native-erp/pull/1152)（D1298）把 FA-36、FA-32、MA-30、MA-31 四个计算器页面的 `firstFieldReason` 与 `?sample=` 深链各收为一处（`packages/web/src/management/calculator-page.ts`），纯重构：措辞、✦ 行为、深链、Tab 顺序、样式与计算均不变，没有迁移，首屏 ±0，新增一个测试文件。
- 其余为文档：S74 评审与回顾、S75 任务书与决策（D1287–D1295）、UI-23 任务书与图标重绘验收（[#1135](https://github.com/lingshf/ai-native-erp/pull/1135)、[#1138](https://github.com/lingshf/ai-native-erp/pull/1138)、[#1139](https://github.com/lingshf/ai-native-erp/pull/1139)、[#1141](https://github.com/lingshf/ai-native-erp/pull/1141)、[#1142](https://github.com/lingshf/ai-native-erp/pull/1142)、[#1144](https://github.com/lingshf/ai-native-erp/pull/1144)、[#1146](https://github.com/lingshf/ai-native-erp/pull/1146)、[#1147](https://github.com/lingshf/ai-native-erp/pull/1147)、[#1149](https://github.com/lingshf/ai-native-erp/pull/1149)）。
- [#1137](https://github.com/lingshf/ai-native-erp/pull/1137) 的 PR 级 Affected-tests 作业超时（0 个失败），按 D1291 由 Full 运行顶替（Full [50228459616](https://github.com/lingshf/ai-native-erp/actions/runs/50228459616) 通过）。

### 已知限制

- 债券与股票价值评估不读账簿、不生成凭证；债券只算每年付息一次、估值日为发行日或刚付息日；不计算到期收益率。
- 浏览器标签图标在深色标签栏里对比度不足（Backlog 27）；抽象财务图标的可识别度仍待改进（Backlog 28，D1294 为重绘验收任务书，尚未实现）。
- 本版 Demo 的场景 125–129 已在真实浏览器中通过（见 Demo 证据）；运行中发现并修复了若干脚本问题（均非产品缺陷）。

### 破坏性变化 / 升级影响

0.x 阶段 minor 版本可含不兼容变更。

- **数据库**：无迁移，升级不改库结构。
- **`ai-interpret`**：请求联合类型新增 `bondValuation` 与 `stockValuation`；对联合做穷尽匹配的调用方须补上。
- **路由**：`/management/bond-valuation`、`/management/stock-valuation`。
- **包导出**：`@erp/core` 新增 6 个子路径：`./contracts/bond-valuation`、`-claims`、`-schema` 与 `./contracts/stock-valuation`、`-claims`、`-schema`（`git diff ec524835 85b04d4b -- packages/core/package.json` 已核对）。
- **外观**：顶栏标志与标签图标改变；依赖旧标志截图或像素的测试须调整。
## [0.49.0] - 2026-12-18

> **状态：待发布（未打 tag、未发 Release）。** 拟定发布日 2026-12-18。**Demo 已运行**（2026-12-20 第 7 次运行通过，dry 与 slot 各 402 张截图，见 [Demo 证据](docs/demo/v0.49.0/run-through.md)；目检由评审负责）。应用树 `ec52483` 的完整 40 位 SHA 见 RC PR 正文；Sprint S74 产品终点是 #1126，其后 main 又合并了 S75 ① 的 #1132（已含在本版，见下表）。tag 目标是本版 release-docs 合并提交，其 `packages/` 树必须与 `ec52483` 完全相同（`git diff --name-only ec52483 <tag 目标> -- packages` 应无输出）；tag 与 Release 须用户授权；v0.40.0 至 v0.48.0 也尚未打 tag。
>
> **版本号**：minor（0.48.0 → 0.49.0）：0.x 阶段，有新的用户可见功能（MA-29）与行为变化（顶栏两行、阻断态 ✦ 可聚焦），**没有数据库迁移**。
>
> **范围**：自 v0.48.0 应用树 `7a6a741` 到 `ec52483`：`git log --first-parent --oneline 7a6a741..ec52483`。产品与 CI 提交如下，其余只改文档（#1118、#1119、#1123、#1124、#1127、#1129、#1130、#1131）与 v0.48.0 证据（#1117）。
>
> | PR | 项 | 提交 |
> | --- | --- | --- |
> | [#1120](https://github.com/lingshf/ai-native-erp/pull/1120) | ① 外壳契约移出首屏（D1276） | `a3213c7` |
> | [#1121](https://github.com/lingshf/ai-native-erp/pull/1121) | FAMA-70 MA-29 资金需要量预测（D1278） | `3d33d01` |
> | [#1122](https://github.com/lingshf/ai-native-erp/pull/1122) | UI-18 第 8 步（D1277） | `fed8b7e` |
> | [#1125](https://github.com/lingshf/ai-native-erp/pull/1125) | ④ 窄屏顶栏两行（D1279） | `311e1de` |
> | [#1126](https://github.com/lingshf/ai-native-erp/pull/1126) | ③ 带符号输入与 ✦ 点名字段（D1280） | `7314448` |
> | [#1128](https://github.com/lingshf/ai-native-erp/pull/1128) | ⑤ Demo 自测进 CI（D1282，仅 CI） | `8e2a7b0` |
> | [#1132](https://github.com/lingshf/ai-native-erp/pull/1132) | S75 ① 滚动目标停在粘顶顶栏下方（D1284，Backlog 22） | `ec52483` |
>
> **迁移与依赖**：**没有数据库迁移**（最新仍是 `039-accruals.sql`；核对命令：`git diff --name-only 7a6a741 ec52483 -- packages/infra/migrations package.json package-lock.json` 应无输出）。

### Added（用户可见）

- **资金需要量预测 MA-29**（FAMA-70，[#1121](https://github.com/lingshf/ai-native-erp/pull/1121)，D1278）：管理会计 → 预算与规划，在“股利政策”之后（`#/management/funding-need-forecast`）。销售百分比法，7 个输入（S0、S1、A0、L0、P、d、F，F 必填，没有金融资产填 0），7 行结果（ΔS、ΔA、ΔL、融资总需求 N、可动用的金融资产 F、留存收益增加 RE、外部融资额 E，负数表示资金剩余），只预测下一年。S1 超过 2 × S0 时整组无效，结果区只显示“不在本页范围”，✦ 阻断。只计算，不读账簿，不生成凭证。“✦ 解读资金需要量预测”与“载入教学样例 MA-29”。见[管理会计](docs/user/management-accounting.md)与[流程图](docs/flows/funding-need-forecast-flow.md)。
- **UI-18 第 8 步**（[#1122](https://github.com/lingshf/ai-native-erp/pull/1122)，D1277）：银行对账无结果时、公司页教学表格行没有公司时，✦ 改为 `aria-disabled`，留在 Tab 顺序中，悬停提示与可访问描述是页面上可见的那句原因，Enter 与点击不开面板；已开的面板在输入不完整时关闭。外观与可用态相同（不再是灰色原生禁用）。至此站内手写阻断态 ✦ 全部改完。
- **计数**：教学样例目录 64 → 65 行；✦ 范围 89 → 90；导航 85 → 86；MA 组 15 → 16（新组“财务报表分析和财务预测”）。数字来自 #1121 正文。

### Changed

- **窄屏顶栏**（④，[#1125](https://github.com/lingshf/ai-native-erp/pull/1125)，D1279，断点经 D1281 定为 679）：≤ 679 px 顶栏两行（96 px）：第一行菜单、☆、✦、公司切换（长公司名省略号，title 与所选项仍是全名），第二行右对齐语言、主题、教学开关；侧栏吸顶与 ✦ 面板从 96 px 起。680–760 px 仍一行 48 px，公司名省略号、语言与主题下拉显示完整。761 px 及以上不变。只改 `shell.css`。
- **带符号输入**（③，[#1126](https://github.com/lingshf/ai-native-erp/pull/1126)，D1280）：FA-36 与 FA-32 的带符号字段用 `inputMode="text"`，可输入负号；阻断态 ✦ 点名第一个有问题的字段（例如“先修正“上年以前各年税前利润差异”。”“还缺“…”，填完全部输入即显示结果。”）。
- **首屏体积**（①，[#1120](https://github.com/lingshf/ai-native-erp/pull/1120)，D1276）：外壳契约（zod）移出首屏，首屏 gzip 153,608 → 126,264 B（−27,344，Bundle measure [50187090011](https://github.com/lingshf/ai-native-erp/actions/runs/50187090011)）；没有用户可见变化，主页健康卡与重试行为不变。首屏 ±0 来自 #1125 的 Bundle measure [50198099470](https://github.com/lingshf/ai-native-erp/actions/runs/50198099470)。
- **滚动目标停在顶栏下方**（S75 ①，[#1132](https://github.com/lingshf/ai-native-erp/pull/1132)，D1284）：`html` 增加 `scroll-padding-top: var(--appbar-h)`；用 Tab / Shift+Tab 或跳转回到页面上方的字段时，字段停在粘顶顶栏下方完整可见。首屏与静止版面无变化。≤ 760 px 时侧栏变为粘顶导航带，目标仍可能落在导航带后面（PR 正文的已知限制，Backlog 23 / D1286）。

### 流程（无用户可见变化）

- ⑤（[#1128](https://github.com/lingshf/ai-native-erp/pull/1128)，D1282）：CI 新增 `demo-selftest` 作业，串行运行 screen、shoot-guard、window-commands 三个 Demo 自测（`--test-concurrency=1 --test-reporter=spec`）；`capture.selftest.mjs` 不进 CI（单个约 25 分钟），改为发布候选清单的必做项，在规则 16 窗口内本地运行（D1282 ⑧），结果写入 RC PR。
- 其余为文档：S73 评审与回顾、S74/S75 任务书与决策（#1118、#1119、#1123、#1124、#1127、#1129–#1131）。

### 已知限制

- 资金需要量预测只预测下一年，不显示销售百分比行，不读账簿；S1 超过 2 × S0 不在本页范围。
- ≤ 760 px 时侧栏是粘顶导航带，用 Tab / 跳转回到页面上方的字段时，字段仍可能落在导航带后面（#1132 的已知限制，Backlog 23 / D1286）。
- 本版 Demo 脚本的场景 121–124 已在真实浏览器中证明（第 7 次运行，402 张截图，见 [Demo 证据](docs/demo/v0.49.0/run-through.md)）。

### 破坏性变化 / 升级影响

0.x 阶段 minor 版本可含不兼容变更。

- **数据库**：无迁移，升级不改库结构。
- **`ai-interpret`**：请求联合类型新增 `fundingNeedForecast`；对联合做穷尽匹配的调用方须补上。
- **路由**：`/management/funding-need-forecast`。
- **包导出**：`@erp/core` 新增 3 个子路径：`./contracts/funding-need-forecast`、`-claims`、`-schema`（`git diff 7a6a741 ec52483 -- packages/core/package.json` 已核对）。
- **可访问性**：银行对账与公司页教学表的阻断态 ✦ 使用 `aria-disabled="true"`，不再是原生 `disabled`；依赖旧行为的测试须调整。
- **布局**：≤ 679 px 顶栏高 96 px（`--appbar-h`）。

## [0.48.0] - 2026-12-17

> **状态：待发布（未打 tag、未发 Release）。** 发布日 2026-12-17。**Demo 已运行**（2026-12-17 门 2 通过，dry 与 slot 各 384 张截图，见 [Demo 证据](docs/demo/v0.48.0/run-through.md)；目检由评审负责）。应用树 `7a6a741214114ae98b42f601cad15ca44e76c131`（#1115，Sprint S73 产品终点）；main Full 50009535078 绿（日志行 “Tested commit 7a6a741214114ae98b42f601cad15ca44e76c131” 已核对）。tag 目标是本版 release-docs PR 的合并提交（证据与日期并入同一 PR，D1022 ③），其 `packages/` 树须与 `7a6a741` 相同（`git diff --name-only 7a6a741 <tag 目标> -- packages` 为空）；tag 与 Release 须用户授权；v0.40.0 至 v0.47.0 也尚未打 tag。
>
> **版本号**：minor（0.47.0 → 0.48.0）：0.x 阶段，有新的用户可见功能（FA-36）与行为变化（面板标题固定、输入无效即关闭面板），**没有数据库迁移**。
>
> **范围**：自 v0.47.0 应用树 `6c89ae0` 到 `7a6a741`：`git log --first-parent --oneline 6c89ae0..7a6a741` 为 24 个提交，其中 10 个是产品或测试支持提交（`-- packages` 过滤），其余只改文档或 Demo 脚本。
>
> | PR | 项 | 提交 |
> | --- | --- | --- |
> | [#1101](https://github.com/lingshf/ai-native-erp/pull/1101) | UI-22 面板标题固定（D1270） | `cc2de9d` |
> | [#1102](https://github.com/lingshf/ai-native-erp/pull/1102) | FAMA-69 FA-36 会计政策变更（D1271） | `1c56a6c` |
> | [#1104](https://github.com/lingshf/ai-native-erp/pull/1104) | UI-18 第 7 步（D1272） | `6761c79` |
> | [#1107](https://github.com/lingshf/ai-native-erp/pull/1107) | ④c 仅测试支持 | `70016d5` |
> | [#1108](https://github.com/lingshf/ai-native-erp/pull/1108) | ④d1 共用关闭规则与 400 回退文案 | `be9c33f` |
> | [#1110](https://github.com/lingshf/ai-native-erp/pull/1110) | ④a 公司页与 390 px 顶栏 | `c7bb851` |
> | [#1112](https://github.com/lingshf/ai-native-erp/pull/1112) | ④d2 29 页输入无效即关闭面板 | `0e237de` |
> | [#1113](https://github.com/lingshf/ai-native-erp/pull/1113) | ④b FA-26 英文表头与投资中心 | `88f717f` |
> | [#1114](https://github.com/lingshf/ai-native-erp/pull/1114) | F1 取消后焦点回到 ✦ | `fcfd973` |
> | [#1115](https://github.com/lingshf/ai-native-erp/pull/1115) | ④b 后续 FA-26 中文表头 390 px 不折行 | `7a6a741` |
>
> **迁移与依赖**：**没有数据库迁移**（`git diff --name-only 6c89ae0 7a6a741 -- packages/infra/migrations package.json package-lock.json` 无输出，最新仍是 `039-accruals.sql`）；`packages/core/package.json` 新增 3 个 `exports` 子路径（accounting-policy-change 及其 `-claims`、`-schema`）；没有新增依赖。

### Added（用户可见）

- **会计政策变更 FA-36**（FAMA-69，[#1102](https://github.com/lingshf/ai-native-erp/pull/1102)，D1271）：财务会计专题 → 负债与权益，在“前期差错更正”之后（`#/accounting-policy-change`，`packages/web/src/app/navigation.ts:110`）。6 个输入（累积影响数能否切实可行确定、三段税前利润差异、所得税税率、法定盈余公积提取比例），9 行结果表；“能”用追溯调整法，“不能”用未来适用法（前 5 行“不计算”，年初留存收益两行 0.00）。只计算，不读账簿，不生成凭证。“✦ 解读会计政策变更”（范围 `accountingPolicyChange`）与“载入教学样例 FA-36”。见[总账与结账](docs/user/ledger.md)。
- **AI 面板标题固定**（UI-22，[#1101](https://github.com/lingshf/ai-native-erp/pull/1101)，D1270）：标题、演示徽标与关闭按钮固定在面板顶部，只有正文（`.ai-interpret-body`，`packages/web/src/ai-interpret/ai-interpret.css:34`）滚动。
- **UI-18 第 7 步**（[#1104](https://github.com/lingshf/ai-native-erp/pull/1104)，D1272）：投资中心、转移定价的 ✦ 阻断态由原生 `disabled` 改为 `aria-disabled`，可 Tab 聚焦，理由即可访问描述，Enter 与点击不开面板。银行对账与公司页样例行仍是原生 `disabled`，留到 S74。
- **计数**：教学样例目录 63 → 64 行；✦ 范围 88 → 89；导航 84 → 85（`git grep` 在 `6c89ae0` 与 `7a6a741` 上核对：`kind: z.literal(` 于 `ai-interpret.ts` 88 → 89，`navigation.ts` 中 `{ to: ` 84 → 85）。

### Changed

- **输入无效即关闭 ✦ 面板**（④d，[#1108](https://github.com/lingshf/ai-native-erp/pull/1108)、[#1112](https://github.com/lingshf/ai-native-erp/pull/1112)、[#1114](https://github.com/lingshf/ai-native-erp/pull/1114)，D1273）：29 个计算器页，面板已开且不在等待回答时，输入变无效或没填完，面板立即关闭，回答消失，焦点留在输入框，✦ 为 `aria-disabled`；等待回答时改坏输入，回答到达后关闭、旧回答不显示；有效修改不变（旧回答标为过期）。现金预测只对输入问题关闭。取消（Cancel）后焦点回到 ✦（F1）。带 `inputs` 的范围收到 400 时显示“页面上的输入有误或未填完，本次没有发给 AI。请先在页面上改正输入，再生成解读。”。此前用户文档写的“用 Esc 或收起关闭面板”已更正。
- **版面**（[#1110](https://github.com/lingshf/ai-native-erp/pull/1110) ④a、[#1113](https://github.com/lingshf/ai-native-erp/pull/1113) ④b）：公司页主表 1440 px（面板收起）不再横向滚动（此前 41 px 或 26 px）；390 px 顶栏复选框不再溢出 2 px，公司下拉窄 14 px，761 px 及以上不变。FA-26 英文 1440 px 面板展开时 6 列结果全部可见（此前 4 列），英文表头折行；投资中心输入卡更矮，首行结果在 1440×900、1440×1000 内可见；1180 px 中心块 2×2，390 px 不变。
- 首屏体积（gzip，绝对上限 154,700 B）：#1102 +83 B（153,467 → 153,550）；#1101 首屏 ±0（interpret-panel 路由 +7）；#1104、#1108、#1110、#1112、#1113 首屏 ±0；#1114 使 `_interpret-button.js` +28 B（TL 裁定 A：87 个 ✦ 路由各 ≤ +28 B，首屏 0）。#1112 现金预测路由 ≤ +16 B，其余 28 页 ±0。以上均来自 PR 正文，我方未重新测量；整版本 Bundle measure 待补。

### 流程（无用户可见变化）

- ④c（[#1107](https://github.com/lingshf/ai-native-erp/pull/1107)）只改测试支持；其余提交只改文档与 Demo 脚本：v0.47.0 候选、证据与日期（#1094–#1096）、截图脚本拆分（#1098）、74c/74d 根因（#1099）、S72 回顾（#1105）、S73 任务书与决策索引（#1097、#1100、#1103、#1106、#1109、#1111）。

### 已知限制

- 现金预测第一次点 ✦ 时面板模块还在加载，界面上什么都没出现；此时做一次有效的假设修改，✦ 因“正在计算”不可用，面板不出现，也不发请求；读数完成后再点 ✦ 即可（D1273 ⑨）。
- FA-36 只算一项政策变更，假定差异全部计入损益，不拆应交与递延所得税，不涉及比较报表重述、附注披露与会计估计变更。
- 银行对账与公司页样例行的 ✦ 仍是原生 `disabled`（S74 第 8 步）。N3 后续 [#1115](https://github.com/lingshf/ai-native-erp/pull/1115)（FA-26 中文表头 390 px 不折行）已合并，包含在本版。
- Demo 已运行：截图 384 张（358 基线 + 场景 116–120 的 26 张；74c、74d 不再拍摄），见 [Demo 证据](docs/demo/v0.48.0/run-through.md)。
- 上面的数字来自 PR 正文，不是我方测量。

### 破坏性变化 / 升级影响

0.x 阶段 minor 版本可含不兼容变更。

- **数据库**：无迁移，升级不改库结构。
- **`ai-interpret`**：请求联合类型新增 `accountingPolicyChange`；对联合做穷尽匹配的调用方须补上。
- **包导出**：`@erp/core` 新增 3 个子路径：`./contracts/accounting-policy-change`、`-claims`、`-schema`。
- **路由**：`/accounting-policy-change`。
- **行为**：29 个计算器页的 ✦ 面板在输入无效时自动关闭（之前须手动收起）；依赖旧行为的测试或脚本须调整。
- **可访问性**：投资中心、转移定价的 ✦ 阻断态使用 `aria-disabled="true"`。

## [0.47.0] - 2026-12-16

> **状态：待发布（未打 tag、未发 Release）。** 发布日 2026-12-16。**Demo 已运行**（2026-12-16 门 2 第 6 次运行通过，dry 与 slot 各 360 张截图，评审补拍后重跑，见 [Demo 证据](docs/demo/v0.47.0/run-through.md)；目检由评审负责）。应用树 `6c89ae07c3f9a60d4c5aea3d3df2ee50861529b0`（FAMA-68 [#1092](https://github.com/lingshf/ai-native-erp/pull/1092)，Sprint S72 产品终点；main Full 49883491709 绿）。之后 main 只多了文档与 Demo 脚本提交 `08bf25a`（#1093；`git diff --name-only 6c89ae0 08bf25a -- packages` 为空）。tag 目标是证据 PR [#1095](https://github.com/lingshf/ai-native-erp/pull/1095) 的合并提交 `54d51a065eea4638ed3e73cf37e7da829570aad9`；其 `packages/` 树与 `6c89ae0` 相同（`git diff --name-only 6c89ae0 54d51a0 -- packages` 为空，D1022 ③），须用户授权。v0.40.0 至 v0.46.0 也尚未打 tag 或发布；v0.46.0 的拟定 tag 目标是 `dcab8415a151e757da9e34af6900f7eb0a34cf69`。
>
> **版本号**：minor（0.46.0 → 0.47.0）：0.x 阶段，有新的用户可见功能（FA-34、FA-35、MA-28 三个计算器，UI-18 第 5、6 步，UI-21 公司页 ✦ 列修复），**没有数据库迁移**。
>
> **范围**：自 v0.46.0 应用树 `c62ed8ef77764b09a56f3a7eb1c66a758604a018` 到 `08bf25a`：`git log --first-parent --oneline c62ed8e..08bf25a` 为 15 个提交，其中 6 个是产品提交，其余只改文档或 Demo 脚本（含 v0.46.0 的 #1079、#1084、#1085 与 S72 任务书）。排除文档、CHANGELOG 与 `design/` 下 Markdown 之后的 `git diff --shortstat c62ed8e 08bf25a`：193 files changed, 13978 insertions(+), 264 deletions(-)。
>
> | PR | 项 | 提交 |
> | --- | --- | --- |
> | [#1081](https://github.com/lingshf/ai-native-erp/pull/1081) | UI-18 第 5 步“决策”子组（D1262） | `86e6028` |
> | [#1083](https://github.com/lingshf/ai-native-erp/pull/1083) | FAMA-66 FA-34 资产负债表日后调整事项（D1261） | `41d2c62` |
> | [#1088](https://github.com/lingshf/ai-native-erp/pull/1088) | UI-18 第 6 步“成本核算”子组（D1264） | `1d39d21` |
> | [#1090](https://github.com/lingshf/ai-native-erp/pull/1090) | FAMA-67 FA-35 前期差错更正（D1263） | `5609b52` |
> | [#1091](https://github.com/lingshf/ai-native-erp/pull/1091) | UI-21 公司页 ✦ 列完整可见（D1267） | `f5dc6fa` |
> | [#1092](https://github.com/lingshf/ai-native-erp/pull/1092) | FAMA-68 MA-28 股利政策（D1265） | `6c89ae07c3f9a60d4c5aea3d3df2ee50861529b0` |
>
> **迁移与依赖**：**没有数据库迁移**（`git diff --name-only c62ed8e 08bf25a -- packages/infra/migrations package.json package-lock.json` 无输出，最新仍是 `039-accruals.sql`）；`packages/core/package.json` 新增 9 个 `exports` 子路径（FA-34、FA-35、MA-28 各 3 个）。

### Added（用户可见）

- **资产负债表日后调整事项 FA-34**（FAMA-66，[#1083](https://github.com/lingshf/ai-native-erp/pull/1083)，D1261）：财务会计专题 → 负债与权益，在“债务重组”之后（`#/subsequent-events`）。只算一项资产负债表日未决、报告批准报出前判决的诉讼；只计算，不读账簿，不生成凭证。结果表 5 行（营业外支出、所得税费用、净利润、盈余公积、未分配利润），状况在资产负债表日已存在的为调整事项，否则五行为 0.00。“✦ 解读日后调整事项”（范围 `subsequentEvents`）；教学样例 FA-34。流程图见 [subsequent-events-flow](docs/flows/subsequent-events-flow.md)。
- **前期差错更正 FA-35**（FAMA-67，[#1090](https://github.com/lingshf/ai-native-erp/pull/1090)，D1263）：同一子组，在资产负债表日后事项之后（`#/error-correction`）。重要差错追溯重述（以前年度损益调整），不重要的计入本期损益、年初留存收益不调整（后两行显示 0.00）。“✦ 解读前期差错更正”（范围 `errorCorrection`）；教学样例 FA-35。流程图见 [error-correction-flow](docs/flows/error-correction-flow.md)。
- **股利政策 MA-28**（FAMA-68，[#1092](https://github.com/lingshf/ai-native-erp/pull/1092)，D1265）：管理会计 → 预算与规划，在“财务杠杆与无差别点”之后（`#/management/dividend-policy`）。比较剩余股利政策与固定股利支付率政策，7 行对比表（E、Dr、Rr、Xr、Dp、Rp、Δ），只比较一年。“✦ 解读股利政策”（范围 `dividendPolicy`）；教学样例 MA-28。教学说明总是显示（照 #1090 先例；仅页头 `TeachingTip` 跟随教学开关）。流程图见 [dividend-policy-flow](docs/flows/dividend-policy-flow.md)。
- **UI-18 第 5、6 步**（[#1081](https://github.com/lingshf/ai-native-erp/pull/1081) D1262；[#1088](https://github.com/lingshf/ai-native-erp/pull/1088) D1264）：“决策”子组 4 页（特殊订单、自制或外购、亏损产品、产品组合）与“成本核算”子组 4 页（作业成本、分步、分批、变动成本法）的被阻断 ✦ 与前几步一致：可 Tab 聚焦、`aria-disabled="true"`、说明为页面可见理由。见[界面指南](docs/user/ui-guide.md)。
- **计数**：教学样例目录 60 → 63 行；✦ 范围 85 → 88；导航 81 → 84（`git grep` 在 `6c89ae0` 上核对：`kind: z.literal(` 88，`{ to: ` 84）。

### Fixed

- **公司页教学样例表 ✦ 列被裁**（UI-21，[#1091](https://github.com/lingshf/ai-native-erp/pull/1091)，D1267）：1440 px、AI 面板展开时，最右“AI 讲解”列与每行 ✦ 曾被挤出可滚动区；现在不滚动即完整可见。代价：面板展开且为英文时，✦ 与计算器徽章折成两行；390 px 仍可横向滚动并带渐隐提示。

### Changed

- 首屏体积（gzip，绝对上限 154,700 B）：#1083 +66 B（153,271 → 153,337）；#1090 +73 B（→ 153,410）；#1092 +57 B（→ 153,467）；#1081、#1088、#1091 首屏 ±0。整版本 Bundle measure 实测 [run 49891717556](https://github.com/lingshf/ai-native-erp/actions/runs/49891717556)（base `c62ed8e`，head `6c89ae0`；未带预算参数，所以表中的 ±0 限值显示 FAIL，仅作证据）：first-screen 153,271 → 153,467，**+196**，与上列 +66 +73 +57 之和一致；非零的路由行按来源：Companies +39（#1083、#1090、#1091、#1092 累加，其中 #1091 +8、#1092 +10）、ActivityCosting +29 与 VariableCosting +8（#1088 的 TL 裁定预算）、interpret-panel route/chunk +575（新增 3 个 ✦ 范围）；决策与成本核算子组的 6 个页面（SpecialOrder、MakeOrBuy、KeepOrDrop、ProductMix、ProcessCosting、JobCosting）route/chunk 缩减 10 至 32 B，5 个 CSS 缩减 2 至 6 B（#1081、#1088 合并重复选择器）；完整行见该 run 的表。**其余数字来自各 PR 正文，我方未重新测量。**
- #1088 的预算由 ±0 改为 ActivityCosting +29 B、VariableCosting +8 B（TL 裁定，可读性优先）。

### 流程（无用户可见变化）

- 其余提交只改文档与 Demo 脚本：v0.46.0 候选、证据与日期（#1079、#1084、#1085）、S72 任务书与决策索引（#1080、#1082、#1086、#1087、#1089）、Demo 锚点自检（#1093：`staleAfterEdit` 新增必填 `region`，104b、105b 最底一行不再被截）。

### 已知限制

- FA-34、FA-35、MA-28 都只计算，不读账簿、不生成凭证；FA-34 只处理未决诉讼，FA-35 只处理一项费用差错，详见[总账与结账](docs/user/ledger.md)与[管理会计](docs/user/management-accounting.md)。
- UI-18 做到第 6 步；其余页面的 ✦ 入口不在本版范围。
- Demo 已运行（见上）；112 en-green 的 AI 面板标题行被顶栏遮住，是面板比 900 px 视口高所致的版面限制，已接受。74c/74d 根因与脚本拆分是后续项。
- 上面的数字（除整版本首屏）来自 PR 正文，不是我方测量。

### 破坏性变化 / 升级影响

0.x 阶段 minor 版本可含不兼容变更。

- **数据库**：无迁移，升级不改库结构。
- **`ai-interpret`**：请求联合类型新增 `subsequentEvents`、`errorCorrection`、`dividendPolicy`；对联合做穷尽匹配的调用方须补上。
- **包导出**：`@erp/core` 新增 9 个子路径：`./contracts/subsequent-events`、`error-correction`、`dividend-policy`，各带 `-claims` 与 `-schema`。
- **路由**：`/subsequent-events`、`/error-correction`、`/management/dividend-policy`。
- **可访问性**：决策与成本核算两个子组 8 页的 ✦ 阻断态使用 `aria-disabled="true"`。

## [0.46.0] - 2026-12-16

> **状态：待发布（未打 tag、未发 Release）。** 发布日 2026-12-16。**Demo 已运行**（2026-12-16 门 2 第 3 次实跑通过，314 张截图，见 [Demo 证据](docs/demo/v0.46.0/run-through.md)；无 QA 目检）。应用树 `c62ed8ef77764b09a56f3a7eb1c66a758604a018`（FAMA-65 [#1078](https://github.com/lingshf/ai-native-erp/pull/1078)，Sprint S71 产品终点；main Full 49819344278 绿），工具树 `23bc8f5`，端口 4410。tag 目标是证据 PR [#1084](https://github.com/lingshf/ai-native-erp/pull/1084) 的合并提交 `dcab8415a151e757da9e34af6900f7eb0a34cf69`；其 `packages/` 树与 `c62ed8e` 相同（`git diff --name-only c62ed8e dcab841 -- packages` 为空，D1022 ③），须用户授权。v0.40.0 至 v0.45.0 也尚未打 tag 或发布；v0.45.0 的拟定 tag 目标是 `dc3626fee4a2d99c41e29d67ea2b93ecfffdff81`（已核对）。
>
> **版本号**：minor（0.45.0 → 0.46.0）：0.x 阶段，有新的用户可见功能（Sprint S70 增补与 S71：FA-31、FA-32、FA-33、MA-27 四个计算器，UI-18 第 3、4 步，UI-19 换公司往返重置修复，UI-20 教材样例分组），**没有数据库迁移**。
>
> **范围**：自 v0.45.0 的拟定 tag 目标 `dc3626fee4a2d99c41e29d67ea2b93ecfffdff81` 起到 `c62ed8ef77764b09a56f3a7eb1c66a758604a018`：`git log --first-parent --oneline dc3626f..c62ed8e` 为 15 个提交，其中 9 个是产品、测试或工具提交，其余 6 个只改文档（#1066 v0.45.0 日期、#1067、#1070、#1071、#1072、#1075 的任务书与评审）。排除文档、CHANGELOG 与 `design/` 下 Markdown 之后的 `git diff --shortstat dc3626f c62ed8e`：256 files changed, 20879 insertions(+), 370 deletions(-)。
>
> | PR | 项 | 提交 |
> | --- | --- | --- |
> | [#1063](https://github.com/lingshf/ai-native-erp/pull/1063) | OPS-03 Bundle measure 工作流接受预算（D1239，只改工具） | `ec283ac` |
> | [#1064](https://github.com/lingshf/ai-native-erp/pull/1064) | FAMA-62 FA-31 非货币性资产交换（D1240） | `0f890d2` |
> | [#1068](https://github.com/lingshf/ai-native-erp/pull/1068) | UI-18 第 3 步“负债”子组（D1252） | `3317b4c` |
> | [#1069](https://github.com/lingshf/ai-native-erp/pull/1069) | FAMA-63 FA-32 外币报表折算（D1251） | `1b1b746` |
> | [#1073](https://github.com/lingshf/ai-native-erp/pull/1073) | UI-19 换公司往返重置（D1255） | `384589b` |
> | [#1074](https://github.com/lingshf/ai-native-erp/pull/1074) | FAMA-64 FA-33 持有待售资产（D1256） | `3a8f72b` |
> | [#1077](https://github.com/lingshf/ai-native-erp/pull/1077) | UI-18 第 4 步“收入与税”子组（D1259） | `a791cce` |
> | [#1076](https://github.com/lingshf/ai-native-erp/pull/1076) | UI-20 教材样例分组（D1257） | `09f893d` |
> | [#1078](https://github.com/lingshf/ai-native-erp/pull/1078) | FAMA-65 MA-27 财务杠杆与无差别点（D1258） | `c62ed8ef77764b09a56f3a7eb1c66a758604a018` |
>
> **迁移与依赖**：**没有数据库迁移**（`git diff --name-only dc3626f c62ed8e -- packages/infra/migrations` 无输出，最新仍是 `039-accruals.sql`）；`package.json` 与 `package-lock.json` 不变；`packages/core/package.json` 新增 12 个 `exports` 子路径（FA-31、FA-32、FA-33、MA-27 各 3 个）。

### Added（用户可见）

- **非货币性资产交换 FA-31**（FAMA-62，[#1064](https://github.com/lingshf/ai-native-erp/pull/1064)，D1240）：财务会计专题 → 资产，在“政府补助”之后（`#/nonmonetary-exchange`）。只计算，不读账簿，不生成凭证。输入：“具有商业实质且公允价值能够可靠计量”、换出资产账面价值与公允价值、补价方向（无 / 支付 / 收到）与相关税费；整组规则：补价比例不低于 25%、或按账面价值计量的成本不为正时，结果区只显示规则说明，✦ 不发送。结果：补价比例、“公允价值基础 / 账面价值基础”两列小表、计量基础句与资产处置损益论断、分录预览（零行不显示）。“✦ 解读非货币性资产交换”（范围 `nonmonetaryExchange`）；教学样例“载入教学样例 FA-31”。
- **外币报表折算 FA-32**（FAMA-63，[#1069](https://github.com/lingshf/ai-native-erp/pull/1069)，D1251）：财务会计专题 → 金融工具与长期投资，在“合并抵销”之后（`#/fx-statement-translation`）。现行汇率法折算全资境外子公司报表：资产、负债按期末汇率，实收资本按历史汇率，利润按平均汇率，外币报表折算差额倒挤并计入其他综合收益；结果为三列表。“✦ 解读外币报表折算”（范围 `fxStatementTranslation`）；教学样例 FA-32。
- **持有待售资产 FA-33**（FAMA-64，[#1074](https://github.com/lingshf/ai-native-erp/pull/1074)，D1256）：财务会计专题 → 资产，在“非货币性资产交换”之后（`#/held-for-sale`）。按 CAS 42 计量一项单项非流动资产：划分时按账面价值与公允价值减出售费用后净额孰低，持有期间不计提折旧，净额回升只在划分后确认的减值内转回。“✦ 解读持有待售资产”（范围 `heldForSale`）；教学样例 FA-33。
- **财务杠杆与每股收益无差别点 MA-27**（FAMA-65，[#1078](https://github.com/lingshf/ai-native-erp/pull/1078)，D1258）：管理会计 → 预算与规划，在“最佳现金持有量”之后（`#/management/financial-leverage`）。8 个输入分三组：经营（M、F）、现有资本结构（I、PD、T、N）、筹资方案（ΔN、ΔI）；结果含 EBIT 与 DOL、“两种筹资方案”三列表（年利息、普通股股数、每股收益、财务杠杆系数、总杠杆系数）、无差别点 EBIT\* 与 EPS\* 及结论句；不适用的系数显示“不适用”，M ≤ F 时只显示规则文案。“✦ 解读财务杠杆与无差别点”（范围 `financialLeverage`）；教学样例 MA-27。
- **UI-20 教材样例分组**（[#1076](https://github.com/lingshf/ai-native-erp/pull/1076)，D1257）：教材样例公司的“教材样例”表按节（财务会计 FA、管理会计 MA）分组，节内再按教材章节分行组；表头、行与 Tab 顺序不变。样例上限由 60 改为 100。
- **UI-18 第 3、4 步**（[#1068](https://github.com/lingshf/ai-native-erp/pull/1068) D1252；[#1077](https://github.com/lingshf/ai-native-erp/pull/1077) D1259）：租赁负债、利润分配（第 3 步），递延所得税、坏账准备（第 4 步）的被阻断 ✦ 与前两步一致：可 Tab 聚焦、`aria-disabled="true"`、说明为页面可见理由、不打开面板；递延所得税在应纳税所得额为负时也阻断。另合并若干重复 CSS 选择器，计算样式不变。见[界面指南](docs/user/ui-guide.md)。
- **计数**：教学样例目录 56 → 60 行；✦ 范围 81 → 85；导航 77 → 81；教学样例的迁移仍为 039（计数由 `git grep` 在 `c62ed8e` 上核对：`kind: z.literal(` 85，`{ to: ` 81）。

### Fixed

- **换公司往返后 ✦ 不再阻断**（UI-19，[#1073](https://github.com/lingshf/ai-native-erp/pull/1073)，D1255）：20 个计算页（财务会计 10、管理会计 10）上，在 A 公司按下 ✦、面板未加载完时把输入改成无效，再换到 B 又回到 A，✦ 曾不再阻断且点击会打开空面板；现在照常阻断。20 页改用共享 `useResetOnCompanyChange`；FA-32 与资金预测页行为不变。

### Changed

- 首屏体积（gzip，绝对上限 154,700 B）：#1064 +75 B（152,947 → 153,022）；#1069 +96 B（→ 153,118）；#1074 +55 B（→ 153,173）；#1078 +98 B（→ 153,271）；#1068、#1073、#1076、#1077 首屏 ±0。终点另有 Bundle measure 实测 [run 49817442122](https://github.com/lingshf/ai-native-erp/actions/runs/49817442122)（base `09f893d`，head `d4f8fe9`，即 #1078 的 PR head；`RESULT: PASS`）：first-screen 153,173 → 153,271，+98 ≤ +130。整版本实测（评审方，dc3626f → c62ed8e）：first-screen 152,947 → 153,271，+324，与上列 +75 +96 +55 +98 之和一致。**其余各项数字来自各 PR 正文，我方未重新测量；该 run 的 head 是 PR head 而非 squash 提交。**

### 流程（无用户可见变化）

- OPS-03（[#1063](https://github.com/lingshf/ai-native-erp/pull/1063)，D1239）：`Bundle measure` 工作流新增可选输入 `budgets`，超预算时作业失败；`bundle-measure.mjs` 新增 `--budget-input`。不改产品代码。
- 其余 6 个提交只改文档：v0.45.0 日期、S70 增补任务书、S70 评审与 S71 计划、S71 任务书与裁定。

### 已知限制

- FA-31/32/33 与 MA-27 都只计算，不读账簿、不生成凭证；各自范围限制见[总账与结账](docs/user/ledger.md)与[管理会计](docs/user/management-accounting.md)。
- UI-18 做到第 4 步；其余页面的 ✦ 入口不在本版范围。
- Demo 已运行但无 QA 目检；整套门 1 未在最终工具树重跑（TL 裁定，见 Demo 证据第 5 节）。
- 上面的数字来自 PR 正文，不是我方测量。

### 破坏性变化 / 升级影响

0.x 阶段 minor 版本可含不兼容变更。

- **数据库**：无迁移，升级不改库结构。
- **`ai-interpret`**：请求联合类型新增 `nonmonetaryExchange`、`fxStatementTranslation`、`heldForSale`、`financialLeverage`；对联合做穷尽匹配的调用方须补上。
- **包导出**：`@erp/core` 新增 12 个子路径：`./contracts/nonmonetary-exchange`、`fx-statement-translation`、`held-for-sale`、`financial-leverage`，各带 `-claims` 与 `-schema`。
- **路由**：`/nonmonetary-exchange`、`/fx-statement-translation`、`/held-for-sale`、`/management/financial-leverage`。
- **可访问性**：租赁负债、利润分配、递延所得税、坏账准备四页的 ✦ 在阻断态不再有 `disabled` 属性，改为 `aria-disabled="true"`。
- **API**：教材样例响应体上限由 60 改为 100（D1134 防护）。

### 候选记录

- 发布日 2026-12-16；应用树 `c62ed8ef77764b09a56f3a7eb1c66a758604a018`；D1022 ③ 已核对（见上）。评审遗留（非阻塞）：场景 104b、105b 最底一行被截边，下版调整锚点；`capture-v0.46.0.mjs` 中约 400 字符的单行调用和 `main()` 场景列表过长，择机拆分；74c/74d 桩不产生，跟踪项由 PO 建。

## [0.45.0] - 2026-12-15

> **状态：待发布（未打 tag、未发 Release）。** 发布日 2026-12-15。Demo 窗口（门 2 第 4 次运行）已于 2026-12-15 通过：应用树 `f1b29d5cb902b2e40a26b6c94cdd0e19f7e00aa7`（FAMA-61 #1059 的合并提交，本版产品终点；D1237 选项 A），工具树 `5ab82bf2526ed2bb5403d9544b852ba31fc4bad4`，端口 4410，`failed=none`，286 张 PNG；证据见 [run-through](docs/demo/v0.45.0/run-through.md)（证据 PR [#1065](https://github.com/lingshf/ai-native-erp/pull/1065)；我方运行证据，无对全部截图的视觉验收；门 2 前 3 次失败已披露）。tag 目标是证据 PR #1065 的合并提交 `dc3626fee4a2d99c41e29d67ea2b93ecfffdff81`；其 `packages/` 树与 `f1b29d5` 相同（`git diff --name-only f1b29d5 dc3626f -- packages` 为空，D1022 ③、D1237），须用户授权。v0.40.0 至 v0.44.0 也尚未打 tag 或发布；v0.44.0 的拟定 tag 目标是 `74d550539bcddba71b11cd522fff5bc1eb129d61`（D1022 ③ 情形甲，已核对）。
>
> **版本号**：minor（0.44.0 → 0.45.0）：0.x 阶段，有新的用户可见功能（Sprint S69：FAMA-59 债务重组计算器 FA-30，UI-18 第 1 步“资产”子组 ✦ 入口一致化；以及 D1237 并入的 S70 项：FAMA-60 信用政策决策 MA-25、FAMA-61 最佳现金持有量 MA-26、UI-18 第 2 步“金融工具”7 页、FA-30 金额截断修复），**没有数据库迁移**。
>
> **范围**：自 v0.44.0 的拟定 tag 目标 `74d550539bcddba71b11cd522fff5bc1eb129d61` 起，到 main `f1b29d5cb902b2e40a26b6c94cdd0e19f7e00aa7`：`git log --first-parent --oneline 74d550539bcddba71b11cd522fff5bc1eb129d61..f1b29d5cb902b2e40a26b6c94cdd0e19f7e00aa7` 为 17 个提交，其中产品或测试提交 9 个，其余 8 个只改文档或 Demo 脚本（S67/S68 评审 #1040、S69 计划 #1042、S69 评审 #1048、S70 定稿 #1049、S70 任务书 #1055、v0.45.0 候选文档 #1047、Demo 脚本 #1050 与 #1054）。排除文档、CHANGELOG 与 `design/` 下 Markdown 之后的 `git diff --shortstat`：202 files changed, 12678 insertions(+), 400 deletions(-)。
>
> | PR | 项 | 提交 |
> | --- | --- | --- |
> | [#1043](https://github.com/lingshf/ai-native-erp/pull/1043) | FLAKY-07 成本过账 GL 核对 HTTP 用例（只改测试） | `6275bf11e9a793eae5cf3d520f96dd7f22e13a16` |
> | [#1044](https://github.com/lingshf/ai-native-erp/pull/1044) | FAMA-59 债务重组计算器 FA-30 | `a3265eacb61dd6fac2d700e10f87bd31b15af0de` |
> | [#1045](https://github.com/lingshf/ai-native-erp/pull/1045) | UI-18 第 1 步 “资产”子组 ✦ 入口一致化 | `20cb7b6e262de95cbbd5145bb0e469ec7a0e7b2e` |
> | [#1051](https://github.com/lingshf/ai-native-erp/pull/1051) | FLAKY-08 成本过账 GUI 过账后跳转（只改测试，D1235） | `c8c66ab` |
> | [#1053](https://github.com/lingshf/ai-native-erp/pull/1053) | 走查 `money()` 精确十进制比较（只改测试，D1228） | `8a033be` |
> | [#1052](https://github.com/lingshf/ai-native-erp/pull/1052) | FAMA-60 MA-25 信用政策决策（D1232） | `1770e07` |
> | [#1057](https://github.com/lingshf/ai-native-erp/pull/1057) | UI-18 第 2 步 “金融工具”7 页 ✦ 入口一致化（D1234） | `711b765` |
> | [#1060](https://github.com/lingshf/ai-native-erp/pull/1060) | 修复 #1058：FA-30 与 MA-1 并排金额在 ✦ 面板旁被截断 | `6a06c5c` |
> | [#1059](https://github.com/lingshf/ai-native-erp/pull/1059) | FAMA-61 MA-26 最佳现金持有量（D1233、D1236） | `f1b29d5cb902b2e40a26b6c94cdd0e19f7e00aa7` |
>
> **迁移与依赖**：**没有数据库迁移**：`git diff --name-only 74d550539bcddba71b11cd522fff5bc1eb129d61 20cb7b6e262de95cbbd5145bb0e469ec7a0e7b2e -- packages/infra/migrations` 无输出（最新仍是 `039-accruals.sql`）。依赖声明与锁文件不变（`git diff --name-only 74d5505..f1b29d5 -- package.json package-lock.json packages/infra/migrations` 无输出）；`packages/core/package.json` 新增 9 个 `exports` 子路径（债务重组、信用政策、最佳现金持有量各 3 个，见下）。

### Added（用户可见）

- **债务重组 FA-30**（FAMA-59，[#1044](https://github.com/lingshf/ai-native-erp/pull/1044)，D1225）：财务会计专题 → 负债与权益，在“股份支付”之后新增“债务重组”（`#/debt-restructuring`）。只在浏览器里计算，不读账簿，不生成凭证。处理一笔应收账款以一种方式全部清偿（《企业会计准则第12号——债务重组》，2019 年修订）：以库存商品清偿，或债务转为债务人的股份。输入：“清偿方式”单选、债权组（B、A、F、T）、按方式显示的债务人字段（K，或 N、P、S），三条跨字段规则；结果：债权人与债务人两栏小表与论断、双方分录预览（零行不显示，损失带负号与“借记”字样）。“✦ 解读债务重组”（范围 `debtRestructuring`，✦ 范围 78 → 79）；教学样例目录 53 → 54 行，新增“载入教学样例 FA-30”。流程图见 [debt-restructuring-flow](docs/flows/debt-restructuring-flow.md)，用户文档见[总账与结账](docs/user/ledger.md)。
- **UI-18 第 1 步：“资产”子组 ✦ 入口一致化**（[#1045](https://github.com/lingshf/ai-native-erp/pull/1045)，D1226）：固定资产折旧、存货计价、存货跌价三页在输入不完整或有误时，“✦ 解读…”不再是灰掉、键盘够不到的 `disabled` 按钮，而与其余五页（无形资产、投资性房地产、资产组减值、借款费用、政府补助）一致：✦ 留在 Tab 顺序里，说明就是页面上那行可见理由，Enter 或点击都不打开面板；面板已打开后输入失效则面板关闭。样式随之改为阻断态外观；另有 6 个 CSS 文件只合并重复选择器：合并的 CSS 声明不变；#1045 已披露一处例外，1180 px 宽度下存货计价的理由文字有 0.015 px 的文本整形差异。见[界面指南](docs/user/ui-guide.md)。

- **信用政策决策 MA-25**（FAMA-60，[#1052](https://github.com/lingshf/ai-native-erp/pull/1052)，D1232）：管理会计 → 预算与规划，在“经济订货量”之后新增“信用政策决策”（`#/management/credit-policy`）。比较现行与拟改两个信用方案（共用变动成本率 v 与资金成本率 k；每方案销售额、收款天数、坏账率、折扣率、享受折扣比例、收账费用），逐项列出边际贡献、应收账款应计利息、坏账损失、现金折扣成本、收账费用与税前损益及差额，给出采用与否的论断。只在浏览器里计算，不读账簿，不生成凭证；一年按 360 天。“✦ 解读信用政策决策”（范围 `creditPolicy`）；教学样例“载入教学样例 MA-25”。
- **最佳现金持有量 MA-26**（FAMA-61，[#1059](https://github.com/lingshf/ai-native-erp/pull/1059)，D1233）：管理会计 → 预算与规划，在“信用政策决策”之后新增“最佳现金持有量”（`#/management/optimal-cash-balance`）。存货模式（鲍莫尔模型）：C* = √(2TF/K)，并把现行持有量 C0 与 C* 的机会成本、交易成本、总成本并排比较。不含随机模式与成本分析模式。“✦ 解读最佳现金持有量”（范围 `optimalCashBalance`）；教学样例“载入教学样例 MA-26”。计数：教学样例目录 54 → 56 行，✦ 范围 79 → 81，导航 75 → 77。
- **UI-18 第 2 步：“金融工具”7 页 ✦ 入口一致化**（[#1057](https://github.com/lingshf/ai-native-erp/pull/1057)，D1234）：债权投资、其他债权投资、交易性金融资产与 FVOCI 权益、债权投资减值、可转换公司债券、权益法、合并抵销七页，被阻断的 ✦ 与第 1 步一致（可聚焦、`aria-disabled`、说明为页面可见理由、不打开面板）。见[界面指南](docs/user/ui-guide.md)。

### Fixed

- **债务重组与 MA-1 并排金额被截断**（[#1060](https://github.com/lingshf/ai-native-erp/pull/1060)，#1058）：✦ 面板打开时，1440 px 宽度下 FA-30 的债权人栏与成本—数量—利润分析的并排金额曾被截断；这是 v0.45.0 门 2 第 2 次运行发现的。

### Changed

- 首屏体积（gzip，绝对上限 154,700 B）：#1044 +68 B（152,727 → 152,795，Linux Bundle run 49632649924）；#1052 +68 B（152,795 → 152,863，run 49662231992）；#1059 +84 B（152,863 → 152,947，run 49674352611）；#1045、#1057、#1060 首屏 ±0（#1060 只有两个懒加载 CSS 块各增加 14 与 9 B gzip，run 49674931922）。新路由 `DebtRestructuring.tsx` 18,515 B（上限 20,480 B）。**数字来自各 PR 正文，我方未为候选重新测量。**

### 流程（无用户可见变化）

- FLAKY-07（[#1043](https://github.com/lingshf/ai-native-erp/pull/1043)，D1201 ②）：成本过账 GL 核对 HTTP 用例每条只开一次 API，手工凭证改走 journal HTTP 路由；只改测试代码与一个测试 support 导出，不加重试、不改超时、不改产品代码。
- FLAKY-08（[#1051](https://github.com/lingshf/ai-native-erp/pull/1051)，D1235）：成本过账 GUI 在过账后先等服务端响应再等跳转；只改测试与 support，不加重试、不改超时。走查 `money()`（[#1053](https://github.com/lingshf/ai-native-erp/pull/1053)，D1228）：金额按十进制字符串精确比较，只改测试 support。
- 其余 8 个提交只改文档或 Demo 脚本：S67/S68 与 S69 的评审与回顾、S69 计划、S70 定稿与任务书（记录 D1223–D1236）、v0.45.0 候选文档与 Demo 脚本。

### 已知限制

- 债务重组：只处理一笔应收账款以一种方式全部清偿；不含增值税，不处理修改其他条款与组合方式；分录只是预览，不生成凭证。
- UI-18 做到第 2 步（资产 8 页与金融工具 7 页）；其余页面的 ✦ 入口不在本版范围。
- 信用政策决策只比较两个方案、一年按 360 天；最佳现金持有量只含存货模式；二者都只计算，不生成凭证。
- **Demo**：门 2 第 4 次运行通过（286 张）；场景 97–102b 见 [Demo 计划](docs/demo/v0.45.0/README.md)。此前三次未通过：91e 脚本竞态 #1054、FA-30 金额截断 #1058/#1060、目录行数 56。截图未经 QA 目检。
- 下面的数字来自 PR 正文，不是我方测量。

### 破坏性变化 / 升级影响

0.x 阶段 minor 版本可含不兼容变更。

- **数据库**：无迁移，升级不改库结构。
- **`ai-interpret`**：请求联合类型新增 `debtRestructuring`（带 `input`，按 `method` 区分 `asset` 与 `equity`）、`creditPolicy` 与 `optimalCashBalance`；对联合做穷尽匹配的调用方须补上。
- **包导出**：`@erp/core` 新增 9 个子路径：`./contracts/debt-restructuring`、`credit-policy`、`optimal-cash-balance`，各带 `-claims` 与 `-schema`。
- **路由**：`/debt-restructuring`、`/management/credit-policy`、`/management/optimal-cash-balance`。
- **可访问性**：固定资产折旧、存货计价、存货跌价三页，以及金融工具七页的 ✦ 按钮在阻断态不再有 `disabled` 属性，改为 `aria-disabled="true"`；依赖 `.disabled` 的外部脚本须更新。

### 候选记录

- 没有日期；应用树 `f1b29d5cb902b2e40a26b6c94cdd0e19f7e00aa7`；窗口之后的 D1022 ③ 比较待做。
- 范围、迁移与导出子路径已对照 `origin/main`（`f1b29d5`）的代码与 `git diff`；✦ 范围总数 81 由 `grep -c 'kind: z.literal(' packages/core/src/contracts/ai-interpret.ts` 核对。

## [0.44.0] - 2026-12-15

> **状态：待发布（未打 tag、未发 Release）。** 发布日 2026-12-15。Demo 窗口（门 2 第 12 次运行）已于 2026-12-15 通过：应用树 `eb7763423e042e57e6dfd61f42b77f64ee93af7a`，工具树 `7381f172c1b08fc33f37fe61e127a2bad40f5cb0`，端口 7265，`failed=none`，250 张 PNG；证据见 [run-through](docs/demo/v0.44.0/run-through.md)（我方运行证据，无对全部截图的视觉验收；门 2 前 11 次失败已披露）。**tag 目标（D1022 ③ 情形甲）：** 以窗口应用树 `eb7763423e042e57e6dfd61f42b77f64ee93af7a` 对 `52293a4fcf71030f3837d6a3b41b32fe76356aef` 重跑 `git diff --name-only ... -- . ":(exclude)docs" ":(exclude)CHANGELOG.md" ":(exclude,glob)design/**/*.md"`，输出为空，故送审候选 tag 目标是本日期 PR 的 squash 提交；最终目标须在合并后对实际 squash 提交再跑一次，输出仍为空才确定（详见 [发布说明](docs/release/v0.44.0-release-notes.md)）。tag 与 Release 须用户授权。v0.40.0 至 v0.43.0 也尚未打 tag 或发布。
>
> **版本号**：minor（0.43.0 → 0.44.0）：0.x 阶段，有新的用户可见功能（Sprint S66 摊销计划 FG32-A、应计与自动冲回 FG32-B、侧栏重新分组 / 折叠 / 搜索 / 收藏与最近使用 NAV-01a–d；其后合并的命令栏页面跳转 NAV-01e、MA-24 经济增加值 FAMA-57、FA-29 股份支付 FAMA-58、教学样例按钮统一 UI-17、关账缓存修复 D1221），含两个数据库迁移。
>
> **范围**：D1222 把应用树与 tag 候选目标从 `bfee80d` 移到 `eb7763423e042e57e6dfd61f42b77f64ee93af7a`（#1031，修复 D1221 之后的 main），二者之间合并的内容全部属于本版。自 v0.43.0 的窗口应用树 `f05d42f10326157c5af8e3e7d6a024ad2a78a284` 起，到 `eb7763423e042e57e6dfd61f42b77f64ee93af7a`：`git log --first-parent --oneline f05d42f10326157c5af8e3e7d6a024ad2a78a284..eb7763423e042e57e6dfd61f42b77f64ee93af7a` 为 44 个提交，其中产品、CI 或测试提交 16 个，其余 28 个只改文档（含 Demo 脚本与种子）。排除文档、CHANGELOG 与 `design/` 下 Markdown 之后的 `git diff --shortstat`：380 files changed, 24214 insertions(+), 886 deletions(-)。产品、CI 或测试提交：
>
> | PR | 项 | 提交 |
> | --- | --- | --- |
> | [#984](https://github.com/lingshf/ai-native-erp/pull/984) | FG32-A 摊销计划 | `72bfd39988effdd065a111804ae596479a42264c` |
> | [#986](https://github.com/lingshf/ai-native-erp/pull/986) | NAV-01a 侧栏 8 组 | `dd7ddd40a4071f0abdc38dbce37061f95832ce65` |
> | [#989](https://github.com/lingshf/ai-native-erp/pull/989) | CI-06 verify 分片（只改 CI） | `4e2608a7eb0087428bc38475599d85335b52a234` |
> | [#993](https://github.com/lingshf/ai-native-erp/pull/993) | NAV-01b 折叠 | `9ca57667f09a61984e97121aaeca6ca6c3de5077` |
> | [#999](https://github.com/lingshf/ai-native-erp/pull/999) | NAV-01c 菜单搜索 | `4891a4cadd118bb89272036654bc3b819dbfc552` |
> | [#1002](https://github.com/lingshf/ai-native-erp/pull/1002) | FLAKY-06（只改测试） | `3b1deb063336beda30e74f32f729210dc6f8f0a8` |
> | [#1004](https://github.com/lingshf/ai-native-erp/pull/1004) | NAV-01s 首屏瘦身 | `df264e9c332feccfd0893fdf3f0a5709d3796827` |
> | [#1006](https://github.com/lingshf/ai-native-erp/pull/1006) | NAV-01d 收藏与最近使用 | `1b8a5c45ee0966924f72d05fa13d3d1b8deaeef0` |
> | [#1011](https://github.com/lingshf/ai-native-erp/pull/1011) | FG32-B 应计与自动冲回 | `bfee80d61bde18f6dc01076be02bff4ff6af9f94` |
> | [#1015](https://github.com/lingshf/ai-native-erp/pull/1015) | NAV-01t 去掉 JS 模块预加载 | `09d0c59cfededd920a7f16cb0c6eb57f4b49d0ff` |
> | [#1017](https://github.com/lingshf/ai-native-erp/pull/1017) | TEST-LOCAL-01 本地测试命令（只影响开发者） | `bdec71f93b86e1ff9cdb191a734b577f7d6fafc6` |
> | [#1018](https://github.com/lingshf/ai-native-erp/pull/1018) | FAMA-57 MA-24 经济增加值 | `be4cab6b0bd5f23af80983a9c8ae572d22d99b04` |
> | [#1022](https://github.com/lingshf/ai-native-erp/pull/1022) | NAV-01e 命令栏页面跳转 | `49d23a25217ae6f4c9d6159bffc2861c93998f46` |
> | [#1024](https://github.com/lingshf/ai-native-erp/pull/1024) | FAMA-58 FA-29 股份支付 | `7f36f3c99d3e9583880d0c04fa46f5557cce0148` |
> | [#1027](https://github.com/lingshf/ai-native-erp/pull/1027) | UI-17 教学样例按钮文案统一 | `d41f9bbba2f6e1109391c8c5bd88a38836f4b518` |
> | [#1031](https://github.com/lingshf/ai-native-erp/pull/1031) | FIX D1221 关账缓存失效 | `eb7763423e042e57e6dfd61f42b77f64ee93af7a` |
>
> **迁移与依赖**：**有 2 个数据库迁移**：`git diff --name-only f05d42f10326157c5af8e3e7d6a024ad2a78a284 eb7763423e042e57e6dfd61f42b77f64ee93af7a -- packages/infra/migrations` 输出 `038-deferral-schedules.sql` 与 `039-accruals.sql`。回滚不是反向脚本：升级前的备份用上一版的 `restore` 恢复到 037。依赖声明与锁文件不变；`packages/core/package.json` 新增 10 个 `exports` 子路径（见下）；根 `package.json` 只改脚本（`test:local`、`test:changed`）。

### Added（用户可见）

- **摊销计划**（FG32-A，[#984](https://github.com/lingshf/ai-native-erp/pull/984)，D1197、D1198）：新页面 `#/deferral-schedules`。把预付费用或递延收益按受益月份分摊，方法为“按月均摊”或“按日摊”（没有默认值，须自己选）；预览后确认，每期过账一张凭证；计划建立后不能修改；只能冲销最近一期的过账再重新过账；来源凭证被冲销或更正后不能再过账新期间。“✦ 解读这个摊销计划”（新增 ✦ 范围 `deferralSchedule`，范围 75 → 76）。
- **应计与自动冲回**（FG32-B，[#1011](https://github.com/lingshf/ai-native-erp/pull/1011)，D1208–D1211）：摊销计划页顶部新增页签“摊销计划 | 应计与冲回”（子路径 `/deferral-schedules/accruals`）。新建应计费用或应计收入，选择期间 M，预览后确认：在 M 月末记计提凭证；下一期已开放时同一次确认再记下月 1 日的冲回凭证；下一期尚未开放时状态为“待冲回”，开放该期间时自动冲回。待冲回的应计可手动“生成冲回”或“作废”。冲回日落在某期间的待冲回应计未了结时不能关闭该期间（含年度模式年末关闭覆盖的各期）。教学模式开时显示“两期影响”表。
- **侧栏**（NAV-01a–d，[#986](https://github.com/lingshf/ai-native-erp/pull/986)、[#993](https://github.com/lingshf/ai-native-erp/pull/993)、[#999](https://github.com/lingshf/ai-native-erp/pull/999)、[#1006](https://github.com/lingshf/ai-native-erp/pull/1006)，D1199）：71 个链接由 7 组改为 8 组；组可折叠并记住状态；“搜索菜单…”框（`/` 聚焦，无结果时“✦ 问 AI：<查询>”）；顶栏“☆ 收藏此页”（最多 20 页）与“收藏”“最近使用”两个组。详见[界面指南](docs/user/ui-guide.md)。
- **命令栏页面跳转**（NAV-01e，[#1022](https://github.com/lingshf/ai-native-erp/pull/1022)，D1218）：在 Ctrl+K 命令栏输入页面名称，下方出现“页面”区（与侧栏搜索同一匹配，最多 5 项，其余“另有 n 项”，无匹配“没有匹配的页面”）；点击或 ↓ 后回车打开该页，地址与侧栏同项相同。AI 未配置或状态读取失败时输入框不再禁用，Enter 直接打开第一个匹配；AI 就绪时 Enter 仍发给 AI。Ctrl/⌘/Shift/Alt 点击或中键点击在新标签页打开，命令栏不关闭。
- **MA-24 经济增加值**（FAMA-57，[#1018](https://github.com/lingshf/ai-native-erp/pull/1018)，D1213）：管理会计新页面 `#/management/economic-value-added`，8 个输入、6 行结果（税后净营业利润、资本成本、经济增加值、投入资本回报率等）；“✦ 解读经济增加值”（范围 `economicValueAdded`）。菜单别名 EVA、NOPAT 指向新页面，投资中心原 EVA 别名改为“剩余收益”。
- **FA-29 股份支付**（FAMA-58，[#1024](https://github.com/lingshf/ai-native-erp/pull/1024)，D1217、D1219）：财务会计专题 → 负债与权益新页面 `#/share-based-payment`；按等待期逐年估计离职、年度表（当期费用可为负）、行权分录预览（不生成凭证）；“✦ 解读股份支付”（范围 `shareBasedPayment`）。
- **✦ 范围与教学样例**：✦ 范围 75 → 78（`deferralSchedule`、`economicValueAdded`、`shareBasedPayment`）；教学样例目录 51 → 53 行（新增 MA-24、FA-29）。
- **教学样例按钮统一**（UI-17，[#1027](https://github.com/lingshf/ai-native-erp/pull/1027)）：所有样例按钮读作“载入教学样例 X / Load teaching sample X”；位置、行为、键名不变，可访问名随文字变化。
- **关账后同一标签页的数据**（D1221，[#1031](https://github.com/lingshf/ai-native-erp/pull/1031)）：修复“结账”或“打开下一期间”之后在同一标签页回到应计、日记账、账簿、报表、管理或清单页面仍显示旧状态的问题（例如已被冲回的应计仍显示“待冲回”）。该缺陷由 Demo 门 2 第 5 次运行发现，不是回归测试发现。

### Changed

- 首屏体积（gzip）：NAV-01s（[#1004](https://github.com/lingshf/ai-native-erp/pull/1004)，D1205）用 react-router 生产别名（−462 B）与关闭 `modulePreload.polyfill`（−211 B）共减 673 B。NAV-01t（[#1015](https://github.com/lingshf/ai-native-erp/pull/1015)，D1214）再把 `modulePreload` 整个关掉：首屏 153,826 → 152,543 B（−1,283 B，PR 正文测量），懒加载页的 JS 依赖改为按需请求，请求数与功能不变，localhost 上开销可忽略；所有懒加载 CSS 保留。NAV-01e 的首屏 +31 B（152,620 → 152,651，PR 正文）。**以上数字来自 PR 正文，我方未为候选重新测量；FAMA-57/58 与 UI-17 的首屏数字未核对。**

### 流程（无用户可见变化）

- CI-06（[#989](https://github.com/lingshf/ai-native-erp/pull/989)，D1200）：`ci.yml` 拆为 plan / checks / 5 个测试分片 / 汇总 `verify`，按 `scripts/test-shard-weights.json` 分配。
- FLAKY-06（[#1002](https://github.com/lingshf/ai-native-erp/pull/1002)）：GL-COST-03 冲销用例在同一个 worker 会话里运行，只改测试。
- TEST-LOCAL-01（[#1017](https://github.com/lingshf/ai-native-erp/pull/1017)，D1212）：新增 `npm run test:local`，`test:changed` 改用同一模式，本地默认排除慢测试与 GUI 测试；只影响开发者，CI 不变。
- 其余 28 个提交只改文档：设计任务书与决定、v0.43.0 与 v0.44.0 的 Demo 脚本、种子、证据与日期。

### 已知限制

- 摊销计划：计划建立后不能改删；只能冲销最近一期；方法没有默认值；见[摊销计划与应计](docs/user/deferrals-accruals.md)。
- 应计：一次一笔；没有撤销已冲回一对、按月重复计提或批量计提（任务书“以后”）；首页“需要关注”的计数不含待冲回应计（任务书记为已知差异）；期间维护仍不能把期间设为 `closed`（既有行为）。
- ✦ 没有应计专用范围（任务书 §8）：计提与冲回凭证走既有 `journalEntry` 解读。
- 命令栏页面跳转：不搜索记录或命令，不改匹配规则；最多列 5 项。
- **Demo 窗口只覆盖 S66 场景（90–96）与既有场景**：NAV-01e、MA-24、FA-29、UI-17 没有专属 Demo 场景（教学样例目录行数 53 在既有场景中核对）；应计作废、教学模式关闭的变体、FG32-A 逐步场景未截图。
- **用户文档与界面流程图**：NAV-01e、MA-24、FA-29、UI-17 的文档由各自 PR 更新（`ai.md`、`ui-guide.md`、`ledger.md`、`management-accounting.md`、`teaching-samples.md`）；这三个功能尚无专属界面流程图（缺口，未补）。
- 下面的数字来自 PR 正文，不是我方测量。

### 破坏性变化 / 升级影响

0.x 阶段 minor 版本可含不兼容变更。

- **数据库**：迁移 038（摊销计划，4 张不可变表）与 039（`accruals`、`accrual_settlements`，触发器）；`@erp/infra` 导出 `accrualMigrationVersion`。
- **过账适配器**：新增模块 `DEFER` 与 `ACCRUE`（`ACCRUE` 的凭证不能走通用更正通道）。
- **既有接口：成功响应只加字段，但有新增拒绝**：期末关闭预览新增 `pendingAccruals`、`pendingAccrualCount`，`openNext` 与期间维护改为 `open` 的响应新增可选 `accrualReversals`；**期末关闭确认在有冲回日落在本次拟关闭期间的待冲回应计时新增 409 `accrual_pending`（不写库），调用方须处理**。
- **`ai-interpret`**：请求联合类型新增 `deferralSchedule`、`economicValueAdded`、`shareBasedPayment`；对联合做穷尽匹配的调用方须补上。
- **包导出**：`@erp/core` 新增 10 个子路径：`./contracts/deferral-schedule`、`-schema`，`./contracts/accrual`、`-schema`，`./contracts/economic-value-added`、`-claims`、`-schema`，`./contracts/share-based-payment`、`-claims`、`-schema`。
- **路由**：`/deferral-schedules`、`/deferral-schedules/accruals`、`/deferral-schedules/accruals/:id`、`/management/economic-value-added`、`/share-based-payment`。
- **构建**：`build.modulePreload` 为 `false`（NAV-01t）；懒加载页的 JS 依赖按需请求，不支持 modulepreload 的旧浏览器行为不变。
- **开发者命令**：`npm run test:local`；`test:changed` 现在用 `--mode test-local`（TEST-LOCAL-01）。
- **菜单别名**：“EVA”现指向“经济增加值”，投资中心的“EVA”别名改为“剩余收益”。
- **按钮文案**：教学样例按钮可访问名统一为“载入教学样例 X”；依赖旧名称的外部脚本须更新。
- **本地存储**：浏览器键 `erp.workspace.nav.v1` 记折叠、收藏与最近使用；清除站点数据即恢复默认。

### 候选记录

- 日期 2026-12-15；Demo 窗口应用树 `eb7763423e042e57e6dfd61f42b77f64ee93af7a`；D1022 ③ 为情形甲（见上方状态）。
- 首屏体积来自各 PR 正文，**未为候选重新测量**：#984 +75 B，路由 +21,580 B（D1198 上限 22,528 B，Bundle run 49213699013）；#1004 −673 B；#1006 153,449 → 153,827（+378 B，D1206 限 +380 B，Bundle run 49457611177）；#1011 153,827 → 153,826（−1 B），raw +13 B（D1211 例外，路由 chunk 7,003 B）；#1015 153,826 → 152,543 B（−1,283 B）；#1022 152,620 → 152,651（+31 B，上限 +40 B，Bundle run 49502488392）。#986、#993、#999、#1018、#1024、#1027 的首屏数字未在此核对。
- 迁移文件、导出子路径与页面文案已对照 `bfee80d` 的代码（FG32-A/B 部分）；PR 正文里的计划名称“摊销与应计 / Deferrals and accruals”实际是页签栏的无障碍名称，侧栏菜单项仍叫“摊销计划 / Deferral schedules”（以代码为准）。

## [0.43.0] - 2026-12-14

> **状态：待发布（tag 与 Release 等用户授权）。** 发布日 2026-12-14。**tag 目标（D1022 ③ 情形乙）：窗口应用树 `f05d42f10326157c5af8e3e7d6a024ad2a78a284`（#981 的合并提交）。** Demo 窗口已于 2026-12-14 完成（app 树 `f05d42f10326157c5af8e3e7d6a024ad2a78a284`，工具树 `8ca1073d7ae92d0bfcd0608c182495fe10f48402`，端口 6756，`failed=none`，224 张 PNG；门 2 经 13 次尝试，已披露）。证据见 [run-through](docs/demo/v0.43.0/run-through.md)；这是我方运行证据，没有对全部截图的视觉验收。D1022 ③ 比较 `git diff --name-only f05d42f10326157c5af8e3e7d6a024ad2a78a284 02bc93f3d8a6358a8c0ba063038d998bc33bb364 -- . ':(exclude)docs' ':(exclude)CHANGELOG.md' ':(exclude,glob)design/**/*.md'` 非空：窗口之后 main 又合并了产品代码（FG32-A #984，迁移 038；NAV-01a #986；NAV-01b #993；CI-06 #989 改 CI），它们不属于 v0.43.0，所以**不能**把 tag 打在 main 的最新提交上。v0.40.0、v0.41.0、v0.42.0 也尚未发布，四个版本的 tag 与 Release 各自须用户授权。
>
> **版本号**：minor（0.42.0 → 0.43.0）：0.x 阶段，有新的用户可见功能（Sprint S65：银行对账单 FG-26 三个子任务、投资性房地产 FA-27、资产组减值 FA-28、加权平均资本成本 MA-23；另有候选项现金预测 FG27-A 在 S65 期间合并，同属本版），含一个数据库迁移。
>
> **范围**：自 v0.42.0 的应用树 `365fa19035daae7f0424c12995aa5be2468e7d00`（D1187）起，到 main `ddaa545588a1fc91c7d1dac0dbce91ca875d38cf`。`git log --first-parent --oneline 365fa19035daae7f0424c12995aa5be2468e7d00..ddaa545588a1fc91c7d1dac0dbce91ca875d38cf` 为 28 个提交：产品 7 个，设计、任务书、Demo 脚本、日期与证据文档 21 个。产品提交（first-parent 合并提交）：
>
> | PR | 项 | 提交 |
> | --- | --- | --- |
> | [#952](https://github.com/lingshf/ai-native-erp/pull/952) | FAMA-54 / FA-27 | `1bb7681c21bc5b03d6497202f2b8e43bdc5736c3` |
> | [#955](https://github.com/lingshf/ai-native-erp/pull/955) | FG26-A | `5166d3381a4c722a724fda107eb2fc3b8a132933` |
> | [#959](https://github.com/lingshf/ai-native-erp/pull/959) | FG27-A | `3642bee5af778b9bdff4aa4a962078b2c38010f2` |
> | [#964](https://github.com/lingshf/ai-native-erp/pull/964) | FG26-B | `e522caca0d7ed123d912e12c93ba100bbea43a4c` |
> | [#968](https://github.com/lingshf/ai-native-erp/pull/968) | FAMA-55 / FA-28 | `6d495c0072b0a3ee742d66544f0281f893becb3f` |
> | [#973](https://github.com/lingshf/ai-native-erp/pull/973) | FG26-C | `85de9de844ded92176022b2d618360358f803c2f` |
> | [#974](https://github.com/lingshf/ai-native-erp/pull/974) | FAMA-56 / MA-23 | `ddaa545588a1fc91c7d1dac0dbce91ca875d38cf` |
>
> 其余 21 个提交只改文档：设计任务书与决定（#953、#954、#956、#958、#961–#963、#966、#967、#969–#972、#975）、v0.42.0 的 Demo 脚本、证据与日期（#951、#957、#960、#965、#976、#978）、v0.41.0 日期（#977）。其中 #975（FG32-A 任务书）只是设计，不属于本版。
>
> **迁移与依赖**：**有 1 个数据库迁移**：`git diff --name-only 365fa19035daae7f0424c12995aa5be2468e7d00 ddaa545588a1fc91c7d1dac0dbce91ca875d38cf -- packages/infra/migrations` 只输出 `packages/infra/migrations/sqlite/037-bank-statements.sql`。它新建 8 张表（`bank_accounts`、`bank_statements`、`bank_statement_lines`、`bank_adjustments`、`bank_adjustment_reversals`、`bank_matches`、`bank_match_events`、`bank_statement_events`）、3 个索引与追加写入的触发器，不回填旧数据。**回滚不是反向脚本**：升级前的备份用上一版的 `restore` 恢复到 036；上一版遇到 037 的库会拒绝启动（`SCHEMA_MISMATCH`）。#955 正文记录了升级演练：`schema_migrations` 由 36 变为 37，恢复后哈希一致。依赖声明与锁文件不变；`packages/core/package.json` 只新增 15 个 `exports` 子路径（见下）。
>
> **版本差异（D483）**：`git diff --shortstat 365fa19035daae7f0424c12995aa5be2468e7d00 ddaa545588a1fc91c7d1dac0dbce91ca875d38cf -- . ":(exclude)docs" ":(exclude)CHANGELOG.md" ":(exclude,glob)design/**/*.md"`：289 files changed, 28534 insertions(+), 84 deletions(-)。

### Added（用户可见）

- **银行对账单（FG-26，D1177、D1178，分三个子任务）**：新页面 `#/bank-statements`（“总账与结账”组，在“银行存款余额调节表”之后，侧栏名“银行对账单”），路由 `/bank-statements`（`?bankAccount=`）、`/bank-statements/import`、`/bank-statements/:id`（`?page=`）。既有的 FA-6 `#/bank-reconciliation` 不变，两页没有联动。用户文档见新增的 [银行对账单](docs/user/bank-statements.md)。
  - **FG26-A（[#955](https://github.com/lingshf/ai-native-erp/pull/955)）**：登记银行账户（总账科目须是资产类、报表分组为现金、用途为一般、未停用；公司币种小数位须为 2；登记后不可改删）；CSV v1 导入（预览、确认导入）与作废；对账单列表。CSV 为 UTF-8、`date,amount,reference,description,bank_ref` 五列、1–2,000 行、原文不超过 400,000 字节，请求体超过 1 MiB 返回 413；期初接上上一张的期末，日期首尾相接；同一文件（SHA-256）、同一对账单号（永久占用，含已作废）与文件内重复的 `bank_ref` 都被拒绝；作废只对该账户最新、没有有效匹配与调整的未完成对账单可用。
  - **FG26-B（[#964](https://github.com/lingshf/ai-native-erp/pull/964)）**：自动匹配（先按规范化参考号，再按金额加日期，相差不超过 3 天，只有两端唯一才配上）；手动匹配（候选每页 100 行，金额须完全相等，相差超过 3 天须勾选确认跨期）；取消匹配；只读的对账汇总（B_end、T_out、T_ahead 与差额，未达账项每页 100 行）。一对一，匹配不产生分录。
  - **FG26-C（[#973](https://github.com/lingshf/ai-native-erp/pull/973)，D1194、D1196）**：对没有候选的行做调整（手续费、利息、其他）与 1 分更正，预览后批准过账，来源模块 `BANK`、来源标记 `BANK:<对账单 id>:<行号>:adj` 或 `:corr`（同一行第 2 笔起带序号），冲销为 `:rev`；冲销调整；完成对账与重新打开（须写原因，1–200 字，只对最新的已完成对账单）；状态“已完成（有失效）”；教学开关打开时的“差额怎么算”；对账单详情的 ✦ “解读对账单”（范围 `bankStatement`，只读，已作废的对账单不提供）。
  - 任务书例题（3 月 B_end 57,777.34、T_out 350.00、T_ahead 600.00、差额 0.00，可完成）见 [Demo 计划](docs/demo/v0.43.0/README.md)。
- **现金预测（FG27-A，D1185、D1186、D1189、D1190，[#959](https://github.com/lingshf/ai-native-erp/pull/959)）**：新页面 `#/cash-forecast`（“贸易”组，在“未结项报表”之后，侧栏名“现金预测”）与只读端点 `GET /api/v1/cash-forecast`。按截点（起算月的上一月最后一天）读取应收应付未结项与现金科目余额，按使用者给的假设（起算月、1–13 周、应收与应付各 0–90 天的延迟、逾期项“计入第 1 周”或“不计入，单列”）排到各周，给出每周流入、流出、净额与周末余额，低于零的周用文字“低于零”标出；贷项与预收预付、逾期未计入、超出范围的金额单列。**只读，不生成凭证，不保存**；页面固定说明“预测不是实际现金，也不是现金流量表”。结果区标题旁有 ✦ “解读现金预测”（范围 `cashForecast`，服务端重算并核对账面快照，不发送往来单位与单据号）。金额绝对值上限 99,999,999,999,999 最小单位，越界返回 422 `UNPROCESSABLE`（原因 `amount_range`）。
- **投资性房地产计算器（FA-27，FAMA-54，D1183，[#952](https://github.com/lingshf/ai-native-erp/pull/952)）**：新页面 `#/investment-property`（“总账与结账”组，在“政府补助”之后，侧栏名“投资性房地产”）。输入成本、残值、使用年限（1–50）、比较年数 m（1–10，不得超过年限）与 m 个年末公允价值，结果随输入更新：成本模式与公允价值模式逐年对照与累计差额。只在浏览器里计算，不读账，不生成凭证；页面写明成本模式可转为公允价值模式、不可反向（CAS 3）。✦ “解读投资性房地产”（范围 `investmentProperty`，只发输入的四个键，不发逐年表）。教学样例 FA-27：成本 10,000,000.00、20 年、比较 3 年，公允价值 10,600,000.00、10,300,000.00、11,200,000.00，成本模式年折旧 500,000.00、第 3 年末账面价值 8,500,000.00，公允价值变动 600,000.00 / −300,000.00 / 900,000.00，累计差额 2,700,000.00。
- **资产组减值与商誉计算器（FA-28，FAMA-55，D1192，[#968](https://github.com/lingshf/ai-native-erp/pull/968)）**：新页面 `#/asset-group-impairment`（“总账与结账”组，在“政府补助”之后，侧栏名“资产组减值”）。输入商誉、资产组净额（可留空）、未来现金流量现值与 1–5 项资产的账面价值与净额（净额可留空），结果随输入更新：可收回金额（并注明取净额、取现值或仅有现值）、分摊前差额、先冲商誉再按账面价值比例分摊到各项资产，单项到下限即“到限”只承担可承担额，超出部分按其余资产多轮再分摊，仍无处分摊的“未分摊额”不确认。只在浏览器里计算，不读账，不生成凭证；页面写明资产减值不得转回（CAS 8）。✦ “解读资产组减值”（范围 `assetGroupImpairment`，不发逐项分摊表）。教学样例 FA-28：A、B、C 账面价值 1,000,000.00 / 1,500,000.00 / 2,500,000.00，商誉 600,000.00，资产组净额 3,800,000.00、现值 4,000,000.00，B 的净额 1,400,000.00：可收回金额 4,000,000.00，分摊前差额 1,600,000.00，商誉冲减 600,000.00，B 到限只承担 100,000.00，A 257,142.86，C 642,857.14。
- **加权平均资本成本计算器（MA-23，FAMA-56，D1195，[#974](https://github.com/lingshf/ai-native-erp/pull/974)）**：新页面 `#/management/cost-of-capital`（“管理会计”组，在“多产品本量利”之后，侧栏名“加权平均资本成本”）。输入 Rf（0–20%）、β（0–5）、Rm（0–40%，不得低于 Rf）、D1、P0、g（0–20%）、税前债务成本 rd（0–30%）、税率 T（0–50%）与债务、股权市场价值 D、E，结果随输入更新：CAPM 与股利增长模型两种股权成本估计、税后债务成本、权重、各自的 WACC 与税盾效应。只在浏览器里计算，不读账，不生成凭证。✦ “解读加权平均资本成本”（范围 `costOfCapital`）。教学样例 MA-23：CAPM 10.20%，股利增长模型 11.00%，税后债务成本 4.50%，债务权重 40.00%，WACC 7.92% / 8.40%，税盾 0.60 个百分点；g 改为 3.00 时股利增长模型 9.00%，低于 CAPM。
- **教学样例目录 48 → 51 行**（FA-27、FA-28、MA-23）；**AI 解读范围 70 → 75**（新增 `investmentProperty`、`cashForecast`、`assetGroupImpairment`、`bankStatement`、`costOfCapital`；`grep -c 'kind: z.literal(' packages/core/src/contracts/ai-interpret.ts` 在 `ddaa545588a1fc91c7d1dac0dbce91ca875d38cf` 上为 75）。

### Changed

- **共用错误码**：HTTP 错误码枚举新增 `PAYLOAD_TOO_LARGE`（413，请求体过大，FG26-A）与 `UNPROCESSABLE`（422，请求格式正确但内容不可处理，D1186；现金预测的 `amount_range` 经它返回）。
- **贸易主数据路径**：`isMasterDataPath` 把 `/api/v1/cash-forecast` 纳入。
- 侧栏新增“现金预测”“银行对账单”“投资性房地产”“资产组减值”“加权平均资本成本”五个入口；公司页的教学样例目录与演示教科书的路由枚举随之增加。

### 流程（无用户可见变化）

- 其余提交为设计、任务书、决定、Demo 脚本与证据文档：FG27-A、FAMA-55、FAMA-56 与 FG32-A 的任务书，D1185–D1197 中本版相关的决定，v0.42.0 Demo 脚本与窗口证据，v0.41.0、v0.42.0 的日期 PR。

### 已知限制

- **三个新计算器**（FA-27、FA-28、MA-23）只在浏览器里计算，不读账簿，不生成凭证。投资性房地产页只处理一项资产、成本模式与公允价值模式的逐年对照，公允价值逐年输入；资产组减值页不输入单项资产的未来现金流量现值，资产组现值直接输入、页面不折现；加权平均资本成本页只有债务与普通股两种资本来源（不含优先股），税前债务成本直接输入、不计算到期收益率，D1 须由使用者自行从 D0 换算。
- **现金预测**只读，不保存假设与结果；只用应收应付未结项与现金科目余额，不含采购订单、销售订单、工资、税款，也不按客户历史估计付款延迟；外币项目取截点的本位币余额，不预测汇率；页面没有“计算”按钮，表单合规时自动读取，“刷新”只是重新读取（与 #959 正文“点刷新得到”的说法不一致，以代码为准）。
- **银行对账单**只支持 CSV v1（不支持 ISO 20022 camt.053、BAI2、MT940，FG26-D 另议）；不支持外币银行账户；只做一对一匹配，没有一对多或多对一；银行账户登记后不可改删；作废后不可恢复；对账页与 FA-6 没有联动，也没有预填；离开未提交的导入表单时没有确认提示。调整与更正会生成新的 `BANK` 凭证。
- 演示 AI 的回答是脚本输出，不是模型。
- Demo 窗口已于 2026-12-14 通过（224 张 PNG，`failed=none`），证据见 [run-through](docs/demo/v0.43.0/run-through.md)；计划与场景见 [Demo 计划](docs/demo/v0.43.0/README.md)。

### 破坏性变化 / 升级影响

0.x 阶段 minor 版本可含不兼容变更。**有 1 个数据库迁移（037），无依赖变化。** 升级前先备份；回滚须用上一版的 `restore` 恢复升级前的备份，不能让上一版直接打开 037 的库。

- **数据库**：迁移 037 新建 8 张银行对账表，见上。`@erp/infra` 导出 `bankStatementMigrationVersion`。
- **`demo-textbook`**：路由枚举新增 `/investment-property`、`/asset-group-impairment`、`/management/cost-of-capital`，目录由 48 行增至 51 行；假定固定 48 项的调用方须更新。（`/cash-forecast` 与 `/bank-statements` 不是教科书路由。）
- **`ai-interpret`**：请求联合类型再新增 5 个成员（`investmentProperty`、`cashForecast`、`assetGroupImpairment`、`bankStatement`、`costOfCapital`）；对联合做穷尽匹配的调用方须补上。`bankStatement` 的请求是 `{ kind, statementId }`。
- **HTTP 错误码**：`errorCodeSchema` 新增 `PAYLOAD_TOO_LARGE` 与 `UNPROCESSABLE`；对错误码做穷尽匹配的客户端须补上。
- **新增 HTTP 接口**：`GET /api/v1/cash-forecast`；`/api/v1/companies/:company/` 下的 `bank-accounts`、`bank-statements`（含 `preview`、`:id`、`:id/void`、`:id/auto-match`、`:id/lines/:lineNo/candidates`、`:id/reconciliation`、`:id/complete`、`:id/reopen`）、`bank-matches`（含 `:id/unmatch`）、`bank-adjustments`（含 `preview`、`:id/reverse`）。
- **应用层**：`ApplicationServices` 新增 `bankStatement` 与 `cashForecast`；`JournalService` 现在注入 `BankStatementService`（凡自行构造 `JournalService` 的调用方须更新）；过账适配器新增模块 `BANK`（不触及子账）。
- **包导出**：`@erp/core` 新增 15 个子路径：`./contracts/investment-property`、`-claims`、`-schema`，`./contracts/bank-statement`，`./contracts/cash-forecast`、`-calc`、`-claims`，`./contracts/bank-matching`，`./contracts/asset-group-impairment`、`-claims`、`-schema`，`./contracts/bank-closing`，`./contracts/cost-of-capital`、`-claims`、`-schema`。
- **路由**：页面路由新增 `/investment-property`、`/asset-group-impairment`、`/management/cost-of-capital`、`/cash-forecast`、`/bank-statements`（含 `/import` 与 `/:id`）。

### 候选记录

- 首屏体积来自各 PR 正文，**未为候选重新测量**，绝对上限 154,700 B（gzip）：FA-27 +70（152,402 → 152,472），新路由 17,773（#952，Linux Bundle measure run 49053351593）；FG26-A +80（→ 152,552），`BankStatements` 路由 +20,446（≤ 20,480）（#955，run 49058365493，D1184 允许 1 B 偏移）；FG27-A +94（Windows 测量），路由与样式 6,770（D1189 预算 16,384）（#959）；FG26-B +4（152,646 → 152,650，D1193），路由 24,758（#964，run 49073401744）；FA-28 +84，路由 19,378（#968，run 49076825467）；FG26-C +3（152,734 → 152,737，D1196），路由 30,299（#973，run 49087654079）；MA-23 +100，路由 18,143（#974，run 49202038948）。
- 日期 2026-12-14；Demo 窗口 SHA 与 tag 目标均为 `f05d42f10326157c5af8e3e7d6a024ad2a78a284`（情形乙，见上方状态）。
- 文档与代码的差异（以代码为准）：FAMA-55、FAMA-56 属 S65（任务书与用户文档的 S66 标签已更正为 S65，仅文字标签）；#959 正文的 AI 解读范围计数 72 在后续合并后为 75；PR 正文把匹配对话框的确认按钮写作“[匹配]”，界面文字是“确认匹配”。

## [0.42.0] - 2026-12-13

> **状态：待发布（未打 tag、未发 Release）。** Demo 窗口已于 2026-12-12 完成（第二次尝试 `failed=none`，170 张截图；第一次尝试因外来 Node 进程中止，已披露），QA 抽查 10 个文件 PASS，非全部 170 张的视觉验收，见 [实跑记录](docs/demo/v0.42.0/run-through.md)。**tag 目标（D1022 ③ 情形乙）：窗口应用树 `365fa19035daae7f0424c12995aa5be2468e7d00`**，不是日期 PR 的 squash 提交：窗口之后 main 已有产品代码提交，比较输出非空。v0.40.0、v0.41.0 与 v0.42.0 尚未发布，三个版本的 tag 与 Release 各自须用户授权。
>
> **版本号**：minor（0.41.0 → 0.42.0）：Sprint S64 的三个产品项：多产品本量利（MA-22，FAMA-53）、与资产相关的政府补助（FA-26，FAMA-52）、FA-11 ✦ 回答与外发说明改说每边合计的方向（FA11-SIGN）。
>
> **范围**：自 v0.41.0 的窗口应用树 `2c00d53d2d3d528a68aac2d7ed21fa996d796c4f` 起（D1022 ③：S64 产品提交在窗口之后，预期 v0.41.0 的 tag 取窗口 SHA，情形乙；以 v0.41.0 日期 PR 的实际选择为准），到候选产品基线 `f54b4b2c38309df36003a7e5c607b293210ee56b`（FAMA-52 #940，main 的 first-parent 祖先）。`git log --first-parent --oneline 2c00d53d2d3d528a68aac2d7ed21fa996d796c4f..f54b4b2c38309df36003a7e5c607b293210ee56b` 为 10 个提交：产品 3 个（#937、#938、#940），设计、任务书、v0.41.0 候选与 Demo 脚本文档 7 个（#935、#936、#939、#941–#944）。产品基线之后、候选 PR 的基点 main `f5a4931e8fd6bcc01ab30953b7b9d10201dbdc78` 之前，另有两个只改文档的提交（S63 评审 #945、v0.41.0 证据 #946），不在上述范围内，也无产品代码。
>
> **应用树（D1187）**：v0.42.0 的 app 树是 `365fa19035daae7f0424c12995aa5be2468e7d00`（S64 三个产品项加 AI-32 [#950](https://github.com/lingshf/ai-native-erp/pull/950)），工具树是含最终 Demo 脚本的 main。FAMA-54（#952）在其后合并，不进入本版；候选产品基线 `f54b4b2…` 是 S64 三个产品项的终点，其后到 app 树之间的产品改动只有 #950。
>
> **迁移与依赖**：**没有数据库迁移**（`git diff --name-only 2c00d53d2d3d528a68aac2d7ed21fa996d796c4f f5a4931e8fd6bcc01ab30953b7b9d10201dbdc78 -- packages/infra/migrations` 输出为空）。依赖声明与锁文件不变；`packages/core/package.json` 只新增 6 个 `exports` 子路径（见下）。
>
> **版本差异（D483）**：`git diff --shortstat 2c00d53d2d3d528a68aac2d7ed21fa996d796c4f 365fa19035daae7f0424c12995aa5be2468e7d00 -- . ":(exclude)docs" ":(exclude)CHANGELOG.md" ":(exclude,glob)design/**/*.md"`：121 files changed, 8278 insertions(+), 64 deletions(-)。

### Added（用户可见）

- **多产品本量利（MA-22，FAMA-53，D1174，[#938](https://github.com/lingshf/ai-native-erp/pull/938)）**：新页面 `#/management/sales-mix`（“管理会计”组，在高低点法之后，侧栏名“多产品本量利”）。输入 2–6 个产品的单价、单位变动成本、销售组合数，固定成本与可选目标利润，结果随输入更新（没有“计算”按钮）：各产品单位边际贡献、加权边际贡献 W、组合单价 S、加权边际贡献率；W > 0 时给出组合保本点（组合单位、各产品数量、销售额）与目标利润点。W ≤ 0 时不出保本数量与销售额；四行说明按情形写明：F > 0 且 W ≤ 0 时保本不可达（W < 0 越卖越亏，W = 0 卖多少都亏 F）；F = 0 时 W = 0 任何销量都保本，W < 0 只在销量为 0 时保本；仅在 F = 0 的这一分支里，目标利润为 0 才等于保本，目标大于 0 不可达；F > 0 时即使目标为 0 也不可达。只在浏览器里计算，不读账，不生成凭证。结果区标题旁有 ✦ “解读多产品本量利”（范围 `salesMix`，只读，服务端重算）。教学样例 MA-22：W 245.00，保本 600.00 个组合单位、销售额 414,000.00，目标 800.00 个组合单位、552,000.00。
- **与资产相关的政府补助（FA-26，FAMA-52，D1173，[#940](https://github.com/lingshf/ai-native-erp/pull/940)）**：新页面 `#/government-grants`（“总账与结账”组，在借款费用之后，侧栏名“政府补助”）。输入原价 C、预计净残值 R、使用年限 n（1–50）、补助 G，结果随输入更新：总额法与净额法的逐年对照表（折旧、递延收益摊销、净影响、差额，累计舍入，合计相等）和三行说明（两法每年是否相同、补助是否覆盖全部应折旧金额、总额法是否出现舍入造成的 −0.01 净影响）。只在浏览器里计算，不读账，不生成凭证。结果区标题旁有 ✦ “解读政府补助”（范围 `governmentGrant`，只读，只发四个输入，不发逐年表）。教学样例 FA-26：C 1,200,000.00、无残值、10 年、G 600,000.00，总额法每年折旧 120,000.00、摊销 60,000.00、净影响 60,000.00，净额法折旧每年 60,000.00。
- **教学样例目录 46 → 48 行**（MA-22、FA-26）；**AI 解读范围 68 → 70**（新增 `salesMix`、`governmentGrant`；`grep -c 'kind: z.literal(' packages/core/src/contracts/ai-interpret.ts` 在 `f5a4931e8fd6bcc01ab30953b7b9d10201dbdc78` 上为 70）。

### Changed（✦ 回答与页面措辞）

- **FA-11 方向措辞（FA11-SIGN，D1172，[#937](https://github.com/lingshf/ai-native-erp/pull/937)）**：FA-11 所得税费用与递延所得税页的 ✦ 演示回答（中英、教学开关）与发给 Copilot 的说明，不再比较带符号的“本期变动”，改说递延所得税资产合计、负债合计各自增加、减少或合计不变，并带不含符号的金额；费用大于或小于应交时都说两边各自的方向，递延所得税为零时说“都增加 / 都减少 X 元，相互抵消”或“期初、期末合计分别相等”。页面、计算与体积不变；中文与英文回答的长度仍在 D990 上限内。

- **AI-32 `investmentCenter` 英文回答缩短（D1182，[#950](https://github.com/lingshf/ai-native-erp/pull/950)）**：投资中心业绩评价的 ✦ 演示回答，英文“保本”一句由 325 缩到 270 字符，论断不变，中文与外发指令不改；给 D990 上限留出余量。

### 流程（无用户可见变化）

- S64 的其余提交为设计、任务书、Demo 脚本与证据文档：FG-26 银行对账单导入与对账任务书（D1177、D1178，S65 起开发，**本版不含任何实现**）、用例 10 第 26 年的论断（#941）、v0.41.0 候选、Demo 脚本与证据（#936、#939、#942–#944、#945、#946）。

### 已知限制

- 多产品本量利假定销售组合不变、各产品共用一组固定成本；不读账簿，不生成凭证。组合保本销售额只舍入一次，由显示的各产品数量乘单价再相加，可能与组合单位乘 S 差几分到几角。
- 政府补助页只处理一项固定资产、取得时一次收到的补助，按年直线法、资产取得当年年初开始折旧；不读账簿，不生成凭证。按分舍入时个别年度两法相差一两分，总额法某年净影响可为 −0.01，合计永远相等。
- 演示 AI 的回答是脚本输出，不是模型。
- Demo 已跑（窗口 `failed=none`，app 树 `365fa19035daae7f0424c12995aa5be2468e7d00`，工具树 `c3c3a0b61eac079ffad996ed7bb17be0ca4061d2`，端口 6870，170 张 PNG），见 [实跑记录](docs/demo/v0.42.0/run-through.md)。已知缺口包括：窗口前三个只在真 Chrome 下暴露的脚本问题（#957、#960、#965 前向修复）、window-commands 自测在负载下不稳，以及演示 AI 为脚本输出。

### 破坏性变化 / 升级影响

0.x 阶段 minor 版本可含不兼容变更。**无迁移、无依赖变化。**

- **`demo-textbook`**：路由枚举新增 `/management/sales-mix`、`/government-grants`，目录由 46 行增至 48 行；假定固定 46 项的调用方须更新。
- **`ai-interpret`**：请求联合类型再新增 2 个成员（`salesMix`、`governmentGrant`）；对联合做穷尽匹配的调用方须补上。
- **包导出**：`@erp/core` 新增 `./contracts/sales-mix`、`./contracts/sales-mix-claims`、`./contracts/sales-mix-schema`、`./contracts/government-grant`、`./contracts/government-grant-claims`、`./contracts/government-grant-schema`。
- **应用导出**：`@erp/core/application` 新增 `deferredTaxMovements`（FA11-SIGN）。

### 候选记录

- 首屏体积来自各 PR 正文，未为候选重新测量：MA-22 首屏 gzip +66，新路由 19,419（预算 ≤ 20,480）（#938 正文，Linux Bundle measure run 48951565834）；FA-26 见 #940 正文。FA11-SIGN 不改 `packages/web`。
- 日期 2026-12-13、Demo 窗口 SHA、最终 tag 目标已写明；D1022 ③ 比较见 [发布说明](docs/release/v0.42.0-release-notes.md)。

## [0.41.0] - 2026-12-13

> **状态：待发布（未打 tag、未发 Release）。** Demo 窗口已于 2026-12-12 完成，QA 视觉 PASS，协调者裁定通过（见 [实跑记录](docs/demo/v0.41.0/run-through.md)，含已知缺口）。**tag 目标（D1022 ③ 情形乙）：窗口应用树 `2c00d53d2d3d528a68aac2d7ed21fa996d796c4f`**，不是日期 PR 的 squash 提交：窗口之后 main 已有产品代码提交（S64 的 #937、#938、#940、#950 等），比较输出非空。v0.40.0 与 v0.41.0 尚未发布，两个版本的 tag 与 Release 各自须用户授权。
>
> **版本号**：minor（0.40.0 → 0.41.0）：Sprint S63 的三个产品项：高低点法计算器（MA-21，FAMA-51）、`/trade` 贸易主数据逐行 ✦ 解读（AI-31）、D990 保留论断搜索与四处英文 ✦ 回答缩短（AUDIT-13），另含一处盘点草稿竞态修复（#924）。
>
> **范围**：自 v0.40.0 的 tag 目标 `7864d8f63b4bf285b52b743ac077bc2a048eb29f`（D1022 ③ 情形甲，尚未打 tag）起，到候选基线 `2c00d53d2d3d528a68aac2d7ed21fa996d796c4f`（AUDIT-13 #929，main 的 first-parent 祖先）。`git log --first-parent --oneline 7864d8f63b4bf285b52b743ac077bc2a048eb29f..2c00d53d2d3d528a68aac2d7ed21fa996d796c4f` 共 8 个提交：产品 4 个（#924、#929、#930、#931），设计与文档 4 个（#928、#932、#933、#934）。S64 的开发不在候选内。
>
> **迁移与依赖**：**没有数据库迁移**（`git diff --name-only 7864d8f63b4bf285b52b743ac077bc2a048eb29f 2c00d53d2d3d528a68aac2d7ed21fa996d796c4f -- packages/infra/migrations` 输出为空）。依赖声明与锁文件不变；`packages/core/package.json` 只新增 3 个 `exports` 子路径（见“破坏性变化”）。
>
> **版本差异（D483）**：`git diff --shortstat 7864d8f63b4bf285b52b743ac077bc2a048eb29f 2c00d53d2d3d528a68aac2d7ed21fa996d796c4f -- . ":(exclude)docs" ":(exclude)CHANGELOG.md" ":(exclude,glob)design/**/*.md"`：109 files changed, +7840/−221（含测试与脚本）；含文档与设计的总差异为 125 files changed, +9317/−226。

### Added（用户可见）

- **高低点法（MA-21，FAMA-51，D1166，[#930](https://github.com/lingshf/ai-native-erp/pull/930)）**：新页面 `#/management/high-low`（“管理会计”组，在经济订货量之后，侧栏名“高低点法”），输入 2–12 期业务量与成本、可选预测业务量，结果随输入更新（没有“计算”按钮）：高点与低点期次、单位变动成本 b（四位小数）、固定成本 a（到分），填了预测时有预测成本 y0（只舍入一次）；四行论断说明 b、a 的符号、高低点是否也是成本最高最低的两期、预测是否在观测范围内；最高或最低业务量并列或字段有错时不出结果。样例 MA-21：高点第 4 期（7,000，21,000.00），低点第 3 期（3,000，12,600.00），b 2.1000，a 6,300.00，预测 6,500 的 y0 19,950.00；✦ 范围 `highLow`。只计算，不读账簿，不生成凭证。
- **`/trade` 贸易主数据逐行 ✦ 解读（AI-31，D1163–D1169，[#931](https://github.com/lingshf/ai-native-erp/pull/931)）**：交易伙伴、产品、过账配置、付款条件、税码五类列表每行“编辑”旁有“✦ 解读”，打开右侧面板，按该行数据说明它在开票与核销时的作用；只读，打开面板不发送，点发送才发给 AI。付款条件说明现金折扣只适用于发票，不允许部分折扣时先部分付款、之后再结清余额的发票不享折扣。同一时间只开一个面板，长列表滚动时已打开的行不卸载；✦ 范围 `tradeConfig`。
- **教学样例目录 45 → 46 行**（新增 MA-21，排在 FA-25 之后）；**AI 解读范围 66 → 68**（新增 `highLow`、`tradeConfig`；`grep -c 'kind: z.literal(' packages/core/src/contracts/ai-interpret.ts` 在 `2c00d53d2d3d528a68aac2d7ed21fa996d796c4f` 上为 68）。

### Changed（✦ 演示回答）

- **AUDIT-13（D1170、D1176，[#929](https://github.com/lingshf/ai-native-erp/pull/929)）**：只有 ✦ 演示回答的**英文**措辞变短，中文逐字不变、论断一个不少。FA-8 存货计价、FA-11 递延所得税两条原超限输入的英文教学回答实测：1217 → 1183 字、1211 → 1139 字（仅这两条输入的实测，不是全部合法输入的最长值；逐句结构上界另为 1194/1196）；FA-19 应付可转换债券与 MA-9 特殊订单的英文固定文字缩写（搜索新发现）。页面、契约与 Copilot 外发不变。

### Fixed

- **盘点草稿竞态（[#924](https://github.com/lingshf/ai-native-erp/pull/924)，Fixes #911）**：盘点录入的草稿改在提交时保存，AI 填充之后马上再次 hand-off 时一定先询问，不会不问就替换 AI 草稿。

### 流程（无用户可见变化）

- **D990 保留论断搜索（AUDIT-13，#929）**：演示回答长度上限测试增加种子随机爬山搜索，候选必须保持计算状态、论断取值与句型骨架；搜索拆成三个测试文件并登记分片权重。只改测试与测试支持文件。
- 其余提交为设计、任务书与 S64 计划（#928、#932、#933、#934）。

### 已知限制

- 高低点法只用业务量最高、最低的两期，假定各期在同一相关范围内、成本结构不变；不读账簿，不生成凭证。演示 AI 的回答是脚本输出，不是模型。
- `/trade` 主数据 ✦ 只读该行（先读公司、再读该行，共 2 次读取），不读被引用的过账配置、付款条件或税码，也不评价它们的状态；不说“目前生效”。
- Demo 已跑（窗口 `failed=none`，app 树 `2c00d53d2d3d528a68aac2d7ed21fa996d796c4f`，端口 5347，152 张截图），见 [实跑记录](docs/demo/v0.41.0/run-through.md)。已知缺口：场景 66b 的模板 27(c) 断言缺失，实际帧经目检合格。

### 破坏性变化 / 升级影响

0.x 阶段 minor 版本可含不兼容变更。**无迁移、无依赖变化。**

- **`demo-textbook`**：路由枚举新增 `high-low`，目录由 45 行增至 46 行；假定固定 45 项的调用方须更新。
- **`ai-interpret`**：请求联合类型新增 2 个成员（`highLow`、`tradeConfig`）；对联合做穷尽匹配的调用方须补上。
- **包导出**：`@erp/core` 新增 `./contracts/high-low`、`./contracts/high-low-claims`、`./contracts/high-low-schema`。

### 候选记录

- 首屏体积来自各 PR 正文，未重新测量（见各 PR）。
- 日期 2026-12-13、Demo 窗口 SHA、最终 tag 目标已写明；D1022 ③ 比较见 [发布说明](docs/release/v0.41.0-release-notes.md)。

## [0.40.0] - 2026-12-11

> **状态：待发布（未打 tag、未发 Release）。** Demo 窗口已于 2026-12-11 完成并通过 QA（见 [实跑记录](docs/demo/v0.40.0/run-through.md)）。送审候选 tag 目标是本日期 PR 的 squash 提交；最终目标须在合并后对实际 squash 提交重跑 D1022 ③，输出仍为空才确定，详见 [发布说明](docs/release/v0.40.0-release-notes.md)。
>
> **版本号**：minor（0.39.0 → 0.40.0，D1146）：Sprint S60–S62 的产品项：每股收益（FA-23）、季度现金预算（MA-19）、预计负债与或有负债（FA-24）、经济订货量与再订货点（MA-20）、借款费用资本化（FA-25）五个计算器，教学样例上限与目录扩充，以及 AUDIT 系列对 ✦ 论断与页面措辞的统一。
>
> **范围**：自 v0.39.0 的 tag 目标 `107c7b8a5a03363c26ebc8a2fa8159974a7a1f9e` 起，到候选基线 `f1b1593067b923442311cfaca4779d751fe15928`（AI-LEN-02 #921，均为 main 的 first-parent 祖先）。`git log --first-parent --oneline 107c7b8a5a03363c26ebc8a2fa8159974a7a1f9e..f1b1593067b923442311cfaca4779d751fe15928` 共 44 个提交。含 D1146 ⑤ 要求的 AUDIT-03（`c9970e3fac3fa95f2b710cc1b7c3157636fb8a4a`）与 FA-19-FIX（#899）；S62 的 FAMA-50（FA-25）、AUDIT-04～12、AI-LEN-02 在冻结前合并，也全部在范围内（见发布说明逐项表）。
>
> **迁移与依赖**：**没有数据库迁移**（`git diff --name-only 107c7b8a5a03363c26ebc8a2fa8159974a7a1f9e f1b1593067b923442311cfaca4779d751fe15928 -- packages/infra/migrations` 输出为空）。依赖声明和锁文件不变；`packages/core/package.json` 只新增 12 个 `exports` 子路径（见“破坏性变化”）。
>
> **版本差异（D483）**：`git diff --shortstat 107c7b8a5a03363c26ebc8a2fa8159974a7a1f9e f1b1593067b923442311cfaca4779d751fe15928 -- . ":(exclude)docs" ":(exclude)CHANGELOG.md" ":(exclude,glob)design/**/*.md"`：414 files changed, +28273/−788（含测试与脚本）；含文档与设计的总差异为 611 files changed, +38839/−805。

### Added（用户可见）

- **每股收益（FA-23，FAMA-46，D1135，[#883](https://github.com/lingshf/ai-native-erp/pull/883)）**：新页面 `#/earnings-per-share`（“总账与结账”组，在无形资产与研发支出之后），基本每股收益与稀释每股收益（期权、可转换债券按增量每股收益从小到大试加，严格下降才纳入）；样例 FA-23：加权平均股数 11,500,000，基本 1.00，稀释 0.88；✦ 范围 `earningsPerShare`。只计算，不读账簿，不生成凭证。
- **季度现金预算（MA-19，FAMA-47，D1136，[#885](https://github.com/lingshf/ai-native-erp/pull/885)）**：新页面 `#/management/cash-budget`（“管理会计”组，在联产品成本分配之后），四季收现、付现、借款、还本、付息与年末余额；样例 MA-19：第 2 季借入 150,000.00，全年付息 3,400.00，年末现金 111,600.00；✦ 范围 `cashBudget`。
- **预计负债与或有负债（FA-24，FAMA-48，D1141，[#890](https://github.com/lingshf/ai-native-erp/pull/890)）**：新页面 `#/provisions`（“总账与结账”组，在每股收益之后），确认／披露／不披露三档、最佳估计数、折现与补偿资产；样例 FA-24：期望值 105,000.00，账面金额 100,000.00，首年利息 5,000.00，补偿资产 30,000.00；✦ 范围 `provisions`。
- **经济订货量与再订货点（MA-20，FAMA-49，D1142，[#892](https://github.com/lingshf/ai-native-erp/pull/892)）**：新页面 `#/management/economic-order-quantity`（“管理会计”组，在现金预算之后），订货量、订货与储存成本、安全库存与再订货点，可对比自定批量；样例 MA-20：Q 600，订货与储存成本各 1,200.00，合计 2,520.00，再订货点 80，自定批量 400 合计 2,720.00（多 200.00）；✦ 范围 `economicOrderQuantity`。
- **借款费用资本化（FA-25，FAMA-50，D1149／D1153，[#903](https://github.com/lingshf/ai-native-erp/pull/903)）**：新页面 `#/borrowing-costs`（“总账与结账”组，在预计负债之后），专门借款与一般借款资本化、闲置资金收益、非正常中断暂停；样例 FA-25：资本化 8 个月，专门借款资本化 76,250.00，一般借款 48,166.67，合计资本化 124,416.67；✦ 范围 `borrowingCosts`。
- **教学样例目录 40 → 45 行**（新增 FA-23、MA-19、FA-24、MA-20、FA-25）；**教材契约上限 40 → 60**（FAMA-45，[#879](https://github.com/lingshf/ai-native-erp/pull/879)，无用户可见变化）；**AI 解读范围 61 → 66**（`grep -c 'kind: z.literal(' packages/core/src/contracts/ai-interpret.ts`，在 `f1b1593067b923442311cfaca4779d751fe15928` 上为 66）。

### Changed（✦ 论断与页面措辞；页面表格与数字不变，除非另注）

AUDIT 系列让 ✦ 的论断只在其条件成立时才出现，并把论断统一放进契约；对用户的效果是：条件不成立时页面与 ✦ 回答不再带那句话。

- **AUDIT-02（[#891](https://github.com/lingshf/ai-native-erp/pull/891)）**：论断移入契约，页面文案不变；MA-9 的 Copilot 外发说明只在 `negativeOpportunity` 成立时附加那句话。
- **AUDIT-03（[#897](https://github.com/lingshf/ai-native-erp/pull/897)）**：七个 FA 页统一。FA-9 在 `netOffset` 情形的 ✦ 不再说“不调整任何东西”；FA-10 回收额为 0 时不再写“复原 0.00”；FA-8、10、12、19、21、22 增加外发论断。
- **FA-19-FIX（[#899](https://github.com/lingshf/ai-native-erp/pull/899)）**：可转换债券转股时无剩余利息调整，措辞为“转股时无剩余利息调整”（英文 *no interest adjustment remains at conversion*）。
- **AUDIT-05～12（[#905](https://github.com/lingshf/ai-native-erp/pull/905)、[#906](https://github.com/lingshf/ai-native-erp/pull/906)、[#907](https://github.com/lingshf/ai-native-erp/pull/907)、[#913](https://github.com/lingshf/ai-native-erp/pull/913)、[#914](https://github.com/lingshf/ai-native-erp/pull/914)、[#915](https://github.com/lingshf/ai-native-erp/pull/915)、[#916](https://github.com/lingshf/ai-native-erp/pull/916)、[#917](https://github.com/lingshf/ai-native-erp/pull/917)、[#920](https://github.com/lingshf/ai-native-erp/pull/920)）**：逐页清点“前提不存在”论断。覆盖 FA-6～FA-20、FA-23、FA-24 与 MA-1、2、5～16、18、19；其中 MA-13 剩余收益恰为 0 时页面标题随之改变，FA-23 增加“每股收益不变，不纳入”结论，FA-24 与 MA-5 增加页面说明。
- **AI-LEN-02（[#921](https://github.com/lingshf/ai-native-erp/pull/921)）**：MA-5 英文 ✦ 回答缩短到 1200 字符以内。

### 流程（无用户可见变化）

- **CI 稳定性（FLAKY-01，[#880](https://github.com/lingshf/ai-native-erp/pull/880)）**：只改 `.github/workflows`。
- **AUDIT-01（[#887](https://github.com/lingshf/ai-native-erp/pull/887)）、AUDIT-04（[#901](https://github.com/lingshf/ai-native-erp/pull/901)）**：论断清点文档，无产品代码。
- 其余提交为设计、任务书、Demo 脚本与 v0.39.0 发布文档。

### 已知限制

- 五个新页面都是单页计算器，不读账簿、不生成凭证；演示 AI 的回答是脚本输出，不是模型。
- FA-23 假定期权与可转换债券全年在外流通，不含送股与拆股的追溯调整、持续经营净利润的控制数、或有可发行股份。
- FA-24 把现时义务与可靠计量当作已知条件，不含亏损合同、重组、或有资产与税务影响。
- FA-25 只算一个会计年度、按月计，资本化开始的三个条件由使用者判断，页面不判断。
- Demo 已跑（窗口 failed=none，app 树 `f1b1593067b923442311cfaca4779d751fe15928`，端口 5731，QA PASS），见 [实跑记录](docs/demo/v0.40.0/run-through.md)。

### 破坏性变化 / 升级影响

0.x 阶段 minor 版本可含不兼容变更。**无迁移、无依赖变化。**

- **`demo-textbook`**：路由枚举新增五条路由，目录由 40 行增至 45 行，契约上限由 40 提到 60；假定固定 40 项的调用方须更新。
- **`ai-interpret`**：请求联合类型新增 5 个成员（`earningsPerShare`、`cashBudget`、`provisions`、`economicOrderQuantity`、`borrowingCosts`）；对联合做穷尽匹配的调用方须补上。
- **包导出**：`@erp/core` 新增 `./contracts/earnings-per-share`、`./contracts/earnings-per-share-schema`、`./contracts/cash-budget`、`./contracts/cash-budget-schema`、`./contracts/provisions`、`./contracts/provisions-schema`、`./contracts/economic-order-quantity`、`./contracts/economic-order-quantity-claims`、`./contracts/economic-order-quantity-schema`、`./contracts/borrowing-costs`、`./contracts/borrowing-costs-claims`、`./contracts/borrowing-costs-schema`。

### 候选记录

- 首屏体积（来自各 PR 正文）：绝对上限 154,700 B 不变；FA-23 +88 B、MA-19 +58 B、FA-24 +63 B。没有为候选重新测量。
- 日期 2026-12-11、Demo 窗口 SHA 已写明；最终 tag 目标在日期 PR 合并后按 D1022 ③ 对实际 squash 提交确认。

## [0.39.0] - 2026-12-11

> **状态：已发布（2026-12-11）。** annotated tag `v0.39.0`（tag 对象 `b9eeb3a905a7b05bd3681b0228dd053130bce445`）→ `107c7b8a5a03363c26ebc8a2fa8159974a7a1f9e`（D1022 ③ 情形乙），[GitHub Release](https://github.com/lingshf/ai-native-erp/releases/tag/v0.39.0)。校验（D1036 ③）：`gh api repos/lingshf/ai-native-erp/git/refs/tags/v0.39.0 --jq .object` 输出 `{"sha":"b9eeb3a905a7b05bd3681b0228dd053130bce445","type":"tag"}`，`git/tags/b9eeb3a905a7b05bd3681b0228dd053130bce445 --jq .object.sha` 输出 `107c7b8a5a03363c26ebc8a2fa8159974a7a1f9e`。日期 PR #895 的 squash 提交 `b4f51f99ff0e724ef1bad4afea9b0b91285555dc` 重做 D1022 ③：`git diff --name-only 107c7b8a5a03363c26ebc8a2fa8159974a7a1f9e b4f51f99ff0e724ef1bad4afea9b0b91285555dc -- . ":(exclude)docs" ":(exclude)CHANGELOG.md" ":(exclude,glob)design/**/*.md"` 仍输出 160 个产品文件，不为空，因此 tag 不打在 squash 上。这些差异是窗口 app SHA `107c7b8a` 之后进入 main 的产品提交：FAMA-45/46/47/48、FLAKY-01（#879、#880、#883、#885、#890）在开窗前已合并，只有 AUDIT-02（#891）合并于正式窗口关闭之后，**均不属于 v0.39.0**。Demo：窗口 SHA `107c7b8a`，`failed=none`、124 张，见 [实跑记录](docs/demo/v0.39.0/run-through.md)（证据 PR #894，合并提交 `8af2dc9985cb58acda38c74f53f86671c7ac1196`，不在 tag 树内）。已合并的证据使用 #894 合并提交的固定链接；tag 树外的最终日期文档（CHANGELOG、发布说明）使用日期 PR #895 实际 squash SHA `b4f51f99ff0e724ef1bad4afea9b0b91285555dc` 的固定链接；用户指南与流程图在 tag 树内，Release 正文链接 tag `v0.39.0`。对比：[v0.38.0..v0.39.0](https://github.com/lingshf/ai-native-erp/compare/v0.38.0..v0.39.0)、[v0.38.0...v0.39.0](https://github.com/lingshf/ai-native-erp/compare/v0.38.0...v0.39.0)（各 338 个文件）。
>
> **版本号**：minor（0.38.0 → 0.39.0）：Sprint S58–S59 的产品项：辅助生产费用分配（MA-17）、无形资产与研发支出（FA-22）、联产品成本分配（MA-18）三个计算器，维度配置每行 ✦ 解读（AI-29），以及 Demo 清场 fail-closed 脚本（PROC-12，仅流程）。
>
> **范围**：自 v0.38.0 的 tag 目标 `85f65251fadde880b97b8ef900d86a44da908bb9` 起，到候选基线 `181f40cecb75a2d255e46f0a0e0a2fef66853a15`（均为 main 的 first-parent 祖先）。`git log --first-parent --oneline 85f65251fadde880b97b8ef900d86a44da908bb9..181f40cecb75a2d255e46f0a0e0a2fef66853a15` 共 11 个提交：产品 6 个——#865（AI-29）、#862（AI-30）、#864（MA-17）、#874（FA-22）、#873（MA-18），以及 #872（PROC-12，只改 Demo 脚本与文档，无用户可见变化）；文档与发布 5 个——#867、#868、#869、#870、#871。
>
> **迁移与依赖**：**没有数据库迁移**（`git diff --name-only 85f65251fadde880b97b8ef900d86a44da908bb9 181f40cecb75a2d255e46f0a0e0a2fef66853a15 -- packages/infra/migrations` 输出为空）。依赖声明和锁文件不变；`packages/core/package.json` 只新增 6 个 `exports` 子路径（见“破坏性变化”）。
>
> **版本差异（D483）**：`git diff --shortstat 85f65251fadde880b97b8ef900d86a44da908bb9 181f40cecb75a2d255e46f0a0e0a2fef66853a15 -- . ":(exclude)docs" ":(exclude)CHANGELOG.md" ":(exclude,glob)design/**/*.md"`：175 files changed, +13904/−369（含测试与脚本）；其中不在 `packages/` 下的只有 `scripts/check-boundaries-data.mjs`、`scripts/demo/assert-cleanup.ps1`、`scripts/demo/selftest-cleanup.ps1`、`scripts/test-shard-weights.json`。含文档与设计的总差异为 331 files changed, +17206/−390。

### Added（用户可见）

- **辅助生产费用分配（MA-17，FAMA-42，D1120，[#864](https://github.com/lingshf/ai-native-erp/pull/864)）**：新页面 `#/management/support-allocation`（“管理会计”组，在变动成本法与完全成本法之后），直接分配法、顺序分配法、交互分配法三种结果并排；样例 MA-17 的一车间分别为 55,277.78 / 53,111.11 / 53,877.55，合计都是 100,000.00；✦ 范围 `supportAllocation`。
- **无形资产与研发支出（FA-22，FAMA-43，D1129，[#874](https://github.com/lingshf/ai-native-erp/pull/874)）**：新页面 `#/intangible-assets`（“总账与结账”组，在收入确认五步法之后），研究支出费用化、开发支出按条件资本化、当月起直线摊销、可选年末减值（不转回）；样例第 1 年计入损益 590,000.00、减值 70,000.00、第 4 年摊销 110,344.83；✦ 范围 `intangibleAsset`。只计算，不读账簿，不生成凭证。
- **联产品成本分配（MA-18，FAMA-44，D1130，[#873](https://github.com/lingshf/ai-native-erp/pull/873)）**：新页面 `#/management/joint-products`（“管理会计”组，在辅助生产费用分配之后），实物数量法、分离点售价法、可变现净值法并排，另有“分离点出售还是进一步加工”的增量决策；样例甲产品 72,000.00 / 80,000.00 / 83,636.36，进一步加工增量 +18,000.00；✦ 范围 `jointProducts`。
- **维度页每行 ✦ 解读（AI-29，[#865](https://github.com/lingshf/ai-native-erp/pull/865)）**：`#/dimensions` 的维度、维度值、科目结构、默认值、派生规则、平衡规则六类配置，每行“编辑”旁多一个“✦ 解读”；只读，打开面板不发送，提交时才发送；✦ 范围 `dimensionConfig`。（Unreleased 旧稿写作四个页签，与代码 `configKind` 的六个取值不符，此处以代码为准。）
- **教学样例目录 37 → 40 行**（新增 MA-17、FA-22、MA-18，都是不占公司的计算器样例）；**AI 解读范围 57 → 61**（`grep -c 'kind: z.literal(' packages/core/src/contracts/ai-interpret.ts`，在 `181f40ce` 上为 61）。

### Changed

- **业务事件、变动成本、折旧三页 ✦ 改用 `onPanel` / `onToggle`（AI-30，[#862](https://github.com/lingshf/ai-native-erp/pull/862)）**：行为与文案不变；唯一可见差异是变动成本法（MA-16）页在请求进行中时，✦ 按钮的悬停提示（`title`）显示“解读两法利润差额”，按钮的可访问名称不变。

### 流程（无用户可见变化）

- **Demo 清场 fail-closed（PROC-12，D1131，[#872](https://github.com/lingshf/ai-native-erp/pull/872)）**：新增 `scripts/demo/assert-cleanup.ps1` 与 `selftest-cleanup.ps1`，同时改了 Demo 模板（`docs/demo/TEMPLATE.md` 第 29 条）与历史版本 `scripts/README.md` 的计数说明；只涉及 Demo 脚本与文档，无用户可见变化。清场失败（账套删不掉、端口仍在监听、回执无法确认）以非零退出码返回，不再让 runner 退出 0。堵住 v0.38.0 窗口前发现的清场取证缺口。`docs/demo/TEMPLATE.md` 新增第 29 条。

### 已知限制

- 三个新计算器都是单页计算器，不读账簿、不生成凭证；演示 AI 的回答是脚本输出，不是模型。
- FA-22 只处理使用寿命有限的无形资产（1–50 年），残值为零，只做一次年末减值测试，减值不转回。
- MA-17 只支持 2–3 个辅助生产部门与 2–3 个基本生产部门；MA-18 只支持 2–3 个联产品。
- Demo 已跑（窗口 3，failed=none，124 张），见 [实跑记录](docs/demo/v0.39.0/run-through.md)。

### 破坏性变化 / 升级影响

0.x 阶段 minor 版本可含不兼容变更。**无迁移、无依赖变化。**

- **`demo-textbook`**：路由枚举新增 `/management/support-allocation`、`/intangible-assets`、`/management/joint-products`，目录由 37 行增至 40 行（教材契约上限）；假定固定 37 项的调用方须更新。
- **`ai-interpret`**：请求联合类型新增 4 个成员（`supportAllocation`、`intangibleAsset`、`jointProducts`、`dimensionConfig`）；对联合做穷尽匹配的调用方须补上。
- **包导出**：`@erp/core` 新增 `./contracts/support-allocation`、`./contracts/support-allocation-schema`、`./contracts/intangible-asset`、`./contracts/intangible-asset-schema`、`./contracts/joint-products`、`./contracts/joint-products-schema`。

### 候选记录

- first-parent 11 个提交与 PR 的对应：`181f40ce` #873、`30e5eb7` #874、`0d6e505` #872、`8f51cb3` #871、`68dd4c3` #870、`be45012` #869、`64f68ad` #864、`82cdf43` #868、`ddff1e6` #867、`ade9abf` #862、`25c95a5` #865（SHA 为缩写，完整值见 `git log --first-parent`）。
- 没有重新测量首屏体积；数值见各 PR 正文，版本差异测量如需则在日期 PR 前补一次。

## [0.38.0] - 2026-12-10

> **状态：已发布（2026-12-10）。** annotated tag `v0.38.0`（tag 对象 `505e4237639044feae9b49a0b4fd148d60baea14`）→ `85f65251fadde880b97b8ef900d86a44da908bb9`（D1022 ③ 情形乙），[GitHub Release](https://github.com/lingshf/ai-native-erp/releases/tag/v0.38.0)。校验（D1036 ③）：`gh api repos/lingshf/ai-native-erp/git/refs/tags/v0.38.0 --jq .object` 输出 `{"sha":"505e4237639044feae9b49a0b4fd148d60baea14","type":"tag"}`，`git/tags/505e4237639044feae9b49a0b4fd148d60baea14 --jq .object.sha` 输出 `85f65251fadde880b97b8ef900d86a44da908bb9`。tag 目标按 D1022 ③ 情形乙定为窗口 SHA `85f65251fadde880b97b8ef900d86a44da908bb9`（#866 的 squash 提交，正式 Demo 窗口的 app 树）。依据：`git diff --name-only 85f65251fadde880b97b8ef900d86a44da908bb9 be450120529b278d320b87862bf87fdd753dada5 -- . ":(exclude)docs" ":(exclude)CHANGELOG.md" ":(exclude,glob)design/**/*.md"` 输出 111 个产品文件（`--shortstat`：111 files changed, +6965/−368），不为空，因此不能打在日期 PR 的 squash `be450120` 上。这些差异来自窗口之后合并的 AI-29（[#865](https://github.com/lingshf/ai-native-erp/pull/865)）、AI-30（[#862](https://github.com/lingshf/ai-native-erp/pull/862)）与 FAMA-42 / MA-17（[#864](https://github.com/lingshf/ai-native-erp/pull/864)），**均不属于 v0.38.0**，见 Unreleased。`85f65251` 与 `21ea692d`（本版最后一个产品提交）之间的同一命令输出为空，相对 v0.37.0，`packages/infra/migrations`、根与各包的依赖声明和锁文件（`package-lock.json`）不变；`packages/core/package.json` 只新增 4 个 `exports` 子路径（见“破坏性变化”）。Demo 已跑：窗口 SHA `85f65251`，`failed=none`、112 张，见 [实跑记录](docs/demo/v0.38.0/run-through.md)（证据 PR [#867](https://github.com/lingshf/ai-native-erp/pull/867)，合并提交 `ddff1e6cfa7c87cdaaa465cc631ce442a7d308f7`，不在 tag 树内）。
>
> **版本号**：minor（0.37.0 → 0.38.0）：Sprint S56–S57 的产品项：两个新计算器（MA-16 变动成本法与完全成本法、FA-21 收入确认五步法）、FA-20 折旧页加入工作量法，以及会计事件、汇率、科目三处新的 ✦ AI 解读（AI-26、AI-28、AI-27）。
>
> **范围**：自 v0.37.0 的 tag 目标 `737306ed10d2db35c38a975eecec1a3a6300edac` 起，到 tag 目标 `85f65251fadde880b97b8ef900d86a44da908bb9`（均为 main 的 first-parent 祖先；产品终点是 AI-27 的 `21ea692d`）。`git log --first-parent --oneline 737306ed10d2db35c38a975eecec1a3a6300edac..85f65251fadde880b97b8ef900d86a44da908bb9` 共 23 个提交：产品 7 个（#842–#844、#850–#853；其中 #850 只加共用面板回调，没有用户可见变化），文档、Demo 脚本与流程 16 个（#840、#841、#845–#847、#849、#854–#861、#863、#866；#849 只改 Demo 窗口脚本的默认等待）。
>
> **迁移与依赖**：**没有数据库迁移**（`git diff --name-only 737306ed10d2db35c38a975eecec1a3a6300edac 85f65251fadde880b97b8ef900d86a44da908bb9 -- packages/infra/migrations` 输出为空）。**没有依赖变化**：`packages/core/package.json` 只增加 4 个 `exports` 子路径（见“破坏性变化”）。
>
> **版本差异（D483）**：`git diff --shortstat 737306ed10d2db35c38a975eecec1a3a6300edac 85f65251fadde880b97b8ef900d86a44da908bb9 -- . ":(exclude)docs" ":(exclude)CHANGELOG.md" ":(exclude,glob)design/**/*.md"`：产品与脚本文件 181 files changed, +12855/−395（含测试与 Demo 脚本）；`21ea692d` 之后到窗口 SHA `85f65251` 只有文档与 Demo 脚本提交，上述排除命令的输出为空（已核对）。

### Added（用户可见）

- **变动成本法与完全成本法（MA-16，FAMA-39，D1090，[#844](https://github.com/lingshf/ai-native-erp/pull/844)）**：`#/management/variable-costing`，“管理会计”组，在转移定价之后。九项输入，两张利润表并排与“差额从哪里来”（期末与期初存货中的固定制造费用）；只在浏览器计算，不读账、不生成凭证。样例 MA-16：变动成本法营业利润 56,000.00，完全成本法 80,000.00，差额 24,000.00。✦ 范围 `variableCosting`。
- **收入确认五步法（FA-21，FAMA-41，D1103，[#852](https://github.com/lingshf/ai-native-erp/pull/852)）**：`#/revenue-recognition`，“总账与结账”组，在固定资产折旧方法之后。1–5 项履约义务，交易价格按单独售价最大余额法分到分，累计确认收入与已收对价之差，在“没有已到期未收对价”的假设下，已收大于确认收入的差额称合同负债，收入大于已收的差额为合同资产或应收账款（取决于收款权是否只随时间流逝而成为无条件），差额为 0 时只说两者相等；已到期未收的对价不在本页范围。样例 FA-21：累计确认收入 77,083.34，差额 12,916.66。✦ 范围 `revenueRecognition`。
- **固定资产折旧页加入工作量法（FAMA-40，D1091，[#842](https://github.com/lingshf/ai-native-erp/pull/842)）**：`#/fixed-asset-depreciation` 的方法单选新增第四项“工作量法”；选中时多出预计总工作量、以前各期累计、本期工作量三个整数字段；本期折旧按累计取整（累计折旧之差），单位工作量折旧额只显示 4 位小数；首年分录改为本期分录；解读后只有从有效的工作量法切回按年方法，或再切回保留的那组工作量输入时，已有的解读才提示“结果已更新，请重新解读”；按年方法之间互切等其他编辑会重置解读，不出提示。不加样例、不加迁移。
- **会计事件的 ✦ 解读（AI-26，D1092，[#843](https://github.com/lingshf/ai-native-erp/pull/843)）**：`#/events` 事件详情标题旁“✦ 解读这笔事件”，范围 `businessEvent`，只读，读事件保存的规则匹配预览；打开面板不发送，提交时才发送；详情状态变了提示“结果已更新，请重新解读”。
- **汇率版本表的逐行 ✦ 解读（AI-28，D1105、D1115、D1116，[#853](https://github.com/lingshf/ai-native-erp/pull/853)）**：`#/fx-rates` 版本表新增末列“AI 解读”，每行“✦ 解读”，范围 `fxRate`；同一时刻只开一个面板；列表已过时（409）时提示“汇率列表已过时”与“刷新列表”。
- **科目表的逐行 ✦ 解读（AI-27，D1104，[#851](https://github.com/lingshf/ai-native-erp/pull/851)）**：`#/accounts` 每行“编辑”旁“✦ 解读”，范围 `chartAccount`；教学公司的内置科目“编辑”禁用但 ✦ 仍可用；解读后科目被保存则提示“科目已更新，请重新解读”。
- **教学样例目录 35 → 37 行**：新增 MA-16、FA-21，都是计算器样例，不占公司，一键生成仍是 3 家公司。
- **AI 解读范围总数 52 → 57**：新增 `businessEvent`、`variableCosting`、`revenueRecognition`、`fxRate`、`chartAccount`（`git show 21ea692db5ea9a08ef36bd5c51c42e05c5280b71:packages/core/src/contracts/ai-interpret.ts` 中 `kind: z.literal(` 共 57 处；FAMA-40 不增加范围，只扩大 `fixedAssetDepreciation` 的上下文）。

### Changed

- **共用 ✦ 面板新增可选回调 `onPanel`、`blocked`、`ariaLabel`（AI-27a，D1106、D1110，[#850](https://github.com/lingshf/ai-native-erp/pull/850)）**：既有页面行为不变，用户看不到变化。
- **字段规则移到 `contracts/job-costing-field-rule.ts`（#844）**：分批法 `job-costing.ts` 重新导出，对外 API 不变。
- **`Accounts.tsx` 拆分（#851）**：拆成虚拟窗口、表格与解读三个模块，行为不变。

### 已知限制

- **Demo**：本版 Demo 窗口尚未开；结论在证据 PR 后补上。
- **MA-16、FA-21 与工作量法都是单页计算器**：不读账簿、不生成凭证；FA-21 不处理已到期未收的对价。
- **✦ 解读都是只读的**：演示 AI 是脚本输出，不是模型；AI-28 / AI-27 在页面所依据的行已变时返回 409，需刷新后再解读。
- **沿用**：R3-CHROME-CLOSE-01（D998）、Trade* “公司不在已加载页”提示、MA-3 样例测试偏慢、storage-admin 1 GiB 上限未测更大账套。

### 破坏性变化 / 升级影响（面向调用方与运维）

本版**没有需要运维动作的变更**：无迁移、无依赖变化。

- **`demo-textbook`**：路由枚举新增 `/management/variable-costing`、`/revenue-recognition`，目录由 35 行增至 37 行；假定固定 35 项的调用方须更新。
- **`ai-interpret`**：请求联合类型新增 5 个成员；对联合做穷尽匹配的调用方须补上。
- **`fixed-asset-depreciation` 请求**：`method` 新增 `unitsOfProduction`，并带 `totalUnits`、`priorUnits`、`periodUnits` 三键；其他方法下带这三键返回 400（`not_applicable`）。
- **包导出**：`@erp/core` 新增 `./contracts/variable-costing`、`./contracts/variable-costing-schema`、`./contracts/revenue-recognition`、`./contracts/revenue-recognition-schema`。

### 测量（取自各 PR 正文，RC 没有重新测量）

- 首屏入口 JS（masked gzip-9）：#850 正文记 151,404 → 151,404 B（±0）；其余 PR 的数值与 Linux 原始数据见各自正文（#842：bundle-measure run 48255755733）。**没有在 `21ea692d` 上重新测量**；D483 要求的版本差异测量如需则在日期 PR 前补一次。

## [0.37.0] - 2026-12-09

> **状态：已发布（2026-12-09）。** annotated tag `v0.37.0`（tag 对象 `ff1d3a87f0c98975ff87c7da2845b39bc2a2d1df`）→ `737306ed10d2db35c38a975eecec1a3a6300edac`（RC 提交，D1100）。该提交相对窗口 SHA `7cf6eef3512858a9143eb24a92d04ee894139636` 只有 docs/CHANGELOG 变化（`git diff --stat 7cf6eef3 737306ed`：13 files changed, +823/−15；排除 docs、CHANGELOG、design md 后产品文件为空）。此后 main 上的提交不属于本版。Demo 窗口通过（`failed=none`、98 张），见 [实跑记录](docs/demo/v0.37.0/run-through.md)。
>
> **版本号**：minor（0.36.0 → 0.37.0）：Sprint S50–S55 的产品项：六个金融工具 / 折旧教学计算器（FA-15..FA-20，FAMA-33..38）、成本结转过账扩到分步法与作业成本法（GL-COST-02、GL-COST-03）、成本过账预览的总账核对（GL-COST-04、GL-COST-05）、成本运行、付款核销、贸易调整与明细账四处新的 ✦ AI 解读（AI-22..AI-25）。
>
> **范围**：自 v0.36.0 的 tag 目标 `e352cc57c32d584593a9ee0b8281e0b52815fd5a` 起，到 `7cf6eef3512858a9143eb24a92d04ee894139636`（均为 main 的 first-parent 祖先）。`git log --first-parent --oneline e352cc57c32d584593a9ee0b8281e0b52815fd5a..7cf6eef3512858a9143eb24a92d04ee894139636` 共 38 个提交：产品 17 个（#803、#805、#809、#810、#815–#817、#820、#821、#823、#827、#828、#830、#833、#835–#837；其中 #815 是首屏文案拆分、#820 只改测试支撑，没有用户可见变化），文档、流程与 Demo 脚本 21 个。产品输入差异（`git diff --shortstat e352cc57c32d584593a9ee0b8281e0b52815fd5a 7cf6eef3512858a9143eb24a92d04ee894139636 -- . ":(exclude)docs" ":(exclude)CHANGELOG.md" ":(exclude,glob)design/**/*.md"`）414 files changed, +34103/−1013；其中非 `packages` 的只有 `scripts/check-boundaries-data.mjs` 与 `scripts/test-shard-weights.json`。
>
> **迁移与依赖**：**没有数据库迁移**（`git diff --name-status e352cc57c32d584593a9ee0b8281e0b52815fd5a 7cf6eef3512858a9143eb24a92d04ee894139636 -- packages/infra/migrations` 输出为空；`schema_migrations` 仍为 36 行，最新是 036），升级无须 `migrate`，回滚不涉及 schema。**没有依赖变化**：根与各包的 `package-lock.json`、依赖清单无差异，`packages/core/package.json` 只增加 12 个 `exports` 子路径（见下）。
>
> **版本差异（D483）**：RC 时 `git diff --shortstat e352cc57c32d584593a9ee0b8281e0b52815fd5a 7cf6eef3512858a9143eb24a92d04ee894139636` 为 570 files changed, +42819/−1038（含文档与设计）；日期 PR 取自 tag 后的实际差异。

### Added（用户可见）

侧栏“总账与结账”组在“租赁负债”之后、“成本结转过账”之前依次新增：债权投资（摊余成本）、其他债权投资（FVOCI）、交易性金融资产与 FVOCI 权益、债权投资减值（三阶段）、可转换公司债券（发行方）、固定资产折旧方法。六个页面都只在浏览器里计算，不读账簿，不生成凭证，都带 ✦ 解读入口（服务端用同一核心函数重算后再发给 AI；演示 AI 是脚本输出，不是模型）。

- **债权投资（摊余成本）（FA-15，FAMA-33，D1054–D1056，[#803](https://github.com/lingshf/ai-native-erp/pull/803)）**：`#/debt-investment`。输入面值、每期票面利率、期数、支付价款、交易费用；得到初始入账金额、利息调整、实际利率（每期，精确求解，显示 4 位小数）、完整摊余成本摊销表（最后一期不倒挤，到期摊余成本等于面值）、合计利息收入与三笔分录预览。入账金额高于未折现现金流合计或实际利率超过每期 100% 时不出摊销表，页面说明原因，✦ 仍可解读。样例 FA-15：1,000,000.00、9.9953 %、545,000.00，摊销表 5 行。✦ 范围 `debtInvestment`。
- **其他债权投资（FVOCI）（FA-16，FAMA-34，D1058、D1059，[#809](https://github.com/lingshf/ai-native-erp/pull/809)）**：`#/fvoci-debt`。债券五项输入加“公允价值与处置”（处置期 d、第 1..d−1 期末公允价值、出售价款）；改 d 只在末尾增删行。逐期八列表（摊余成本、公允价值、本期变动、累计其他综合收益），处置时转出累计 OCI，总收益 = 价款 − 摊余成本。✦ 范围 `fvociDebt`。
- **交易性金融资产与 FVOCI 权益（FA-17，FAMA-35，D1068，[#816](https://github.com/lingshf/ai-native-erp/pull/816)）**：`#/fair-value-investment`。同一笔股票投资，交易性金融资产（FVTPL）与指定为 FVOCI 的权益工具两列并排：各七个金额、两列损益之差、逐期表（期末公允价值至多 59 期）与两列分录预览；390 px 下两列上下排列。样例 FA-17：交易性金融资产损益 70,000.00，FVOCI 权益损益 12,000.00，计入留存收益 58,000.00（处置差额 45,000.00 + 其他综合收益转入 13,000.00）。✦ 范围 `fairValueInvestment`。
- **债权投资减值（三阶段）（FA-18，FAMA-36，D1070，[#823](https://github.com/lingshf/ai-native-erp/pull/823)）**：`#/expected-credit-loss`。输入债券条款与各期末阶段评估（阶段 1/2/3、预期信用损失）；得到逐期利息收入、损失准备变动、摊余成本与分录，阶段 3 行显示“按摊余成本”计息。样例 FA-18：4 期，第 4 期阶段 3 按摊余成本计息 93,511.09，合计 230,000.00。长评估集（> 12 项）的演示解读只引用合计。✦ 范围 `expectedCreditLoss`。
- **可转换公司债券（发行方）（FA-19，FAMA-37，D1077，[#827](https://github.com/lingshf/ai-native-erp/pull/827)）**：`#/bond-payable`。债券、拆分依据（市场利率）、转股三块输入；按 拆分 → 摊销 → 转股 排列：负债成分、权益成分、初始利息调整；逐期表只到转股期，利息费用按“舍入后的期末 − 期初 + 票面利息”（整数分口径）；发行、第 1 期计息、第 1 期付息、转股四笔分录预览；权益成分为 0 / 为负、股本过大时给出拒绝说明。✦ 范围 `bondPayable`（只发送七项输入）。
- **固定资产折旧方法（FA-20，FAMA-38，D1086，[#835](https://github.com/lingshf/ai-native-erp/pull/835)）**：`#/fixed-asset-depreciation`。输入原值、预计净残值、使用年限（1–50）与方法（直线法 / 双倍余额递减法 / 年数总和法）；得到应计折旧额、三种方法逐年对照表（合计列都等于应计折旧额）、所选方法明细表（“改为平均摊销”“已至净残值”用文字标出）与首年分录预览；净残值不小于原值时给出字段错误。✦ 范围 `fixedAssetDepreciation`（只发送四项输入）。
- **成本结转过账扩到分步法与作业成本法（GL-COST-02，D1057，[#805](https://github.com/lingshf/ai-native-erp/pull/805)；GL-COST-03，D1058、D1060，[#810](https://github.com/lingshf/ai-native-erp/pull/810)）**：`#/costing-postings` 新建页新增“来源类型”：分批法（JOBCOST，v0.36.0）、**分步法**（PROCCOST，MA-8，方法可选加权平均 / 先进先出，四个科目角色，预览 1–4 行）、**作业成本法**（ABCCOST，MA-7，每个作业行自带成本库科目，总账只记合计：一笔借在产品、每个成本库一笔贷）。两者都能一键载入教学样例、在教学模式下写明来由与尾差说明；过账、幂等、期间关闭后重试、冲销与手工更正拒绝的规则同分批法；运行列表三种来源混合分页。分批法的响应保持不变。
- **成本过账预览的“与总账核对”（GL-COST-04，D1076–D1079、D1081–D1083，[#830](https://github.com/lingshf/ai-native-erp/pull/830)、[#833](https://github.com/lingshf/ai-native-erp/pull/833)；GL-COST-05，D1087，[#837](https://github.com/lingshf/ai-native-erp/pull/837)）**：预览里汇总与分录之间新增只读核对表，读本期调整后的科目余额。分步法核对在产品（期初、过账后两行）；作业成本法逐成本库科目显示过账前余额、本次分配、过账后余额；分批法（#837）有“在产品核对”与“转出科目核对”（原材料、直接人工、制造费用）两张。方向用文字“借 / 贷”，差额非 0 时给出原因句；**只做提示，不阻止过账，不进指纹、确认、运行记录与 ✦ 解读**；改输入、预览无效、已过账或带 `existing` 时不显示。表是带名称、可键盘聚焦的滚动区域，390 px 下不横向滚动。
- **成本运行详情的 ✦ 解读（AI-22，D1061、D1067，[#817](https://github.com/lingshf/ai-native-erp/pull/817)）**：`#/costing-postings/<运行号>` 标题旁新增“✦ 解读这次结转”，范围 `costingRun`，三种来源与已冲销的运行都有；白名单同 `costingPosting` 另加“是否已冲销”，不发运行号、凭证号、科目、维度、公司与记账日期（会发送期间月份，D1067 / 代码核对；#817 正文写“不发日期”，以代码为准）。之后结账或停用科目不影响：运行解读仍按已过账的内容回答。补上了 v0.36.0 Demo 场景 36 因运行详情缺 AI 入口而豁免的缺口（D1061）。
- **付款与收款页的 ✦ 解读（AI-23，D1072、D1073，[#821](https://github.com/lingshf/ai-native-erp/pull/821)）**：`#/trade-settlements` 点[预览]后，结果页签 KPI 之后出现“✦ 解读这笔核销”，范围 `tradeSettlement`，可问折扣、现金、部分核销余额与外币已实现汇兑损益；只在预览结果上出现；预览之后数据变了返回 409，面板显示“数据已变化，请重新预览”。不发送伙伴、付款与未结项编号、单据号与科目。
- **预付、贷项与纠错页的 ✦ 解读（AI-24，D1079、D1080，[#828](https://github.com/lingshf/ai-native-erp/pull/828)）**：`#/trade-adjustments` 点[预览]后出现“✦ 解读这项调整”，范围 `tradeAction`，预付、贷项、冲抵、专用取消、反向五种动作都有；预览后又改字段时按钮消失、面板关闭；数据变了同样返回 409。页首边界改为：预览与确认不调用 AI，只有在面板内提交解读请求时才按披露的白名单发送（D1084 走查修正，原文绝对声称不发送）。
- **明细账的 ✦ 解读（AI-25，D1088，[#836](https://github.com/lingshf/ai-native-erp/pull/836)）**：`#/ledger` 期间栏“刷新为最新账簿”旁出现“✦ 解读这个科目的明细”，范围 `ledgerAccount`，**只绑定屏幕上成功显示的快照**（公司、月份、科目、阶段、维度、水位与科目版次与地址栏一致才出现；加载中、读取失败、“数据已变化”期间都没有）。打开面板不发送；提交时才发送科目代码 / 名称 / 类别、月份、阶段、币种、期初 / 借贷合计 / 期末 / 行数与前 3 行；不发送来源单据、摘要、分录号、维度与值、公司名。科目在此期间被修改则返回 409、不调 AI，点“刷新为最新账簿”后再解读。
- **教学样例目录 29 → 35 行**：新增 FA-15..FA-20，都是计算器样例，不占公司，一键生成仍是 3 家公司；“打开”预填计算器（`?sample=FA-15` 等）；财务会计走查在 FA-14 之后加入这六项。
- **AI 解读范围总数 42 → 52**：新增 `debtInvestment`、`fvociDebt`、`costingRun`、`fairValueInvestment`、`tradeSettlement`、`expectedCreditLoss`、`bondPayable`、`tradeAction`、`fixedAssetDepreciation`、`ledgerAccount`（`git show 7cf6eef3512858a9143eb24a92d04ee894139636:packages/core/src/contracts/ai-interpret.ts` 中 `kind: z.literal(` 共 52 处；`e352cc57` 上为 42 处）。`costingPosting` 的上下文新增非金额元数据 `method`（分步法的加权平均 / 先进先出），不含数量、完工率、约当产量与单位成本；解读面板的数据披露已同步（D1057 ⑥）。

### Changed

- **首屏文案拆分（REFAC-47，D1065 ①、D1066，[#815](https://github.com/lingshf/ai-native-erp/pull/815)）**：贸易报表与维度两个词典移到路由本地文本，首屏只留 5 个键；中英文文案逐键一致（218/218 对）。用户看不到变化；首屏少下载约 3.7 KB，贸易报表、期末结账与维度几个懒加载路由各多约 2.6–2.8 KB。
- **成本过账请求按 `sourceType` 判别**（#805、#810）：分批法分支与 v0.36.0 相同，既有请求与响应样本原样解析；新增 `processCosting`、`activityCosting` 分支，预览 ok 响应可带可选 `glCheck`（#830、#837）。
- **首屏入口 JS 预算**：D1056 把 S50 的绝对上限定为 154,600 B，D1058 / D1063 / D1075 等按项裁定 S51–S53 的增量（见“测量”）。
- **迁移手册**不变（最新 schema 仍为 036）。

### Fixed

- **成本运行详情在 390 px 下横向溢出到 846 px**（分批法，#817 走查发现）：表格末列绝对定位的隐藏文字跑出滚动框；在 `costing-posting.css` 补上与计算器页相同的修正。
- **成本过账“总账核对”在 Linux Chrome 的 390 px 下横向滚动**（#833，D1083）：核对表单元格左右内边距由 12 px 收窄为 8 px，文字仍只在词与词之间换行，不截断。
- **贸易报表月份输入的偶发超时（FLAKE-19，D1071，[#820](https://github.com/lingshf/ai-native-erp/pull/820)）**：仅改测试支撑（月份改为确定性前向键入并验证），没有用户可见变化。

### 已知限制

- **Demo**：正式窗口 4 通过（`failed=none`，98 张），记录见 `docs/demo/v0.37.0/run-through.md`（证据 PR #855）。
- **成本过账的“总账核对”只是提示**：不阻止过账、不改变指纹与运行记录；只读本期调整后的科目余额。
- **FA-15..FA-20 都是单页计算器**：不读账簿、不生成凭证，没有账套级数据；多法人与多资产合并不在范围。
- **✦ 解读都是只读的**：演示 AI 的回答是脚本输出，不是模型。AI-23 / AI-24 在预览所依据的数据变了时返回 409，需重新预览；AI-25 按页面快照重读，之后新记分录不触发 409（科目被修改或水位超过当前最新时才返回 409），AI-22 读已记载的运行，之后关账或停用科目不影响。
- **#821 没有在正文里记录首屏测量值**；见“测量”。
- **沿用**：R3-CHROME-CLOSE-01（D998）、Trade* “公司不在已加载页”提示、MA-3 样例测试偏慢、storage-admin 1 GiB 上限未测更大账套。

### 破坏性变化 / 升级影响（面向调用方与运维）

本版**没有需要运维动作的变更**：无迁移、无依赖变化；0.x 阶段 minor 可含不兼容变更，下列影响仅面向调用方。

- **`demo-textbook`**：路由枚举新增 `/debt-investment`、`/fvoci-debt`、`/fair-value-investment`、`/expected-credit-loss`、`/bond-payable`、`/fixed-asset-depreciation`，目录由 29 行增至 35 行；按旧枚举严格解析或假定固定 29 项的调用方须更新。
- **`ai-interpret`**：请求联合类型新增 10 个成员（见上），既有请求不会失效；对请求联合做穷尽匹配的调用方须补上新成员。
- **`costing-postings` HTTP 资源**：请求按 `sourceType` 判别（`jobCosting` / `processCosting` / `activityCosting`），预览 ok 响应可带可选 `glCheck`；新增凭证来源模块值 `PROCCOST`、`ABCCOST`；确认请求带 `glCheck` 返回 400。
- **包导出**：`@erp/core` 新增 12 个 `exports` 子路径：`./contracts/debt-investment`、`./contracts/debt-investment-schema`、`./contracts/fvoci-debt`、`./contracts/fvoci-debt-schema`、`./contracts/fair-value-investment`、`./contracts/fair-value-investment-schema`、`./contracts/expected-credit-loss`、`./contracts/expected-credit-loss-schema`、`./contracts/bond-payable`、`./contracts/bond-payable-schema`、`./contracts/fixed-asset-depreciation`、`./contracts/fixed-asset-depreciation-schema`。

### 测量（取自各 PR 正文，RC 没有重新测量；不同 base 的数字不可相加）

- **测量对象**：首屏入口 JS，masked gzip-9；方法：CI `Bundle measure`（`bundle-measure`）对比各 PR 的 base 与 head。
- 到 REFAC-47 之前：v0.36.0 的 154,418 B → #803 +88 B → #805 +14 B → #809 +77 B → #810 +20 B（到 154,617 B）。
- #815（REFAC-47）：154,617 → 150,864 B（−3,753 B）。
- 之后：#816 +108 B（到 150,972 B）→ #823 +124 B（151,096 B）→ #827 +106 B（151,202 B）→ #828、#830 各 ±0 → #835 +111 B（到 151,313 B）→ #836、#837 各 ±0（各自 base 上的实测；#817 在 150,972 B 上 ±0）。#821 的正文没有首屏测量值。
- 链上最后的 151,313 B 是各 PR 数字串联的结果，**没有在 `7cf6eef3` 上重新测量**；D483 要求的版本差异测量如需则在日期 PR 前补一次。

## [0.36.0] - 2026-12-08

> **状态：已发布。** annotated tag `v0.36.0`（tag 对象 `4f60af88b2d63142cbbfd79f06f6a43f92184e47`）→ `e352cc57c32d584593a9ee0b8281e0b52815fd5a`（D1022 ③ 情形乙；`gh api repos/lingshf/ai-native-erp/git/refs/tags/v0.36.0 --jq .object` 输出 `{"sha":"4f60af88b2d63142cbbfd79f06f6a43f92184e47","type":"tag"}`，`gh api repos/lingshf/ai-native-erp/git/tags/4f60af88b2d63142cbbfd79f06f6a43f92184e47 --jq .object.sha` 输出 `e352cc57c32d584593a9ee0b8281e0b52815fd5a`），[GitHub Release](https://github.com/lingshf/ai-native-erp/releases/tag/v0.36.0)，发布日期 2026-12-08。Demo 已跑：窗口 SHA `e352cc57c32d584593a9ee0b8281e0b52815fd5a`，第二次窗口 `failed=none`、74 张，见 [实跑记录](docs/demo/v0.36.0/run-through.md)（证据 PR [#818](https://github.com/lingshf/ai-native-erp/pull/818)，合并提交 `e59fe7e133f27c3f1c40c1d12a11ad3b08800365`，不在 tag 树内）。**披露：场景 36 的两张截图没有 ✦ 面板（一次性豁免，D1061 缺口 #808）。** 窗口之后合入 main 的 FAMA-33（#803）、GL-COST-02（#805）与 S51 以后的内容**不属于 v0.36.0**。
>
> **版本号**：minor（0.35.0 → 0.36.0）：Sprint S49 的三个产品项：FAMA-31 合并抵销（FA-13）、FAMA-32 租赁负债（FA-14）、GL-COST-01 成本结转过账。FAMA-30（FA-12）已在 v0.35.0 发布，本版只补它的 Demo（D1045）。**FAMA-33（FA-15）不在本版**，它属于 S50（D1054）。
>
> **范围**：自 v0.35.0 的 tag 目标 `1a46623e235cfdcf0add7722efd59c185356126b` 起，到窗口 SHA `e352cc57c32d584593a9ee0b8281e0b52815fd5a`（均为 main 的 first-parent 祖先）。7 个 first-parent 提交：产品 3 个（#794、#793、#799），文档与流程 4 个（#796–#798、#800）。产品输入差异（`git diff --shortstat <tag 目标> <窗口 SHA> -- . ":(exclude)docs" ":(exclude)CHANGELOG.md" ":(exclude,glob)design/**/*.md"`）147 files changed, +11363/−21；其中非 `packages` 的只有 `scripts/check-boundaries-data.mjs` 与 `scripts/test-shard-weights.json`。
>
> **迁移与依赖**：**新增迁移 036**（`packages/infra/migrations/sqlite/036-costing-postings.sql`，`git diff --name-status <tag 目标> <窗口 SHA> -- packages/infra/migrations` 只有这一行 `A`）：三张只增不改的表，不回填。启动不自动迁移，已有账套须先备份再显式 `migrate` 到 036，见[迁移手册第 10 节“升级后回滚”](docs/migration-runbook.md)；`schema_migrations` 由 35 行变 36 行。**回滚不靠删表**，而是还原升级前的 035 快照（旧版 `restore` 拒绝 036 库并报 `SCHEMA_MISMATCH`），按该小节的四步（停服务、移走 036 库与 WAL/SHM、复制 035 快照、旧版 verify/restore）操作，原文在 `packages/infra/README.md`。**没有依赖变化**：`git diff --name-only <tag 目标> <窗口 SHA> -- package.json package-lock.json` 输出为空。
>
> **版本差异（D483）**：窗口 SHA 与 tag 目标的数字在日期 PR 取自 tag 后的 `git diff --shortstat`。RC 时：`git diff --shortstat 1a46623e e352cc57` 为 247 files changed, +13113/−52（含文档与设计）。

### Added（用户可见）

- **合并抵销（工作底稿）（FA-13，FAMA-31，D1046，[#794](https://github.com/lingshf/ai-native-erp/pull/794)）**：侧栏“总账与结账”组新增，`#/consolidation-elimination`，排在长期股权投资之后。九项输入，得到商誉与少数股东权益、权益法调整、未实现内部利润、合并净利润与归属母公司份额，以及六笔分录预览。只在浏览器里计算，不读账，不生成凭证。样例 FA-13：商誉 1,000,000.00，期末少数股东权益 2,200,000.00，未实现利润 120,000.00，合并净利润 4,380,000.00，归属母公司 4,080,000.00。
- **租赁负债（承租人）（FA-14，FAMA-32，D1047，[#793](https://github.com/lingshf/ai-native-erp/pull/793)）**：`#/lease-liability`，排在合并抵销之后。五项输入（每期付款额、期数、每期利率、付款时点、初始直接费用），得到租赁负债、使用权资产、5 行摊销表与三笔分录预览。只计算，不读账。样例 FA-14：租赁负债 432,947.67，使用权资产 442,947.67，合计利息 67,052.33。
- **成本结转过账（GL-COST-01，D1049–D1051、D1053，[#799](https://github.com/lingshf/ai-native-erp/pull/799)）**：侧栏“总账与结账”组末尾新增“成本结转过账”（`#/costing-postings`，详情 `#/costing-postings/<运行号>`，按需加载）。**这是本版唯一会写账的新页**：输入分批法（MA-15）的结果、选六个科目、预览后过账，生成一张 `JOBCOST` 凭证（最多六行：在产品、产成品、销售成本、原材料、直接人工、制造费用；零行省略，制造费用差额并入销售成本）；同一批次同一期间相同内容再过账返回原凭证；冲销沿用既有 `reverse` 更正链，生成借贷互换的凭证，运行记录保留，冲销后重新过账须换批次号。教学模式开时每行写明来由。分批法计算器页 `#/management/job-costing` 不变。
- **三个页面的 ✦ AI 解读**：新范围 `consolidationElimination`、`leaseLiability`、`costingPosting`，均只读，服务端用同一函数重算后再发给 AI，面板披露发送内容。`costingPosting` 只发送期间、来源类型、批次数、十个金额与每行的借贷方向、金额和五类科目类别，**不发送科目编码与名称、维度、公司、批次号、运行号、凭证号**；过账后的凭证沿用既有的 `journalEntry` 解读。演示 AI 是脚本输出，不是模型。
- **教学样例目录 27 → 29 行**：新增 FA-13、FA-14，都是计算器样例，不占公司，一键生成仍是 3 家公司。
- **AI 解读范围总数 39 → 42**：新增 `consolidationElimination`、`leaseLiability`、`costingPosting`（`git show <窗口 SHA>:packages/core/src/contracts/ai-interpret.ts` 中 `kind: z.literal(` 共 42 处）。

### Changed

- **迁移手册**的“当前最新 schema”由 035 改为 036（RC 文档更新）。
- **首屏入口 JS 预算**：D1052 把 FAMA-31 的解读面板预算上调到 ≤ +450 B；D1053 给 GL-COST-01 的首屏 ≤ +170 B（绝对上限 154,496 B）；D1056 把 S50 的绝对上限定为 154,600 B。

### Fixed

- 本版没有单独的缺陷修复条目。

### 已知限制

- **Demo**：正式窗口 `failed=none`、74 张（第一次窗口因外部进程计数中止，不作证据）；记录见 `docs/demo/v0.36.0/run-through.md`。FA-12（v0.35.0 未演示，D1045）在本版 Demo 补演示。场景 36 的两张截图一次性豁免 ✦ 面板（D1061 缺口）。
- **成本结转过账只覆盖分批法**：来源类型目前只有 `jobCosting`；六个科目须互不相同且不能是控制科目或备抵科目；所选科目的维度规则若会追加平衡行，预览与过账都拒绝。
- **FA-13、FA-14 都是单页计算器**：不读多法人账簿，不生成凭证；多法人合并不在范围。
- **FAMA-33（FA-15 债权投资，摊余成本）不在本版**（D1054，S50）。
- **沿用**：R3-CHROME-CLOSE-01（D998）、Trade* “公司不在已加载页”提示、MA-3 样例测试偏慢、storage-admin 1 GiB 上限未测更大账套。

### 破坏性变化 / 升级影响（面向调用方与运维）

本版**包含需要运维动作的变更**（0.x 阶段 minor 可以，SemVer §4）。

- **数据库迁移 036**：见上。升级前先备份；启动不自动迁移，须显式 `migrate`；旧版二进制 `restore` 不能还原 036 库。
- **`demo-textbook`**：路由枚举新增 `/consolidation-elimination` 与 `/lease-liability`，目录由 27 行增至 29 行；按旧枚举严格解析或假定固定 27 项的调用方须更新。
- **`ai-interpret`**：请求联合类型新增三个成员（`consolidationElimination`、`leaseLiability`、`costingPosting`），既有请求不会失效；对请求联合做穷尽匹配的调用方须补上新成员。
- **新 HTTP 资源**：`/api/v1/companies/:company/costing-postings`（列表、预览、过账、冲销）；新增 `JOBCOST` 凭证来源模块值。
- **包导出**：`@erp/core` 新增 6 个 `exports` 子路径：`./contracts/consolidation-elimination`、`./contracts/consolidation-elimination-schema`、`./contracts/lease-liability`、`./contracts/lease-liability-schema`、`./contracts/costing-posting`、`./contracts/costing-posting-schema`。

### 测量（取自各 PR 正文，RC 没有重新测量；不同 base 的数字不可相加）

- **测量对象**：首屏入口 JS，masked gzip-9；方法：CI `Bundle measure`（`bundle-measure`）对比各 PR 的 base 与 head。
- #794（FAMA-31）：首屏 +108 B（154,046 → 154,154 B）；新路由块 19,451 B；解读面板 +448 B。
- #793（FAMA-32）：首屏 +101 B（到 154,255 B）；新路由块 18,017 B；解读面板 +293 B。
- #799（GL-COST-01）：首屏 +163 B（154,255 → 154,418 B；D1053 允许 ≤ +170 B）；新路由块 8,712 B；解读面板 +329 B。
## [0.35.0] - 2026-12-08

> **状态：已发布。** annotated tag `v0.35.0`（tag 对象 `e6cb4b9c5dd457e27db0eeb6d594c5c15ad4906a`）→ `1a46623e235cfdcf0add7722efd59c185356126b`（D1045 TL 修订，D1022 ③ 情形乙；`gh api repos/lingshf/ai-native-erp/git/refs/tags/v0.35.0 --jq .object.type` 输出 `tag`，`gh api repos/lingshf/ai-native-erp/git/tags/e6cb4b9c5dd457e27db0eeb6d594c5c15ad4906a --jq .object.sha` 输出 `1a46623e235cfdcf0add7722efd59c185356126b`），[GitHub Release](https://github.com/lingshf/ai-native-erp/releases/tag/v0.35.0)，发布日期 2026-12-08（与计划日期一致）；日期 PR [#797](https://github.com/lingshf/ai-native-erp/pull/797) 的 squash 为 `e7bde4ebb25e0608e186f609e449de0afc1e24f1`，tag 不在其上。Demo 已跑：窗口 SHA `1a46623e235cfdcf0add7722efd59c185356126b`（#795 的 squash），全量干跑与正式 slot-run 均 exit 0、62 张截图，见 [实跑记录](docs/demo/v0.35.0/run-through.md)；窗口之前有两组失败的尝试（`ec83e91`、`ba5d676`），均在窗口外的 D480 预演拦下。
>
> **tag 目标**：按 D1045 经 TL 2026-12-08 修订，定为窗口 SHA `1a46623e235cfdcf0add7722efd59c185356126b`，使 tag 与实际演示的脚本一致（D1022 ③ 情形乙，[Demo 计划](docs/demo/v0.35.0/README.md)）。依据：`git diff --name-only 85c1529 1a46623e235cfdcf0add7722efd59c185356126b -- . ":(exclude)docs" ":(exclude)CHANGELOG.md" ":(exclude,glob)design/**/*.md"` 输出为空（`85c1529` 是 FAMA-30 的 squash，v0.35.0 的产品终点）；对 #792 的 squash `ba5d6767` 的同一命令输出也为空。FAMA-31（[#794](https://github.com/lingshf/ai-native-erp/pull/794)，`0ae0a6f`）在窗口之后合入 main，**不属于 v0.35.0**，最新 main 不是 tag 目标。annotated tag（`git tag -a`），发 Release 前核对 `refs/tags/v0.35.0` 的 `.object.type` 为 `tag`（D1035、D1036 ③）；选定目标不等于 tag 与 Release 的授权。**tag 树外的材料**：Demo 截图与实跑记录（[#796](https://github.com/lingshf/ai-native-erp/pull/796)，合并提交 `126d367b4734d53883dc281a31716b2bcc1da7f4`）和本 PR 的最终发布文档都不在 tag 树中；tag 树里只有 RC 时的旧发布说明，其状态以本 PR 合并后的版本和 Release 正文为准。Release 正文中这些材料改用 40 位 SHA 固定链接。
>
> **版本号**：minor（0.34.0 → 0.35.0）：Sprint S48 的五个产品项：FAMA-28 所得税费用与递延所得税（FA-11）、FAMA-29 分批法（MA-15）、AI-20 报价列表 ✦ 解读、AI-21 发票详情 ✦ 解读，外加不改行为的发票详情拆分 SPLIT-INVD-01，以及 RC 之后并入的 S49 FAMA-30 长期股权投资权益法计算器（FA-12，D1045）。**含面向调用方的不兼容变更**（`demo-textbook` 路由枚举、`ai-interpret` 请求联合类型各增加成员，见“破坏性变化 / 升级影响”；0.x 阶段 minor 可含不兼容变更）。
>
> **范围**：自 v0.34.0 的 tag 目标 `917ef257f7bf758374fdcceb357bee6ec89eb6ae` 起，到 tag 目标 `1a46623e235cfdcf0add7722efd59c185356126b`；产品终点是 FAMA-30（#788）的 squash `85c1529`。`git log --first-parent --oneline v0.34.0..1a46623e235cfdcf0add7722efd59c185356126b` 共 19 个提交：产品 6 个（#774、#769、#781、#784、#783、#788），文档、流程与 Demo 脚本 13 个（#777、#778、#779、#780、#782、#785、#786、#787、#789、#790、#791、#792、#795，无用户可见变化）。
>
> **迁移与依赖**：**没有新增迁移**：`git diff --name-status v0.34.0 1a46623e -- packages/infra/migrations` 输出为空。**没有依赖变化**：`git diff --stat v0.34.0 1a46623e -- package.json package-lock.json` 输出为空；`packages/core/package.json` 增加 6 个 `exports` 子路径（`./contracts/deferred-tax`、`./contracts/deferred-tax-schema`、`./contracts/job-costing`、`./contracts/job-costing-schema`、`./contracts/equity-method`、`./contracts/equity-method-schema`）。`.github/workflows/bench.yml` +3 行（只影响 CI；`git diff --stat v0.34.0 1a46623e -- .github`）。其余非 `packages` 的产品输入差异：`scripts/check-boundaries-data.mjs`、`scripts/test-shard-weights.json`。
>
> **版本差异（D483）**：[v0.34.0..v0.35.0](https://github.com/lingshf/ai-native-erp/compare/v0.34.0..v0.35.0)（两点，tag 到 tag 的完整版本差异）229 files changed, 18330 insertions(+), 508 deletions(-)；[v0.34.0...v0.35.0](https://github.com/lingshf/ai-native-erp/compare/v0.34.0...v0.35.0)（三点，合并基对比）同为 229 files、+18330/−508，合并基 `917ef257f7bf758374fdcceb357bee6ec89eb6ae`（v0.34.0 的 tag 目标），所以两者相同。数字取自 `git diff --shortstat v0.34.0 1a46623e235cfdcf0add7722efd59c185356126b`（tag 目标；三点同样），tag 创建前两条链接不可达，tag 后再核对。

### Added（用户可见）

- **所得税费用与递延所得税（FA-11，FAMA-28，D1025，[#769](https://github.com/lingshf/ai-native-erp/pull/769)）**：侧栏“总账与结账”组新增 `#/deferred-tax`，排在利润分配与留存收益之后。**只在浏览器里计算，不读账，不写账，不生成凭证。**输入税率、利润总额、不可扣除费用、免税收入和 1–5 个暂时性差异项目；结果给出暂时性差异表（期末 DTA / DTL 与本期变动）、从利润总额到应纳税所得额的调整、当期所得税、递延所得税、所得税费用、净利润与实际税负率（含税率核对与舍入差说明）和分录预览（不记账）。应纳税所得额为负时提示“可抵扣亏损的结转不在本页范围”，不显示税额与分录。样例 FA-11：应纳税所得额 1,020,000.00，当期所得税 255,000.00，递延所得税 −2,500.00，所得税费用 252,500.00，净利润 747,500.00，实际税率 25.25%（见[教学样例](docs/user/teaching-samples.md)）。
- **所得税页的 ✦ AI 解读**（#769）：新范围 `deferredTax`，只读；服务端用同一函数重算后再发给 AI，面板披露发送内容；演示 AI 是脚本输出，不是模型。
- **分批法（MA-15，FAMA-29，D1031，[#783](https://github.com/lingshf/ai-native-erp/pull/783)）**：侧栏“管理会计”组新增 `#/management/job-costing`，排在分步法之后，该组现有 15 个链接。**只在浏览器里计算，不读账，不生成凭证。**输入预计全年制造费用与直接人工工时（即时显示分配率，4 位小数，按精确值计算）、1–5 张订单（状态：已售 / 完工未售 / 在产）和本期实际制造费用；结果给出分批成本单、成本去向（在产品、产成品、销售成本，三项之和等于订单成本合计）、制造费用多分配 / 少分配 / 无差额与调整后销售成本，以及与分步法的静态对照。样例 MA-15：分配率 30.0000，订单成本合计 182,500.00，实际 63,500.00 少分配 2,000.00，调整后销售成本 102,000.00（见[管理会计](docs/user/management-accounting.md)）。
- **分批法页的 ✦ AI 解读**（#783）：新范围 `jobCosting`，只读，服务端重算；输入不完整时按钮禁用并说明原因。
- **报价列表的 ✦ AI 解读**（AI-20，D1032，[#774](https://github.com/lingshf/ai-native-erp/pull/774)）：报价页报价列表 FastTab 内容区首行、表格之上新增“✦ AI 解读当前列表 / ✦ Interpret this list”，列表为空时也可用，**只读，只发聚合**。新范围 `tradeQuoteList`，请求无参数，解读公司全部报价：按币种的张数、AI 起草张数、行数、净额 / 税额 / 价税合计，以及有效 / 已过期 / 已转订单的张数与价税合计（状态按营业日判定，有效期最后一天仍有效）；**不含报价号、订单号、客户、日期、行明细与逐张金额**。币种（含本位币）超过 10 种时返回“范围过大”，不截断，不调用 AI。
- **发票详情的 ✦ AI 解读**（AI-21，D1038、D1039，[#784](https://github.com/lingshf/ai-native-erp/pull/784)）：发票详情对话框标题行、关闭按钮之前新增“✦ AI 解读这张发票 / ✦ Interpret this invoice”，详情读取成功后才出现，**只读，不收付款、不调整发票**。新范围 `tradeInvoice`（`documentId`；未知、他公司与期初导入项返回 404）。AI 只拿到白名单（方向、币种、各日期、现金折扣、未结状态与逾期天数、三单匹配结果、合计与剩余、收付款汇总、五类调整的次数与只计本发票的金额、前 10 行），**不含发票号、往来单位、订单号、产品、科目、税码与任何 id**。面板里按 Esc 只关闭面板；屏宽 ≥ 1180 px 时详情让出面板宽度并排显示。
- **长期股权投资（权益法）（FA-12，FAMA-30，D1042、D1044，[#788](https://github.com/lingshf/ai-native-erp/pull/788)）**：侧栏“总账与结账”组新增 `#/equity-method`，排在所得税费用与递延所得税之后。**只在浏览器里计算，不读公司账簿，不生成凭证。**输入初始投资成本、被投资单位可辨认净资产公允价值、持股比例（20.00–50.00）与被投资单位本年净利润、其他综合收益变动、宣告现金股利；结果给出初始计量（负商誉 / 商誉 / 无差额）、账面价值滚动、期末明细、本年损益影响、成本法对照和仅预览的分录；超额亏损以账面价值减至零为限、超出部分备查。样例 FA-12：应享份额 3,600,000.00，负商誉 600,000.00，期末账面价值 4,110,000.00，本年损益影响 1,200,000.00。说明见[总账](docs/user/ledger.md)。
- **长期股权投资页的 ✦ AI 解读**（#788）：新范围 `equityMethod`，只读；服务端用同一函数重算后再发给 AI，现金股利使账面价值在确认净损益前低于零时返回 `invalid` 且不调用 AI；演示 AI 是脚本输出，不是模型。
- **教学样例目录 24 → 27 行**：新增 FA-11、MA-15 与 FA-12，都是计算器样例，不占公司，一键生成仍是 3 家公司；“打开”预填计算器（`?sample=FA-11`、`?sample=MA-15`、`?sample=FA-12`）。
- **AI 解读范围总数 34 → 39**：新增 `deferredTax`、`jobCosting`、`equityMethod`（计算器范围）、`tradeQuoteList`、`tradeInvoice`（`grep -c 'kind: z.literal(' packages/core/src/contracts/ai-interpret.ts` 在 `1a46623e` 上输出 39，与 `4dadfeed` 的 38 相差的 1 个是 FAMA-30 的 `equityMethod`）。

### Changed

- **SPLIT-INVD-01**（[#781](https://github.com/lingshf/ai-native-erp/pull/781)）：`TradeInvoiceDetail.tsx` 由 387 行拆成 84 行的外壳加八个模块（对话框行为、详情查询、标签、正文与四节）。**无用户可见变化**，现有测试一行未改；为 AI-21 的 ✦ 按钮做准备。
- **发票详情读取函数**（#784）：读端点的读取体提为唯一的只读函数 `readInvoiceDetail`，页面与 AI 同源；对 HTTP 响应的影响以 #784 的测试为准，RC 未逐项核对。
- **`use-invoice-detail-dialog.ts`**（#784，D1039）：加 2 行 Esc 守卫，事件来自解读面板内时不关闭详情对话框；面板外按 Esc 仍关闭。

### Fixed

- 本版没有单独的缺陷修复条目。

### 已知限制

- **Demo**：窗口通过（`1a46623e`，31 个场景，62 张截图），记录见 [run-through](docs/demo/v0.35.0/run-through.md)。FA-12 本版不演示（见下）。其中英文 MA-14 比较表宽于视口，按产品设计在自己的滚动框内横向滚动，最右的买方列在截图里被裁掉，run-through §4 已披露。
- **截图场景缺口**：v0.34.0 遗留的 MA-14（D1028）与 AI-19 订单列表 ✦（D1030）、本版新增的 FA-11、MA-15、AI-20、AI-21 的场景已在本版 Demo 补齐（场景 26–31）；FA-12 场景仍无，留到 v0.36.0。
- **报价列表按全部报价统计**：AI-20 不随列表筛选变化（请求无参数）；见 #774。
- **FA-11 的范围**：不含可抵扣亏损结转、合并报表、长期股权投资、租赁与金融工具（D1024 把它们留在“以后再做”）。
- **FA-12 本版不演示**：FAMA-30 在 RC 之后合并（D1045），v0.35.0 的 Demo 脚本与截图不含 FA-12 场景，只把样例目录断言为 27 行；FA-12 的 Demo 留到 v0.36.0。FA-12 假设有重大影响或共同控制（持股 20 %–50 %，页面不判断）、取得时公允价值等于账面价值、无内部交易与减值、一个会计年度；不含增减资、处置与核算方法转换。
- **MA-15 的简化**：单一工厂预定分配率，分配基础为直接人工工时；期初无在产品与产成品；多分配或少分配差额全部转入销售成本（按比例分摊不在范围，见[管理会计](docs/user/management-accounting.md)）。
- **沿用**：R3-CHROME-CLOSE-01（D998）、Trade* “公司不在已加载页”提示、MA-3 样例测试偏慢、storage-admin 1 GiB 上限未测更大账套。

### 破坏性变化 / 升级影响（面向调用方）

本版**包含不兼容变更**（0.x 阶段 minor 可以，SemVer §4）。

- **`demo-textbook`**：路由枚举新增 `/deferred-tax`、`/management/job-costing` 与 `/equity-method`，目录由 24 行增至 27 行。按旧路由枚举严格解析响应的客户端会解析失败；假定固定 24 项的调用方（含契约测试）须更新。
- **`ai-interpret`**：请求联合类型新增五个成员：`deferredTax`（`inputs`）、`jobCosting`（`inputs`）、`equityMethod`（`inputs`）、`tradeQuoteList`（无参数）与 `tradeInvoice`（`documentId`）。既有合法请求与响应形状不变，旧请求不会失效；对请求联合做穷尽匹配的调用方须补上新成员；新请求多余字段返回 400。
- **包导出**：`@erp/core` 新增 6 个子路径（见上；FAMA-30 增加 `./contracts/equity-method` 与 `./contracts/equity-method-schema`）；新增导出本身不是破坏性变更。
- **没有数据库迁移，没有依赖变化**，已有账套无需操作。

### 测量（取自各 PR 正文，发布准备时没有重新测量；不同 base 的数字不可相加）

- **测量对象**：首屏入口 JS，masked gzip-9；方法：CI `Bundle measure`（`bundle-measure`）对比各 PR 的 base 与 head。
- #769（[run 48019718278](https://github.com/lingshf/ai-native-erp/actions/runs/48019718278)，base `90c65e1` → head `845954a`）：153,794 B → 153,902 B（+108 B）。
- #774（[run 48012330865](https://github.com/lingshf/ai-native-erp/actions/runs/48012330865)）：首屏 ±0（153,794 B）。
- #781：首屏相对 main ±0（153,902 B → 153,902 B）。
- #783（base `4c6e55c` → head `3ac903d`）：153,902 B → 153,954 B（+52 B）。
- #784（最终候选 head `a9e0d59`，[run 48032333793](https://github.com/lingshf/ai-native-erp/actions/runs/48032333793)，base `86e4d00`）：首屏 153,902 B，±0。
- 合入 main `4dadfeed` 后的终点没有重新测量；各 PR 的 base 不同，不能直接相加。

## [0.34.0] - 2026-12-08

> **状态：已发布。** tag `v0.34.0` → `917ef257f7bf758374fdcceb357bee6ec89eb6ae`（D1022 ③ 情形甲：窗口 SHA `bdf95786b96cf5ede26dfe7d5bed653006f9e995` 之后只有文档与 design 提交，产品代码与窗口 SHA 相同，`git diff --name-only bdf9578 917ef257 -- . ":(exclude)docs" ":(exclude)CHANGELOG.md" ":(exclude,glob)design/**/*.md"` 与对产品终点 `e797ad81` 的同一命令输出均为空；tag 打在日期 PR [#776](https://github.com/lingshf/ai-native-erp/pull/776) 的 squash 提交上），[GitHub Release](https://github.com/lingshf/ai-native-erp/releases/tag/v0.34.0)，发布日期 2026-12-08。Demo 窗口历经三次：前两次（`c7e0dfd`、`cdd25f4`）在场景 21 失败并按规则停手，第三次（`bdf9578`）全量干跑与正式 slot-run 均 exit 0，见 [实跑记录](docs/demo/v0.34.0/run-through.md)。
>
> **版本差异（D483）**：[v0.33.0..v0.34.0](https://github.com/lingshf/ai-native-erp/compare/v0.33.0..v0.34.0)（两点，tag 到 tag 的完整版本差异）334 files changed, 17154 insertions(+), 713 deletions(-)；[v0.33.0...v0.34.0](https://github.com/lingshf/ai-native-erp/compare/v0.33.0...v0.34.0)（三点，合并基对比）同为 334 files、+17154/−713，合并基 `d05e2d6ddce826f5b407fdc08fcba5dc9de9722f`（v0.33.0 的 tag 目标），所以两者相同；数字在 tag 目标上实算，两条链接已核对可打开。
>
> **版本号**：minor（0.33.0 → 0.34.0）：Sprint S47 的三个用户可见功能加 S48 的 AI-19（MA-14 转移定价、AI-17 报价 ✦ 解读、AI-18 发票列表 ✦ 解读、AI-19 订单列表 ✦ 解读，D1030）。**含面向调用方的不兼容变更**（`demo-textbook` 路由枚举、`ai-interpret` 请求联合类型各增加成员，见“破坏性变化 / 升级影响”；0.x 阶段 minor 可含不兼容变更）。范围起点是 v0.33.0 的 tag 目标 `d05e2d6`。
>
> **产品代码范围终点**：[#767](https://github.com/lingshf/ai-native-erp/pull/767)（AI-19）的 squash 提交 `e797ad81a96215c5953e5834881e564417cbc525`（D1030：原终点是 #762 的 `704535a404111d789307e9e708e161b3839c2298`，AI-19 在 RC 之后合并，经 TL 裁定纳入本版，并冻结 main 上的产品合并直到 tag）。其后的 #768（Demo 脚本）和本 RC 修订只改文档与 Demo 脚本。
>
> **迁移与依赖**：**没有新增迁移**，仍是 023–035：`git diff --name-status v0.33.0 ea3d162 -- packages/infra/migrations` 输出为空。**没有依赖变化**：`package.json` 与 `package-lock.json` 无改动；`packages/core/package.json` 只增加 1 个 `exports` 子路径（`./contracts/transfer-pricing`）。

### Added（用户可见）

- **转移定价（MA-14）**（FAMA-27，D1017，[#761](https://github.com/lingshf/ai-native-erp/pull/761)）：侧栏“管理会计”组新增 `#/management/transfer-pricing`（排在投资中心业绩评价之后，该组现有 14 个链接）。**只在浏览器里计算，不读账，不生成凭证。**卖方最低价 = 单位变动成本 + 机会成本（剩余产能不足时需让出外销的产量），买方最高价 = 外购价；页面给出协商区间、其对公司整体利润的影响，市价 / 成本加成 / 协商三种口径对买方、卖方、公司的影响，以及“目标不一致”提示。样例 MA-14：最低价 38.00、最高价 50.00，公司整体利润 +120,000.00；成本加成价 52.50 时卖方 +145,000.00、买方 −25,000.00；协商价 44.00 时买卖双方各 +60,000.00。
- **转移定价的 ✦ AI 解读**（#761）：新范围 `transferPricing`（七项计算器输入），只读；服务端用同一核心函数重算，多余字段返回 400。演示 AI 是脚本输出，不是模型。
- **销售报价详情的 ✦ AI 解读**（AI-17，D1012、D1015、D1016，[#754](https://github.com/lingshf/ai-native-erp/pull/754)）：报价详情标题行新增“✦ AI 解读这张报价 / ✦ Interpret this quote”，**只读，不转订单、不改报价**。新范围 `tradeQuote`（`quoteId`）：说明报价状态（有效 / 已过期 / 已转订单）、有效期与剩余天数、行数与合计、是否 AI 起草；已过期的报价说明不能再转订单；教学模式打开时再讲会计原理。AI 只拿到白名单（币种、日期、状态、合计、前 10 行的数量 / 单价 / 折扣 / 金额），**不发送报价号、客户、产品、税码或订单号**；未知或他公司报价返回 404。
- **发票列表的 ✦ AI 解读**（AI-18，D1021、D1023，[#762](https://github.com/lingshf/ai-native-erp/pull/762)）：发票列表卡片头新增“✦ AI 解读当前列表 / ✦ Interpret this list”，**只读，只发聚合**。新范围 `tradeInvoiceList`：只针对地址栏中已应用的筛选（方向、记账日期区间、往来单位；未点“应用”的输入不计入）；AI 拿到按方向 × 币种的张数、AI 起草张数、含税合计、未结 / 已结清 / 已冲销张数与冲销金额、未结余额及未到期与逾期 1–30、31–60、61–90、91+ 天分布，**不含单据号与往来单位**。币种（含本位币）超过 10 种时拒绝并提示收窄筛选；演示 AI 逐币种说明、不跨币种相加。金额全程整数分，不经过浮点数。
- **教学样例目录 23 → 24 行**：新增 MA-14，计算器样例，不占公司，一键生成仍是 3 家公司；“打开”预填计算器（`?sample=MA-14`）。
- **订单列表的 ✦ AI 解读**（AI-19，D1026，[#767](https://github.com/lingshf/ai-native-erp/pull/767)）：订单页订单列表 FastTab 内容区首行（筛选栏之上）新增“✦ AI 解读当前列表 / ✦ Interpret this list”，**只读，只发聚合**。新范围 `tradeOrderList`：只针对地址栏中已应用的筛选（方向、订单日期区间、往来单位、开票状态；未点“应用”的输入不计入）；AI 拿到按方向 × 币种的张数、AI 起草张数、行数、净额 / 税额 / 价税合计，以及未开票 / 部分开票 / 全部开票的张数与价税合计，**不含订单号、往来单位、行明细与逐张金额**；组内只有一张时合计就是该张订单的金额，面板写明。币种（含本位币）超过 10 种时拒绝（“范围过大”），不截断。教学模式打开时附带说明；390 px 下以覆盖层展示。**没有迁移。**
- **AI 解读范围总数 30 → 34**：新增 `transferPricing`（计算器范围）、`tradeQuote`、`tradeInvoiceList` 与 `tradeOrderList`（对象 / 列表范围）。

### Changed

- **SPLIT-INV-01**（[#755](https://github.com/lingshf/ai-native-erp/pull/755)）：`invoice-entry-commands.ts` 由 278 行拆成 32 行入口加四个模块（`invoice-entry-context`、`invoice-draft-commands`、`invoice-order-fill`、`invoice-post-commands`）。仅内部，无用户可见变化，首屏 ±0；顺带补了一个用例（删掉 L1 再加行得 L3；取消“放弃草稿”后草稿不变）。
- **`trade-invoice-open-items-fixture.ts`**（#762，D1021 偏差披露）：测试夹具里的未结项构造从 `trade-invoice-list-fixture.ts` 拆出，行为不变。
- **bench 工作流**（#754）：`.github/workflows/bench.yml` 新增报价解读 bench 步骤（只影响 CI）。

### Fixed

- 本版没有单独的缺陷修复条目。

### 已知限制

- **✦ 解读覆盖**：报价列表和发票详情仍没有 ✦ 解读（S48 候选）。
- **MA-14 转移定价（#761）无截图场景，下个 Demo 补**（D1028）：Demo 脚本的 25 个场景只覆盖 MA-13，目录行数断言为 24；补场景列为 S48 的 Demo 更新项。
- **AI-19 订单列表 ✦ 无截图场景**（D1030，比照 D1028）：Demo 的 25 个场景里没有订单列表的 ✦ 解读；补场景列为 S48 的 Demo 更新项。场景 21 的订单页会出现这个新按钮，但不解读它。
- **Demo 脚本选择器**：库存明细、报价区域名与演示回答措辞的选择器此前未经浏览器验证；第三次窗口（`bdf9578`）的全量干跑与正式 slot-run 均 exit 0，已由实跑验证（见 [实跑记录](docs/demo/v0.34.0/run-through.md)）。仍无截图场景的是 MA-14（D1028）与 AI-19 订单列表 ✦（D1030）。
- **演示 AI 措辞**：MA-14 零变化时演示回答写“持平”，页面写“不变”。
- **测试分片权重**：本版新增的测试文件权重是估计值，不是实测。
- **沿用**：R3-CHROME-CLOSE-01（D998）、Trade* “公司不在已加载页”提示、MA-3 样例测试偏慢、storage-admin 1 GiB 上限未测更大账套。

### 破坏性变化 / 升级影响（面向调用方）

本版**包含不兼容变更**（0.x 阶段 minor 可以，SemVer §4）。

- **`demo-textbook`**（#761）：路由枚举新增 `/management/transfer-pricing`，目录由 23 行增至 24 行。按旧路由枚举严格解析响应的客户端会解析失败；假定固定 23 项的调用方（含契约测试）须更新。
- **`ai-interpret`**：请求联合类型新增四个成员：`transferPricing`（`inputs`）、`tradeQuote`（`quoteId`）、`tradeInvoiceList`（可选 `party`、`side`、`from`、`to`）与 `tradeOrderList`（可选 `party`、`side`、`from`、`to`、`invoicing`）。既有合法请求与响应形状不变；新请求多余字段返回 400。
- **包导出**：`@erp/core` 新增 1 个子路径 `./contracts/transfer-pricing`。
- **没有数据库迁移，没有依赖变化**，已有账套无需操作。

### 测量（取自各 PR 正文，发布准备时没有重新测量；不同 base 的数字不可相加）

masked gzip-9；“预算”是 PR 正文所写限额，不是本版新承诺。

| 项 | 数字 | 预算 | 来源 PR |
| --- | --- | --- | --- |
| 首屏 | ±0（153,672） | ±0 | #754（AI-17），解读面板 +224 B |
| 首屏 | +122 B（153,672 → 153,794），路由合计 +18,692 B（其中 JS chunk +8,194 B，CSS +599 B） | ≤ +150 B；S47 上限 153,832 B | #761（MA-14） |
| 首屏 | ±0（153,794） | ±0；累计 ≤ 153,832 B | #762（AI-18），解读面板 +398 B（≤ +400），新 ✦ 按钮 chunk +953 B（≤ +1000） |
| 首屏 | ±0（153,794） | D454 视同 ±0；绝对值 ≤ 153,954 B | #767（AI-19）：bundle-measure run [48001684785](https://github.com/lingshf/ai-native-erp/actions/runs/48001684785)，base `c7e0dfd` → head `f687fbf`；`TradeOrders` 路由 +52 B（≤ +512），新 `order-list-interpret-button` chunk +382 B（≤ +400，路由 +965 B，≤ +1,000），共用解读面板 +230 B（≤ +400） |
| 报价解读 bench | p95 6.3 ms | ≤ 1,000 ms（实际门槛见 PR） | #754 |
| 订单列表解读 bench（最大无筛选场景） | p95 78.4 ms；其余场景 4.2–40.5 ms（查询计划见 PR 正文） | 见 PR 正文 | #767 |
| 发票列表解读 bench（10,000 张） | p95 4.6–45.9 ms（独占复跑，测量于最终受审提交 `53aad9c`，非合并终点重测） | ≤ 1,000 ms | #762 |

累计：首屏自 v0.33.0 的 153,672 B 到 153,794 B 共 +122 B（AI-19 ±0），在 S47 上限之内。AI-19 的首屏数字由其 CI 在 `c7e0dfd` base 上实测；main 终点没有重新测量。

### Docs / Design

- S47、S48 任务书、AI-17 / AI-18 / FAMA-27 / FAMA-28 / AI-19 任务书、决策 D1011–D1028、D1030（[S47](design/tasks/S47.md)、[S48](design/tasks/S48.md)）。
- 新增界面流程图：[transfer-pricing-flow](docs/flows/transfer-pricing-flow.md)、[quote-invoice-list-interpret-flow](docs/flows/quote-invoice-list-interpret-flow.md)；[ai-flow](docs/flows/ai-flow.md) 等已同步。
- 发布说明：[v0.34.0-release-notes](docs/release/v0.34.0-release-notes.md)。Demo 脚本、截图方案与 v0.33.0 Demo 证据见 `docs/demo/v0.34.0/`、`docs/demo/v0.33.0/`；本版 Demo 证据在实跑后另开 PR。首次窗口（SHA `c7e0dfd`）的浏览器干跑在场景 21 失败，修复见 #768，需新窗口重跑；该次干跑不是正式证据。

## [0.33.0] - 2026-12-07

> **状态：已发布。** tag `v0.33.0` → `d05e2d6ddce826f5b407fdc08fcba5dc9de9722f`（D1020），[GitHub Release](https://github.com/lingshf/ai-native-erp/releases/tag/v0.33.0)；#754（AI-17）不属于本版本，计入 v0.34.0。
>
> **版本差异（D483）**：[v0.32.0..v0.33.0](https://github.com/lingshf/ai-native-erp/compare/v0.32.0..v0.33.0)（两点）131 files changed, 6924 insertions(+), 523 deletions(-)；[v0.32.0...v0.33.0](https://github.com/lingshf/ai-native-erp/compare/v0.32.0...v0.33.0)（三点）131 files changed, 6924 insertions(+), 523 deletions(-)；合并基 `17e9df86a1e8c77a323c8c0d230118533d12edc5`（v0.32.0 的 tag 目标，两者相同）。
>
> **版本号**：minor（0.32.0 → 0.33.0）：Sprint S46 的两个用户可见功能（MA-13 投资中心业绩评价、订单 ✦ AI 解读）和一处命令行行为变化（storage-admin 固定堆上限）。**含面向调用方的不兼容变更**（`demo-textbook` 路由枚举、`ai-interpret` 请求联合类型各增加成员，见“破坏性变化 / 升级影响”；0.x 阶段 minor 可含不兼容变更）。范围起点是 v0.32.0 的 tag 目标 `17e9df86a1e8c77a323c8c0d230118533d12edc5`。
>
> **产品代码范围终点**：[#747](https://github.com/lingshf/ai-native-erp/pull/747)（AI-16）的 squash 提交 `f4648d11082c708c807c015730a5dd69c75ad570`，main 上该提交的 push Full 为绿（run [47975582616](https://github.com/lingshf/ai-native-erp/actions/runs/47975582616)，12/12 job success）。S46 的三项（IMPORT-RSS-01 是 S46 第 0 项）均已合并。终点到 tag 目标 `d05e2d6` 之间，`packages` 下只有 #753（WALK-SPLIT-01，只改测试）：`git log f4648d1..d05e2d6 -- packages` 仅此一条。
>
> **迁移与依赖**：**没有新增迁移**，仍是 023–035：`git diff --name-status v0.32.0 f4648d1 -- packages/infra/migrations` 输出为空。**没有依赖变化**：`package-lock.json` 无改动；`packages/core/package.json` 只增加 2 个 `exports` 子路径（`./contracts/investment-center`、`./contracts/trade-order-remaining`）。已 migrate 到 035 的账套无需操作。

### Added（用户可见）

- **投资中心业绩评价：投资报酬率与剩余收益（MA-13）**（FAMA-26，D1007，[#749](https://github.com/lingshf/ai-native-erp/pull/749)、[#750](https://github.com/lingshf/ai-native-erp/pull/750)）：侧栏“管理会计”组新增 `#/management/investment-center`（该组现有 13 个链接）。输入投资中心的销售收入、营业利润（亏损填负数）、平均经营资产、要求的最低报酬率，另有可选的新项目（投资额、项目营业利润；两项要么都填要么都空，否则报“项目输入不完整”）。没有“计算”按钮，结果随输入更新；**只计算，不读账，不生成凭证**。结果表“现状、项目、接受后与变化”给出销售利润率、资产周转率、营业利润、平均资产、投资报酬率（ROI）、要求报酬、剩余收益；只有 ROI（带符号的百分点）和剩余收益显示变化。两种决策（“按投资报酬率”“按剩余收益”）各用文字加图标显示，并仅在两个决定不同时显示一行“目标不一致”提示（⚠；没有填项目时不出项目决策）：项目回报率不低于要求（含等于）但低于中心现有 ROI（ROI 拒绝、剩余收益接受；等于要求时仍须低于现有 ROI），或低于要求但不低于现有 ROI（反向）。决策用未舍入值判断：接受后 ROI ≥ 现有 ROI 即接受（相等接受）；项目剩余收益 ≥ 0 即接受（0 接受）。显示取最接近的两位小数、恰好一半时远离 0，页面不要求你用显示值手算；舍入后相等而未舍入不等时，页面另加括号说明。样例 MA-13：中心销售收入 2,000,000.00、营业利润 200,000.00、平均资产 1,000,000.00、要求 15.00 %；项目投资 300,000.00、营业利润 54,000.00。现状 ROI 20.00 %；项目 ROI 18.00 %、剩余收益 9,000.00；接受后 ROI 19.54 %（−0.46）、剩余收益 59,000.00（+9,000.00）。按 ROI 拒绝、按剩余收益接受，目标不一致。
- **投资中心的 ✦ AI 解读**（FAMA-26，D1007，#749）：结果标题旁“让 AI 解读这次业绩评价”。范围 `investmentCenter`，只读：浏览器只发送输入，服务端用同一核心函数重算，多余字段返回 400；输入有错时按钮禁用并说明原因。演示 AI 引用现状 ROI、项目剩余收益、接受后 ROI，并说明“按 ROI 拒绝、按剩余收益接受”这一目标不一致；教学模式打开时再讲投资中心、ROI = 销售利润率 × 资产周转率（与 FA-5 杜邦分解相呼应）、剩余收益和只看比率的局限。
- **订单的 ✦ AI 解读**（AI-16，D1008、D1010，[#747](https://github.com/lingshf/ai-native-erp/pull/747)）：订单详情顶部新增“✦ AI 解读这张订单 / ✦ Interpret this order”，出现在“查询订单”结果和保存后的“已保存订单”两处；**只读，不开票、不改订单**。新范围 `tradeOrder`（`orderId`）：服务端读取订单，只发送白名单：方向（采购 / 销售）、币种、订单日期、价格含税、舍入方式、是否 AI 填入、净额 / 税额 / 价税合计、开票状态（未开票 / 部分 / 已开完）、行数，以及至多 10 行的行号、数量、单价、折扣 %、净额、税额、价税合计、已开票数量（已扣贷项）、已贷项数量、未开票数量；超出 10 行时带“省略行数”。**不发送订单号、伙伴、商品、税码、行 id、命令哈希、记录时间，也不发送发票与贷项的号码或 id**；未知订单或其他公司的订单返回 404。演示 AI 说明方向、价税合计、开票状态与各行未开票数量（如“第 1 行未开票 6；第 2 行未开票 5”），有贷项时提到贷项，超出 10 行时写“另有 N 行见页面表格”；教学模式打开时再解释订单本身不过账、开票才确认应收 / 应付与收入 / 存货、部分开票、含税与不含税价格。Esc 只关面板，焦点回到 ✦。按钮懒加载，首屏不变。
- **教学样例目录 22 → 23 行**：新增 MA-13，计算器样例，不占公司，一键生成仍是 3 家公司；“打开”预填计算器（`?sample=MA-13`，读取一次后从地址里去掉），页面上也有“载入教学样例 MA-13”按钮。
- **AI 解读范围总数 28 → 30**：新增 `investmentCenter`（计算器范围）与 `tradeOrder`（对象范围）。演示 AI 是脚本输出，不是模型。
- **storage-admin 固定堆上限**（IMPORT-RSS-01，D1002–D1004，[#743](https://github.com/lingshf/ai-native-erp/pull/743)）：命令行 `node scripts/storage-admin.mjs` 启动后自行重启一次，附加 `--max-old-space-size=1024`（1 GiB 老生代上限），调用者的参数与 `NODE_OPTIONS` 保持原样；实际堆上限与固定值不符时向 stderr 输出警告，退出码或信号照原样转发。旧账导入最后一个“交易核对”阶段的分页由 5000 改为默认的 1000。10 次 bench 峰值 375.5–394.1 MiB，低于 512 MiB 硬门。导入需要的堆超过固定值时进程以 V8 内存不足退出，可按迁移手册继续（见 [migration-runbook](docs/migration-runbook.md) §9）。更大账套所需的堆没有测过。

### Changed

- **CHECK-BOUND-01**（D1009，[#745](https://github.com/lingshf/ai-native-erp/pull/745)）：边界检查的数据拆到 `scripts/check-boundaries-data.mjs`，`check-boundaries.mjs` 由 277 行缩到 168 行。仅内部，无用户可见变化。
- **`orderLineRemaining`**（AI-16，#747）：订单行“未开票数量 = 数量 − 已开票数量”改为核心里的一个纯函数（`contracts/trade-order-remaining`），解读范围用 `orderLineRemaining`，订单页的开票数量显示用同源的 `orderLineRemainingMicros`；存储层复用的是同一文件里的 `tradeOrderInvoicingStatus`（开票状态），不是未开票数量函数；界面数字不变。订单解读的仓储读取次数与行数无关（测试断言；D1014）：本位币订单共 4 次（订单与已开票数量各 1 次，加公司、AI 来源 2 次固定元数据点查），外币订单共 5 次（另加 1 次币种点查）。

### Fixed

- 本版没有单独的缺陷修复条目。[#750](https://github.com/lingshf/ai-native-erp/pull/750) 只让 FAMA-09 慢速 GUI 用例按 23 个样例断言并覆盖 MA-13（仅测试）。

### 已知限制

- **订单以外的单据没有 ✦ 解读**：报价与发票列表仍没有“让 AI 解读”（AI-17 报价解读是 S47 候选，未实现，不在本版）。
- **storage-admin 堆上限**：1 GiB 是按现有基准账套定的，没有测过更大的账套；超出时 V8 内存不足退出，可断点续做，见迁移手册。
- **R3-CHROME-CLOSE-01（D998）**：满负载下 Windows 上 Chrome 关闭慢，`r3-dialogs` 的 `afterAll` 可能超时；按环境性问题记录，只影响测试。
- **Trade* 页面没有覆盖“公司不在已加载页”的提示**（沿用）。
- **MA-3 样例测试在高负载下可能仍然偏慢**（沿用）。
- **MA-13 的 ROI 与剩余收益可能给出相反结论**：这是教学内容（目标不一致），不是缺陷；页面有提示。

### 破坏性变化 / 升级影响（面向调用方）

本版**包含不兼容变更**（0.x 阶段 minor 可以，SemVer §4）。

- **`demo-textbook`**（#749）：路由枚举新增 `/management/investment-center`，目录由 22 行增至 23 行。按旧路由枚举严格解析响应的客户端会解析失败；假定固定 22 项的调用方（含契约测试）须更新。
- **`ai-interpret`**：请求联合类型新增两个成员：`investmentCenter`（`inputs`）与 `tradeOrder`（`orderId`）。既有合法请求与响应形状不变；新请求多余字段返回 400。
- **包导出**：`@erp/core` 新增 2 个子路径（见上）。
- **命令行**：`storage-admin` 会再启动一个子进程；依赖进程树或信号的外部脚本需知悉（退出码与信号照旧转发）。
- **没有数据库迁移，没有依赖变化**，已有账套无需操作。

### 测量（取自各 PR 正文，发布准备时没有重新测量；不同 base 的数字不可相加）

masked gzip-9；“预算”是 PR 正文所写限额，不是本版新承诺。

| 项 | 数字 | 预算 | 来源 PR / 平台 |
| --- | --- | --- | --- |
| 首屏 | 基线 153,549 B（v0.32.0 终点，#743 的 run 47966044523 实测） | S46 累计上限 153,699 B | #743 |
| 首屏 | +123 B（153,549 → 153,672） | ≤ +150 B | #749（MA-13），run 47972345798 |
| 首屏 | ±0（153,672） | ±0；累计 ≤ 153,699 B | #747（AI-16），run 47974863668，与 #749 之后基线 run 47974387372 数字相同 |
| 订单解读 bench | p95 约 11 ms | ≤ 1,000 ms | #747 / #748 |
| storage-admin 导入峰值 | 375.5–394.1 MiB（10 次） | ≤ 512 MiB 硬门 | #743 |

累计：首屏自 v0.32.0 的 153,549 B 到 153,672 B 共 +123 B，在 S46 上限之内。

### Docs / Design

- S46 任务书、S45 评审与回顾、S47 候选与 AI-17 任务书、决策 D1003–D1014（[S45](design/tasks/S45.md)、[S46](design/tasks/S46.md)、[#742](https://github.com/lingshf/ai-native-erp/pull/742)、[#744](https://github.com/lingshf/ai-native-erp/pull/744)、[#746](https://github.com/lingshf/ai-native-erp/pull/746)、[#748](https://github.com/lingshf/ai-native-erp/pull/748)）。
- 新增界面流程图：[investment-center-flow](docs/flows/investment-center-flow.md)、[order-interpret-flow](docs/flows/order-interpret-flow.md)；[ai-flow](docs/flows/ai-flow.md)、[teaching-samples-flow](docs/flows/teaching-samples-flow.md) 更新。用户文档：[管理会计](docs/user/management-accounting.md)（MA-13）、[贸易](docs/user/trade.md)（订单解读）、[AI 功能](docs/user/ai.md)、[界面指南](docs/user/ui-guide.md)。
- 发布说明：[v0.33.0-release-notes](docs/release/v0.33.0-release-notes.md)。Demo 计划见 `docs/demo/v0.33.0/`；Demo 证据在实跑后另开 PR。

## [0.32.0] - 2026-12-07

> **已发布**：tag `v0.32.0`（轻量 tag）打在 `17e9df86a1e8c77a323c8c0d230118533d12edc5`（[#741](https://github.com/lingshf/ai-native-erp/pull/741)，Demo 证据 PR 的 squash 提交，按 D21）。从 Demo 窗口 SHA `d0141806` 到该提交，`packages` 下没有改动。
>
> **版本号**：minor（0.31.0 → 0.32.0）：Sprint S44 与 S45 的新功能（FA-9、MA-11、MA-12、FA-10 四个教学计算器，凭证与库存明细的 ✦ AI 解读，侧栏“管理会计”组，应用栏不折行）。**含面向调用方的不兼容变更**（见“破坏性变化 / 升级影响”；0.x 阶段 minor 可含不兼容变更）。范围起点是 v0.31.0 的 tag 目标 `a41b313c20471277fdc61266ec41bb8cad4deb24`（tag 对象 `96c2bd3e4f062f3b8cf4453facfda9c8f7b1b3bc`）。
>
> **范围包含 S44 的已合并项**：v0.31.0 之后、S45 之前合并的 [#721](https://github.com/lingshf/ai-native-erp/pull/721)（FA-9）、[#719](https://github.com/lingshf/ai-native-erp/pull/719)（凭证 AI 解读）、[#725](https://github.com/lingshf/ai-native-erp/pull/725)（MA-11）、[#726](https://github.com/lingshf/ai-native-erp/pull/726)（侧栏分组）没有单独发版，随本版发布。S44 的 SPLIT-S44（[#718](https://github.com/lingshf/ai-native-erp/pull/718)）已在 v0.31.0 内。
>
> **产品代码范围终点**：[#732](https://github.com/lingshf/ai-native-erp/pull/732)（AI-15）的 squash 提交 `615f98ac277eecc173b0ef21d0b4a0b734a240f0`，main 上该提交的 push Full 为绿（run [47942834143](https://github.com/lingshf/ai-native-erp/actions/runs/47942834143)，12/12 分片 success）。终点之后到打 tag 前，main 上只允许文档提交；用 `git log 615f98ac277eecc173b0ef21d0b4a0b734a240f0..<tag 目标> -- packages` 核对，若有输出须在 Release 说明里列出例外。
>
> **迁移与依赖**：**没有新增迁移**，仍是 023–035：`git diff --name-status v0.31.0 615f98a -- packages/infra/migrations` 输出为空。**没有依赖变化**：`package-lock.json` 与各 `package.json` 的依赖字段无改动；`packages/core/package.json` 只增加 6 个 `exports` 子路径（`./application/fx-errors`、`./application/trade-inventory-repository`、`./contracts/inventory-write-down`、`./contracts/keep-or-drop`、`./contracts/product-mix`、`./contracts/profit-appropriation`）。已 migrate 到 035 的账套无需操作。

### Added（用户可见）

- **限制资源下的产品组合（MA-12）**（FAMA-24，D992、D993，[#731](https://github.com/lingshf/ai-native-erp/pull/731)）：侧栏“管理会计”组新增 `#/management/product-mix`。输入 1–8 个产品（名称、单价、单位变动成本、单位耗用约束资源的小时数、最大需求量）与可用产能、固定成本，边输入边算，**只计算，不读账，不生成凭证**。结果分四块：按单位资源边际贡献排序的表、生产计划（产量、用时、是否满足需求，文字加图标）、利润（总边际贡献、固定成本、利润、闲置产能、“下一产品每小时边际贡献（近似）”与“多一小时实际增加”）、与按单位边际贡献排序的利润对照（带符号差额；差额为负时提示整数产量下按资源排序不一定最优）。单位边际贡献不为正的产品标“不生产”。错误写在字段旁（`role="alert"`），有错误时 ✦ 不可用；390 px 下表格横向滚动、首列固定。样例 MA-12：C 500、A 240、B 0，总边际贡献 22,000.00、利润 10,000.00，按单位边际贡献排序利润 5,000.00，差额 +5,000.00。
- **利润分配与留存收益（FA-10）**（FAMA-25，D994，[#733](https://github.com/lingshf/ai-native-erp/pull/733)）：侧栏“总账与结账”组新增 `#/profit-appropriation`。八个输入（期初未分配利润、本年净利润、法定与任意盈余公积比例、法定公积上限占注册资本比例、法定盈余公积期初余额、注册资本、本年宣告现金股利）逐步显示：弥补以前年度亏损 → 提取基数 → 法定盈余公积（不超过距上限的余量）→ 任意盈余公积 → 可供分配 → 可供投资者分配 → 向投资者分配 → 期末未分配利润，另有**仅预览、不记账**的分录与会计原理。先法定后任意，每步四舍五入到分；提取基数 = max(0, 净利润 + min(0, 期初未分配))，法定受距上限余量（下限 0）限制，任意 = min(比例金额, 基数 − 法定)；股利超过 max(0, 可供投资者分配) 时报错（`dividends_exceed_distributable`），可供投资者分配为负时股利为 0 合法，该负余额结转（亏损年度本身不一定为负，如期初 100.00、亏损 20.00、股利 0 则期末 +80.00）；亏损年度不提取。样例 FA-10：基数 130,000.00、法定 13,000.00、任意 6,500.00、股利 60,000.00、期末未分配利润 50,500.00。**只计算，不读账，不生成凭证。**
- **存货跌价准备（FA-9）**（FAMA-22，D979，[#721](https://github.com/lingshf/ai-native-erp/pull/721)）：侧栏“贸易往来”新增 `#/inventory-write-down`。1–8 个存货项目，逐项算可变现净值、应有准备与本期计提 / 转回（▲ 计提、▼ 转回、— 无需调整，图标加文字），并与按总额比较的结果对照；可变现净值为负的行注明“减记以成本为限”；分录预览仅预览；页面注明美国准则不允许转回。样例 FA-9：合计成本 109,000.00、可变现净值 111,063.55、合计计提 2,836.45、期末账面价值 101,163.55。**只计算，不读库存台账，不生成凭证。**
- **亏损产品是否停产（MA-11）**（FAMA-23，D980，[#725](https://github.com/lingshf/ai-native-erp/pull/725)）：侧栏“管理会计”组新增 `#/management/keep-or-drop`。输入该产品的销售收入、变动成本、可避免的专属固定成本、分摊的共同固定成本，停产后腾出产能的收益，其余产品的营业利润。结果：产品损益（边际贡献 → 专属利润 → 营业利润，分摊行标“停产后仍发生”）、决定“继续生产 / 停产 / 无差别”（图标加文字）与停产影响、继续生产与停产两栏的公司利润。样例 MA-11：专属利润 50,562.50，营业利润 −24,437.50，决定继续生产；出租收益 60,000.00 时改为停产。**只计算，不读账，不生成凭证。**
- **侧栏“管理会计”组**（UI-15，D982，[#726](https://github.com/lingshf/ai-native-erp/pull/726)）：原“只读报表”组拆成两组：“只读报表”只留试算表；新组“管理会计 / Management accounting”依原顺序放本量利至亏损产品是否停产的 11 个链接（本版 MA-12 再追加一个，共 12 个）。链接顺序、文字与路由不变；读屏会读出新组名；窄屏横排导航外观不变。
- **凭证详情的 ✦ AI 解读**（AI-14，D981，[#719](https://github.com/lingshf/ai-native-erp/pull/719)）：已过账凭证详情的标题行新增“✦ AI 解读”（草稿、队列和回执区域不显示），只用键盘即可操作。新范围 `journalEntry`：服务端读取凭证并按科目汇总（按代码升序最多 40 个科目，其余计入省略数），凭证链列出产生本凭证的更正操作与其后续更正（最多 10 条，另报总数）。**不发送来源号、摘要、维度、外币明细，也不发送任何 id**；未知 id、其他公司的 id 和草稿 id 返回 404。演示 AI 只给中性的链长度，不逐条列出。
- **库存明细的 ✦ AI 解读**（AI-15，D995，[#732](https://github.com/lingshf/ai-native-erp/pull/732)）：库存台账里存货明细对话框的标题行新增“AI 解读这项存货 / Interpret this item”。新范围 `inventoryItem`：服务端发送币种、计价方法（FIFO）、截至查询日的结存（数量、金额、平均成本）、按收发类型的汇总、收发笔数与当前剩余的前 10 个成本层。**不发送产品代码与名称、任何 id 与单据号、外部单号、盘点号、往来单位、存货科目、逐笔明细**；未知或他公司产品返回 404。键盘：Tab 到按钮、Enter 打开；面板中按 Esc 只关闭面板，焦点回到 ✦，明细对话框仍然开着。视口 ≥ 1,180 px 时，开着面板的明细对话框给 420 px 宽的面板让出右侧（PANEL-01）；390 px 时面板覆盖在对话框上。
- **教学样例目录 18 → 22 行**：新增 FA-9、MA-11、MA-12、FA-10，都是计算器样例，不占公司，一键生成仍是 3 家公司；“打开”预填计算器（`?sample=`，读取一次后从地址里去掉），页面上也有“载入教学样例”按钮。
- **AI 解读新范围**：`inventoryWriteDown`、`keepOrDrop`、`productMix`、`profitAppropriation` 四个计算器范围（服务端用同一核心函数重算，请求夹带 `result` 或多余字段返回 400；有输入错误时按钮禁用），以及上面两个对象范围 `journalEntry`、`inventoryItem`。范围总数 22 → 28。演示 AI 是脚本输出，不是模型。

### Changed

- **应用栏不折行**（UI-16，D996、D1001，[#734](https://github.com/lingshf/ai-native-erp/pull/734)）：1440 px 与 1024 px（完整模式，中英文、红绿主题）下，“✦ Ask AI / ✦ 问 AI”始终单行，应用栏高度保持 36 px，页面无横溢（改前英文 1440 px 折成“✦ Ask / AI”，关闭了 v0.30.0 Demo 登记的该项观察）。公司名很长时，公司下拉框以省略号收缩（≥ 761 px），悬停显示完整的“代码 · 名称”（`title`）。761–1023 px 仍是 D968 图标模式；390 px 不变。仅 CSS 与 `title` 属性。
- **演示 AI 回答长度守卫覆盖全部 28 个范围**（AI-LEN-01，D990、D999，[#728](https://github.com/lingshf/ai-native-erp/pull/728)）：只有演示 AI 的文字变化，没有界面、schema 或迁移变化。报表（英文）措辞缩短；预算行、分部列、对账科目与外币币种的列表放不下时，回答只列放得下的项，并加“另有 N 项见页面表格 / N more in the table on the page”，合计仍按全部项计算；对账科目行改用分号连接。回答上限仍是 1,200 字符。
- **APP-ROUTES-01**（D991、D997，[#730](https://github.com/lingshf/ai-native-erp/pull/730)）：`App.tsx` 的懒加载注册、路由表、侧栏导航改成数据模块，外壳拆成小组件（`App.tsx` 794 → 77 行）。纯重构：路由集合、每页的 props、侧栏链接序列与 Tab 顺序不变（真实 Chrome 下 Tab 序列逐字相同，截图逐字节相同）。以后加一个页面只需在三个数据模块各加一行。
- **LEGACY-LOAD-01**（D986，[#729](https://github.com/lingshf/ai-native-erp/pull/729)）：旧账命令行（`read-legacy-ledger`、旧账对账、storage-admin backup / verify）与存储层改用窄子路径导入，冷启动更快（空闲时 `read-legacy-ledger --help` 约 850 → 135 ms）。无界面变化，没有改任何测试超时、没有加重试。
- **内部与测试**：#735 修复 #734 之后主分支 Full 变红（贸易冒烟扫描把公司下拉框的 `title` 当作未翻译文字，仅测试）；#736（D998）记录“满负载下 Chrome 关闭慢属环境性问题”，只写决定、不改代码。

### Fixed

- **#735**：见上，修复 #734 引入的测试扫描误报（[#735](https://github.com/lingshf/ai-native-erp/pull/735)）。
- **关闭的已知限制**：v0.31.0 登记的 LEGACY-LOAD-01（Windows 全量加载时部分 infra 测试可能超时）已由 #729 处理；窄屏按钮观察中“英文换行”一项由 UI-16 处理（见下“已知限制”对中文按钮的说明）。

### 已知限制

- **R3-CHROME-CLOSE-01（D998）**：满负载下 Windows 上 Chrome 关闭慢，`r3-dialogs` 的 `afterAll` 可能超时；按环境性问题记录，没有改代码，只影响测试。
- **Trade* 页面没有覆盖“公司不在已加载页”的提示**（沿用 v0.31.0）。
- **窄屏按钮观察**：v0.30.0 Demo 记录的“中文界面某个按钮被裁切”经 S45 复核，是截图时页面已滚动所致（UI-16 的 FA-7 滚动后截图确认“载入教学样例 FA-7”未被裁切），不是缺陷；英文换行由 UI-16 修复。
- **MA-3 样例测试在高负载下可能仍然偏慢**（沿用）。
- **整数产量下 MA-12 的资源排序法不一定最优**：这是教学内容而不是缺陷，页面有提示。

### 破坏性变化 / 升级影响（面向调用方）

本版**包含不兼容变更**。0.x 阶段 minor 版本可以包含不兼容变更（SemVer §4），所以版本号取 0.32.0。不兼容点集中在 `demo-textbook` 响应；其余是增量。

- **`demo-textbook`（主要不兼容点）**（#721、#725、#731、#733）：路由枚举新增 `/inventory-write-down`、`/management/keep-or-drop`、`/management/product-mix`、`/profit-appropriation`，目录由 18 行增至 22 行。按旧路由枚举严格解析响应的客户端会解析失败；假定固定 18 项的调用方（含契约测试）须更新。
- **`ai-interpret`**：请求联合类型新增六个成员：`inventoryWriteDown`、`keepOrDrop`、`productMix`、`profitAppropriation`（计算器输入）以及 `journalEntry`（`journalId`）、`inventoryItem`（`product`、可选 `asOf`）。既有合法请求与响应形状不变；新请求由服务端重算或读取，多余字段返回 400。
- **包导出**：`@erp/core` 新增 6 个子路径（见上）；内部导入改窄子路径不影响外部调用方。
- **没有数据库迁移，没有依赖变化**，已有账套无需操作。

### 测量（取自各 PR 正文，发布准备时没有重新测量；不同 base 的数字不可相加）

masked gzip-9；“预算”是 PR 正文所写限额，不是本版新承诺。平台按来源写在最后一列。

| 项 | 数字 | 预算 | 来源 PR / 平台 |
| --- | --- | --- | --- |
| 首屏 | +101 B（153,001 → 153,102） | ≤ +150 B；绝对 ≤ 153,429 | #721（FA-9） |
| 首屏 | ±0 | 同上 | #719（AI-14），Linux CI（run 47863094146） |
| 首屏 | +98 B（153,102 → 153,200） | ≤ +150 B | #725（MA-11），本机 Windows，Linux run 47866346508 数字一致 |
| 首屏 | +37 B（153,200 → 153,237） | ≤ +128 B（D982） | #726（UI-15），Linux CI（run 47868725807） |
| 首屏 | +133 B（153,237 → 153,370） | ≤ +160 B（D997） | #730（APP-ROUTES-01） |
| 首屏 | +87 B（153,370 → 153,457） | ≤ +150 B | #731（MA-12），run 47900360381 |
| 首屏 | +92 B（153,457 → 153,549） | ≤ +150 B；绝对 ≤ 153,729 B | #733（FA-10），Linux CI（run 47909727486） |
| 首屏 | ±0（153,549） | ≤ +128 B | #734（UI-16），Linux CI（run 47910576246） |
| 首屏 | ±0（153,549） | ±0 | #732（AI-15），Linux CI（run 47938849268） |
| 新路由 `ProfitAppropriation` | 17,988 B | 新增 | #733，Linux CI |
| 库存路由 `src/Inventory.tsx` | +134 B | ≤ +512 B | #732 |
| 共用解读面板路由 | +321 B（#732）；+383 B（#733） | ≤ +400 B | #732、#733；两者基线不同，不可相加 |
| 盘点两个路由 | +134 B | D1000（TL 裁定） | #732 |
| 应用栏样式（#734） | 路由与块 ≤ +25 B；`index.css` +9 B | ≤ +32 B / ≤ +16 B（D1001） | #734 |
| 凭证页路由 + 按钮 chunk | +290 B | ≤ +512 B | #719 |
| 凭证解读（2,000 行凭证）bench | p95 16.1 ms（本机）；CI 15.0 ms | ≤ 1,000 ms | #719 |
| 库存明细解读（10,000 笔）bench | p50 9.40 ms，p95 10.89 ms | ≤ 1,000 ms | #732，Linux（AMD EPYC，4 核，Node v26.13.1） |

累计：首屏自 v0.31.0 tag 目标 `a41b313`（153,001 B，见 #718）到 `615f98a`（153,549 B）共 +548 B，在 D988 的绝对上限 153,729 B 之内；这是把上表各项首屏数字按链式 base 相接得出的推算，不是对终点重新测量的结果。

### Docs / Design

- S44、S45 任务书与决策 D976–D1001（[S44](design/tasks/S44.md)、[S45](design/tasks/S45.md)）；[S43 评审与回顾](design/tasks/S43.md)（[#724](https://github.com/lingshf/ai-native-erp/pull/724)）。
- 新增界面流程图：[inventory-write-down-flow](docs/flows/inventory-write-down-flow.md)、[keep-or-drop-flow](docs/flows/keep-or-drop-flow.md)、[product-mix-flow](docs/flows/product-mix-flow.md)、[profit-appropriation-flow](docs/flows/profit-appropriation-flow.md)；[ai-flow](docs/flows/ai-flow.md) 增加凭证与库存明细解读两节；[teaching-samples-flow](docs/flows/teaching-samples-flow.md) 增加 22 行目录。用户文档：[库存与成本](docs/user/inventory.md)（FA-9、明细解读）、[总账](docs/user/ledger.md)（FA-10、凭证解读）、[管理会计](docs/user/management-accounting.md)（MA-11、MA-12、侧栏分组）、[AI 功能](docs/user/ai.md)、[界面指南](docs/user/ui-guide.md)。
- 发布说明：[v0.32.0-release-notes](docs/release/v0.32.0-release-notes.md)。Demo 计划见 `docs/demo/v0.32.0/`；Demo 证据在实跑后另开 PR。
## [0.31.0] - 2026-12-07

> **已发布**：tag `v0.31.0`（annotated，tag 对象 `96c2bd3e4f062f3b8cf4453facfda9c8f7b1b3bc`）打在 `a41b313c20471277fdc61266ec41bb8cad4deb24`（[#720](https://github.com/lingshf/ai-native-erp/pull/720) 的 squash 提交；Demo 窗口内发现缺陷后的修复，偏离 D21，TL 决定），不是 RC 的 `d43c97e`、Demo 计划的 `1d2c292`，也不是 `55bc75e`。`55bc75e` 之后到 tag 目标之间，除文档提交外只有 [#718](https://github.com/lingshf/ai-native-erp/pull/718)（S44 纯搬移拆分）与 #720 两处产品代码提交。
>
> **版本号**：minor（0.30.0 → 0.31.0）：Sprint S43 的新功能（FA-8、MA-10 两个计算器与 AI 解读）和若干界面修复，**含面向调用方的不兼容变更**（见“破坏性变化 / 升级影响”；0.x 阶段 minor 可含不兼容变更）。范围起点是 v0.30.0 的 tag 目标 `72eba6d5187ebdb5f423ff5f39049e36a95732d3`（tag 对象 `36d660f6df3a760459a625b18427e22ac28e50b3`）。
>
> **产品代码范围终点**：[#714](https://github.com/lingshf/ai-native-erp/pull/714)（WORKER-READY-01）的 squash 提交 `55bc75e41822635c5c8e7dc19fb8f33b99b745ce`，Full 为绿。S43 的 12 项全部合并。v0.30.0 与该终点之间有产品变更（见下文各条）；**终点之后**到打 tag 前，main 上只允许文档提交，产品代码与 `55bc75e` 相同，发布时用 `git diff 55bc75e41822635c5c8e7dc19fb8f33b99b745ce <tag 目标> -- packages` 核对。
>
> **迁移与依赖**：**没有新增迁移**，仍是 023–035：`git diff --name-status v0.30.0 55bc75e -- packages/infra/migrations` 输出为空。**没有依赖变化**：`package-lock.json` 与依赖字段无改动；`packages/core/package.json` 只增加 2 个 `exports` 子路径。已 migrate 到 035 的账套无需操作。

### Added（用户可见）

- **存货发出计价三法对照（FA-8）**（FAMA-20，D957、D958，[#694](https://github.com/lingshf/ai-native-erp/pull/694)）：侧栏“贸易往来”下新增 `#/inventory-costing`（“存货计价方法对照”）。输入期初数量与单价、本月 1–20 笔购入或发出、销售收入，边输入边算，**只在浏览器里计算，不读库存台账，不生成凭证**。并列显示先进先出、月末一次加权平均、移动加权平均三法的单位成本、发出成本、期末存货和毛利，标出最低与最高（文字，不只靠颜色）；每种方法可展开逐笔发出成本，并给出“仅预览，不记账”的分录预览。可供发出成本三法相同，各数字分别四舍五入一次，所以发出成本加期末存货与可供发出成本可能差 0.01（页面有说明）。输入错误写在字段旁；发出超过当时结存时在该行报错（`insufficient_stock`）；行数不在 1–20 返回 `movements_out_of_range`。样例数字：先进先出发出成本 39,350.00、月末加权平均 39,795.92（单价 53.06）、移动加权平均 39,500.69。
- **自制或外购决策（MA-10）**（FAMA-21，D957、D959，[#700](https://github.com/lingshf/ai-native-erp/pull/700)）：侧栏“只读报表”下新增 `#/management/make-or-buy`（“自制或外购决策”）。八项输入分“自制成本”“外购”“闲置产能”三块，边输入边算，**只计算，不读账，不生成凭证**。结果是相关成本表（自制与外购两列，每行写口径，不发生的写“不发生”）、决定（⚙ 自制 / 🛒 外购 / = 无差别，文字加符号）、差额（外购 − 自制）与最高可接受外购单价（四舍五入的约数），以及完全成本对照（分摊的共同固定成本标为无关成本）。有错误时隐藏结果并禁用 ✦ 按钮、写明原因。样例数字：自制相关成本 878,500.00，外购 858,000.00，差额 −20,500.00，决定外购，最高可接受外购单价 79.86。
- **教学样例目录 16 → 18 行**：FA-8 与 MA-10 是计算器样例，不占公司，一键生成仍是 3 家公司；“打开”预填计算器（`?sample=`，读取一次后从地址里去掉），页面上也有“载入教学样例”按钮。
- **AI 解读**：两个新页面各有只读的“✦ 让 AI 解读”（范围 `inventoryCosting`、`makeOrBuy`）。服务端用同一核心函数重算后交给 AI，上下文不含账簿数据；请求带 `result` 或多余字段返回 400。`inventoryCosting` 的 21–40 行返回“范围过大”，41 行返回 400。演示 AI 是脚本输出，不是模型。
- **公司页样例目录在公司确定前不再误导**（TBLINK-01，D960、D965，[#692](https://github.com/lingshf/ai-native-erp/pull/692)）：目标公司尚未确定时，目录里的“打开”是禁用按钮（文字保留，并由 `aria-describedby` 关联一句提示），确定后才变成带 `company=` 的链接。目录上方有三种状态：“正在加载公司…”（`role="status"`）；“地址中的公司 {code} 不存在”（`role="alert"`，带“选择公司”按钮，焦点移到顶栏公司选择）；加载失败时有“重试”。不会退回到 DEFAULT 或第一家公司。
- **地址里的公司尚未在已读页中找到时的提示**（COMPANY-SWITCHER-01，D966、D969，[#705](https://github.com/lingshf/ai-native-erp/pull/705)）：`?company=` 的公司在已读的公司页里还没找到、而仍有下一页（或读取失败）时——这个公司可能存在，也可能根本不存在，读完之前无法区分，不限定页码——顶栏切换器、公司页、预算与差异页显示“公司 X 不在已加载的页中”（`role="status"`）和“加载更多”按钮；读取下一页失败时显示“重试”，并按原游标重读。“找不到公司 X”只在全部页读完后才出现，中英文措辞统一。

### Changed

- **顶栏在 761–1179 px 宽度下不再溢出**（LAYOUT-01，D968，[#708](https://github.com/lingshf/ai-native-erp/pull/708)）：只改 CSS。紧凑顶栏的断点调到 ≤ 1023 px；761–1179 px 之间，偏好设置组先收缩（下限 64 px），再收缩公司选择（下限 120 px）。≥ 1180 px 没有变化。
- **WORKER-READY-01**（D975，[#714](https://github.com/lingshf/ai-native-erp/pull/714)）：写入线程在 schema 校验通过后就发 ready，再在后台加载 services；存储层四个文件改从 `@erp/core/application/storage` 导入 `StorageError`（同一个类）。内部变化，没有界面变化，线协议不变。异常路径（`workers/entry.ts`、`workers/executor.ts`）：schema 校验失败仍在启动时报错；ready 之后 services 装配失败时，**reader** 只让当前这次读失败，并被替换；**writer** 当下不会被替换：当前写和已排队的写都返回 `STORAGE_FAILURE`，writer 槽进入 failed；之后到来的写入会触发重启该槽（`executor.ts`）。这是 executor 层的行为，不是 HTTP 层的提前监听：CLI 的启动初始化写仍先于 `api.listen()`，所以 writer 装配失败时服务仍不能启动。#714 正文自报的成对测量（本地 Windows；对照变体，不是干净的 base，4 个存储文件用的是本 PR 的版本）：空闲时 writer 就绪 1094 → 550 ms，满负载时 5028 → 1669 ms；但 writer 首写完成在空闲时 1122 → 1146 ms、满负载时 5098 → 5773 ms，没有证实负载下首写等效或更快。
- **CHUNK-01**（D974，[#713](https://github.com/lingshf/ai-native-erp/pull/713)）：新增构建期 Vite 插件 `copyPerImporter`，共用的焦点 hook 源码只有一份，构建时每个路由块各打入一份副本。首屏 ±0，三条路由变小。无界面变化。
- **FLAKE-16 / FLAKE-17 / FLAKE-18 / TAXORDER-01 / LAUNCHER-SLOW-01**（[#701](https://github.com/lingshf/ai-native-erp/pull/701)、[#710](https://github.com/lingshf/ai-native-erp/pull/710)、[#712](https://github.com/lingshf/ai-native-erp/pull/712)、[#706](https://github.com/lingshf/ai-native-erp/pull/706)、[#709](https://github.com/lingshf/ai-native-erp/pull/709)）：测试稳定性；其中 #706、#709、#710、#712 只改测试，不影响运行时。

### Fixed

- **FA-7 与 MA-5…MA-9 的样例深链不再与键盘输入竞争**（FLAKE-16，D962，[#701](https://github.com/lingshf/ai-native-erp/pull/701)）：`?sample=` 的预填成为页面的初始状态，不再在副作用里覆盖用户的第一笔输入；MA-1、MA-2 不再在副作用里 `setInputs`；FA-7 “加一行”的焦点记录目标行序号。这关闭了 v0.30.0 登记的“FA-7 深链预填存在同类竞争风险”。
- **TAXORDER-01**（[#706](https://github.com/lingshf/ai-native-erp/pull/706)）：根因是在 `isolate:false` 下 `vi.mock("node:crypto")` 的作用域泄漏；仅测试。
- **LAUNCHER-SLOW-01**（[#709](https://github.com/lingshf/ai-native-erp/pull/709)）：启动器慢测的就绪等待改为轮询并快速失败；仅测试。
- 这三项（FLAKE-16、TAXORDER-01、LAUNCHER-SLOW-01）即 v0.30.0 “已知限制”中已登记的前三项。
- **FA-8 存货计价在英文界面下的演示解读不再报“AI returned an unusable response”**（v0.31.0 Demo 干跑场景 14，[#720](https://github.com/lingshf/ai-native-erp/pull/720)）：演示 AI 的英文模板加上教学模式的会计原理后约 1,690 字符，超过解读回答的 1,200 字符上限，被服务端按无效回答拒绝；中文不受影响。现精简英文措辞（数字与结论不变，上限不放宽），并顺带把 MA-9 特殊订单“无差别”样例的英文原理压到上限内（原 1,215 字符）。新增测试对 FA-6…FA-8、MA-7…MA-10 的样例与对照样例、FA-8 输入上界，逐一检查中英文教学模式回答都在上限内。

### 已知限制

- **LEGACY-LOAD-01**：Windows 上全量加载时部分 infra 测试可能超时（S43 候选 13），只影响测试，本版未修复。
- **Trade* 页面没有覆盖“公司不在已加载页”的提示**：COMPANY-SWITCHER-01 只覆盖顶栏切换器、公司页、预算与差异页；贸易类页面仍只按已加载的公司页判断。
- **窄屏按钮的观察**（Demo v0.30.0 记录，未修复）：英文界面某个按钮换行，中文界面某个按钮被裁切；见 `docs/demo/v0.30.0/run-through.md`。
- **MA-3 样例测试在高负载下可能仍然偏慢**（沿用 v0.30.0）：只影响测试耗时。

### 破坏性变化 / 升级影响（面向调用方）

本版**包含不兼容变更**。0.x 阶段 minor 版本可以包含不兼容变更（SemVer §4），所以版本号取 0.31.0。不兼容点集中在 `demo-textbook` 响应；其余是增量。

- **`demo-textbook`（主要不兼容点）**（#694、#700）：路由枚举新增 `/inventory-costing` 与 `/management/make-or-buy`，目录由 16 行增至 18 行。按旧路由枚举严格解析响应的客户端会解析失败；假定固定 16 项的调用方（含契约测试）须更新。
- **`ai-interpret`**（#694、#700）：请求联合类型新增成员 `inventoryCosting`（期初、行与收入）与 `makeOrBuy`（八项输入）。既有合法请求与响应形状不变；新请求由服务端重算，多余字段返回 400。
- **包导出**：`@erp/core` 新增 `./contracts/inventory-costing` 与 `./contracts/make-or-buy`。
- **没有数据库迁移，没有依赖变化**，已有账套无需操作。

### 测量（取自各 PR 正文，发布准备时没有重新测量；不同 base 的数字不可相加）

masked gzip-9；“预算”是 PR 正文所写限额，不是本版新承诺。平台按来源写在最后一列：#692、#694、#708 的正文写明 Linux CI；#700 取自 CI run 47747037380，正文未写平台；#705、#713 的正式报告是**本地 Windows**，不是 Linux。

| 项 | 数字 | 预算 | 来源 PR / 平台 |
| --- | --- | --- | --- |
| FA-8 首屏 | +70 B | ≤ +150 B | #694，Linux CI（run 47741610271） |
| FA-8 新路由合计 | 18,161 B | ≤ 20,480 B | #694，Linux CI（run 47741610271 的新 head；较早 head 的 18,015 B 已被取代） |
| MA-10 首屏 | +88 B | ≤ +150 B | #700，CI run 47747037380（正文未写平台） |
| MA-10 新路由 | 16,081 B | — | #700，同上 |
| 公司页路由（TBLINK-01） | +712 B | ≤ +768 B（D965） | #692，Linux CI（run 47741785623） |
| 首屏（COMPANY-SWITCHER-01） | −2 B | S43 首屏上限 153,273 B | #705，**本地 Windows**（官方 bundle-measure） |
| 首屏（LAYOUT-01） | 0 | 同上 | #708，Linux CI（run 47760693376）；合并后 push Full 为 run 47762653779 |
| 首屏（CHUNK-01） | 0 | 同上 | #713，**本地 Windows**，命令见 #713 正文 |
| LAYOUT-01 的 `index.css` | +54 B | ≤ +160 B | #708，Linux CI |
### Docs / Design

- S43 任务书与决策 D954–D975（[S43](design/tasks/S43.md)）。
- 新增界面流程图：[inventory-costing-flow](docs/flows/inventory-costing-flow.md)、[make-or-buy-flow](docs/flows/make-or-buy-flow.md)；teaching-samples-flow 增加 18 行目录与公司状态一节。用户文档：[库存与成本](docs/user/inventory.md)“存货计价方法对照（FA-8）”、[管理会计](docs/user/management-accounting.md)“自制或外购决策”、[教学样例](docs/user/teaching-samples.md)、[AI 助手](docs/user/ai.md)。
- 发布说明：[v0.31.0-release-notes](docs/release/v0.31.0-release-notes.md)。Demo 计划与证据将在 `docs/demo/v0.31.0/`，不在本 RC PR 内。

## [0.30.0] - 2026-12-06

> **已发布**：tag `v0.30.0`（annotated，tag 对象 `36d660f6df3a760459a625b18427e22ac28e50b3`）指向 [#691](https://github.com/lingshf/ai-native-erp/pull/691)（Demo 计划）合并后的 main squash 提交 `72eba6d5187ebdb5f423ff5f39049e36a95732d3`（含 RC 文档 [#690](https://github.com/lingshf/ai-native-erp/pull/690)）；[GitHub Release v0.30.0](https://github.com/lingshf/ai-native-erp/releases/tag/v0.30.0)。产品代码与 `bffa684` 相同，其后只有文档提交。Demo 已在该提交上于 D964 窗口经 slot-run 单次实跑（端口 4474，exit 0，26 张截图）；此前一次 D442 窗口的正式运行因外部进程被中止，作为失败记录保留；证据见 [#695](https://github.com/lingshf/ai-native-erp/pull/695)，合并后位于 `docs/demo/v0.30.0/run-through.md`。
>
> **版本号**：minor（0.29.0 → 0.30.0）：Sprint S42 的新功能（FA-7、MA-9 两个计算器与 AI 解读），**含面向调用方的不兼容变更**（见“破坏性变化 / 升级影响”；0.x 阶段 minor 可含不兼容变更）。范围起点是 v0.29.0 的 tag 目标 `735c214617d10d493462a6ab8e34a3a7464b21e1`。
>
> **产品代码范围终点**：[#688](https://github.com/lingshf/ai-native-erp/pull/688) 的 squash 提交（FLAKE-14），短 SHA `bffa684`（发布前用 `git rev-parse` 固定为 40 位）；规划 PR [#689](https://github.com/lingshf/ai-native-erp/pull/689) 合并为 `7aa0bac`，只改文档，该提交的 main Full 为绿。
>
> **迁移与依赖**：**没有新增迁移**，仍是 023–035：`git diff --name-status v0.29.0 7aa0bac -- packages/infra/migrations` 输出为空。**没有依赖变化**：`package-lock.json` 无改动；`packages/core/package.json` 只增加 2 个 `exports` 子路径。已 migrate 到 035 的账套无需操作。

### Added（用户可见）

- **坏账准备（账龄分析法）计算器（FA-7）**（FAMA-18，D943–D948，[#680](https://github.com/lingshf/ai-native-erp/pull/680)）：侧栏“总账与结账”下新增 `#/bad-debt-allowance`。输入 1–8 个账龄组（名称、应收余额、损失率）和调整前坏账准备余额（借方余额填负数），边输入边算：各组估计损失、应有余额、**本期计提 / 转回 / 无需调整**（文字加金额）、分录预览（借 信用减值损失 贷 坏账准备；转回相反；仅预览）、应收账款账面价值与准备比例（零应收时“不适用”）。**只计算，不读账簿与账龄表，不生成凭证**；教学模式开启时有教学提示与会计原理。
- **特殊订单决策（MA-9）**（FAMA-19，D945–D949，[#686](https://github.com/lingshf/ai-native-erp/pull/686)）：侧栏“只读报表”下新增 `#/management/special-order`。输入正常经营五项和特殊订单三项，得到五行差量表（差量收入、变动成本、专属成本、机会成本、差量利润）、“✓ 接受 / ✗ 拒绝 / = 无差别”的决定、最低可接受单价（四舍五入的约数，不是门槛）和利润对照（固定成本标“无关成本”）；订单超出剩余产能时提示挤占的正常销量。**只计算，不读账，不生成凭证**。
- **教学样例目录 14 → 16 行**：FA-7 与 MA-9 是计算器样例，不占公司，一键生成仍是 3 家公司；“打开”预填计算器（`?sample=`，读取一次后从地址里去掉），页面上也有“载入教学样例”按钮。样例数字：FA-7 本期计提 3,405.78；MA-9 差量利润 −3,000.00，拒绝。
- **AI 解读**：两个新页面各有只读的“✦ 让 AI 解读”（范围 `badDebtAllowance`、`specialOrder`）。请求外层带 `company` 与 `month`，`scope.inputs` 只含计算器输入；交给 AI 的上下文不含账簿数据（服务端用同一核心函数重算）；有输入错误时按钮禁用并说明原因。演示 AI 是脚本输出，不是模型。

### Changed

- **FLAKE-14**（D952、D953，[#688](https://github.com/lingshf/ai-native-erp/pull/688)）：worker 读取线程先发出 ready，再在后台加载 services；写入线程不变。正常路径没有界面变化，线协议不变，目的是让 MA-3 所在测试分片的并行 worker 启动不再被 CPU 挤压；同时重新平衡分片权重。#688 记录：最终 head 上 12 对 base/head 成对静默运行，MA-3 用例 head 12/12 次不超过 7 s（最慢 5,391 ms），head−base 中位数 −1,755 ms；这些数字取自 PR 正文，发布准备时没有重新测量。**异常路径有差异**：reader 已就绪后装配失败时，当前请求收到 `STORAGE_FAILURE`，executor 更换该 reader，其他排队的读继续；关闭期间不启动替代 worker（`workers/executor.ts`，`workers.test.ts`）。
- **FLAKE-13**（[#685](https://github.com/lingshf/ai-native-erp/pull/685)）：resolve-ref 测试启动的 git 子进程减半（52 → 26），脚本改用 `for-each-ref`。内部，没有用户可见变化。
- 公司页样例目录 14 → 16 行，教学走查慢测增加 FA-7 与 MA-9 段（测试，不影响运行时）。

### Fixed

- **银行存款余额调节表的样例深链不再与键盘输入竞争**（FLAKE-15，D951，[#687](https://github.com/lingshf/ai-native-erp/pull/687)，D953 的焦点修复在 #688）：`#/bank-reconciliation?sample=FA-6` 的预填改为页面的第一个状态。此前在较慢的机器上，按“加一行”后焦点可能落在样例第 2 项上，键盘用户输入的内容可能覆盖该项备注；现在焦点待办记录目标行号，只在对应行聚焦。

### 已知限制

- **FA-7 的深链预填存在同类竞争风险**：`?sample=FA-7` 仍用与 FA-6 修复前相同的预填 / 焦点写法，已登记为 S43 候选 FLAKE-16（P1，可能是产品缺陷，见 [S42 任务书](design/tasks/S42.md)）；本版**没有**修复它。慢机器上打开样例后立刻键盘输入，可能出现与 FA-6 修复前相同的现象。
- **MA-3 样例测试在高负载下可能仍然偏慢**：FLAKE-14 在静默环境下 12/12 通过，但 CI 或开发机负载高时没有保证；这只影响测试耗时，不影响产品行为。
- **TAXORDER-01：测试顺序依赖**：特殊分片或特定执行顺序下可能触发测试隔离问题，不是已证实的产品缺陷（见 [S42 任务书](design/tasks/S42.md) 与 #688“已知问题”），本版未修复。
- **`legacy-launcher.slow` 慢测在 FLAKE-14 的 base 上就失败**，与本版改动无关，已登记为 S43 待查候选 LAUNCHER-SLOW-01（P2）。

### 破坏性变化 / 升级影响（面向调用方）

本版**包含不兼容变更**。0.x 阶段 minor 版本可以包含不兼容变更（SemVer §4），所以版本号取 0.30.0。不兼容点集中在 `demo-textbook` 响应；其余是增量。

- **`demo-textbook`（主要不兼容点）**（#680、#686）：路由枚举新增 `/bad-debt-allowance` 与 `/management/special-order`，目录由 14 行增至 16 行。按旧路由枚举严格解析响应的客户端会解析失败；假定固定 14 项的调用方（含契约测试）须更新。
- **`ai-interpret`**（#680、#686）：请求联合类型新增成员 `badDebtAllowance`（含 `buckets` 与 `existingAllowance`）与 `specialOrder`（八项输入）。既有合法请求与响应形状不变，旧请求不受影响；只有要处理新 scope 值的调用方才需扩充 scope 处理。新请求由服务端重算，多余字段返回 400。
- **包导出**：`@erp/core` 新增 `./contracts/bad-debt-allowance` 与 `./contracts/special-order`。
- **没有数据库迁移，没有依赖变化**，已有账套无需操作。证据：`git diff --stat v0.29.0 7aa0bac -- packages/core/src/contracts packages/core/package.json` 核对契约与导出。

### 测量（取自各 PR 正文，发布准备时没有重新测量；不同 base 的数字不可相加）

Linux `bundle-measure`，masked gzip-9；“预算”是 PR 正文所写限额，不是本版新承诺。

| 项 | 数字 | 预算 | 来源 PR |
| --- | --- | --- | --- |
| FA-7 首屏 | +106 B | ≤ +120 B | #680 |
| FA-7 新路由 `BadDebtAllowance.tsx` | 16,456 B | ≤ 20,480 B | #680 |
| FA-7 公司页 / 解读面板 | +20 B / +269 B | 见 #680 正文 | #680 |
| MA-9 首屏 | +89 B（与 FA-7 累计 +195 B） | ≤ +150 B（累计 ≤ +270 B） | #686，run 47615193771、47615197353 |
| MA-9 新路由合计 | 16,140 B | ≤ 20,480 B | #686 |
| 解读面板共享 JS | +379 B（累计 648 B） | ≤ +400 B | #686 |

FLAKE-14 的耗时数字见上文“Changed”，取自 #688 正文自报。

### Docs / Design

- S42 任务书与决策 D943–D956（[S42](design/tasks/S42.md)；S43 计划见 [S43](design/tasks/S43.md)）。
- 新增界面流程图：[bad-debt-allowance-flow](docs/flows/bad-debt-allowance-flow.md)、[special-order-flow](docs/flows/special-order-flow.md)；teaching-samples-flow 增加 16 行目录一节。用户文档：[总账](docs/user/ledger.md)“坏账准备（账龄分析法）（FA-7）”、[管理会计](docs/user/management-accounting.md)“特殊订单决策”、[AI](docs/user/ai.md)、[教学样例](docs/user/teaching-samples.md)。
- 发布说明：[v0.30.0-release-notes](docs/release/v0.30.0-release-notes.md)；Demo 计划与证据：`docs/demo/v0.30.0/`。
## [0.29.0] - 2026-12-05

> **已发布**：tag `v0.29.0`（annotated，tag 对象 `7e2e17a1250b50757b4ebd551ab704931ac70aa4`）指向 [#678](https://github.com/lingshf/ai-native-erp/pull/678) 合并后的 main squash 提交 `735c214617d10d493462a6ab8e34a3a7464b21e1`，含 PANEL-01（[#679](https://github.com/lingshf/ai-native-erp/pull/679)）与 hotfix（[#681](https://github.com/lingshf/ai-native-erp/pull/681)）；[GitHub Release v0.29.0](https://github.com/lingshf/ai-native-erp/releases/tag/v0.29.0)。#678 之后 main 的产品代码不在 v0.29.0 内：#680（`601cc9f`，FAMA-18，FA-7 坏账准备）的产品代码将随下一版本发布，不属于 v0.29.0；其余为文档提交。
>
> **版本号**：minor（0.28.0 → 0.29.0）：Sprint S41 的新功能，**含面向调用方的不兼容变更**（见“破坏性变化 / 升级影响”；0.x 阶段 minor 可含不兼容变更）。范围起点是 v0.28.0 的 tag 目标 `c72580d615f7d41faa80c2fce614c3893ee58091`。
>
> **产品代码范围终点（基线）**固定为 40 位 SHA `b5cb8069137c50218bf5cf24c0a74084b57660f9`（[#681](https://github.com/lingshf/ai-native-erp/pull/681)，hotfix；该提交的 main Full [47602010980](https://github.com/lingshf/ai-native-erp/actions/runs/47602010980) 为绿）。此前的基线是 `101dd8f`（[#669](https://github.com/lingshf/ai-native-erp/pull/669)，FLAKE-12），因 PANEL-01 的面板让位和顶栏收缩是用户可见修复，TL 把终点移到 #681。`git log --first-parent --oneline c72580d..b5cb806` 输出 13 个提交：文档提交 #667（S41 任务书）、#668、#672、#671、#673（v0.28.0 Demo 与横幅）、#675（S40 回顾）、#677（S42 任务书）、#676（本版发布候选）；产品提交 #670、#674、#669、#679、#681。Demo 脚本 PR #678 合并后只增加文档。
>
> **版本差异（D483）**：两点、三点对比的文件数以 tag 之后核验为准（旧的 `c72580d..101dd8f` 的 162 个文件已不含 #679、#681，不再沿用）；合并基是 v0.28.0 的 tag 目标 `c72580d`。发布后的 [v0.28.0..v0.29.0](https://github.com/lingshf/ai-native-erp/compare/v0.28.0..v0.29.0) 与 [v0.28.0...v0.29.0](https://github.com/lingshf/ai-native-erp/compare/v0.28.0...v0.29.0) 在 tag 之前无法访问。
>
> **迁移与依赖**：**没有新增迁移**，仍是 023–035：`git diff --name-status c72580d b5cb806 -- packages/infra/migrations` 输出为空。**没有依赖变化**：`package.json`、`package-lock.json` 无改动；`packages/core/package.json` 只增加 2 个 `exports` 子路径。已 migrate 到 035 的账套无需操作。

### Added（用户可见）

- **银行存款余额调节表（FA-6）**（FAMA-16，D935、D936，[#670](https://github.com/lingshf/ai-native-erp/pull/670)）：侧栏“总账与结账”下新增 `#/bank-reconciliation`。输入日记账余额、对账单余额和四张未达账项表（银行已收企业未收、银行已付企业未付、企业已收银行未收、企业已付银行未付），每张 0–10 行；边输入边算，输出企业、银行两栏的调节结果，并判定“已平衡”或“仍有差额 X”。**只计算，不读账簿，不生成凭证。**教学模式下有教学提示和“会计原理”（初级教材的口径与 OpenStax 的做法）。窄屏（390 px）两栏上下排列，未达账项表在自己的框里横向滚动。
- **分步法（约当产量）计算器（MA-8）**（FAMA-17，D934–D940，[#674](https://github.com/lingshf/ai-native-erp/pull/674)）：侧栏“只读报表”下新增 `#/management/process-costing`。输入月初在产品、本月生产、本月成本九项，对照加权平均法与先进先出法的约当产量、单位成本、完工产品成本与月末在产品成本及差额；先进先出法在完工少于月初在产品时显示“不适用”及原因，零完工时平均单位成本显示“本月无完工产品，不适用”。**只计算，不读账，不生成凭证。**
- **教学样例目录增至 14 行**：FA-6 与 MA-8 是计算器样例，不占公司，一键生成仍是 3 家公司；“打开”预填计算器（`?sample=`，读取一次后从地址里去掉），页面上也有“载入教学样例”按钮。
- **FA-3、FA-4 直达现金流量表，FA-5 直达一月比率分析**（D936，#670）：这三个样例的“打开”直接进入账簿报表页对应视图并选好 2026-01，不再经过试算表，也不用手动改期间或视图。其余 9 个样例的链接不变。（v0.28.0 里 FA-5 落在最新月份，核对时须改选 2026-01，这一条不再需要。）
- **AI 解读**：两个新页面各有只读的“✦ 让 AI 解读”（范围 `bankReconciliation`、`processCosting`）。请求外层带 `company` 与 `month`，`scope.inputs` 只含计算器输入；交给 AI 的上下文不含账簿数据（服务端用同一核心函数重算）；有输入错误时按钮禁用并说明原因。演示 AI 是脚本输出，不是模型。

### Changed

- **启动执行器的线程少加载模块**（FLAKE-12，D934–D940，[#669](https://github.com/lingshf/ai-native-erp/pull/669)）：写入 worker 与迁移读取线程改为按子路径导入 `@erp/core/contracts/*`，不再加载 contracts 总入口。内部重构，**没有用户可见变化**；新增守卫测试 `worker-module-graph.test.ts`，断言这两类线程既不导入也不加载总入口。另有 23 个 infra 文件改为从 `@erp/core/application/storage` 导入。
- 公司页样例目录 12 → 14 行；FA-4 的 GUI 走查改为只用键盘（Tab + Enter 打开样例并断言落地 hash 与下拉框的值），FA-3、FA-5 同样，新增 FA-6 与 MA-8 段（测试，不影响运行时）。

### Fixed

- **AI 解读面板不再盖住数值列**（PANEL-01，D947，[#679](https://github.com/lingshf/ai-native-erp/pull/679)）：视口 ≥ 1,180 px 时，打开 ✦ AI 解读面板后主内容让出面板的 420 px，FA-5 比率表和 MA-8 对照表的数值列在面板左侧完整可见；收起面板即恢复原宽度。< 1,180 px（1,179 / 1,024 / 390）保持原样，面板覆盖内容，Esc 与“收起”仍把焦点还给 ✦。只改版面，无数据、无契约变化。
- **顶栏的“当前公司”下拉框可收缩**（[#681](https://github.com/lingshf/ai-native-erp/pull/681)，PANEL-01 的 hotfix）：所有宽度下都允许它收缩，长公司名由下拉框自行截断，标签不换行。原先英文界面在 Linux 字体下 1,440 px 会让顶栏溢出视口 23 px（“Show teaching explanations” 被挤出），该问题早已存在，由 PANEL-01 新增的页面溢出断言首次抓到。

### 已知限制

- **MA-3 样例测试在负载下偶尔超过 7 s**：FAMA-17 使 MA-3 所在测试分片由 63 增至 69 个文件；FLAKE-12 的 AC4 按 D942、D942a 改判为“相对 base 无回归”（10 对不带计时的运行，差值中位数 +325 ms，限额 +326 ms，以 1 ms 之差通过；把更早的 2 对一并计入 12 对则不通过）。绝对 7 s 目标转为后续 FLAKE 条目（D942；FLAKE-12 任务书与 #669 正文称 FLAKE-14，该编号已登记在 S42 任务书 design/tasks/FLAKE-13-14-test-timeouts.md），门槛没有放宽，测试超时仍是 10,000 ms。详见 [FLAKE-12 任务书](design/tasks/FLAKE-12-worker-contracts-barrel.md)。

### 破坏性变化 / 升级影响（面向调用方）

本版**包含不兼容变更**。0.x 阶段 minor 版本可以包含不兼容变更（SemVer §4），所以版本号取 0.29.0。契约都是 `z.strictObject`，按旧形状严格解析的客户端会失败。

- **`ai-interpret`**（#670、#674）：请求新增两个范围 `bankReconciliation` 与 `processCosting`（各只含 `inputs`，服务端重算，多余字段返回 400）。旧客户端遇到未知范围按“不支持”处理。
- **`demo-textbook`**（#670）：样例的 `view` 字段由只允许 `"ratios"` 改为 `"ratios"` 或 `"cash-flow"`；路由枚举新增 `/bank-reconciliation` 与 `/management/process-costing`；目录由 12 行增至 14 行（若契约测试按 12 行断言须更新）；FA-3、FA-4 的 `route` 由 `/reports` 变为 `/ledger-reports` 并带 `view=cash-flow`。
- **包导出**：`@erp/core` 新增 `./contracts/bank-reconciliation` 与 `./contracts/process-costing`。FLAKE-12 没有改 `core/package.json` 与边界检查；它让 worker 线程用已有的子路径，所以直接导入 contracts 总入口的外部代码不受影响，但 worker 线程不再经总入口加载（对外无行为变化）。
- **没有数据库迁移，没有依赖变化**，已有账套无需操作。证据：`git diff --stat c72580d b5cb806 -- packages/core/src/contracts packages/core/package.json` 核对契约与导出。

### 测量（取自各 PR 正文，发布准备时没有重新测量；不同 base 的数字不可相加）

Linux `bundle-measure`，masked gzip-9；“预算”是 PR 正文所写限额，不是本版新承诺。

| 项 | 数字 | 预算 | 来源 PR | base → head 与 run |
| --- | --- | --- | --- | --- |
| FA-6 首屏 | +111 B | ≤ +120 B | #670 | c45cddc → b1623be，run 47490632054 |
| FA-6 新路由 | 16,253 B | ≤ 20,480 B | #670 | c45cddc → b1623be，run 47490632054 |
| FA-6 / MA-8 新路由在 101dd8f 上的绝对值（PANEL-01 之前） | 16,291 B / 17,493 B | ≤ 20,480 B | S42 规划重测 | 101dd8f，Bundle measure run 47596614129（base 与 head 都是 101dd8f，各路由 Δ 为 0 只是自比较，只取绝对值） |
| FA-6 公司页 / 解读面板 | +42 B / +185 B | ≤ +128 B / ≤ +400 B | #670 | c45cddc → b1623be，run 47490632054 |
| MA-8 首屏 | +95 B | ≤ +120 B | #674（FAMA-17 单独） | 8bc9a70 → 67d5788，run 47499271319 |
| MA-8 新路由 | 17,493 B（chunk 7,270 + CSS 579） | ≤ 20,480 B | #674 | 同上 |
| MA-8 解读面板 | +245 B | ≤ +400 B | #674 | 同上 |
| FA-6 与 MA-8 累计：首屏 / 解读面板 / 公司页 | +206 B / +430 B / +42 B | ≤ +240 B / ≤ +800 B / ≤ +128 B | #674 | e975f01 → 67d5788，run 47499300836 |
| FLAKE-12 各路由 gzip 变化 | 0 | 无 | #669 | 2274d3a → 5628a02，run 47502805944（只含 FLAKE-12，不含 MA-8） |

PANEL-01 的 CSS 打包增量（#679 正文：base 5f61f51 → head cff21aa，run 47598948870）和 #681 的改动没有在本版重新测量，不列数字，见 #679 正文的表。

FLAKE-12 的 worker 模块文件数和启动耗时只见于 #669 正文自报，没有绑定确切测量修订和回执，本版不列具体数字，也不构成承诺。启动耗时的测量方式是同一机器、每次新进程，base 与 head 各 5 次交替，每次在该进程中测 `SqliteExecutor.create` → close。

### Docs / Design

- S41 任务书与决策 D934–D942（[S41](design/tasks/S41.md)；FAMA-16 与 FAMA-17 的任务书 [FAMA-16-17](design/tasks/FAMA-16-17-teaching-samples-4.md)；[FLAKE-12 任务书](design/tasks/FLAKE-12-worker-contracts-barrel.md)）；S40 Sprint 评审与回顾（[#675](https://github.com/lingshf/ai-native-erp/pull/675)）；v0.28.0 Demo 脚本修复 D941、D941a（[#668](https://github.com/lingshf/ai-native-erp/pull/668)、[#672](https://github.com/lingshf/ai-native-erp/pull/672)）、Demo 证据（[#671](https://github.com/lingshf/ai-native-erp/pull/671)）与“已发布”横幅（[#673](https://github.com/lingshf/ai-native-erp/pull/673)）。
- 新增界面流程图：[bank-reconciliation-flow](docs/flows/bank-reconciliation-flow.md)、[process-costing-flow](docs/flows/process-costing-flow.md)；cash-flow-indirect-flow 与 teaching-samples-flow 随 #670 更新。用户文档：[总账](docs/user/ledger.md)“银行存款余额调节表（FA-6）”、[管理会计](docs/user/management-accounting.md)“分步法（约当产量）”、[教学样例与公司](docs/user/teaching-samples.md)、[AI 功能](docs/user/ai.md)。
- v0.29.0 的 Demo 已在 D442 窗口内于 `735c214617d10d493462a6ab8e34a3a7464b21e1` 上经 slot-run 单次实跑（端口 4471，exit 0，22 张），见 `docs/demo/v0.29.0/run-through.md`；偏差与观察逐项记在其中。

## [0.28.0] - 2026-12-05

> **已发布**：tag `v0.28.0`（annotated，tag 对象 `1b53c9e32ae9a2925906cb5b6d26abed57150dda`）打在 `c72580d615f7d41faa80c2fce614c3893ee58091`（[#666](https://github.com/lingshf/ai-native-erp/pull/666) 的 squash 提交，D21；main Full [47487384415](https://github.com/lingshf/ai-native-erp/actions/runs/47487384415) 为绿），GitHub Release [v0.28.0](https://github.com/lingshf/ai-native-erp/releases/tag/v0.28.0) 发布于 2026-12-05。Demo 证据在 [#671](https://github.com/lingshf/ai-native-erp/pull/671)（`2274d3a`，tag 之后）。S40 的 3 项都已合并。
>
> **版本差异（D483）**：两点 [v0.27.0..v0.28.0](https://github.com/lingshf/ai-native-erp/compare/v0.27.0..v0.28.0) 与三点 [v0.27.0...v0.28.0](https://github.com/lingshf/ai-native-erp/compare/v0.27.0...v0.28.0) 的合并基预期是旧 tag 提交 `dfba669f0e1162ea6399d0c0853c7cf5513635dc`，两者应相同。产品基线 `e975f01` 的候选计数：两点与三点都是 117 个文件，merge-base 即 `dfba669`；本 RC PR 会再增加文档文件，squash 后、打 tag 前用 `git diff --shortstat` 复核，打 tag 后以 tag 对比为准。链接在打 tag 前无法访问。
>
> **版本号**：minor（0.27.0 → 0.28.0）：Sprint S40 的新功能，**含面向调用方的不兼容变更**（见“破坏性变化 / 升级影响”；0.x 阶段 minor 可含不兼容变更）。范围起点是 v0.27.0 的 tag 目标 `dfba669f0e1162ea6399d0c0853c7cf5513635dc`。
>
> **产品代码范围终点（基线）**固定为 40 位 SHA `e975f01c0f752d4e655d80613ab4a5ba4dbe0d53`（[#665](https://github.com/lingshf/ai-native-erp/pull/665)，FAMA-15；该提交的 main Full 为绿，run [47485201565](https://github.com/lingshf/ai-native-erp/actions/runs/47485201565)）。`git rev-list --first-parent --count dfba669..e975f01` 输出 `8`：#658、#660、#659、#661（只改文档或测试）、#662（S40 任务书）、#664、#663、#665。本日期 PR 的 head 另行记录，与基线不同。
>
> **迁移与依赖**：**没有新增迁移**，仍是 023–035：`git diff --name-status dfba669 e975f01 -- packages/infra/migrations` 输出为空。**依赖变化：`packages/infra` 移除 `kysely` 0.29.8**（FLAKE-11，[#663](https://github.com/lingshf/ai-native-erp/pull/663)；`package-lock.json` 同步，`scripts/check-boundaries.mjs` 随之修改）。`packages/core/package.json` 增加 3 个 `exports` 子路径：`./contracts/financial-ratios`、`./contracts/financial-ratios-context`、`./contracts/activity-costing`。

### Added（用户可见）

- **FA-5 财务比率与杜邦分析**（FAMA-14，D922、D926，[#664](https://github.com/lingshf/ai-native-erp/pull/664)）：总账报表“报表”下拉新增“比率分析”视图。11 个比率分三组：偿债能力（流动比率、速动比率、资产负债率）、盈利能力（毛利率、净利率、总资产收益率、净资产收益率）、营运能力（存货周转率、应收周转率、总资产周转率、权益乘数）；另有杜邦块：净资产收益率 = 净利率 × 总资产周转率 × 权益乘数（按未取整因子计算）。比率“不适用”只在它自己的分母 ≤ 0 时出现；流动负债按全部负债口径（教学简化）；周转率按当月计算，不年化。结账后阶段不发请求，显示提示和“切换到调整后”按钮。
- **MA-7 作业成本法对照计算器**（FAMA-15，D923、D933，[#665](https://github.com/lingshf/ai-native-erp/pull/665)）：新页面 `#/management/activity-costing`（侧栏在资本预算之后）。1–10 个产品、1–10 项作业，输入作业成本池与各产品的动因量，实时计算（无“计算”按钮）；输出作业分配率表、与传统工时法的单位成本对照，并判定“传统法低估 / 高估 / 持平”。工时合计为 0 时传统法“不适用”；某项动因合计为 0 写在该作业名下报错。不读账、不生成凭证。
- **教学样例目录增至 12 行**：新增 FA-5（复用 FA-2 的公司，宿主 TBnn+1）和 MA-7（计算器样例）；一键生成仍是 3 家公司。FA-5 的“打开”落在报表页最新月份，FA-2 已有二月，核对时须改选 2026-01。
- **AI 解读**：总账报表“比率分析”可用“✦ 解读”；MA-7 页新增“让 AI 解读这组对照”（有输入错误时置灰）。MA-7 的演示 AI 回答不超过 1,200 字；产品多于 2 个时点名低估最多与高估最多的产品，无极值时引用首行示例。演示 AI 是脚本输出，不是模型。

### Changed

- **启动更快**（FLAKE-11，D925、D930–D932，[#663](https://github.com/lingshf/ai-native-erp/pull/663)）：写入与读取 worker 并发启动，Kysely 换成仓库内的 `SqliteHandle`（`sqlite-handle.ts` 134 行含空行，锁与事务语义不变）。应用启动略快（定性说明：#663 的耗时数字没有固定的测量 head，所以不在此给出）；worker 加载的模块 672 → 426。测试超时仍是 10,000 ms，没有放宽。FLAKE-11 起因是 MA-3 样例测试在并行分片中超时；后续候选：让 worker 与迁移路径不再加载 zod 与契约总入口（约 120 个文件）。
- 两个取整工具 `fixed` / `roundedUnits` 从 `capital-budgeting-exact.ts` 移到新的 `contracts/exact-decimal.ts`（内部重构，行为不变）。

### Fixed

- 管理会计用户文档：MA-7 点名说明补充“无极值时引用首行示例”（评审遗留的非阻塞项）。

### 破坏性变化 / 升级影响（面向调用方）

本版**包含不兼容变更**。0.x 阶段 minor 版本可以包含不兼容变更（SemVer §4），所以版本号取 0.28.0。契约都是 `z.strictObject`，按旧形状严格解析的客户端会失败。

- **`ai-interpret`**（[#664](https://github.com/lingshf/ai-native-erp/pull/664)、[#665](https://github.com/lingshf/ai-native-erp/pull/665)）：新增范围 `activityCosting`（只含 `inputs`，服务端重算，多余字段返回 400）；浏览器发给 `/ai/interpret` 的请求仍是 `statements` 范围、请求模式不变；服务端额外生成固定键 `ratios` 交给 AI 适配器（结账后阶段为显式 `null`），不是请求或响应的新字段。旧客户端遇到未知范围按“不支持”处理。
- **`demo-textbook`**：样例模式新增可选字段 `view`（只允许 `"ratios"`）；目录路由枚举新增 `/ledger-reports` 与 `/management/activity-costing`；目录由 10 行增至 12 行（若契约测试按 10 行断言须更新）。
- **报表**：没有 `reportSchema` 或端点变化，比率视图复用 `balance-sheet` 种类。
- **依赖与包导出**：移除 `kysely`（直接 `import "kysely"` 的外部代码须自带依赖）；`core` 新增 3 个 `exports` 子路径。
- 证据：`git diff --stat dfba669 e975f01 -- packages/core/src/contracts` 核对契约文件。没有数据库迁移，已有账套无需操作。

### 测量（取自各 PR 正文，发布准备时没有重新测量；不同 base 的数字不可相加）

均为 Linux `bundle-measure`，masked gzip-9；“预算”是 PR 正文所写限额，不是本版新承诺。

| 项 | 数字 | 预算 | 来源 PR | base → head 与 run |
| --- | --- | --- | --- | --- |
| FA-5 总账报表路由 | +3,243 B | ≤ +3,300 B（D926 ⑦ 修订） | #664 | 22a5d1c → c18c81c，run 47473068543 |
| FA-5 首屏 | +52 B | ≤ +64 B | #664 | 同上 |
| FA-5 资本预算路由 / 公司页 / 解读面板 | +103 B / +44 B / +112 B | 各见 #664 | #664 | 同上 |
| MA-7 首屏 | +85 B | ≤ +120 B | #665（FAMA-15 单独） | b517af3 → ea8e5b3，run 47481469677 |
| MA-7 新路由 | 17,237 B | ≤ 20,480 B | #665 | 同上 |
| MA-7 解读面板 | +213 B | ≤ +400 B | #665 | 同上 |
| FA-5 与 MA-7 累计：解读面板 / 首屏 | +325 B（≤ +550 B）/ +137 B | 见 #665 | #665 | e5d23b5 → 3f0d4e2，run 47481197270（ea8e5b3 只改 CSS） |
| FLAKE-11 worker 模块数 | 672 → 426（计数，不是耗时） | 无 | #663 | #663 正文的前后对照；启动耗时没有固定测量 head，本说明不给耗时数字 |

测试数量不在此列：#665 初版报告的 81 个新测试在最终 head 又有增加，本说明不引用；以各 PR 的 CI 为准。
### Docs / Design

- S40 任务书与决策 D921–D926、D933（[S40](design/tasks/S40.md)）；FLAKE-11 决策 D930–D932（[任务书](design/tasks/FLAKE-11-ma3-allocation-timeout.md)）；v0.27.0 “已发布”横幅、Sprint 评审与回顾（[#661](https://github.com/lingshf/ai-native-erp/pull/661)）、Demo 正式跑证据与 D919（[#659](https://github.com/lingshf/ai-native-erp/pull/659)）、D920（[#660](https://github.com/lingshf/ai-native-erp/pull/660)）。v0.28.0 的 Demo 计划与脚本草稿见 [docs/demo/v0.28.0](docs/demo/v0.28.0/README.md)（**尚未实跑**，需 D442 时段）。
- 新增界面流程图：[ratio-analysis-flow](docs/flows/ratio-analysis-flow.md)、[activity-costing-flow](docs/flows/activity-costing-flow.md)；更新 teaching-samples-flow、ai-flow。
## [0.27.0] - 2026-12-04

> **已发布**：tag `v0.27.0`（annotated，tag 对象 `22467a7239a7e28cbf1a18be11dbf0b63a8ebbf3`）打在 `dfba669f0e1162ea6399d0c0853c7cf5513635dc`（[#657](https://github.com/lingshf/ai-native-erp/pull/657) 的 squash 提交，位于 main；该提交的 main Full [47459018330](https://github.com/lingshf/ai-native-erp/actions/runs/47459018330) 为绿）。GitHub Release：[v0.27.0](https://github.com/lingshf/ai-native-erp/releases/tag/v0.27.0)。发布日 2026-12-04。**产品等价**：与产品基线 `18f73dd` 相比只有根目录 `CHANGELOG.md`、`docs/`、`design/` 变化。tag 之后的文档提交（[#659](https://github.com/lingshf/ai-native-erp/pull/659) Demo 证据，`e5d23b5`；本小 PR）不改变 tag。
>
> **版本差异（D483）**：[v0.26.0..v0.27.0](https://github.com/lingshf/ai-native-erp/compare/v0.26.0..v0.27.0) 与 [v0.26.0...v0.27.0](https://github.com/lingshf/ai-native-erp/compare/v0.26.0...v0.27.0) 两点、三点都是 148 个文件；合并基就是旧 tag 提交 `fe98a49ff2cc35f796f6bce54ddd4a2e9673134e`（v0.26.0 的 tag 目标），所以两者相同。链接已可访问（发布后核验）。仅产品基线 `18f73dd` 是 138 个文件。
>
> **版本号**：minor（0.26.0 → 0.27.0）：Sprint S39 的新功能，**含面向调用方的不兼容变更**（见下“破坏性变化 / 升级影响”；0.x 阶段 minor 可含不兼容变更），无新迁移。范围起点是 v0.26.0 的 tag 目标 `fe98a49ff2cc35f796f6bce54ddd4a2e9673134e`（[#650](https://github.com/lingshf/ai-native-erp/pull/650)）。
>
> **产品代码范围终点（基线）**固定为完整 SHA `18f73dd51f20577ec19de3d8fd39f3cc74fc8215`（[#656](https://github.com/lingshf/ai-native-erp/pull/656)，FOCUS-03；该提交的 main Full 为绿，run [47457456274](https://github.com/lingshf/ai-native-erp/actions/runs/47457456274)，其中 unit shard 2（[job 145474412739](https://github.com/lingshf/ai-native-erp/actions/runs/47457456274/job/145474412739)）首跑失败，重跑通过，该偶发已登记 FLAKE-10）。`git rev-list --first-parent --count fe98a49..18f73dd` 输出 `6`：#652（只改文档，v0.26.0 横幅与回顾）、#651、#653、#654、#655、#656。本日期 PR 的 head 另行记录，与基线不同。
>
> **迁移与依赖**：**没有新增迁移**，仍是 023–035：`git diff --name-status fe98a49 18f73dd -- packages/infra/migrations` 输出为空；已 migrate 到 035 的账套无需操作。没有依赖变化：`package.json`、`package-lock.json` 无改动；`packages/core/package.json` 只增加 3 个 `exports` 子路径（`./contracts/flexible-budget`、`./contracts/capital-budgeting`、`./contracts/ai-interpret-request`），不改依赖。

### Added（用户可见）

**教学样例补全到 10 个（FAMA-11、FAMA-12、FAMA-13，D902–D905、D910–D913；见[教学样例与公司](docs/user/teaching-samples.md)、[管理会计](docs/user/management-accounting.md)、[总账与结账](docs/user/ledger.md)；流程图 [budget-calculators-flow](docs/flows/budget-calculators-flow.md)、[cash-flow-indirect-flow](docs/flows/cash-flow-indirect-flow.md)、[teaching-samples-flow](docs/flows/teaching-samples-flow.md)）**

- **MA-5 弹性预算**（`#/management/flexible-budget`）：14 项输入，实际 / 弹性预算 / 静态预算对比表与四项制造费用差异表，有利 / 不利 / 持平判定；只在浏览器计算，不读账、不生成凭证；带教学说明与“载入教学样例 MA-5”，“✦ 让 AI 解读这些差异”由服务端重算后解读（FAMA-12，[#651](https://github.com/lingshf/ai-native-erp/pull/651)）。
- **MA-6 资本预算**（`#/management/capital-budgeting`）：净现值、内含报酬率、现值指数、静态与折现回收期，1–30 年现金流；IRR 不适用时写明原因；只在浏览器计算；“让 AI 解读这项投资”（FAMA-13，[#653](https://github.com/lingshf/ai-native-erp/pull/653)）。评审后修正：IRR 的显示以半点处的精确净现值符号判断，并修正端点情形。
- **FA-4 现金流量表补充资料（间接法）**：现金流量表下新增“将净利润调节为经营活动现金流量”，与直接法并列核对，差额只可能来自未分类凭证（出现警告与清单链接）；“✦ AI 解读”引用调节过程。教学样例目录现为 10 行，FA-4 的宿主是 FA-1 的 TBnn 公司，一键生成仍是 3 家公司（FAMA-11，[#654](https://github.com/lingshf/ai-native-erp/pull/654)；无迁移）。

**AI 功能（AI-13、FOCUS-03，D906、D914–D916、D907、D917、D918；见 [AI 功能](docs/user/ai.md)、[ai-flow](docs/flows/ai-flow.md)）**

AI 仍然只给候选或文字，不写业务数据。

- **命令栏支持付款与收款核销候选**：如“收到客户 C 货款 2,000”生成核销候选卡（按到期日先后全额核销，最后一张可部分核销，不取折扣），“填入核销（不保存）”跳到核销页并预填；保存、过账、冲销、撤销核销返回“不支持”，请在核销页操作；只有核销金额需要读到第 51 个未结项才够时（范围过大）、金额超过未结合计、单号重复或不存在、小数位过多等返回“无效”并说明原因；前 50 项已够时仍生成候选（AI-13，[#655](https://github.com/lingshf/ai-native-erp/pull/655)）。**这改变了 AI-07 的行为**：此前付款与收款会跳转到核销页，现在生成候选（见“破坏性变化”）。
- **解读面板键盘与读屏焦点**（FOCUS-03，[#656](https://github.com/lingshf/ai-native-erp/pull/656)）：键盘用户发送后焦点移到“取消”（此前落到 `body`），成功后移到答案（`article`，以其标题通过 `aria-labelledby` 命名），无效或 503 时回到输入框且错误提示保留，取消时回到“发送”；处理中面板带 `aria-busy="true"`；等待期间用户把焦点移出面板，面板不抢回。打开与关闭行为不变。只改 `interpret-panel.tsx` 与测试，无新依赖（D917）；解读面板 chunk +302 B 是一次性例外（D918）。

### Fixed（用户可见）

- **测试隔离**：`packages/web/test/setup.ts` 在每个测试前清空待接收的 AI 交接，消除跨文件泄漏（#654，只影响测试，用户无感）。

### Changed

- 演示 AI 的核销脚本、`ai-interpret` 的 `flexibleBudget` / `capitalBudget` 范围由服务端重算并拒绝多余字段（D903、D904、D911）。用户可见内容见上。

### 破坏性变化 / 升级影响（面向调用方）

本版**包含不兼容变更**。项目处于 0.x 初始开发阶段，minor 版本可以包含不兼容变更（SemVer §4），因此版本号取 0.27.0。契约都是 `z.strictObject`，按旧形状严格解析的客户端会失败。

- **`ai-intent`（[#655](https://github.com/lingshf/ai-native-erp/pull/655)，`packages/core/src/contracts/ai-intent.ts`）**：
  - **HTTP 行为**：`unsupported.reason` 过去和现在都是本地化文本，不是机器原因码，这一点没有变；变化是付款与收款提示不再返回 `unsupported`，改为新的 `settlement` 候选（`status: "candidate"`，`kind: "settlement"`，含 `target.page = tradeSettlements`、`command`、`previewOnly: ["paymentId"]`、`lines`、`preview`）。
  - 候选种类枚举新增 `settlement`；问题项 `params` 在原有对象之外允许 `{ total }`。
  - **源码兼容性**（只影响直接引用 `core` 导出的代码）：导出常量 `aiIntentRedirects` 的键 `settlement` 更名为 `settlementWorkflow`（保存 / 过账 / 冲销 / 撤销核销）；引用旧键的代码需改名。
  - 迁移：旧客户端把未知候选种类按“不支持”处理；`params` 按联合类型读取。
- **`reports`（[#654](https://github.com/lingshf/ai-native-erp/pull/654)）**：现金流量表响应新增必填 `cashFlow.indirect`（`basisStage`、`netIncome`、`nonOperatingPnl`、`nonCashAdjustments`、`workingCapital`、`operating`、`directOperating`、`difference`）。严格解析旧形状的客户端会因未知字段失败；迁移：容忍新字段。
- **`ai-interpret`（[#651](https://github.com/lingshf/ai-native-erp/pull/651)、[#653](https://github.com/lingshf/ai-native-erp/pull/653)）**：新增范围 `flexibleBudget`、`capitalBudget`（只含 `inputs`，服务端重算，带多余字段返回 400）；旧客户端遇到未知范围按“不支持”处理。
- **`demo-textbook`（[#651](https://github.com/lingshf/ai-native-erp/pull/651)）**：目录路由新增 `/management/flexible-budget`、`/management/capital-budgeting`；样例目录由 7 行增至 10 行（若契约测试按 7 行断言须更新）。
- 证据：`git diff --stat fe98a49 18f73dd -- packages/core/src/contracts` 列出 12 个文件（含 `openapi/ai-assistant.ts`；#656 只改 web，契约不变）。没有数据库迁移，已有账套无需操作。

### Docs / Design

- S39 任务书与决策 D901–D918（[S39](design/tasks/S39.md)）；v0.26.0 “已发布”横幅、Sprint 评审与回顾（[#652](https://github.com/lingshf/ai-native-erp/pull/652)）。v0.27.0 的 Demo 计划、脚本与正式单次实跑记录见 [docs/demo/v0.27.0](docs/demo/v0.27.0/README.md)（有偏差，D919 接受，[#659](https://github.com/lingshf/ai-native-erp/pull/659)；无录像）；S39 Sprint 评审与回顾见 [S39](design/tasks/S39.md)。

## [0.26.0] - 2026-12-04

> **版本差异（D483）**：两点 [v0.25.0..v0.26.0](https://github.com/lingshf/ai-native-erp/compare/v0.25.0..v0.26.0) 与三点 [v0.25.0...v0.26.0](https://github.com/lingshf/ai-native-erp/compare/v0.25.0...v0.26.0) 都是 240 个文件；合并基就是旧 tag 提交 `2d4b97c1acaad9320f4f3b05e7f29bc2b54be8f0`（v0.25.0 的 tag 目标），所以两者相同。链接在打 tag 前无法访问；插入行数等细节见[发布说明](docs/release/v0.26.0-release-notes.md)。
>
> **已发布**：tag `v0.26.0`（annotated，tag 对象 `d3296ad4337289a39788fc546f0ce2ea8210f751`）打在 `fe98a49ff2cc35f796f6bce54ddd4a2e9673134e`（[#650](https://github.com/lingshf/ai-native-erp/pull/650) 的 squash 提交，位于 main；该提交的 main Full 为绿，run [47425563471](https://github.com/lingshf/ai-native-erp/actions/runs/47425563471)）。发布日 2026-12-04。Release：<https://github.com/lingshf/ai-native-erp/releases/tag/v0.26.0>。**产品等价**：产品代码范围终点是 `99e0fdd`；与 RC 提交 `b2fd1b1` 相比，只有 `docs/`、`design/` 变化，Demo 复跑脚本在 `docs/demo/v0.26.0/scripts/`。Demo 正式单次 capture 通过、有偏差，见 [run-through](docs/demo/v0.26.0/run-through.md) 与决定 D909（[S38](design/tasks/S38.md)）；Sprint 评审与回顾在同一 run-through 的 §11–§12。
>
> **版本号**：minor（0.25.0 → 0.26.0）：Sprint S38 的新功能，**含面向调用方的不兼容变更**（见下“破坏性变化 / 升级影响”；0.x 阶段 minor 可含不兼容变更），无新迁移。范围起点是 v0.25.0 的 tag 目标 `2d4b97c1acaad9320f4f3b05e7f29bc2b54be8f0`（[#636](https://github.com/lingshf/ai-native-erp/pull/636)）；`git rev-list --first-parent --count v0.25.0..99e0fddea6b61feca5dfd21246e112a9cd77853e` 输出 `10`。
>
> **产品代码范围终点（基线）**固定为完整 SHA `99e0fddea6b61feca5dfd21246e112a9cd77853e`（[#645](https://github.com/lingshf/ai-native-erp/pull/645)，FX-14；该提交的 main Full 为绿，run [47412844960](https://github.com/lingshf/ai-native-erp/actions/runs/47412844960)）。本 RC PR 的 head 另行记录，两者不同。
>
> **迁移与依赖**：**没有新增迁移**，仍是 023–035：`git diff --name-status v0.25.0 99e0fddea6b61feca5dfd21246e112a9cd77853e -- packages/infra/migrations` 输出为空；已 migrate 到 035 的账套无需任何操作。没有依赖变化：同范围 `-- package.json package-lock.json packages/core/package.json` 输出为空。

### Added（用户可见）

**教学样例（FAMA-09、FAMA-10，D880、D883–D886、D891、D892；见[教学样例与公司](docs/user/teaching-samples.md)、[teaching-samples-flow](docs/flows/teaching-samples-flow.md)）**

- “一键生成教学样例公司”现在一次生成 3 家沙盒公司，覆盖全部 7 个样例：TBnn（FA-1、FA-3、MA-4）、TBnn+1（FA-2）、TBnn+2（MA-3）；MA-1、MA-2 是计算器样例，“打开”跳到本量利 / 差异页并预填数字。公司页有 7 行样例目录和“✦ 讲解这个例子”。中途失败时列出已完成的公司，重试从下一个代码继续。升级前生成的公司仍只含 FA-1、FA-3、MA-4（FAMA-09，[#637](https://github.com/lingshf/ai-native-erp/pull/637)）。
- 演示 AI 的解读不再是固定文字，引用当前页数字（按公司小数位），覆盖报表页、本量利、部门损益、预算与实际；仍带“演示”声明（FAMA-10，[#643](https://github.com/lingshf/ai-native-erp/pull/643)）。

**AI 功能（AI-11、AI-12，D881、D887–D890、D891–D898；见 [AI 功能](docs/user/ai.md)、[ai-flow](docs/flows/ai-flow.md)）**

AI 仍然只给候选或文字，不写业务数据。

- 命令栏支持盘点：如“盘点：P 实盘 8 件”生成盘点表候选（盘点日取意图月末，显示账面数、实盘数、带符号差异；盘盈行提示补填盈余成本），“填入盘点（不提交）”跳到库存页盘点视图预填；覆盖草稿与离开页面都先确认。提交、审批、取消盘点仍返回“不支持”（AI-11，[#639](https://github.com/lingshf/ai-native-erp/pull/639)）。
- 税结算页（选定税期后）与汇率重估页（展开某次运行）新增“✦ 解读”，只读（AI-12，[#644](https://github.com/lingshf/ai-native-erp/pull/644)）。

### Fixed（用户可见）

- **外币已实现损益方向**：服务端给每个未结项份额算出方向；应付按更高汇率付款现显示损失、一张收款核销两张发票（一赚一亏）不再相抵为 0、冲销收益现显示为损失；“已实现”指标拆成“已实现收益”“已实现损失”（取绝对值，为 0 的一侧隐藏，不显示净额）。旧结算在读取时补算方向，不写库；过账不变（FX-14，[#645](https://github.com/lingshf/ai-native-erp/pull/645)，E1–E12 凭证哈希与基线相同）。
- 外币重估按币种合计的收益 / 损失符号修正（随 AI-12，[#644](https://github.com/lingshf/ai-native-erp/pull/644)，`fx-revaluation-runs.ts`）。

### Changed

- 账龄与首页“需要关注”：贸易报表聚合只读一次，首页提示查询改写，结果与改前相同（有 oracle 测试）；用户可见内容不变（PERF-AGE-2，[#642](https://github.com/lingshf/ai-native-erp/pull/642)）。耗时数字见 release notes 的“可追溯的测量”。

### 破坏性变化 / 升级影响（面向调用方）

本版**包含不兼容变更**。项目处于 0.x 初始开发阶段，minor 版本可以包含不兼容变更（SemVer §4），因此版本号仍取 0.26.0。

- **`/api/v1/demo/textbook`（[#637](https://github.com/lingshf/ai-native-erp/pull/637)，`packages/core/src/contracts/demo-textbook.ts`）**：
  - `POST` 响应顶层的 `company` 与 `samples` **被移除**，替换为 `companies`（恰好 3 项，每项 `{ company, samples }`）。
  - `GET` 响应顶层新增必填 `hosts`；每个样例新增必填 `kind`（`ledger`/`calculator`）与 `route`；`steps` 下限由 1 放宽为 0。
  - 这些 schema 是 `z.strictObject`：按旧形状严格解析的客户端会在 `POST` 上因缺少 `company`/`samples`、`GET` 上因未知字段而解析失败。迁移：`POST` 改读 `companies[0]`（TBnn，含 FA-1）起的各项；`GET` 容忍新字段；不要再假定一次只建一家公司。
  - 出错时 `params` 新增 `completedCompanies`（逗号分隔，可为空），`incompleteCompany` 仍保留。
- **`trade-documents`（[#645](https://github.com/lingshf/ai-native-erp/pull/645)）**：响应中每个 `fxItemShare` 新增必填 `realizedEffect`（`gain`/`loss`/`none`）；严格解析旧形状的客户端会因未知字段失败。升级前保存的回执在读取与重试时补齐，不写库。
- **`ai-intent`、`ai-interpret`（[#639](https://github.com/lingshf/ai-native-erp/pull/639)、[#644](https://github.com/lingshf/ai-native-erp/pull/644)）**：问题项新增可选 `params`；响应可出现新的 `count` 候选；`ai-interpret` 新增范围 `taxStatement`、`fxRevaluation`。旧客户端遇到未知候选种类或范围须按“不支持”处理。
- 证据：`git diff --name-only v0.25.0 99e0fdd -- packages/core/src/contracts` 列出 5 个文件（含 `openapi/demo-textbook.ts`）。没有数据库迁移，已有账套无需操作。

### Docs / Design

- 任务书与决策：D891–D896（[#641](https://github.com/lingshf/ai-native-erp/pull/641)）；PROC-11 模板条款与 FOCUS-03 可访问性待办（D900，[#646](https://github.com/lingshf/ai-native-erp/pull/646)）。v0.25.0 Demo 记录、Sprint 评审与回顾（[#638](https://github.com/lingshf/ai-native-erp/pull/638)）、发布日期（[#640](https://github.com/lingshf/ai-native-erp/pull/640)）。v0.26.0 Demo 正式跑记录与偏差决定：[run-through](docs/demo/v0.26.0/run-through.md)、D909（[#648](https://github.com/lingshf/ai-native-erp/pull/648)）。

## [0.25.0] - 2026-12-04

> **已发布**：tag `v0.25.0`（annotated，tag 对象 `39d2c378cdb858832c272f8e68bc609a55b3237d`）打在 `2d4b97c1acaad9320f4f3b05e7f29bc2b54be8f0`（[#636](https://github.com/lingshf/ai-native-erp/pull/636) 的 squash 提交，位于 main；该提交的 main Full 为绿，run [47354063370](https://github.com/lingshf/ai-native-erp/actions/runs/47354063370)）。发布日 2026-12-04，[GitHub Release](https://github.com/lingshf/ai-native-erp/releases/tag/v0.25.0)。产品代码范围终点是 `af1fad7`，其后只有文档提交（D21）。
>
> **版本号**：minor（0.24.0 → 0.25.0）：Sprint S36 与 S37 的新功能（库存退货与盘点、月度税结算、外币、AI 功能、教学样例公司与管理会计）。S36 没有单独发版，两个 Sprint 的内容合并在本版。范围起点是 v0.24.0 的 tag 目标 `8e09e29306f54de168ed247226bc4565319a6809`（[#512](https://github.com/lingshf/ai-native-erp/pull/512)）；本版相对该 tag 取 `git rev-list --first-parent --count v0.24.0..af1fad779e850337b645841c828c29cce21456aa`，输出 `121`。
>
> **RC 范围终点**固定为完整 SHA `af1fad779e850337b645841c828c29cce21456aa`（[#635](https://github.com/lingshf/ai-native-erp/pull/635)，PERF-AGE，main 上该提交的 Full 为绿，run [47277127955](https://github.com/lingshf/ai-native-erp/actions/runs/47277127955)）。
>
> **迁移与依赖**：与 v0.24.0 相比**新增迁移 023–035（13 个）**，`git diff --stat v0.24.0 af1fad779e850337b645841c828c29cce21456aa -- packages/infra/migrations` 列出 13 个新增文件。启动不自动迁移，已有账套须先显式 `migrate` 到 035，见[迁移手册](docs/migration-runbook.md)第 10 节；升级前先备份。没有依赖版本变化：`git diff --name-only v0.24.0 af1fad779e850337b645841c828c29cce21456aa -- package.json package-lock.json` 输出为空；`packages/core/package.json` 只增加了 `exports` 子路径（REFAC-46，不改依赖）。

### Added（用户可见）

**AI 功能（S37，D831–D839、D849–D882；用法见 [AI 功能](docs/user/ai.md)，流程图见 [ai-flow](docs/flows/ai-flow.md)）**

AI 仍然只给候选：不写业务数据，保存、预览、确认由用户在原有流程里完成。

- 演示 AI：`AI_PROVIDER=demo` 给出确定性的脚本输出，不需凭据，界面常驻“✦ 演示 AI”标记；`GET /api/v1/ai/status` 报告状态（AI-01，[#596](https://github.com/lingshf/ai-native-erp/pull/596)）。
- 命令栏（应用栏“✦ 问 AI”或 Ctrl/Cmd+K）：用一句话生成凭证、AP/AR 发票候选（AI-02，[#600](https://github.com/lingshf/ai-native-erp/pull/600)）、采购/销售订单与报价候选（AI-07，[#624](https://github.com/lingshf/ai-native-erp/pull/624)）。发票候选填入发票表单（AI-03，[#602](https://github.com/lingshf/ai-native-erp/pull/602)）。付款/收款和盘点类的话会被引到“AI 建议核销”或提示暂不支持。
- “✦ AI 解读”：试算与报表（AI-04，[#603](https://github.com/lingshf/ai-native-erp/pull/603)），账龄、GL 核对与贸易未结项（AI-06，[#622](https://github.com/lingshf/ai-native-erp/pull/622)）；教学模式关闭时仍可用，开启时多一段会计原理（D836）。
- 首页“需要关注”：由确定性查询列出逾期应收应付、草稿凭证、待转事件、结账阻塞项等，每条可“问 AI”（AI-05，[#613](https://github.com/lingshf/ai-native-erp/pull/613)）。
- 付款/收款页“✦ AI 建议核销”（AI-08，[#623](https://github.com/lingshf/ai-native-erp/pull/623)）。
- 结账页清单：深链接到待处理项，并可请 AI 解读结账结果（AI-09，[#628](https://github.com/lingshf/ai-native-erp/pull/628)）。
- AI 起草来源标记“✦ AI 起草”（AI-10，迁移 034，[#630](https://github.com/lingshf/ai-native-erp/pull/630)）；标记由用户操作产生，不是审计证据。
- 凭证页的 AI 面板改为懒加载（AI-LAZY，[#604](https://github.com/lingshf/ai-native-erp/pull/604)）。

**教学样例公司与管理会计（S37，D840–D848、D850–D862；见[教学样例与公司](docs/user/teaching-samples.md)、[管理会计](docs/user/management-accounting.md)、[teaching-samples-flow](docs/flows/teaching-samples-flow.md)）**

- 公司可标记为“沙盒”（迁移 031，只在创建时设定，不可改；服务端拒绝改标记，[#599](https://github.com/lingshf/ai-native-erp/pull/599)）。公司页可新建公司、一键生成教学样例公司 `TB01`、`TB02`……，不覆盖不删除；目前生成的样例是 FA-1 一个（[#606](https://github.com/lingshf/ai-native-erp/pull/606)，样例数据 [#595](https://github.com/lingshf/ai-native-erp/pull/595)）。应用栏新增“当前公司”全局切换，切换时丢弃未保存草稿（[#609](https://github.com/lingshf/ai-native-erp/pull/609)）。
- 总账报表新增现金流量表（直接法）：账户可覆盖现金流量分类（迁移 032），无法无歧义分类的凭证单列为“未能分类的凭证”并使检查项失败（FAMA-04，[#605](https://github.com/lingshf/ai-native-erp/pull/605)、[#607](https://github.com/lingshf/ai-native-erp/pull/607)）。
- 管理会计页面（均为只读计算，需要入账的结果以凭证候选交接到凭证页）：本量利 MA-1（[#608](https://github.com/lingshf/ai-native-erp/pull/608)）、标准成本差异 MA-2（[#620](https://github.com/lingshf/ai-native-erp/pull/620)）、分摊与部门损益 MA-3（[#618](https://github.com/lingshf/ai-native-erp/pull/618)）、预算与实际 MA-4（迁移 033，预算可由 AI 起草为候选，[#616](https://github.com/lingshf/ai-native-erp/pull/616)）；每页有 AI 解读入口。
- 教学样例 FA-2 商品流通业的端到端测试（[#614](https://github.com/lingshf/ai-native-erp/pull/614)）；它是测试用样例，本版公司页的一键生成不含 FA-2。

**外币（S36–S37，D730–D748、D776–D828；见[外币](docs/user/foreign-currency.md)、[fx-flow](docs/flows/fx-flow.md)）**

- 币种、汇率与外币设置（迁移 025）：新增汇率页 `#/fx-rates`，汇率区分即期与期末（[#530](https://github.com/lingshf/ai-native-erp/pull/530)、[#537](https://github.com/lingshf/ai-native-erp/pull/537)）。
- 外币金额存储（迁移 026）与外币发票、贷项过账（[#538](https://github.com/lingshf/ai-native-erp/pull/538)、[#542](https://github.com/lingshf/ai-native-erp/pull/542)）；外币结算、预收付与动作，并算已实现汇兑损益（[#555](https://github.com/lingshf/ai-native-erp/pull/555)）。
- 外币金额按币种小数位显示并带币种代码（如 `1,234.50 USD`、`1,235 JPY`）；外币发票详情显示过账汇率与会计币金额（FX-08a，[#587](https://github.com/lingshf/ai-native-erp/pull/587)）。
- 录入发票、订单、结算与预收付时可选币种：预览显示所用汇率行与会计币金额，汇率更正时自动重新预览，缺汇率时提示去汇率页；外币订单可开票、报价可转外币订单（FX-08b，[#592](https://github.com/lingshf/ai-native-erp/pull/592)）。**网页的报价录入页仍只能选会计币**，外币报价目前只能经 API 建立。
- 外币重估（迁移 028、030）：服务端按未结项、现金或总账范围预览、确认、取消（[#560](https://github.com/lingshf/ai-native-erp/pull/560)）；重估页 `#/fx-revaluations`（导航“总账与结账 → 汇率重估”，[#591](https://github.com/lingshf/ai-native-erp/pull/591)），运行合计与预览分页（FX-13b，[#634](https://github.com/lingshf/ai-native-erp/pull/634)）。
- 账龄页显示会计币金额与按币种分组的合计，多币种另显示“全部币种合计”；API 的未结项新增 `remainingAccGrossMinor`、币种合计新增 `accGrossMinor`、报告新增 `accountingTotal`（FX-13a，[#594](https://github.com/lingshf/ai-native-erp/pull/594)）。

**月度税结算（S36，D710–D724；见[月度税结算](docs/user/tax-settlement.md)、[tax-settlement-flow](docs/flows/tax-settlement-flow.md)）**

- 新增税结算页 `#/tax-settlements`：设置、预览、确认、付款、取消、历史与核对（迁移 024，[#528](https://github.com/lingshf/ai-native-erp/pull/528)、[#532](https://github.com/lingshf/ai-native-erp/pull/532)、[#544](https://github.com/lingshf/ai-native-erp/pull/544)）；预览显示结算后的留抵与应缴（TAX-06，[#548](https://github.com/lingshf/ai-native-erp/pull/548)）。

**库存退货与盘点（S36，D750–D775、D802–D809；见[库存与成本](docs/user/inventory.md)、[stocktake-flow](docs/flows/stocktake-flow.md)）**

- 库存商品行支持实物退货贷项：采购退货按入库层成本、销售退货按原出库成本生成新层；贷项取消可冲回（迁移 023，[#521](https://github.com/lingshf/ai-native-erp/pull/521)、[#529](https://github.com/lingshf/ai-native-erp/pull/529)）。调整页显示“实物退货”标签、退货成本与毛利影响，并给出成本层不足与后续贷项的拒绝提示（INV-12，[#533](https://github.com/lingshf/ai-native-erp/pull/533)）。
- 库存盘点单：按盘点日账面比较实盘，批准后过账盘盈（新成本层）与盘亏（FIFO 扣减），可整单取消冲回（迁移 027、029；商品可设盘亏/盘盈科目；列表、录入、详情、批准、退回、取消界面，[#547](https://github.com/lingshf/ai-native-erp/pull/547)、[#553](https://github.com/lingshf/ai-native-erp/pull/553)、[#566](https://github.com/lingshf/ai-native-erp/pull/566)、[#573](https://github.com/lingshf/ai-native-erp/pull/573)、[#586](https://github.com/lingshf/ai-native-erp/pull/586)）。

### Changed

- 账龄性能：账龄按月末余额缓存（迁移 035，PERF-AGE，[#635](https://github.com/lingshf/ai-native-erp/pull/635)）；迁移 035 会按现有未结项回填。对界面没有改动，只影响速度，本 RC 没有测得具体数字。
- 迁移文件校验和按进程缓存，数据库检查仍按事务进行（PERF-SCHEMA，[#621](https://github.com/lingshf/ai-native-erp/pull/621)）；外币重估预览与存储的性能改动（FX-11、FX-12，[#579](https://github.com/lingshf/ai-native-erp/pull/579)、[#582](https://github.com/lingshf/ai-native-erp/pull/582)），不改界面。
- 内部拆分与工具：REFAC-44/45/46（[#516](https://github.com/lingshf/ai-native-erp/pull/516)、[#518](https://github.com/lingshf/ai-native-erp/pull/518)、[#570](https://github.com/lingshf/ai-native-erp/pull/570)、[#576](https://github.com/lingshf/ai-native-erp/pull/576)）；CI：OPS-01 Linux bundle 测量（[#577](https://github.com/lingshf/ai-native-erp/pull/577)）、OPS-02 手动指定 ref 的 Full（[#627](https://github.com/lingshf/ai-native-erp/pull/627)）；测试稳定性修复（[#559](https://github.com/lingshf/ai-native-erp/pull/559)、[#610](https://github.com/lingshf/ai-native-erp/pull/610)、[#611](https://github.com/lingshf/ai-native-erp/pull/611)）。
- 性能基准（不影响用户）：TAX-05（[#541](https://github.com/lingshf/ai-native-erp/pull/541)）、INV-13（[#539](https://github.com/lingshf/ai-native-erp/pull/539)）、FX-10a/10b（[#558](https://github.com/lingshf/ai-native-erp/pull/558)、[#569](https://github.com/lingshf/ai-native-erp/pull/569)）、INV-19（[#585](https://github.com/lingshf/ai-native-erp/pull/585)）。
- 设计与文档 PR（不含代码）：`git log --first-parent --format=%s v0.24.0..af1fad779e850337b645841c828c29cce21456aa` 中标题以 `design` 或 `docs` 开头的 50 条（含 #514、#515 的 v0.24.0 Demo 记录与发布日期）。

### 已知限制与差异（以代码和测试为准）

- **教学样例**：一键生成目前只含 FA-1；FA-2 与 MA-1…MA-4 在各自页面操作，MA-4 没有样例文件（`packages/core/src/textbook/index.ts:52`）。FAMA-09（生成全部样例）与 AI-11（盘点的 AI 入口）只有任务书，没有实现（[#633](https://github.com/lingshf/ai-native-erp/pull/633)）。
- **沙盒与旧账导入**：只有导入计划的公司代码在目标库里已是沙盒公司时，命令行导入才以 `SANDBOX_TARGET` 拒绝；这是命令行/存储层错误，不是网页提示。
- **外币**：网页报价录入只能选会计币；重估的总账范围目前总是空的（`fx-revaluation-objects.ts:93-94`）；单张重估凭证最多 500 行；账龄外币组超过 999 个时抛 `FX_REPORT_CURRENCY_LIMIT`；已实现汇兑损益在个别情形下方向可能显示相反，已作为 FX-14 登记（`design/tasks/README.md`）。
- **税结算**：不含反向征收、预收税、外币税额和按税码分解；税结算凭证与盘点凭证超过 500 行会被拒绝。
- **库存**：本版升级前创建的商品没有盘亏/盘盈科目，且没有批量修复；盘点商品需逐个设置。
- **AI**：命令栏对盘点返回“不支持”；起草来源标记是用户报告，不是审计证据；演示 AI 是脚本输出，不是模型；真实模型路径沿用 D571 的未验证项。
- **文档与代码差异（已按代码改文档）**：任务书写“生成器过账全部样例”“改沙盒标记返回 `INVALID_INPUT`”，代码为只有 FA-1、HTTP 400 `INVALID_REQUEST`；迁移手册与根 README 里“最新 schema”原写 020/022，现为 035。
- **Demo**：已在 `2d4b97c` 上实跑一次（演示 AI），部分覆盖：命令栏凭证候选、“盘点”不支持回复（无跳转）、总账报表 AI 解读、结账页；填入后的凭证表单没有拍到；赊销发票、首页、教学样例公司、外币、预算 AI 起草未实跑；tool 工作树 `fetch-deps` exit=3 为已批准例外。见 [Demo 记录](docs/demo/v0.25.0/run-through.md)。

## [0.24.0] - 2026-11-30

> **已发布**：tag `v0.24.0`（annotated，tag 对象 `6e9346919d20ddf1e92cb29d1e5f264826cc5d55`）打在 `8e09e29306f54de168ed247226bc4565319a6809`（[#512](https://github.com/lingshf/ai-native-erp/pull/512) 的 squash 提交；该提交的 main Full 为绿）。Release：<https://github.com/lingshf/ai-native-erp/releases/tag/v0.24.0>。
>
> **版本号**：minor（0.23.0 → 0.24.0）：S35 的订单与报价支持库存商品（FEAT-04，TORD-09）。本版范围起点是 v0.23.0 的 tag 目标 `7ac584178526162fcd3fb86dadb55966816dbeb1`（[#502](https://github.com/lingshf/ai-native-erp/pull/502) 的 squash 提交），以 `git rev-list --first-parent 7ac584178526162fcd3fb86dadb55966816dbeb1..5794792563673e68aa3af186e4c750658015d62c` 取得 9 个提交。
>
> **RC 范围终点**固定为完整 SHA `5794792563673e68aa3af186e4c750658015d62c`（[#511](https://github.com/lingshf/ai-native-erp/pull/511)，S35 评审与回顾，main 上该提交的 Full 为绿，run [46382151084](https://github.com/lingshf/ai-native-erp/actions/runs/46382151084)）。
>
> **迁移与依赖**：与 v0.23.0 相比**没有新迁移、没有依赖变化**（`git diff --name-only 7ac584178526162fcd3fb86dadb55966816dbeb1 5794792563673e68aa3af186e4c750658015d62c -- packages/infra/migrations package.json package-lock.json` 输出为空）。已升级到 022 的账套可直接使用。
>
> **范围核对**：该范围内 `packages` 有 8 个文件（+562/−4）：#510 有 6 个（`packages/web` 5 个、`packages/infra` 1 个测试），#507、#508 各有 1 个 `packages/infra/test/tooling` 测试；`scripts` 与 `.github` 的改动来自 #506–#508 的 CI 与工具改动，另有 `scripts/test-shard-weights.json` 由 #507、#508、#510 各改一次（只影响 CI 分片均衡）。逐个 first-parent 提交的归属见下。

### Added（用户可见）

- **订单与报价支持库存商品（FEAT-04，TORD-09，[#510](https://github.com/lingshf/ai-native-erp/pull/510)，合并提交 `c2e4abef4b948559a0e873cbe8f9fd3d1f953eb3`，main Full run [46380464056](https://github.com/lingshf/ai-native-erp/actions/runs/46380464056)）**：
  - 采购订单页的商品建议列出启用的费用商品与库存商品；销售订单页与销售报价页列出启用的服务商品与库存商品；停用的商品不列出（`packages/web/src/trade-orders/order-option-lists.tsx:15`、`:21`；用例 `packages/web/test/trade-orders-stock.test.tsx:86`、`:93`）。
  - 保存订单或报价不检查在库、不预留；从订单开票时库存行按剩余数量带入，过账按现有库存规则入库或按 FIFO 结转成本，在库不足时过账被拒绝，订单不受影响（用例 `packages/infra/test/application/trade-order-stock-invoicing.test.ts`，真实 SQLite）。
  - 订单保存提示里的“前往发票页”改由路由打开（`packages/web/src/trade-orders/order-messages.tsx:45`）：点击不再弹“草稿未保存”确认；有未保存草稿时离开仍只确认一次（用例 `trade-orders-stock.test.tsx:98`、`packages/web/test/trade-orders.test.tsx:183`）。文字与位置不变。
  - v0.23.0 及更早，订单页的商品建议只列费用（采购）或服务（销售）商品；库存商品只能在发票上按编码录入。用户文档已同步（[库存与成本](docs/user/inventory.md)、[贸易](docs/user/trade.md)）。

### Changed（无用户可见变化）

- **CI-04（S35，D680，[#506](https://github.com/lingshf/ai-native-erp/pull/506)，合并提交 `be6c07d386ab2a0c64badfb99c141de46ca4d477`）**：`node scripts/gen-decisions-index.mjs --check` 进入 PR `verify` 与 main Full（`.github/workflows/ci.yml`、`full.yml`）；决定索引过期会让检查失败。
- **PROC-10（[#507](https://github.com/lingshf/ai-native-erp/pull/507)，合并提交 `cdc0e819b955403f4825f0926125644b9899ad65`）**：新增 `scripts/r3/dialogs.mjs`（R3 取证脚本共用的对话框监听模块）与 `packages/infra/test/tooling/r3-dialogs.test.ts`；只影响开发取证工具。
- **CI-05（S35，D681、D682，[#508](https://github.com/lingshf/ai-native-erp/pull/508)，合并提交 `c39b0cdb56d3491cc352fbe8c4e8b6905b99299a`）**：新增 Windows 工件工作流 `.github/workflows/demo-deps-windows.yml` 与 `scripts/demo/` 下三个脚本（`pack-deps.mjs`、`fetch-deps.ps1`、`selftest-fetch-deps.mjs`），把锁定依赖打包成 Demo 用的工件，供本机 Demo 不再在本机 `npm ci`；同时改 `docs/demo/TEMPLATE.md` 与 `docs/release/README.md`。这是发布 / Demo 流程工具，不是产品行为。
- **测试分片权重（`scripts/test-shard-weights.json`）**：#507、#508、#510 各更新了该文件，只影响 CI 分片的耗时均衡。
- **PROC-09（[#509](https://github.com/lingshf/ai-native-erp/pull/509)，合并提交 `93c051dd2ed5b8a5c422858c370ce558a8ef9fe9`）**：任务书模板新增条款（跳转、R3 对话框、夹具时间与 ID），只改 `design/`。
- **只改 `design/` 的 PR，不需要单独条目**：[#503](https://github.com/lingshf/ai-native-erp/pull/503)（`cac38536021cd8e1a088679c72c7b09ffdef4793`，S34 收尾）、[#504](https://github.com/lingshf/ai-native-erp/pull/504)（`1fb06d3b1293728f299871bbcff22a4cf50d61b5`，S35 计划）、[#505](https://github.com/lingshf/ai-native-erp/pull/505)（`92a8bca5198b5c0bded104d646f2907a7e768a1e`，TORD-09、PROC-10、CI-05 任务书）、[#511](https://github.com/lingshf/ai-native-erp/pull/511)（`5794792563673e68aa3af186e4c750658015d62c`，S35 评审与回顾）。

### 已知限制

- 订单与报价的商品建议包含库存商品，但不显示在库数量；保存时不检查、不预留库存，在库不足要到发票过账才被拒绝（有意，D676）。
- 本版 Demo 已在 `8e09e29` 上用 CI-05 依赖包（未执行 `npm ci`）实跑一次：商品建议、保存提示链接、草稿确认通过；步骤 4 只保存，未做订单预览；开票只到预览；过账、库存不足拒绝、库存页和 390 宽未实跑，D690 接受为偏差，以测试为准；新模板过程有缺口（教学开关未断言等），D691 接受为偏差，见 run-through。见 [docs/demo/v0.24.0](docs/demo/v0.24.0/run-through.md)。
- 库存首版的限制（暂估、盘点、期初库存、负库存、仓库、其他成本方法等）不变，见 `[0.23.0]` 与[库存与成本](docs/user/inventory.md)。

## [0.23.0] - 2026-11-30

> **已发布**：tag `v0.23.0`（annotated，tag 对象 `e69e98b8dbc3e798a5eb3dfdea991a9e2ab01488`）打在 `7ac584178526162fcd3fb86dadb55966816dbeb1`（[#502](https://github.com/lingshf/ai-native-erp/pull/502) 的 squash 提交；该提交的 main Full 为绿）。Release：<https://github.com/lingshf/ai-native-erp/releases/tag/v0.23.0>。
>
> **版本号**：minor（0.22.0 → 0.23.0）：S34 新功能——库存与成本（FEAT-01）与销售报价单（QUO-01）。
>
> **RC 范围终点**固定为完整 SHA `4a93b76558dddc7517cdb4f695f954686ca57dc5`（[#501](https://github.com/lingshf/ai-native-erp/pull/501)，INV-08，main 上该提交的 Full 为绿，run [46241118845](https://github.com/lingshf/ai-native-erp/actions/runs/46241118845)）。范围起点是 v0.22.0 的 tag 目标 `c53a1e08780cc6b2abbac83eca0615c512e60be3`；二者合并基就是起点，所以两点与三点差异相同。`git rev-list --count --first-parent c53a1e08780cc6b2abbac83eca0615c512e60be3..4a93b76558dddc7517cdb4f695f954686ca57dc5` 为 14，即下列 14 个 PR；`git diff --shortstat c53a1e08780cc6b2abbac83eca0615c512e60be3 4a93b76558dddc7517cdb4f695f954686ca57dc5` 为 186 个文件，+14694/−456（无路径过滤，含 `design/` 与测试；其中 `packages` 为 161 个文件，+12205/−311，`design`+`docs` 为 20 个文件，+2202/−9）。
>
> **迁移与依赖（与 v0.22.0 不同）**：**新增迁移 021（库存）与 022（销售报价单）**，已有账套须先显式 migrate 到 022，启动不自动迁移，见[库存与成本](docs/user/inventory.md)。依赖有小版本更新（见下）。核对命令：`git diff --name-only c53a1e08780cc6b2abbac83eca0615c512e60be3 4a93b76558dddc7517cdb4f695f954686ca57dc5 -- package.json package-lock.json "packages/*/package.json" packages/infra/migrations`。

### Added（用户可见）

- **库存与成本（FEAT-01，设计 [#491](https://github.com/lingshf/ai-native-erp/pull/491)，D643–D668）**：采购发票上的库存商品行过账入库并生成成本层，销售发票上的库存商品行按 FIFO 出库并结转销货成本，库存页显示在库数量与金额，发票预览与回执显示成本与毛利，存货科目并入 GL 核对。用户文档见[库存与成本](docs/user/inventory.md)，流程图见 [inventory-flow](docs/flows/inventory-flow.md)。分片如下：
  - **库存商品主数据（INV-01b，[#495](https://github.com/lingshf/ai-native-erp/pull/495)，合并提交 `9d7dcfb`）**：配置类型“非库存商品”改名为“商品”；商品类型多“库存商品”，须选存货科目与销货成本科目；已保存商品的类型不能改入或改出库存商品（`typeLocked`）。费用、服务商品行为不变。
  - **采购入库与采购发票取消（INV-03，[#497](https://github.com/lingshf/ai-native-erp/pull/497)，合并提交 `5a4f422`）**：采购发票库存行借记存货科目（行净额 + 不可抵扣税）、贷记应付，生成成本层；新增三种拒绝：`inventoryDateOrder`（带最早可用日期）、`inventoryCancelOrder`（带之后的发票，最多 10 张）、`inventoryCreditUnsupported`（库存行的贷项）；取消采购发票须是涉及商品的最后一组。
  - **销售出库、销货成本与销售发票取消（INV-04，[#498](https://github.com/lingshf/ai-native-erp/pull/498)，合并提交 `f225114`）**：销售发票接受库存商品；同一张凭证多出“借销货成本、贷存货”，按 D662 按科目与维度合计（每张发票每组一行）；新拒绝 `inventoryInsufficientStock`；销售发票可取消，须逆序；预览后确认前库存被别的销售消耗时，确认返回 `fingerprint stale` 或库存不足。
  - **库存页与只读接口（INV-06，[#496](https://github.com/lingshf/ai-native-erp/pull/496)，合并提交 `d3d923f`）**：侧栏“贸易”组新增“库存”（`#/inventory?company=`）：在库数量、金额、平均单位成本，编码前缀与截至日期筛选，详情含移动账与成本层。新接口 `GET /api/v1/trade/inventory`、`/{product}`、`/{product}/movements`、`/{product}/layers`。
  - **存货核对（INV-05，[#499](https://github.com/lingshf/ai-native-erp/pull/499)，合并提交 `12f03ee`）**：“往来未结项与账龄”页 GL 核对多出存货控制科目行，历史月末按截至月末的移动计算；`GET /api/v1/trade/reports/reconciliation` 的 `rows` 多出存货科目行，行结构不变，AP/AR 行不变。
  - **发票上的成本、毛利与拒绝提示（INV-07，[#500](https://github.com/lingshf/ai-native-erp/pull/500)，合并提交 `2c50e47`）**：采购预览“入库成本”；销售预览“出库成本（FIFO）”和“毛利”（负毛利标红）；回执逐行列出库存行；库存拒绝提示中英文、带“转到字段”；调整页取消被拒时显示同样提示和“之后的发票”链接（D663、D668）。
- **销售报价单（QUO-01，[#492](https://github.com/lingshf/ai-native-erp/pull/492)，合并提交 `795edee`）**：侧栏“贸易”组新增“销售报价单”（`#/trade-quotes?company=&quote=`）：录入（先预览）、列表（有效 / 已过期 / 已转订单）、只读详情、转为销售订单（按订单日重新计价，一张报价只转一次）。报价只增不改；默认日期取服务端业务日（新接口 `GET /api/v1/trade/business-day`，D659），不是浏览器本地日期。新接口 `GET/POST /api/v1/trade/quotes`、`POST …/quotes/preview`、`GET …/quotes/{quoteId}`、`POST …/quotes/{quoteId}/convert`。不过账、不生成未结项；订单页无变化。

### Changed（面向调用方 / 运维）

- **迁移 021、022**：021（INV-01a，[#493](https://github.com/lingshf/ai-native-erp/pull/493)，合并提交 `b1c22ac`）重建 `trade_products`（类型允许 `stock`，末尾加 `inventory_account`、`cogs_account`）并新增 `inventory_movements`、`inventory_layers`、`inventory_consumptions` 三表；022（QUO-01）新增报价三表。已有账套须先 migrate（README 与[迁移手册](docs/migration-runbook.md)第 10 节）；最新迁移 020 → 022。
- **发票预览与回执响应**：新增必填 `inventory: { lines }`（INV-03、INV-04），采购行 `kind: "receipt"`，销售行 `kind: "issue"`（含 `cogsAccount`、`cost`、`margin`、`consumptions`）。
- **依赖小版本更新**（Dependabot）：`@github/copilot-sdk` 1.0.31 → 1.0.34（[#11](https://github.com/lingshf/ai-native-erp/pull/11)，合并提交 `cd12ac2`）；`vitest` 5.1.0 → 5.1.2、`vite` 8.3.6 → 8.3.8（[#389](https://github.com/lingshf/ai-native-erp/pull/389)，合并提交 `014d954`）。两个 PR 的合并提交都在上述范围内，没有对应的取证记录；本 RC 没有单独验证 SDK 升级对 AI 助手真实认证的影响（D571 的“真实认证未验证”仍然成立）。

### Changed（无用户可见变化）

- **库存纯函数 FIFO（INV-02，[#494](https://github.com/lingshf/ai-native-erp/pull/494)，合并提交 `759ca92`）**：新增 `packages/core/src/domain/inventory-fifo.ts`，由 INV-03/04 调用。
- **库存基准与夜间任务（INV-08，[#501](https://github.com/lingshf/ai-native-erp/pull/501)，合并提交 `4a93b76`）**：新增 `packages/infra/bench/inventory.ts` 和 `.github/workflows/bench.yml` 的 `inventory` 任务，不进入 PR 快速套件，由 `bench.yml` 的每晚定时任务或对指定候选修订的手动触发在 Linux 上运行；PR 正文的本机（Windows）p95 实测 S2 为 1,101.7 ms（预算 2,000 ms），Linux 数值以每晚 Bench 为准。
- **S34 设计（[#491](https://github.com/lingshf/ai-native-erp/pull/491)）与 v0.22.0 日期 PR（[#490](https://github.com/lingshf/ai-native-erp/pull/490)，合并提交 `c87d0b2`）**：只改 `design/` 与文档，无用户可见变化。

### 已知限制

- 库存首版不含：收货与开票分离（暂估）、库存商品的贷项与实物退货、盘点与调整、期初库存、仓库 / 库位、批次 / 序列号、其他成本方法、外币采购成本（设计 §1）。日期不能早于商品已有的最晚移动，取消只能逆序（D646、D647，有意限制）。
- **订单页的商品建议列表不含库存商品**（采购只列费用商品、销售只列服务商品，`packages/web/src/trade-orders/order-option-lists.tsx:21-25`）；库存商品只能在发票上按编码录入。
- **Demo 已按 D673 单次实跑，有偏差**：见 [docs/demo/v0.23.0 的 run-through](docs/demo/v0.23.0/run-through.md)（依赖未按锁文件 `npm ci` 安装、未走完整时段流程、1 步脚本缺陷未验证、截图在取消步骤之后拍摄）。库存页、核对与发票成本的真实 Chrome 取证另见各 PR 的评论（INV-05 [#499 评论](https://github.com/lingshf/ai-native-erp/pull/499#issuecomment-7252316357)、INV-01b [#495 评论](https://github.com/lingshf/ai-native-erp/pull/495#issuecomment-7250910125)）。

## [0.22.0] - 2026-11-27

> **已发布**：tag `v0.22.0`（annotated，tag 对象 `8582d9ec2e8d63629c2ba853974c1344891edd7e`）打在 `c53a1e08780cc6b2abbac83eca0615c512e60be3`（[#488](https://github.com/lingshf/ai-native-erp/pull/488) 的 squash 提交，位于 main；该提交的 main Full 为绿，run [46118556458](https://github.com/lingshf/ai-native-erp/actions/runs/46118556458)）；发布日 2026-11-27（本地日期，GitHub 记录为 2026-11-28T06:53:54Z，与此前各版本同一口径）。RC 范围终点 `1957bd587e20a2b2955d06eaddbb614dac7f8dee`（[#487](https://github.com/lingshf/ai-native-erp/pull/487)）；其后只有 #488 这一个提交，只改文档与发布文件，`git diff --stat 1957bd5 v0.22.0 -- packages package.json package-lock.json .github` 无输出。Release：<https://github.com/lingshf/ai-native-erp/releases/tag/v0.22.0>。tag 对 tag 的版本差异（D483，`git diff --shortstat`，无路径过滤）：[v0.21.0..v0.22.0](https://github.com/lingshf/ai-native-erp/compare/v0.21.0..v0.22.0)（两点）448 个文件，+34168/−10517；[v0.21.0...v0.22.0](https://github.com/lingshf/ai-native-erp/compare/v0.21.0...v0.22.0)（三点，合并基 `3ae4848d36c4c06c2e208173e58ed2cac3771564`）486 个文件，+36927/−10514；`git rev-list --count` 两点 168、三点 178。RC 的历史（取代 RC2 [#401](https://github.com/lingshf/ai-native-erp/pull/401)；基于 d83a006 的 [#486](https://github.com/lingshf/ai-native-erp/pull/486) 已关闭，D636）见 [#488](https://github.com/lingshf/ai-native-erp/pull/488)。
>
> **版本号**：minor（0.21.0 → 0.22.0）：有用户可见的功能与行为变化（TSET-01、TMAS-01、BUG-01、BUG-02、BUG-03、BUG-04、BUG-05、SEC-02）。
>
> **RC 范围终点**固定为完整 SHA `1957bd587e20a2b2955d06eaddbb614dac7f8dee`（[#487](https://github.com/lingshf/ai-native-erp/pull/487)，S33 计划，D636）。它与 `d83a0063903726d565d922a3b26319019f0d96b3`（[#485](https://github.com/lingshf/ai-native-erp/pull/485)，S32 收尾）之间只有 #487 这一个提交，只改 `design/`，产品代码与 d83a006 相同（`git diff --stat d83a0063903726d565d922a3b26319019f0d96b3 1957bd587e20a2b2955d06eaddbb614dac7f8dee -- packages package.json package-lock.json .github` 无输出）。v0.21.0 的 tag 指向 `01b16dbf36dd4feab80aee05f9583cfe9bc1de13`（在 `release/v0.21.0`，不在 main 上），与范围终点的合并基是 `3ae4848d36c4c06c2e208173e58ed2cac3771564`，所以对照用 `git log --oneline --first-parent 3ae4848d36c4c06c2e208173e58ed2cac3771564..1957bd587e20a2b2955d06eaddbb614dac7f8dee`（167 个提交 = RC2 的 78 个 + RC2 之后的增量 88 个 + #487 一个）。RC2 范围内每个 PR 的分类见下面各条与“不需要条目”一行；RC2 之后的增量（`13a4199..d83a006`，其后的 #487 只改 design）的分类见“RC2 之后的增量”一条。
>
> 无迁移（迁移登记最新仍是 020）、无依赖变化：整个版本 `git diff --name-only v0.21.0 1957bd587e20a2b2955d06eaddbb614dac7f8dee -- package.json package-lock.json "packages/*/package.json" packages/infra/migrations` 与 RC 增量 `git diff --name-only 13a4199ec1e6b45904f0106e905d7d5cf21fb11c 1957bd587e20a2b2955d06eaddbb614dac7f8dee -- package.json package-lock.json "packages/*/package.json" packages/infra/migrations` 都无输出。Dependabot 的三个开放 PR（[#11](https://github.com/lingshf/ai-native-erp/pull/11)、[#389](https://github.com/lingshf/ai-native-erp/pull/389)、[#390](https://github.com/lingshf/ai-native-erp/pull/390)）不进本版本。

### Changed（用户可见，行为变化）

- **AI 助手交给 Copilot SDK 的环境变量改为显式白名单**（SEC-02，D568，[#391](https://github.com/lingshf/ai-native-erp/pull/391)，合并提交 `70acd04`）：只交出明确设置且非空的 `COPILOT_GITHUB_TOKEN`，未设置时交出空环境；不再交出 `GH_TOKEN`、`GITHUB_TOKEN`、其他凭据、`PATH` 等平台变量、代理与证书变量、ERP 配置等本进程变量（指 ERP 交给 SDK 的环境；Windows 系统仍会为子进程补入 `PATH` 等少量系统变量）；传输方式固定为 stdio，不使用 SDK 的 `gitHubToken` 选项。**影响**：以前靠 `GH_TOKEN`、`GITHUB_TOKEN` 或其他继承变量使 AI 可用的部署，升级后 AI 可能不可用（`AI_UNAVAILABLE`，手工记账不受影响）。**迁移**：可改设 `COPILOT_GITHUB_TOKEN`；不保证恢复以前所有认证方式（原生 CLI 对补入键的依赖、真实认证兼容、存量登录、`gh` 回退、代理与自定义 CA 均未验证）。见 [AI 助手 §5](docs/ai-assistant.md#5-启用与配置)。无迁移脚本，无依赖变化。
- **总账明细筛选：没有维度代码时“维度值”不可填（BUG-01，[#382](https://github.com/lingshf/ai-native-erp/pull/382)，合并提交 `4b2a7a8`）**：维度代码为空时，“维度值”输入框被禁用；清空维度代码时已输入的值同时清空；点“查询”只在填了维度时才写入维度与值，不再生成孤立的 `value`，因此不再误显示“选择无效”。手工打开只带 `value` 的链接仍显示原有无效提示；维度加值的正常查询不变。
- **AI 助手：已有回答时清理失败不再覆盖回答；取消先于工厂失败时提示“已取消”（BUG-02a、BUG-02c，[#387](https://github.com/lingshf/ai-native-erp/pull/387)，合并提交 `dc14aca`）**：AI 已给出回答后，即使运行时停止报错、抛错或超时，用户照常拿到回答，清理失败只写服务端日志；若终止仍未确认，AI 照旧禁用到重启，下一次请求返回 `cleanup`。工厂调用尚未返回时用户取消、随后工厂抛普通错误，提示改为“已取消”，不再是“不可用”。
- **贸易单据只读接口的校验顺序与 ID 校验（BUG-03a、BUG-03b，[#383](https://github.com/lingshf/ai-native-erp/pull/383)，合并提交 `612f46d`）**：仅接口层变化，界面不变（浏览器始终发送合法的小写 UUIDv4）。未配置服务时，`GET /api/v1/trade/reports/open-items`、`…/reports/reconciliation`、`…/reports/open-items/:itemId`、`…/open-items/:itemId/actions` 的非法查询由 400 `INVALID_REQUEST` 改为 503 `UNAVAILABLE`；`documentId` 与 `itemId` 在路由层按小写 UUIDv4 校验，非法值一律返回与 `orderId` 相同的 400，不再交给服务（此前部分形似 UUID 的值会得到 404 或服务层 400）。403 / 405 仍先于其他检查；POST 路由和 `orderId` 路由不变。
- **付款与收款页：已选项不再未结时给出提示（TSET-01，[#320](https://github.com/lingshf/ai-native-erp/pull/320)，合并提交 `2794c3a`）**：分配页签列表全部加载完后，若有已选项已不在未结项中，KPI 改为“含已不在未结项中的项”，表格上方出现一条警告和“移除这些项”按钮；按下后只移除这些项，其余已选项与金额保留，焦点回到“刷新列表”。已选项不会被自动移除；列表未加载完或没有缺失项时页面不变。
- **贸易主数据付款条件：天数字段整数校验（TMAS-01，[#342](https://github.com/lingshf/ai-native-erp/pull/342)，合并提交 `3c9f5fd`）**：“到期天数”“折扣天数”输入不合法时显示“请输入 0–3650 的整数。”（英文 “Enter a whole number from 0 to 3650.”），取代通用提示；`30.0`、`1e2`、`0x10` 等以前被静默改写后保存的输入现在被拒绝；全角数字、负数、超过 3650 的数同样被拒绝。合法整数照常保存。付款条件多个字段同时出错时，天数字段的提示先显示。

- **业务事件页：统计事件预览不再让整页崩溃（BUG-04，[#428](https://github.com/lingshf/ai-native-erp/pull/428)，合并提交 `961c278`）**：以前在业务事件页新建统计事件并点“预览”，请求成功后页面报 `invalid`、整页变空白；现在预览正常显示 `business.noGl` 提示与统计行（如 `HEADCOUNT: -3.125000 person`），确认后详情状态为 `business.recorded`。金额显示不变。该 PR 标题与 D594 称其为“BUG-03”，实为 BUG-04，与上方 BUG-03a/b 无关。
- **发票详情页：编号校验与服务端一致（BUG-05，[#448](https://github.com/lingshf/ai-native-erp/pull/448)，合并提交 `34ec97c`）**：手工构造的、旧前端规则放过而服务端拒绝的 `?invoice=`（36 个 `-`、全 0、版本位不是 4、变体位不是 8/9/a/b）以前会发一次详情请求、得到 400，显示“请求失败 + 重试”；现在直接显示既有的“发票不存在或已不在本公司。”，没有“重试”，不发请求。合法编号、大写编号、合法但不存在（404）的编号表现不变；不新增文案、状态或样式。

### Changed（无用户可见变化）

- **业务事件预览计算内部拆分（REFAC-31，[#362](https://github.com/lingshf/ai-native-erp/pull/362)，合并提交 `1764073`）**：`BusinessEventService.compute` 按事件拆成四个函数，放到三个新文件 `business-event-*.ts`；返回值、仓储调用、错误及先后、指纹都不变。该 PR 另登记了统计事件维度上限的疑似缺陷（只登记，未修）。
- **AI 适配器内部拆分（REFAC-32，[#364](https://github.com/lingshf/ai-native-erp/pull/364)，合并提交 `25c0855`）**：`CopilotAiAdapter.complete` 按守卫、中断、隔离客户端、会话运行与事件监控、终止与清理拆成多个文件；结果、错误提示与清理失败后的禁用行为不变。
- **贸易单据路由按资源拆分（REFAC-34，[#376](https://github.com/lingshf/ai-native-erp/pull/376)，合并提交 `250f19a`）**：`registerTradeDocumentRoutes` 拆为按资源划分的文件；状态码、响应头与响应体不变。
- **AI 适配器取消与清理的内部处理（BUG-02b、BUG-02d，与上方 BUG-02a、BUG-02c 同属 [#387](https://github.com/lingshf/ai-native-erp/pull/387)，合并提交 `dc14aca`）**：02b 删除不可达的 `answer === undefined` 分支，行为不变；02d 判为可接受，只补注释与测试，行为不变。
- **其他内部拆分（不改行为）**：REFAC-13 [#325](https://github.com/lingshf/ai-native-erp/pull/325)，`32aaea7`、REFAC-14 [#326](https://github.com/lingshf/ai-native-erp/pull/326)，`ac8ac00`、REFAC-15 [#332](https://github.com/lingshf/ai-native-erp/pull/332)，`914f041`、REFAC-16 [#334](https://github.com/lingshf/ai-native-erp/pull/334)，`affb8a3`、REFAC-17 [#335](https://github.com/lingshf/ai-native-erp/pull/335)，`f3a7646`、REFAC-18 [#339](https://github.com/lingshf/ai-native-erp/pull/339)，`a80d16f`、REFAC-19 [#338](https://github.com/lingshf/ai-native-erp/pull/338)，`2b96afa`、REFAC-20 [#337](https://github.com/lingshf/ai-native-erp/pull/337)，`37362e7`、REFAC-21 [#343](https://github.com/lingshf/ai-native-erp/pull/343)，`663c987`、REFAC-22 [#344](https://github.com/lingshf/ai-native-erp/pull/344)，`e89b0b4`、REFAC-23 [#347](https://github.com/lingshf/ai-native-erp/pull/347)，`2f46d19`、REFAC-24 [#349](https://github.com/lingshf/ai-native-erp/pull/349)，`430e130`、REFAC-25 [#348](https://github.com/lingshf/ai-native-erp/pull/348)，`5be9496`、REFAC-26 [#354](https://github.com/lingshf/ai-native-erp/pull/354)，`2c4406c`、REFAC-27 [#353](https://github.com/lingshf/ai-native-erp/pull/353)，`f3169c3`、REFAC-28 [#352](https://github.com/lingshf/ai-native-erp/pull/352)，`7eb7b42`、REFAC-29 [#358](https://github.com/lingshf/ai-native-erp/pull/358)，`95e76ba`、REFAC-30 [#360](https://github.com/lingshf/ai-native-erp/pull/360)，`3bbab1e`、REFAC-33 [#371](https://github.com/lingshf/ai-native-erp/pull/371)，`ab30646`。各 PR 正文的“用户可见变化”均为“无”。
- **开发与测试工具（无用户可见变化）**：FLAKE-09 [#330](https://github.com/lingshf/ai-native-erp/pull/330)，`9c003e1`（web 测试预加载路由并统一异步等待上限，只改 `packages/web/test/setup.ts`）、MEAS-02 [#331](https://github.com/lingshf/ai-native-erp/pull/331)，`0c95401`（拆分 `scripts/measure/bundle-compare.mjs`，输出不变）、SLOT-06 [#322](https://github.com/lingshf/ai-native-erp/pull/322)，`e4a9fec`（`slot-run.ps1` 自动记录门禁快照，不改判定）。
- **RC2 之后的增量（`13a4199..d83a006`，88 个 first-parent 提交）的其他内容**：
  - **内部拆分（不改行为，各 PR 正文“用户可见变化”均为“无”）**：REFAC-35 [#469](https://github.com/lingshf/ai-native-erp/pull/469)，`5ce76d5`（Reports 页）、REFAC-36 [#467](https://github.com/lingshf/ai-native-erp/pull/467)，`33809e1`（主数据仓储）、REFAC-37 [#468](https://github.com/lingshf/ai-native-erp/pull/468)，`2fb0096`（维度规则）、REFAC-38 [#475](https://github.com/lingshf/ai-native-erp/pull/475)，`9321a6e`（维度页）、REFAC-39 [#476](https://github.com/lingshf/ai-native-erp/pull/476)，`2ee5940`（贸易报表仓储）、REFAC-40 [#474](https://github.com/lingshf/ai-native-erp/pull/474)，`e988b3f`（`buildReports`）、REFAC-41 [#483](https://github.com/lingshf/ai-native-erp/pull/483)，`a3dab87`（业务事件编辑器）、REFAC-42 [#484](https://github.com/lingshf/ai-native-erp/pull/484)，`fdb2c49`（业务事件路由）、REFAC-43 [#482](https://github.com/lingshf/ai-native-erp/pull/482)，`ceeebe2`（`validateTradeConfig`）。
  - **测试与开发工具**：MCF-20 [#425](https://github.com/lingshf/ai-native-erp/pull/425)，`d829539`（业务事件六场景的真实 Chrome 测试与 `full.yml` 一处注释、分片权重）、MCF-14 [#400](https://github.com/lingshf/ai-native-erp/pull/400)，`f294dd7` 与 MCF-21 [#419](https://github.com/lingshf/ai-native-erp/pull/419)，`d78b3d4`（`scripts/gen-decisions-index.mjs` 决定索引生成器及其测试）。BUG-04、BUG-05 另补的测试在各自 PR 中。
  - **只改文档的 PR（含用户文档事实修正）**：用户文档修正见 KGAP-10 [#447](https://github.com/lingshf/ai-native-erp/pull/447)、[#449](https://github.com/lingshf/ai-native-erp/pull/449)、[#451](https://github.com/lingshf/ai-native-erp/pull/451)，KGAP-11 [#443](https://github.com/lingshf/ai-native-erp/pull/443)，KGAP-12 [#452](https://github.com/lingshf/ai-native-erp/pull/452)，KGAP-13 [#444](https://github.com/lingshf/ai-native-erp/pull/444)、[#445](https://github.com/lingshf/ai-native-erp/pull/445)，KGAP-16 [#461](https://github.com/lingshf/ai-native-erp/pull/461)，KDOC-12 [#459](https://github.com/lingshf/ai-native-erp/pull/459)，KDOC-13 [#460](https://github.com/lingshf/ai-native-erp/pull/460)，KDOC-14 [#465](https://github.com/lingshf/ai-native-erp/pull/465)；其余为 MCF-03/06～12 与 KGAP 系列的开发者文档、覆盖矩阵与钉点（如 [#399](https://github.com/lingshf/ai-native-erp/pull/399)、[#405](https://github.com/lingshf/ai-native-erp/pull/405)、[#407](https://github.com/lingshf/ai-native-erp/pull/407)、[#410](https://github.com/lingshf/ai-native-erp/pull/410)、[#411](https://github.com/lingshf/ai-native-erp/pull/411)、[#413](https://github.com/lingshf/ai-native-erp/pull/413)、[#414](https://github.com/lingshf/ai-native-erp/pull/414)、[#415](https://github.com/lingshf/ai-native-erp/pull/415)、[#420](https://github.com/lingshf/ai-native-erp/pull/420)、[#472](https://github.com/lingshf/ai-native-erp/pull/472)、[#478](https://github.com/lingshf/ai-native-erp/pull/478)、[#479](https://github.com/lingshf/ai-native-erp/pull/479)），和 RC2 草稿本身 [#401](https://github.com/lingshf/ai-native-erp/pull/401)。这些只改 `docs/`，不改产品行为。
  - **只改 `design/` 的 PR**：Sprint 计划、收尾、任务书与决定记录（S25～S32，如 [#398](https://github.com/lingshf/ai-native-erp/pull/398)、[#412](https://github.com/lingshf/ai-native-erp/pull/412)、[#471](https://github.com/lingshf/ai-native-erp/pull/471)、[#485](https://github.com/lingshf/ai-native-erp/pull/485)）。
  - 范围核对命令：`git log --first-parent --format="%h %s" 13a4199ec1e6b45904f0106e905d7d5cf21fb11c..d83a0063903726d565d922a3b26319019f0d96b3 -- packages` 输出 13 行，即上述 REFAC 9 个、BUG-04、BUG-05、MCF-20、MCF-21；`.github/`、`scripts/`、根 `README.md` 的改动只有 `full.yml`（MCF-20 的注释）、`gen-decisions-index.mjs`、`test-shard-weights.json` 与 README 文字。
- **不需要条目，单列**：[#319](https://github.com/lingshf/ai-native-erp/pull/319)（DEMO-22 的 v0.21.0 发布候选，其最终头是 v0.21.0 tag 的目标，已随 v0.21.0 发布）；[#321](https://github.com/lingshf/ai-native-erp/pull/321)（只在 main 补 v0.21.0 的发布日与 tag 链接，未进入 tag）；[#366](https://github.com/lingshf/ai-native-erp/pull/366)，`99e9753`（团队章程与 KDOC 待办，另改 `docs/release/README.md`，只把 Sprint、里程碑与版本分开记录，是发布流程文档，不是产品行为）；之后只改文档的 PR：[#365](https://github.com/lingshf/ai-native-erp/pull/365)、[#368](https://github.com/lingshf/ai-native-erp/pull/368)、[#370](https://github.com/lingshf/ai-native-erp/pull/370)、[#372](https://github.com/lingshf/ai-native-erp/pull/372)、[#373](https://github.com/lingshf/ai-native-erp/pull/373)、[#374](https://github.com/lingshf/ai-native-erp/pull/374)、[#375](https://github.com/lingshf/ai-native-erp/pull/375)、[#377](https://github.com/lingshf/ai-native-erp/pull/377)、[#380](https://github.com/lingshf/ai-native-erp/pull/380)、[#386](https://github.com/lingshf/ai-native-erp/pull/386)、[#392](https://github.com/lingshf/ai-native-erp/pull/392)；只改 `design/` 的 PR（任务书、状态同步、章程与决定记录、设计评审、里程碑收尾与回顾，如 [#323](https://github.com/lingshf/ai-native-erp/pull/323)、[#379](https://github.com/lingshf/ai-native-erp/pull/379)、[#394](https://github.com/lingshf/ai-native-erp/pull/394)、[#395](https://github.com/lingshf/ai-native-erp/pull/395)）。本节核对范围分两段：**原 #396 审计基线**截至 `f72950d`；**RC 增量**是其后到范围终点 `13a4199` 的合并：#395（状态同步）已在上面列出；#397（只含 S25 设计计划）与 #396（本次 CHANGELOG 更新）无单独用户条目；#398（`6023f50`）与 #399（`6f34423`）合并在 `13a4199` 之后，不计入 RC2 的产品范围，在 RC2 之后的增量中分类。

## [0.21.0] - 2026-11-23

> **已发布**：tag `v0.21.0`（annotated，tag 对象 `416b3090cb89bf8451f7a77ce09e9082b845c108`）打在 `01b16dbf36dd4feab80aee05f9583cfe9bc1de13`（[#319](https://github.com/lingshf/ai-native-erp/pull/319) 的最终头，位于 `release/v0.21.0`；D484）；main 上的 squash 提交 `0494020` 不是 tag 目标。Release：<https://github.com/lingshf/ai-native-erp/releases/tag/v0.21.0>。tag 对 tag 的版本差异（D483，`git diff --shortstat`，无路径过滤）：[v0.20.0..v0.21.0](https://github.com/lingshf/ai-native-erp/compare/v0.20.0..v0.21.0)（两点）70 个文件，+4519/−550；[v0.20.0...v0.21.0](https://github.com/lingshf/ai-native-erp/compare/v0.20.0...v0.21.0)（三点，合并基 `a1a12448207372d6792b2497da852d08418c552b`）111 个文件，+6957/−548；`git rev-list --count` 两点 18、三点 23。

> **版本号**：D514，minor（0.20.0 → 0.21.0）：TLIST-06 让付款与收款页多了一个按钮，是用户可见的小功能。
>
> **RC 范围终点**固定为完整 SHA `3ae4848d36c4c06c2e208173e58ed2cac3771564`（[#317](https://github.com/lingshf/ai-native-erp/pull/317)）。v0.20.0 的 tag 指向 `90c762f05de39723852d1a381058301cab4da997`（在 `release/v0.20.0`，不在 main 上，树与 main 上的 #310 squash 提交相同），与范围终点的合并基是 `a1a12448207372d6792b2497da852d08418c552b`，所以对照用 main 侧的 `git log --oneline --first-parent a1a12448207372d6792b2497da852d08418c552b..3ae4848d36c4c06c2e208173e58ed2cac3771564`（8 行）。
>
> - 有条目：[#316](https://github.com/lingshf/ai-native-erp/pull/316)（TLIST-06，新增）、[#312](https://github.com/lingshf/ai-native-erp/pull/312)（SLOT-05，新增，开发工具，无用户可见变化）、[#311](https://github.com/lingshf/ai-native-erp/pull/311)（REFAC-12，变更，重构，无用户可见变化）、[#317](https://github.com/lingshf/ai-native-erp/pull/317)（DOC-22 (b)，变更，发布流程文档）。
> - **不需要条目**，单列：[#310](https://github.com/lingshf/ai-native-erp/pull/310)、[#313](https://github.com/lingshf/ai-native-erp/pull/313)（v0.20.0 的 RC 与日期，已随 v0.20.0 发布）、[#314](https://github.com/lingshf/ai-native-erp/pull/314)、[#315](https://github.com/lingshf/ai-native-erp/pull/315)（S21 评审、S22 决定，设计）。DOC-22 (a)（[#309](https://github.com/lingshf/ai-native-erp/pull/309)）在 v0.20.0 的范围内，已列在 v0.20.0。
>
> Demo 与窗口证据只写在 [docs/demo/v0.21.0 的 run-through](docs/demo/v0.21.0/run-through.md)；版本差异数字（D483）见[发布说明](docs/release/v0.21.0-release-notes.md)。

S22 Sprint 的用户可见改动只有 TLIST-06。**无迁移，无依赖变化**，已有账套不需要 migrate，不改过账规则与任何金额、数量口径。

### Added（用户可见）

- **付款与收款页多一个“刷新列表”按钮（TLIST-06，[#316](https://github.com/lingshf/ai-native-erp/pull/316)，合并提交 `eac0c37`）**：在“核销分配”页签的表格之前（英文 “Refresh list”），重读已加载的未结项；已选的未结项与核销总额保留，不清空草稿；确认过账待定（结果未知）时按钮仍可用，不影响原请求与“安全重试过账”。Tab 顺序多一站。

### Added（开发工具，无用户可见变化）

- **窗口门禁快照工具（SLOT-05，[#312](https://github.com/lingshf/ai-native-erp/pull/312)，合并提交 `7c7cafd`）**：`scripts/slot/gate-snapshot.ps1`，记录 node 进程、父进程链、cwd、CPU 秒与端口监听者，只记录不判定。

### Changed（无用户可见变化）

- **付款与收款页组件拆分（REFAC-12，[#311](https://github.com/lingshf/ai-native-erp/pull/311)，合并提交 `9c05266`）**：`SettlementEntry` 拆到 `trade-settlements/`，行为不变。
- **Demo 模板第 23 条（DOC-22 (b)，[#317](https://github.com/lingshf/ai-native-erp/pull/317)，合并提交 `3ae4848`）**：引用 `gate-snapshot.ps1`，写明参数、退出码与开窗前判定标准，只改文档。

## [0.20.0] - 2026-11-23

> **已发布**：tag `v0.20.0`（annotated，tag 对象 `97e9a23d2a3f78cda15bd1601ab2b0233779adc3`）打在 `90c762f05de39723852d1a381058301cab4da997`（[#310](https://github.com/lingshf/ai-native-erp/pull/310) 的最终头，位于 `release/v0.20.0` 分支上；D484）；发布日 2026-11-23。main 上的 #310 squash 提交 `2ce7821000066d73a563de16a9d9f8601e704495` 不是 tag 目标，但两者的树相同（均为 `23b709c82788b84cd64c42088f274602b4cad1bc`，`git rev-parse` 核对）。Release：<https://github.com/lingshf/ai-native-erp/releases/tag/v0.20.0>。tag 对 tag 的版本差异（D483，`git diff --shortstat`，无路径过滤）：[v0.19.0..v0.20.0](https://github.com/lingshf/ai-native-erp/compare/v0.19.0..v0.20.0)（两点）64 个文件，+3827/−77；[v0.19.0...v0.20.0](https://github.com/lingshf/ai-native-erp/compare/v0.19.0...v0.20.0)（三点，合并基 `6156759c2aef6b9805aca70ba5505490e2bd4c5b`）92 个文件，+5506/−71；`git rev-list --count` 两点 14、三点 20。
>
> **发布候选（DEMO-21）**：RC 范围终点固定为完整 SHA `a1a12448207372d6792b2497da852d08418c552b`（[#309](https://github.com/lingshf/ai-native-erp/pull/309)）。
>
> **版本号**：TLIST-05（[#301](https://github.com/lingshf/ai-native-erp/pull/301)，`f9024d5fd320396a328ee7a91a20b2c79042006c`）是用户可见的小功能，取 minor（0.19.0 → 0.20.0）。FLAKE-08 `49f3254`、SLOT-04 `5b6a4bf`、#307 `013d681`、DOC-21 `276fd3b` 对该终点的 `git merge-base --is-ancestor` 退出码均为 0；TLIST-05 同为 0。协调者预期是补丁版本，已告知并认可 v0.20.0。
>
> v0.19.0 不在 main 上（D484）：tag 指向 `10292ede0906f96d26806bdd9bb7e8b4e72279c8`（在 `release/v0.19.0`），与 main 的合并基是 `6156759c2aef6b9805aca70ba5505490e2bd4c5b`。`git diff --name-only 10292ede0906f96d26806bdd9bb7e8b4e72279c8 6156759c2aef6b9805aca70ba5505490e2bd4c5b -- packages scripts` 为空，所以从 `6156759…` 到 `a1a1244…` 在 packages / scripts / 两个 package 文件上的差异就是本版本的产品与工具改动：`git diff --shortstat 6156759c2aef6b9805aca70ba5505490e2bd4c5b a1a12448207372d6792b2497da852d08418c552b -- packages scripts package.json package-lock.json` 为 7 个文件（+455/−55）。没有迁移。对照 `git log --oneline --first-parent v0.19.0..a1a12448207372d6792b2497da852d08418c552b`（固定在该完整 SHA，`git rev-list --count --first-parent` 为 9 行）：
> - 有条目：[#301](https://github.com/lingshf/ai-native-erp/pull/301)（TLIST-05，新增）、[#304](https://github.com/lingshf/ai-native-erp/pull/304)（SLOT-04，变更，开发工具，无用户可见变化）、[#303](https://github.com/lingshf/ai-native-erp/pull/303)（FLAKE-08，修复，测试基础设施）、[#305](https://github.com/lingshf/ai-native-erp/pull/305)、[#307](https://github.com/lingshf/ai-native-erp/pull/307)、[#309](https://github.com/lingshf/ai-native-erp/pull/309)（发布 / Demo 流程文档）。
> - **不需要条目**，单列：[#302](https://github.com/lingshf/ai-native-erp/pull/302)（v0.19.0 的 RC，已随 v0.19.0 发布）、[#306](https://github.com/lingshf/ai-native-erp/pull/306)（S20 评审与回顾，设计）、[#308](https://github.com/lingshf/ai-native-erp/pull/308)（S22 计划，设计）。
>
> Demo 与窗口证据在 [docs/demo/v0.20.0](docs/demo/v0.20.0/README.md)，窗口结果（含第一窗口的失败与原因）、D492 清单和体积重测只写在其 [run-through](docs/demo/v0.20.0/run-through.md)，此处不重复；两点 / 三点版本差异（D483）见 [发布说明](docs/release/v0.20.0-release-notes.md)。

S21 Sprint 的用户可见改动只有 TLIST-05。**无迁移，无依赖变化**，已有账套不需要 migrate，不改过账规则与任何金额、数量口径。

### Added（用户可见）

- **业务事件与转账队列多一个“刷新列表”按钮（TLIST-05，[#301](https://github.com/lingshf/ai-native-erp/pull/301)，合并提交 `f9024d5`）**：两个列表在“新增 ·”一行 / 状态筛选之后各多一个“刷新列表”按钮（英文 “Refresh list”），只重读第一页；设置视图与编辑器内的列表不变；草稿编辑器打开时按钮仍可用，刷新不清空草稿。数字取自 #301 正文：`BusinessEvents` 路由块 +137 B（上限 +300 B），首屏与其他块 ±0。

### Changed（无用户可见变化）

- **槽位运行脚本（SLOT-04，[#304](https://github.com/lingshf/ai-native-erp/pull/304)，合并提交 `5b6a4bf`）**：`scripts/slot/` 开发工具（调用位置检查 `Assert-CallLocation` 等），不影响运行时与界面。
- **发布与 Demo 流程文档**：DOC-21 送审清单（[#305](https://github.com/lingshf/ai-native-erp/pull/305)）、Demo 模板第 22–25 条（[#307](https://github.com/lingshf/ai-native-erp/pull/307)）、`git grep` 单一来源自查（[#309](https://github.com/lingshf/ai-native-erp/pull/309)），只改文档。

### Fixed（测试基础设施）

- **`ledger-reports` 测试的偶发失败（FLAKE-08，[#303](https://github.com/lingshf/ai-native-erp/pull/303)，合并提交 `49f3254`）**：只修测试里的可疑用例，产品代码不变。

## [0.19.0] - 2026-11-23

> **已发布**：tag `v0.19.0`（annotated，tag 对象 `a858945bdb7f25072a259e31d64609be350d97a6`）打在 `10292ede0906f96d26806bdd9bb7e8b4e72279c8`（[#302](https://github.com/lingshf/ai-native-erp/pull/302) 的最终头，位于 `release/v0.19.0` 分支上；D484 / D510）；发布日 2026-11-23。main 上的 #302 squash 提交 `c6d5e2469ac2efd389e1560e81cae29c5d8c4719` 不是 tag 目标：它的树 `3b4bac63c806417e781ebaee4e9dd966e28541a9` 与 tag 树 `8fd3b054e2469a93baea53a1b8491fe87bdef046` 不同，差异是 `c6d5e24` 多含 TLIST-05（[#301](https://github.com/lingshf/ai-native-erp/pull/301)，延后，不在 v0.19.0 内）。`git diff --name-only 6156759c2aef6b9805aca70ba5505490e2bd4c5b 10292ede0906f96d26806bdd9bb7e8b4e72279c8 -- packages scripts` 为空（已核对）。Release：<https://github.com/lingshf/ai-native-erp/releases/tag/v0.19.0>。完整版本差异：[v0.18.0..v0.19.0](https://github.com/lingshf/ai-native-erp/compare/v0.18.0..v0.19.0)（两点，60 个文件，+4280/−208，`git diff --shortstat v0.18.0 v0.19.0`）；合并基对比：[v0.18.0...v0.19.0](https://github.com/lingshf/ai-native-erp/compare/v0.18.0...v0.19.0)（三点，自合并基 `3f8f2ff9fd010ff63fb8d891b4a4b1209d4cd0ee`，87 个文件，+5655/−206，会重现 v0.18.0 已发布的 DEMO-19 文档路径，因两个发布分支分叉）。
>
> **发布候选（DEMO-20）**：RC 范围终点固定为完整 SHA `6156759c2aef6b9805aca70ba5505490e2bd4c5b`（MEAS-01 [#298](https://github.com/lingshf/ai-native-erp/pull/298)）。TLIST-04 `ea24f87`、REFAC-11 `6fbc2da`、MEAS-01 `6156759` 对该终点的 `git merge-base --is-ancestor` 退出码均为 0，所以版本号取 minor（0.18.0 → 0.19.0）。tag 目标按 D484：打在 `release/v0.19.0` 上审核通过的 RC 头（已于 D510 授权并打好，见上）。
>
> v0.18.0 不在 main 上（D484），它与 main 的合并基是 `3f8f2ff9fd010ff63fb8d891b4a4b1209d4cd0ee`。对照 `git log --oneline --first-parent v0.18.0..6156759c2aef6b9805aca70ba5505490e2bd4c5b`（**固定在该完整 SHA 上共 8 行**，每行一个 PR）：
> - 有条目：[#296](https://github.com/lingshf/ai-native-erp/pull/296)（TLIST-04，新增）、[#299](https://github.com/lingshf/ai-native-erp/pull/299)（REFAC-11，变更，无用户可见变化）、[#298](https://github.com/lingshf/ai-native-erp/pull/298)（MEAS-01，变更，开发工具，无用户可见变化）。
> - 已发布、只改日期或只改设计 / 流程文档，**不需要条目**，单列：[#293](https://github.com/lingshf/ai-native-erp/pull/293)（v0.18.0 的 RC 与 Demo，已随 v0.18.0 发布）、[#295](https://github.com/lingshf/ai-native-erp/pull/295)（v0.18.0 发布日与链接，只改日期）、[#294](https://github.com/lingshf/ai-native-erp/pull/294)（S20 计划，设计）、[#297](https://github.com/lingshf/ai-native-erp/pull/297)（S19 评审与回顾，设计）、[#300](https://github.com/lingshf/ai-native-erp/pull/300)（S21 计划，设计）。
>
> 冻结后、开窗前合并的（#301 于 2026-11-23 17:20:02 PST 合并，窗口 17:25:43 PST 才开）[#301](https://github.com/lingshf/ai-native-erp/pull/301)（TLIST-05，`f9024d5fd320396a328ee7a91a20b2c79042006c`）**延后**：它不是 RC 范围终点 `6156759…` 的祖先（`git merge-base --is-ancestor f9024d5… 6156759…` 退出码 1），不进入 v0.19.0。
>
> 与 `3f8f2ff` 相比，`git diff --shortstat 3f8f2ff9fd010ff63fb8d891b4a4b1209d4cd0ee 6156759c2aef6b9805aca70ba5505490e2bd4c5b -- packages scripts` 为 14 个文件（+1280/−196）。没有迁移。完整版本差异（两点）与合并基对比（三点，D483）的链接和数字见上。Demo 与窗口证据在 [docs/demo/v0.19.0](docs/demo/v0.19.0/README.md)（D480 窗口已于 2026-11-23 运行并关闭：步骤 1–3 实测退出码 0；步骤 4 依据 `slot-summary-real.log` 第 122 行 `demo-capture exit=0` 与第 123 行 `runner done` 确认完成，runner 退出码未单独记录（D508），15 项检查 0 失败，6 张截图；D504 重测 PASS：Dimensions +103 B、TradeOrders +204 B、首屏与其余 ±0）。两处 `npm ci` 的控制台输出未保存，按 D500 先例接受（D506），替代证据见 run-through。

S20 Sprint：一项用户可见的小功能（TLIST-04）、一项只拆分文件的重构（REFAC-11）和一项开发工具（MEAS-01）。**无迁移，无依赖变化**，已有账套不需要 migrate，不改过账规则与任何金额、数量口径。

### Added（用户可见）

- **财务维度页多一个“刷新列表”按钮（TLIST-04，[#296](https://github.com/lingshf/ai-native-erp/pull/296)，合并提交 `ea24f87`）**：“财务维度”页的“新建配置”之后多一个“刷新列表”按钮（英文 “Refresh list”）。点它按当前公司、类型与上级维度从第一页重新读取列表；所选项和正在编辑的内容保留，不弹确认，编辑器打开时仍可用。Tab 顺序在“新建配置”之后多一站。数字取自 #296 正文：`Dimensions` 路由块 +103 B（上限 +200 B），首屏、其他块与 CSS ±0。

### Changed（无用户可见变化）

- **订单详情内部拆分（REFAC-11，[#299](https://github.com/lingshf/ai-native-erp/pull/299)，合并提交 `6fbc2da`）**：`OrderView` 的函数体拆到 `packages/web/src/trade-orders/` 下的新文件（`order-view.tsx` 212 → 49 行，另有 Hook、事实、订单行与操作文件），只搬移，DOM、文案、样式、键盘与请求不变。依据 #299 正文 R4（5 个场景 base 与 head 逐字节相同，jsdom 证明）；订单页路由块 +204 B（预算 +900 B，`-HASH` 口径，D502）。
- **测量脚本入库（MEAS-01，[#298](https://github.com/lingshf/ai-native-erp/pull/298)，合并提交 `6156759`）**：`scripts/measure/` 新增 `bundle-compare.mjs`、`bundle-measure.mjs` 与 README，统一包体积测量口径（只开发工具，不影响运行时与界面）；另有一个 tooling 测试。`git diff --stat 5664fea f4aa1e0 -- packages/web` 输出为空（#298 正文）。

## [0.18.0] - 2026-11-23

> **已发布**：tag `v0.18.0`（annotated，tag 对象 `bf9e003a62d605d18750e313db288ef29f698c98`）打在 `422d24b`（[#293](https://github.com/lingshf/ai-native-erp/pull/293) 的最终头，位于 `release/v0.18.0` 分支上；D484 / D501）；发布日 2026-11-23。main 上的 #293 squash 提交 `5398eb8` 不是 tag 目标。Release：<https://github.com/lingshf/ai-native-erp/releases/tag/v0.18.0>。完整版本差异：[v0.17.0..v0.18.0](https://github.com/lingshf/ai-native-erp/compare/v0.17.0..v0.18.0)（两点，tag 到 tag 的直接差异，47 个文件，+2643/−274，`git diff --shortstat v0.17.0 v0.18.0`）；合并基对比：[v0.17.0...v0.18.0](https://github.com/lingshf/ai-native-erp/compare/v0.17.0...v0.18.0)（三点，自合并基 `1638445`，69 个文件，+4176/−272，`git diff --shortstat v0.17.0...v0.18.0`，会重现 v0.17.0 已发布的 DEMO-18 文档路径，因两个发布分支分叉）。`git diff --name-only 6787f52 422d24b -- packages scripts` 为空（已核对），tag 提交以 `3f8f2ff` 为祖先（`merge-base --is-ancestor` 退出码 0），不含 `5398eb8`（退出码 1）。产品代码基线为 `main` `6787f52`（REFAC-10 [#291](https://github.com/lingshf/ai-native-erp/pull/291) 的合并提交；S19 的两项开发任务全部已合并，该提交的 main Full run 45288533288 绿）；文档基线为 `3f8f2ff`（[#292](https://github.com/lingshf/ai-native-erp/pull/292)，main Full run 45288780685 绿）。v0.17.0 打在 `release/v0.17.0` 分支上、不在 main 上（D484），所以 `v0.17.0` 到 main 的范围里含 v0.17.0 已发布的文档提交。对照 `git log --oneline --first-parent v0.17.0..3f8f2ff9fd010ff63fb8d891b4a4b1209d4cd0ee`（**固定在该完整 SHA 上共 7 行**，每行一个 PR；`v0.17.0` 与 main 的合并基是 `1638445`）：
> - 有条目：[#288](https://github.com/lingshf/ai-native-erp/pull/288)（TLIST-03，新增）、[#291](https://github.com/lingshf/ai-native-erp/pull/291)（REFAC-10，变更，无用户可见变化）。
> - 已发布、只改日期或只改设计 / 流程文档，**不需要条目**，单列：[#286](https://github.com/lingshf/ai-native-erp/pull/286)（v0.17.0 的 RC 与 Demo，已随 v0.17.0 发布）、[#289](https://github.com/lingshf/ai-native-erp/pull/289)（v0.17.0 发布日与链接，只改日期）、[#287](https://github.com/lingshf/ai-native-erp/pull/287)（S19 计划，设计）、[#290](https://github.com/lingshf/ai-native-erp/pull/290)（S18 评审与回顾，设计）、[#292](https://github.com/lingshf/ai-native-erp/pull/292)（D492 / D493 / D495 写入发布清单与 Demo 模板，流程文档）。
>
> 与 `v0.17.0` 相比，`git diff --shortstat v0.17.0 3f8f2ff9fd010ff63fb8d891b4a4b1209d4cd0ee -- packages` 为 8 个文件（+508/−255）；`scripts/` 没有改动；没有迁移，没有 `package.json` / lock 改动。tag 目标按 D484：打在 `release/v0.18.0` 上审核通过的 RC 头，授权前不打。完整版本差异（两点）与合并基对比（三点，D483）的链接和数字在 tag 创建后核对填入。
>
> Demo（真实 Chrome，R3 时段，端口 4203，6 张截图，含科目表 390 px 实测与 Tab / Enter / 空格的原生键盘记录；17 项显式检查全部通过，另有 7 条取证记录，记录不计入检查数）：[docs/demo/v0.18.0](docs/demo/v0.18.0/README.md)。被测运行器头与工具头见该目录 [run-through.md](docs/demo/v0.18.0/run-through.md) 的 SHA 角色表（被测运行器头不是 RC 头，其后只改文档、日志与截图）；步骤 4 的两次调用失败（D498 / D499）也记在那里：4a 在脚本主体前退出；4b 已做预检、构建（只写 tool worktree 的 dist）和进程采样，但没有起服务、造数或开端口。

S19 Sprint：一项用户可见的小功能（TLIST-03）和一项只拆分文件的重构（REFAC-10）。按 SemVer 取 minor（0.17.0 → 0.18.0），因为科目表页多了一个按钮。**无迁移，无依赖变化**，已有账套不需要 migrate，不改过账规则与任何金额、数量口径。

### Added（用户可见）

- **科目表页多一个“刷新列表”按钮（TLIST-03，[#288](https://github.com/lingshf/ai-native-erp/pull/288)，合并提交 `bd8d71f`）**：“科目表”页的“新建科目”之后多一个“刷新列表”按钮（英文 “Refresh list”）。点它按当前公司从第一页重新读取科目；所选公司和正在编辑的内容保留，不弹确认，编辑器打开时仍可用。Tab 顺序在“新建科目”之后多一站。数字取自 #288 正文：`Accounts` 路由块 gzip-9 3688 → 3775 B（+87 B），首屏 JS 160933 → 160942 B（+9 B）。

### Changed（无用户可见变化）

- **订单列表内部拆分（REFAC-10，[#291](https://github.com/lingshf/ai-native-erp/pull/291)，合并提交 `6787f52`）**：`OrderList` 的函数体拆到 `packages/web/src/trade-orders/` 下的新文件（`order-list.tsx` 278 → 54 行，另有 Hook、筛选栏、表格与消息栏文件），只搬移，DOM、文案、样式、键盘与请求不变。依据 #291 正文的 R4（7 个场景 base 与 head 逐字节相同，jsdom 证明）；订单页路由块 +265 B（预算 +900 B）。

## [0.17.0] - 2026-11-23

> **已发布**：tag `v0.17.0`（annotated，tag 对象 `f820579c07dff7a2bbbe12efcb015796eca2e0dd`）打在 `b874b1c`（[#286](https://github.com/lingshf/ai-native-erp/pull/286) 的最终头，位于 `release/v0.17.0` 分支上；D484 / D494）；发布日 2026-11-23。main 上的 #286 squash 提交 `d519bb4` 不是 tag 目标。Release：<https://github.com/lingshf/ai-native-erp/releases/tag/v0.17.0>。完整版本差异：[v0.16.0..v0.17.0](https://github.com/lingshf/ai-native-erp/compare/v0.16.0..v0.17.0)（两点，tag 到 tag 的直接差异，50 个文件，+3370/−330，`git diff --shortstat v0.16.0 v0.17.0`）；合并基对比：[v0.16.0...v0.17.0](https://github.com/lingshf/ai-native-erp/compare/v0.16.0...v0.17.0)（三点，自合并基 `35df068`，73 个文件，+4469/−331，`git diff --shortstat v0.16.0...v0.17.0`，会重现 v0.16.0 已发布的 DEMO-17 文档路径，因两个发布分支分叉）。`git diff --name-only 1638445 b874b1c -- packages scripts` 为空（已核对），tag 提交以 `1638445` 为祖先（`merge-base --is-ancestor` 退出码 0），不含 `d519bb4`（退出码 1）。产品代码基线为 `main` `1638445`（REFAC-09 [#285](https://github.com/lingshf/ai-native-erp/pull/285) 的合并提交；S18 的三项开发任务全部已合并，该提交的 main Full run 45281272956 绿）。v0.16.0 打在 `release/v0.16.0` 分支上、不在 main 上（D484），所以 `v0.16.0` 到 main 的范围里含 v0.16.0 已发布的文档提交。对照 `git log --oneline --first-parent v0.16.0..1638445`（**固定在 `1638445` 上共 10 行**，每行一个 PR）：
> - 有条目：[#285](https://github.com/lingshf/ai-native-erp/pull/285)（REFAC-09，变更，无用户可见变化）、[#284](https://github.com/lingshf/ai-native-erp/pull/284)（TLIST-02，新增）、[#283](https://github.com/lingshf/ai-native-erp/pull/283)（RUNMAIN-01，变更，Demo 工具，产品无用户可见变化）、[#278](https://github.com/lingshf/ai-native-erp/pull/278)（FIX-TADJ-BUSY，变更，无用户可见变化；条目原在 v0.16.0 之后的 `[Unreleased]`，转入本版，**不重复添加**，D484）。
> - 已发布、只改日期或只改设计 / 流程文档，**不需要 `[Unreleased]` 条目**，单列：[#277](https://github.com/lingshf/ai-native-erp/pull/277)（v0.16.0 的 RC 与 Demo，已随 v0.16.0 发布）、[#279](https://github.com/lingshf/ai-native-erp/pull/279)（v0.16.0 发布日与链接，只改日期）、[#276](https://github.com/lingshf/ai-native-erp/pull/276)（FIX-TADJ-BUSY 任务书，设计）、[#280](https://github.com/lingshf/ai-native-erp/pull/280)（S17 评审与回顾，设计）、[#281](https://github.com/lingshf/ai-native-erp/pull/281)（Demo 模板要求 18–19 与发布清单，D487，流程文档）、[#282](https://github.com/lingshf/ai-native-erp/pull/282)（S18 计划，设计）。
>
> 与 `v0.16.0` 相比，`git diff --shortstat v0.16.0 1638445 -- packages` 为 10 个文件（+655/−303）；`scripts/` 只新增 `scripts/demo/assert-web-dist.ps1` 与 `scripts/demo/selftest-web-dist.ps1` 两个文件（+204）；没有迁移，没有 `package.json` / lock 改动（`git diff --name-only v0.16.0 1638445 -- package.json package-lock.json '**/migrations/**'` 无输出）。
>
> Demo（真实 Chrome，R3 时段，端口 4203，8 张截图，含 Tab / Enter / 空格的原生键盘记录与 390 px 实测；23 项显式检查全部通过，另有 9 条取证记录，记录不计入检查数）：[docs/demo/v0.17.0](docs/demo/v0.17.0/README.md)，被测运行器头为 `319778c`（不是当前 RC 头；该提交之后只改文档，`docs/demo/v0.17.0/scripts`、`packages`、`scripts` 均无改动）。

S18 Sprint：一项用户可见的小功能（TLIST-02）、一项只拆分文件的重构（REFAC-09）和一项 Demo 工具（RUNMAIN-01），加上 v0.16.0 之后合并的 FIX-TADJ-BUSY。按 SemVer 取 minor（0.16.0 → 0.17.0），因为贸易主数据页多了一个按钮。**无迁移，无依赖变化**，已有账套不需要 migrate，不改过账规则与任何金额、数量口径。

### Added（用户可见）

- **贸易主数据列表多一个“刷新列表”按钮（TLIST-02，[#284](https://github.com/lingshf/ai-native-erp/pull/284)，合并提交 `34b5ae3`）**：“贸易主数据”页列表上方，“新增配置”之后多一个“刷新列表”按钮（英文 “Refresh list”），伙伴、产品、记账配置、付款条件、税码五类对象都有。点它按当前公司、类型与搜索词从第一页重新读取列表；搜索词、所选类型和正在编辑的内容保留，不改地址与浏览器历史，不弹离开确认；编辑器打开时它仍可用。Tab 顺序在“新增配置”之后多一站。无新 CSS、无迁移。依据：#284 正文“用户可见变化”与“L2–L7 用例对照”（jsdom 用例）；真实 Chrome 的原生键盘（Tab / Enter / 空格）与 390 px 排布见 Demo。体积（#284 正文“L10 打包”，D432 口径）：产物为 Vite 构建的 `index.js` 首屏块与 `TradeMaster` 路由块；方法为 gzip-9（哈希文件名遮蔽后），base 与 head 各在新建的分离 worktree 构建；首屏 JS 160919 → 160933 B（**+14 B**），`TradeMaster` 路由块 4572 → 4658 B（**+86 B**）；来源：#284 正文“L10 打包”。

### Changed（无用户可见变化）

- **发票列表内部拆分（REFAC-09，[#285](https://github.com/lingshf/ai-native-erp/pull/285)，合并提交 `1638445`）**：`invoice-list.tsx` 中 294 行的 `InvoiceList` 拆成精简后的 86 行文件（函数 62 行）和 `trade-invoices/` 下 4 个新文件，只搬移，页面外观、文案、键盘与焦点、地址与请求都不变。依据：#285 正文 R4（10 个场景 base 与 head 逐字节相同）。体积（R7，D432 口径，D476 预算 +900 B）：产物为 Vite manifest 构建的发票页路由 `src/TradeInvoices.tsx` 的 route-added JS；方法为 gzip-9（哈希文件名遮蔽后）；结果 21939 → 22365 B，**+426 B**；首屏块 raw 530584 → 530584 B（±0）；来源：#285 [评论 3](https://github.com/lingshf/ai-native-erp/pull/285#issuecomment-7115662750)（输出）与[评论 15](https://github.com/lingshf/ai-native-erp/pull/285#issuecomment-7115931144)（构建来源）。
- **Demo 运行脚本缺 dist 时明确报错（RUNMAIN-01，[#283](https://github.com/lingshf/ai-native-erp/pull/283)，合并提交 `afafe37`）**：新增 `scripts/demo/assert-web-dist.ps1`（应用 worktree 缺 `packages/web/dist` 或 dist 过期时几秒内以 `web-dist: missing` / `stale` 与 `npm run build` 提示退出）与自测 `scripts/demo/selftest-web-dist.ps1`；不改产品代码，构建产物不变。`v0.17.0` 的 `run-main.ps1` 在迁移之前调用它。依据：#283 正文。D488：开发期间对 4203 端口的两次额外运行是协调偏差，不作为发布证据。
- **预览在途期间被取代的请求不再让“忙碌”状态一直不清（FIX-TADJ-BUSY，[#278](https://github.com/lingshf/ai-native-erp/pull/278)，合并提交 `b75d30a`）**：预付 / 贷项 / 纠错页（`TradeAdjustments`）里，预览请求在途时若被取代，旧请求落定后页面现在会清除忙碌状态。**无用户可见变化**：正常操作下预览在途期间草稿字段本就禁用；只有绕过禁用的程序化编辑，才会从“一直忙碌”变成“可继续操作”。体积（F6）：产物为 `TradeAdjustments-*.js`（base `26b16b0` 与 head `e9dce29` 各在一个干净 worktree 中构建）；方法为 gzip-9（哈希文件名遮蔽后）；结果 6285 → 6282 B，**−3 B**（raw 19515 → 19500 B）；来源：#278 PR 正文 F6 一节。无迁移。
## [0.16.0] - 2026-11-23

> **已发布**：tag `v0.16.0`（annotated，tag 对象 `c240c42da61c6ccc4e67294b2e3bfbd7ba930412`）打在 `ac1c1d4`（[#277](https://github.com/lingshf/ai-native-erp/pull/277) 的最终头，位于 `release/v0.16.0` 分支上；D484）；发布日 2026-11-23。main 上的 #277 squash 提交 `22f3217` 不是 tag 目标。Release：<https://github.com/lingshf/ai-native-erp/releases/tag/v0.16.0>。完整版本差异：[v0.15.0..v0.16.0](https://github.com/lingshf/ai-native-erp/compare/v0.15.0..v0.16.0)（两点，tag 到 tag 的直接差异，61 个文件，+3117/−989，`git diff --shortstat v0.15.0 v0.16.0`）；合并基对比：[v0.15.0...v0.16.0](https://github.com/lingshf/ai-native-erp/compare/v0.15.0...v0.16.0)（三点，自合并基 `93d5b04`，82 个文件，+4126/−985，会重现 v0.15.0 已发布的 DEMO-15 的 20 个路径，因两个发布分支分叉）。`git diff --name-only 35df068 ac1c1d4 -- packages scripts` 为空（已核对）。产品代码基线为 `main` `35df068`（REFAC-07 [#275](https://github.com/lingshf/ai-native-erp/pull/275) 的合并提交；S17 的三项开发任务全部已合并，该提交的 main Full run 45263713443 绿）。v0.15.0 打在 `release/v0.15.0` 分支上、不在 main 上（D482），所以 `v0.15.0` 到 main 的范围里含 v0.15.0 已发布的文档提交。对照 `git log --oneline --first-parent v0.15.0..35df068`（**固定在 `35df068`** 上共 7 行，每行一个 PR；[#276](https://github.com/lingshf/ai-native-erp/pull/276) 是 `35df068` 之后才合并的纯设计 PR，单列，不需要条目）：
> - 已发布或只改日期，**不需要 `[Unreleased]` 条目**：[#269](https://github.com/lingshf/ai-native-erp/pull/269)（v0.15.0 的 RC 与 Demo，已随 v0.15.0 发布）、[#272](https://github.com/lingshf/ai-native-erp/pull/272)（v0.15.0 发布日与链接，只改日期）。
> - 有条目：[#271](https://github.com/lingshf/ai-native-erp/pull/271)（新增）、[#270](https://github.com/lingshf/ai-native-erp/pull/270)、[#275](https://github.com/lingshf/ai-native-erp/pull/275)（变更，无用户可见变化）。
> - 无用户可见变化，条目在下面“文档与流程”：[#273](https://github.com/lingshf/ai-native-erp/pull/273)（S16 评审与回顾的设计文档）、[#274](https://github.com/lingshf/ai-native-erp/pull/274)（Demo 模板与发布清单）。
>
> 与 `v0.15.0` 相比，`git diff --name-only v0.15.0 35df068 -- packages` 共 23 个文件（`--shortstat`：+1698/−962），没有迁移（仍为 020），没有 `package.json` 改动；`scripts/` 只有 1 个文件、1 行（`scripts/test-shard-weights.json`，#271 为新测试文件加的估算权重）。tag 目标按 D484：打在 `release/v0.16.0` 上审核通过的 RC 头，与 v0.14.0、v0.15.0 一致（已打）。**FIX-TADJ-BUSY（[#276](https://github.com/lingshf/ai-native-erp/pull/276) 任务书）推迟，不在 v0.16.0 发布。**

S17 Sprint：一项用户可见的小功能（TLIST-01）、两项只拆分文件的重构（REFAC-07、REFAC-08）。按 SemVer 取 minor（0.15.0 → 0.16.0），因为订单列表与发票列表多了一个按钮。**无迁移，无依赖变化**，已有账套不需要 migrate，不改过账规则与任何金额、数量口径。

### Added（用户可见）

- **订单列表与发票列表的筛选栏多一个“刷新列表”按钮（TLIST-01，[#271](https://github.com/lingshf/ai-native-erp/pull/271)，合并提交 `0ce9940`）**：按钮在“清除”之后（英文 “Refresh list”），点它按当前已应用的筛选从第一页重新读取；筛选栏里还没点“应用”的输入保留，不改地址与浏览器历史，不弹离开确认，不清录入区草稿。Tab 顺序在“清除”之后多一站。无新 CSS、无迁移。依据：#271 正文“用户可见变化”与“验收对照”（U2–U7，七个 jsdom 用例，两个列表各跑一遍）；真实 Chrome 下 1440 / 390 px 的排布见 Demo。

### Changed（无用户可见变化）

- **预付 / 贷项 / 纠错页内部拆分（REFAC-07，[#275](https://github.com/lingshf/ai-native-erp/pull/275)，合并提交 `35df068`）**：`TradeAdjustments.tsx` 中 643 行的 `ActionEntry` 拆成精简后的 73 行（文件共 173 行）和 `trade-adjustments/` 下 9 个新文件，只搬移，页面外观、文案、键盘与焦点、存储与请求都不变。依据：#275 正文 R4 逐步等价表（16/16 场景 base 与 head 逐字节相同，RESULT: PASS）与 R3（Web 全部 jsdom 测试 25 个文件、347 个用例通过，`trade-adjustments.test.tsx` diff 为空）。**体积（R7，D454 首屏口径，D476 预算 +900 B）**：产物为两次 Vite manifest 构建中 trade-adjustments 路由的 route-added JS；方法为 gzip-9（哈希文件名遮蔽后）；结果 11774 → 12531 B，**+757 B**，在 +900 B 之内；其余各路由 +0 B（来源：[#275 评论](https://github.com/lingshf/ai-native-erp/pull/275#issuecomment-7113487980)）。
- **`tradeGuiSmoke` 测试支撑代码拆分（REFAC-08，[#270](https://github.com/lingshf/ai-native-erp/pull/270)，合并提交 `adeac52`）**：`smoke.ts` 由 262 行减到 97 行，拆入 `smoke/` 下 5 个模块，只改测试支撑代码，不改断言、等待与浏览器回调。依据：#270 正文 T2：断言调用链 base 与 head 各 11 条，仅 `() => pending` 变为读取函数 `() => pending()`，其余 10 条逐字相同。

### 文档与流程（无用户可见变化）

- **S16 评审与回顾（[#273](https://github.com/lingshf/ai-native-erp/pull/273)，合并提交 `d43fe6d`）**：设计文档，记录 D474、D475、D478–D482。
- **Demo 模板与发布清单（[#274](https://github.com/lingshf/ai-native-erp/pull/274)，合并提交 `72137e7`）**：S16 回顾行动。Demo 模板要求 17：干跑前先 `npm run build`，标准时段流程，SR-X6 行原样抄录；发布清单：PR 正文顶部“当前状态”、对照 first-parent 日志核对 CHANGELOG、两条 compare 链接。

## [0.15.0] - 2026-11-23

> **已发布**：tag `v0.15.0`（annotated，tag 对象 `121eaa4e931384dbae4faced105879f04411f35b`）打在 `e66ddd8`（[#269](https://github.com/lingshf/ai-native-erp/pull/269) 的最终头，位于 `release/v0.15.0` 分支上，不在 main 上；D482）；发布日 2026-11-23。Release：<https://github.com/lingshf/ai-native-erp/releases/tag/v0.15.0>。完整版本差异：[v0.14.0..v0.15.0](https://github.com/lingshf/ai-native-erp/compare/v0.14.0..v0.15.0)（两点，tag 到 tag 的直接差异，68 个文件，+3263/−741，`git diff --shortstat v0.14.0 v0.15.0`）；合并基对比：[v0.14.0...v0.15.0](https://github.com/lingshf/ai-native-erp/compare/v0.14.0...v0.15.0)（三点，自合并基 `072a575`，98 个文件，会重现已发布的 DEMO-15 的 30 个路径，因两个发布分支分叉）。`git diff 00d1ed4 e66ddd8 -- packages` 为空（已核对），tag 提交以 `00d1ed4`、`fe371bf`、`1a7f2d7` 为祖先（`merge-base --is-ancestor` 均退出码 0）。产品代码基线为 `main` `00d1ed4`（REFAC-05b [#265](https://github.com/lingshf/ai-native-erp/pull/265) 的合并提交；S16 的四项开发任务全部已合并，该提交的 main Full run 45247858180 绿）。tag 不含其后合并进 main 的产品改动（REFAC-08 [#270](https://github.com/lingshf/ai-native-erp/pull/270)、TLIST-01 [#271](https://github.com/lingshf/ai-native-erp/pull/271)）；`scripts/` 与 `00d1ed4` 的差异是 `scripts/slot/` 下 6 个文件（SLOT-03，运行器工具）。Demo（6 张截图，真实 Chrome，含 390 px 实测，证明页面正常渲染，非逐像素对比）在 tag 内：[docs/demo/v0.15.0](https://github.com/lingshf/ai-native-erp/blob/v0.15.0/docs/demo/v0.15.0/README.md)。

S16 Sprint：一项用户可见的小功能（TORD-08）、一项只拆分文件的重构（REFAC-05b）和两项开发流程变化（CI-03、SLOT-03）。按 SemVer 取 minor（0.14.0 → 0.15.0），因为订单详情多了一列。**无迁移（仍为 020），无依赖变化**，已有账套不需要 migrate，不改过账规则与任何金额、数量口径。

### Added（用户可见）

- **订单详情多一列“贷项冲回数量”（TORD-08，[#262](https://github.com/lingshf/ai-native-erp/pull/262)）**：订单行表在“未开票数量”之后、“单价”之前多一列，显示该行未作废贷项冲回的数量；没有贷项时显示 `0`，读取中显示“…”。“已开票数量”仍是扣除贷项后的净数（v0.14.0 起，TINV-09）。例（#262 的 jsdom 用例）：订购 10.5、已开票 6、未开票 4.5、冲回 4。不新增 SQL（#262 的 K4：base 与 head 均为 4 条语句）、不改迁移。**面向调用方**：`GET /api/v1/trade/orders/{id}/invoicing` 响应的 `invoiced[]` 每行多了必填字段 `creditedQuantity`（decimal，同 `invoicedQuantity` 格式；契约 `tradeOrderInvoicingSchema` 为严格对象），请求、端点与参数未变（依据：`git diff --stat 94aefc2 00d1ed4 -- packages` 的契约改动只有 `packages/core/src/contracts/trade-documents.ts` 一行）。订单行表最小宽 920 → 1040 px，390 px 宽下仍在表格容器内横向滚动，该宽度的实测记录由 DEMO-16 给出。

### Changed（仅加载体积，无界面变化）

- **订单页 `OrderWorkspace` 拆分（REFAC-05b，[#265](https://github.com/lingshf/ai-native-erp/pull/265)，合并提交 `00d1ed4`）**：`order-workspace.tsx` 由 608 行减到 110 行，逻辑拆入 `use-order-entry.ts`、`order-entry-commands.ts` 与若干展示组件，只搬移，界面和行为不变。测量对象为订单页路由 `src/TradeOrders.tsx` 的“路由新增 JS”，方法为 D432（文件名哈希屏蔽后的 gzip-9），base `fe371bf` 与 head `deaac5c` 各在 clean worktree 构建，来源为 #265 正文“P7 打包字节”表：JS 17842 → 18694 B（**+852 B**，上限 ≤ +900 B）。其余路由 ±0；首屏（`index.html` 静态 JS 闭包）未压缩 530516 → 530516 B（±0），屏蔽哈希后 160904 → 160906 B（+2 B，D454）；CSS ±0。这与 TORD-08 下面的逐文件差值是不同的测量（文件级 vs 路由新增），不相加。数字取自 #265 正文，发布前未重测。
- **TORD-08 的体积（#262 正文“构建来源”）**：测量对象为构建产物的各文件，方法为 D432，base `22bd1ce` 与 head `ed3de42`：`TradeOrders` JS 11655 → 11696 B（+41 B）、`TradeOrders` CSS 887 → 888 B（+1 B）、`index` JS 160121 → 160125 B（+4 B），合计 +46 B。数字取自 #262 正文，发布前未重测。

### 开发流程（无界面变化）

- **测试支撑代码的类型错误改为 PR CI 失败（CI-03，[#261](https://github.com/lingshf/ai-native-erp/pull/261)，合并提交 `22bd1ce`）**：修掉测试支撑代码里的 11 个 tsc 错误，并把 SLOT-02 预检的 tsc 基线设为 `{}`；此后这类类型错误会使 PR CI 失败。只改 5 个文件，不含产品代码。有一处行为变化（D469）：`smoke.ts` 里 3 处原先被忽略的 `intervals: [20]` 改为实际生效的 `interval: 20`。合并后耗时（#261 评论“CI-03 决定 3”，测量对象为 main Full browser shard 3，方法为比较 base `94aefc2` run 45230507382 与合并后 `22bd1ce` run 45234362498）：smoke 文件（4 tests）6605 ms → 6799 ms（+2.9%）、shard 3 vitest `Duration` 8.20 s → 8.41 s（+2.6%）、shard 3 作业 31 s → 31 s（0%）。
- **slot 采样规则 R3（SLOT-03，[#266](https://github.com/lingshf/ai-native-erp/pull/266)，合并提交 `1a7f2d7`）**：SR-X6（归属未知的 `node.exe` 不计数但完整记录）；`slot-run.ps1` 新增 `-Ports` 参数（非 `-Stub` 时缺省退出码 4，端口已被监听退出码 7，查询失败退出码 8）；日志新增 `tooling head=` 行，`processes.tsv` 新增 `sr-x6` 列，新增 `selftest-ports.ps1`；`check-manifest.mjs` 一行改动（超出原范围，已在 PR 中披露）。只改 `scripts/slot` 与路线图 §5，不改 `packages/`。
## [0.14.0] - 2026-11-23

> **已发布**：tag `v0.14.0`（annotated，tag 对象 `8fd8940635cc821c0e60e7cdd42e74c481704844`）打在 `f325792`（#264：`release/v0.14.0` 上的 DEMO-15 文档与截图，D473 / D479），不在 main 上；发布日 2026-11-23。Release：<https://github.com/lingshf/ai-native-erp/releases/tag/v0.14.0>。完整变更对比：[v0.13.1...v0.14.0](https://github.com/lingshf/ai-native-erp/compare/v0.13.1...v0.14.0)。`git diff 94aefc2 f325792 -- packages scripts` 为空（已核对），tag 提交以 `072a575` 为祖先（退出码 0），不含 TORD-08（`fe371bf`，退出码 1）与 SLOT-03（`33d5068`，退出码 1）。产品代码基线为 `main` `94aefc2`（REFAC-06c [#256](https://github.com/lingshf/ai-native-erp/pull/256) 的合并提交，S15 五项全部已合并；该提交的 main Full run 45230507382 绿）；上一个提交 `bfeccb7`（TINV-09 [#250](https://github.com/lingshf/ai-native-erp/pull/250)）的 main Full run 45227250621 绿。Demo（12 张截图，6 页 × 中英文，证明页面正常渲染，非逐像素对比）在 tag 内：[docs/demo/v0.14.0](https://github.com/lingshf/ai-native-erp/blob/v0.14.0/docs/demo/v0.14.0/README.md)。

S15 Sprint：一项用户可见的功能变化（TINV-09）、一处按钮文案修正（JV-FIX-01）、一项开发流程变化（CI-02）和重构。按 SemVer 取 minor（0.13.1 → 0.14.0），因为 TINV-09 改变订单的已开票数量与开票状态；**有迁移（019 → 020，只重算已保存的开票状态，不改表结构）**，无依赖变化，不改过账规则、贷项金额与数量上限。

### Changed（用户可见）

- **贷项冲减订单的已开票数量（TINV-09，[#250](https://github.com/lingshf/ai-native-erp/pull/250)）**：订单行的已开票数量 = 未作废发票行数量之和 − 这些发票行上未作废贷项数量之和。订单详情的已开票 / 未开票数量、订单列表的“开票状态”列和“开票状态”筛选都按新口径；被冲回的数量可以再开票，过账时的订单匹配用同一口径。贷项过账与取消贷项时，开票状态在同一事务里刷新。订单页教学说明中英各多一句。迁移 020 只重算已保存的开票状态（用例 V7：PO-07 已开完后部分贷项 `full` → `partial`，PO-08 全部贷项 `full` → `none`，其余订单不变；`schema_migrations` 为 20 行）。v0.13.1 及更早，贷项不改变开票状态。已有账套须 migrate 到 020。
- **凭证页工具栏按钮改名（JV-FIX-01，[#254](https://github.com/lingshf/ai-native-erp/pull/254)）**：“重试” → “刷新列表”（Retry → Refresh list）。按钮一直只是重新读取凭证列表，行为不变；账套读取失败时错误提示里的“重试”不变。该文案自 M0-10 起如此，不是回归。

### Changed（仅加载体积，无界面变化）

- **期末结账、调整、贸易报表、核销四页不再加载发票页代码（REFAC-06b，[#251](https://github.com/lingshf/ai-native-erp/pull/251)）**：四页改为直接从 `trade-invoices/use-invoice-leave-guard.ts` 导入。以下数字的测量对象为各路由“路由新增 JS / CSS”，方法为 D432（文件名哈希屏蔽后的 gzip-9），base `5803ae8` 与 head `69e15a3` 各在 clean worktree 构建（合并提交 `0d2cdd3` 相对 head 的 `packages/` 差异为空），来源为 #251 正文 B4 逐路由表：
  - 期末结账 JS −10287 B、CSS −1246 B；调整 JS −14537 B、CSS −1246 B；贸易报表 JS −10185 B、CSS −1246 B；核销 JS −10286 B、CSS −1246 B；
  - 发票页路由 JS +220 B、CSS ±0（超出任务书 +200 B，按 D462 ① 接受）；
  - 其余路由 JS −3 B 至 +4 B，CSS ±0（D462 视同噪声）；
  - 首屏入口块 `index.js`（测量对象：入口块文件，不是路由新增）：未压缩 −167 B；文件名哈希屏蔽后的 gzip-9 −82 B（D432 方法，base `5803ae8` 与 head `69e15a3`）；来源为 #251 正文 B4 “首屏与 D462 的解释”一节的入口块条目，与上面的逐路由表分开；D462 ② 接受。
  - 数字取自 #251 正文，发布前未重测（合并基 `5803ae8`）。
  - **REFAC-06c（[#256](https://github.com/lingshf/ai-native-erp/pull/256)，合并提交 `94aefc2`）**：`InvoiceEntry` 拆成 hooks、命令和展示组件，无界面变化。测量对象为发票页路由 `src/TradeInvoices.tsx` 的“路由新增 JS”，方法为 D432（文件名哈希屏蔽后的 gzip-9），merge base `03f129b` 与 head `50ebfa4` 各在 clean worktree 构建，来源为 #256 正文 P7 节的路由表：JS 21006 → 21896 B（**+890 B**，D461 上限 ≤ +900 B）。其余路由的路由新增 JS、首屏入口（`index.html` 闭包，JS 160872 → 160872 B）和 CSS（两侧都有的 12 个文件，屏蔽哈希后内容摘要相同）均为 ±0。这与上面 06b 的 +220 B 是不同 PR、不同基线的两次测量，不相加。数字取自 #256 正文，发布前未重测（D466：不按新 main 重测）。

### 内部

- **PR CI 运行 SLOT-02 静态预检（CI-02，[#248](https://github.com/lingshf/ai-native-erp/pull/248)）**：`ci.yml` 的 verify 在 Typecheck 后多一步 `node scripts/slot/preflight.mjs --root .`，基线外有新发现即失败，使 `test/support/**` 与 `*.slow.test.ts` 的类型错误在合并前暴露。无界面变化。

### 文档

- `docs/user/trade.md`、`docs/user/ui-guide.md`、`docs/user/README.md` 与两张订单相关流程图补写贷项冲减口径与迁移 020；凭证页按钮改名见 `ui-guide.md`。
- 无用户可见变化：S15 计划与任务书、S14 评审与回顾（#249）、发布流程“数字三项”规则（#253）。
## [0.13.1] - 2026-11-23

> **已发布**：tag `v0.13.1`（annotated，tag 对象 `5feb803b…`）打在 `002c237`（Demo [#245](https://github.com/lingshf/ai-native-erp/pull/245) 的 squash 提交），`git diff 48ba245 002c237 -- packages scripts` 为空（已核对，D21 / D398），产品代码与 `48ba245` 相同；发布日 2026-11-23。Release：<https://github.com/lingshf/ai-native-erp/releases/tag/v0.13.1>。完整变更对比：[v0.13.0...v0.13.1](https://github.com/lingshf/ai-native-erp/compare/v0.13.0...v0.13.1)。Demo（真实 Chrome，7 个页面 × 中英文共 14 张，证明拆分后正常渲染，非逐像素对比）在 tag 内：[docs/demo/v0.13.1](docs/demo/v0.13.1/README.md)。产品代码基线为 `main` `48ba245`（REFAC-06 [#242](https://github.com/lingshf/ai-native-erp/pull/242) 的合并提交；main Full run 45211228377 绿）。自 v0.13.0 的 tag（`9866728`）到 `48ba245`，`packages/` 下 29 个文件（+2765/−2651），`scripts/` 下无变化（已核对）。

S14 Sprint：三项只搬移的重构和一项测试夹具类型修正。**没有用户可见的功能变化**；无迁移（仍为 019），无依赖变化，不改过账规则。按 SemVer 取 patch（0.13.0 → 0.13.1）。

### Changed（仅加载体积，无界面变化）

- **业务事件、总账报表、期末结账、贸易报表四页少加载凭证页代码（REFAC-04，[#240](https://github.com/lingshf/ai-native-erp/pull/240)）**：共用件改为直接从 `journals/*` 导入，这四个路由的闭包不再含 `Journals.tsx`。路由新增 JS（屏蔽哈希后的 gzip-9）：业务事件 −7320 B、总账报表 −9145 B、期末结账 −9144 B、贸易报表 −9144 B；其余 10 个路由 ±0。代价（D453 例外）：凭证页 +1017 B，首屏入口 +63 B 原始 / +13 B gzip-9。数字取自 #240 正文，发布前未重测。

### 内部（只搬移，不改行为）

- **订单页拆分（REFAC-05，[#238](https://github.com/lingshf/ai-native-erp/pull/238)）**：`TradeOrders.tsx`（1483 行）按职责拆到 `trade-orders/`；DOM、文案、样式不变。订单路由新增 JS +59 B。
- **发票页拆分（REFAC-06，[#242](https://github.com/lingshf/ai-native-erp/pull/242)）**：`TradeInvoices.tsx`（1465 行）拆到 `trade-invoices/`，7 个导入方不改；发票页的 5 条路由各 −23 B（gzip-9）；首屏入口 +3 B（文件名哈希屏蔽后经 gzip-9 压缩测得；D454 视同 ±0）。两个数字分开记。
- **期初夹具类型修正（FIX-01，[#241](https://github.com/lingshf/ai-native-erp/pull/241)）**：只改 `packages/infra/test/support/legacy-opening-fixture.ts` 的类型，产品代码不变。

### 文档

- 用户文档不需要改功能说明；`docs/user` 与 `docs/flows` 里指向拆分前文件的 `file:line` 来源引用已逐条改为 48ba245 上 `trade-invoices/` 的实际位置（D455）。

## [0.13.0] - 2026-11-23

> **已发布**：tag `v0.13.0`（annotated，tag 对象 `51fc727b…`）打在 `9866728`（Demo [#236](https://github.com/lingshf/ai-native-erp/pull/236) 的 squash 提交），`git diff f1536e1 9866728 -- packages scripts` 为空（已核对，D21 / D398），产品代码与 `f1536e1`、`ef0de69` 相同；发布日 2026-11-23。Release：<https://github.com/lingshf/ai-native-erp/releases/tag/v0.13.0>。完整变更对比：[v0.12.0...v0.13.0](https://github.com/lingshf/ai-native-erp/compare/v0.12.0...v0.13.0)。Demo（真实 Chrome，TORD-07 筛选记忆 12 张）在 tag 内：[docs/demo/v0.13.0](docs/demo/v0.13.0/README.md)。产品代码基线为 `main` `ef0de69`（REFAC-01b [#224](https://github.com/lingshf/ai-native-erp/pull/224) 的合并提交，S13 功能全部合并；该提交的 main Full run 45201528305 绿）；其后的 `f1536e1` 只是 v0.12.0 Demo 文档（[#233](https://github.com/lingshf/ai-native-erp/pull/233)）。自 v0.12.0 的 tag 目标 `a7e2d99` 到 `f1536e1`，`packages/` 下 43 个文件（+5679/−3385），`scripts/` 下 3 个文件（+421/−45）。

S13 Sprint：订单筛选写入地址栏、旧账迁移虚构演练与操作手册、导入峰值内存回到预算、三项只搬移的重构。**无迁移**，无依赖变化，不改过账规则。新增用户可见功能，版本号取 minor（0.12.0 → 0.13.0）。

### Added（用户可见）

- **订单列表筛选写入地址栏（TORD-07，[#223](https://github.com/lingshf/ai-native-erp/pull/223)）**：应用筛选后，地址形如 `#/trade-orders?company=…&party=…&side=…&invoicing=…&from=…&to=…`（只写已设置的项），刷新、书签或粘贴链接后筛选与列表还原。只用“替换地址”：应用 / 清除不新增浏览器历史、不弹离开确认、不清掉订单表单草稿；切换账套仍保留原有确认（D423）。地址中的筛选任一项无效则整组忽略、显示全部订单，并提示“链接中的筛选条件无效，已忽略；当前显示全部订单。”和“清除”。订单详情行的数量、已开票数量、单价、折扣按语言加千分位；页面教学说明改为“筛选保存在地址中，刷新或复制链接后保持”。**行为变化：v0.7.0 起“订单筛选不会被记住”不再成立。**
- **旧账导入演练命令与操作手册（M2-05a，[#227](https://github.com/lingshf/ai-native-erp/pull/227)）**：新命令 `npm run storage:admin -- legacy-import --snapshot-dir DIR --dry-run`：不带选项时输出快照 SHA 和六个导入选项各自的影响条数，带齐六个选项时输出可执行性、对象计数、草稿与原因；**不写任何目标库**，选项不全或同时给 `--target` 按用法错误拒绝。新文档 [`docs/migration-runbook.md`](docs/migration-runbook.md)（授权门槛、各步命令、错误码、回滚、证据、预算），并从 `docs/user/backup-and-legacy.md` 与根 README 链接。**全程只用虚构夹具（D417）**，没有连接真实旧账、4173 或 `.bak`；界面无变化。

### Changed

- **期初未结项校验提速（M2-05a，D430）**：每个（公司, 科目）只查询一次历史凭证，不再每条期初项扫描一遍；100 万行 GL 下 10 万条期初的校验由估算约 9 小时降到约 27 秒，判定结果不变，无迁移、无公开接口变化。
- **导入期初分批写入（M2-05b，[#232](https://github.com/lingshf/ai-native-erp/pull/232)，D434）**：校验通过的期初项暂存到临时计划库，在仍为**单一写事务**的期初阶段内每批 1000 项写入目标库。Bench（100 万 GL 行 + 10 万期初，Linux CI，run 45196607138）导入峰值 RSS 由 566.3 MiB（M2-05a 的已知缺口，超出 512 MiB 预算）降到 426.8 MiB，导入耗时 120.2 s → 93.5 s。导入结果、命令行参数、错误码不变；操作手册的“已知缺口”改为已关闭。

### Internal（无用户可见变化）

- **REFAC-01b（[#224](https://github.com/lingshf/ai-native-erp/pull/224)，D419）**：测试支撑代码 `tradeGuiScenario` 约 1440 行的函数体拆到 `trade-gui/scenario/` 的阶段模块，只搬移、不改行为。
- **REFAC-03（[#226](https://github.com/lingshf/ai-native-erp/pull/226)）/ REFAC-03b（[#231](https://github.com/lingshf/ai-native-erp/pull/231)，D438）**：`Journals.tsx` 拆为 `journals/` 下的模块，`CompanyJournals` 再拆为 Hook、命令模块和展示组件（函数由 1025 行降到 76 行），只搬移、不改行为。
- **测试修正（[#229](https://github.com/lingshf/ai-native-erp/pull/229)，D436）**：TORD-07 合并后，main Full 的两个浏览器分片（`trade-gui-zh-red-2`、`trade-gui-en-green-2`）因 e2e 仍断言“筛选后地址不变”而连续失败，#229 把该断言改为新行为；产品代码不变。
- **文档与流程**：S13 计划与任务书 [#222](https://github.com/lingshf/ai-native-erp/pull/222)、[#225](https://github.com/lingshf/ai-native-erp/pull/225)、[#228](https://github.com/lingshf/ai-native-erp/pull/228)、[#230](https://github.com/lingshf/ai-native-erp/pull/230)；v0.12.0 Demo [#233](https://github.com/lingshf/ai-native-erp/pull/233)。
- **测试**：新增 `legacy-opening-batches.test.ts`、`legacy-rehearsal.test.ts`、`trade-orders-fixtures.ts` 等（D425、D443 测试文件例外）；TORD-07 把 TORD-06 的地址断言改为精确值。

### 面向调用方（HTTP API、CLI、迁移）

- **CLI**：新增 `storage-admin legacy-import --snapshot-dir DIR --dry-run`（只读演练）。其余命令、参数、错误码不变。
- **迁移**：无（仍为 019）。**契约、过账规则、依赖**：无变化。

### 已知限制与已接受的决定

- 订单筛选地址：不记游标与每页条数；筛选任一项无效则整组忽略；切换账套仍弹确认（D423）；开票状态只能单选。
- **旧账迁移（M2）仍未完成**：演练只在虚构夹具上验证；真实旧账的演练和切换（M2-06）需用户另行授权，未开始。
- **性能（PG-05，gzip-9，取自 PR 正文）**：TORD-07 入口 +0.034 kB，订单页（含新共享块 `decimal-format.js`）+0.773 kB（预算 ≤ +1.0），CSS 0；发票页 −0.101 kB。两项迁移相关 Bench 为 Linux CI 实测，与 v0.12.0 相比的整体净变化未测量。
- TORD-07 按 D418 / D375 / D406 以 jsdom 与 CI 验收，没有真实 Chrome 截图；Demo 是否补拍待协调者决定。
- 刚合并时 main Full 曾因 TORD-07 与 e2e 断言不符失败（#223 到 #229 之间），#229 修复，`ef0de69` 的 Full 为绿。

## [0.12.0] - 2026-11-23

> **已发布（D414、D415）**：tag `v0.12.0`（annotated，tag 对象 `53867461…`）打在 `a7e2d99`（RC [#221](https://github.com/lingshf/ai-native-erp/pull/221) 的 squash 提交），相对 e703971 仅 1 个提交，`git diff e703971 a7e2d99 -- packages scripts` 为空（已核对），产品代码与 e703971 相同；发布日 2026-11-23。Release：<https://github.com/lingshf/ai-native-erp/releases/tag/v0.12.0>。产品代码基线为 `main` e703971（SLOT-02 [#220](https://github.com/lingshf/ai-native-erp/pull/220) 的合并提交，S12 功能全部合并；该提交的 main Full run 45136789585 绿）。自 v0.11.0 的 tag 目标 `024b7fa` 到 e703971，`packages/` 下 57 个文件（+6255/−3184）（SLOT-02 只改 `scripts/slot/` 与 roadmap，`git diff ab2ba1c e703971 -- packages` 为空，已核对）。Demo（真实 Chrome 截图、大额发票 390 宽实测）在 tag 之后合并：[docs/demo/v0.12.0](docs/demo/v0.12.0/README.md)。

S12 Sprint：发票深链接与地址栏筛选、订单按开票状态筛选、发票页打磨、页头说明、两项只搬移的重构。**含一个迁移（019）**，新增用户可见功能，版本号取 minor（0.11.0 → 0.12.0）。无依赖变化，不改过账规则。

### Added（用户可见）

- **发票详情深链接与筛选写入地址栏（TINV-07，[#208](https://github.com/lingshf/ai-native-erp/pull/208)）**：打开详情后地址含 `invoice=<编号>`，已应用的筛选写成 `party / side / from / to`；刷新和书签按地址恢复详情与筛选。只用“替换地址”（`history.replaceState`），不新增浏览器历史、不触发离开确认；每次写入都带 `company`，切换账套时去掉 `invoice` 与筛选；游标和每页条数不写地址。链接有误时：`invoice` 格式不对或不存在 / 属于别的账套显示“发票不存在或已不在本公司。”（格式不对不发请求）；筛选任一项无效则整组忽略并提示“链接中的筛选条件无效，已忽略；当前显示全部发票。”和“清除”；`company` 不在账套列表里（且带 `invoice` 或筛选）提示“链接中的公司不在已加载列表中，未打开”和“返回发票页”。**行为变化：v0.10.0 的“筛选刷新后清空”不再成立**（刷新后筛选与详情恢复）。
- **订单列表按开票状态筛选（TORD-06，[#209](https://github.com/lingshf/ai-native-erp/pull/209)）**：订单筛选栏“方向”之后多了“开票状态”下拉框（全部 / 未开票 / 部分开票 / 已开完），可与其他筛选组合，点“应用”生效，不写地址栏。API `GET /api/v1/trade/orders` 新增可选查询参数 `invoicing=none|partial|full`；非法值或重复键返回 400 `INVALID_REQUEST`。订单列表的“开票状态”列改为读存储值。
- **发票页打磨（TINV-08，[#219](https://github.com/lingshf/ai-native-erp/pull/219)）**：筛选栏与卡片标题之间多 16 px 留白；列表、详情抬头、详情行明细的匹配状态和详情未结项状态改为带符号的彩色徽标（文字不变，`aria-hidden` 符号）；详情“合计”三项在宽屏排成一行；详情行明细的数量、单价、折扣按语言加千分位（小数位原样）；开票预览的订单匹配表只格式化数量，单价与折扣不变（`TradeInvoices.tsx:1078`）。大额发票在 390 宽下已在 Demo 实测：合计 2 行、不溢出，页面无横向溢出（见 [Demo 记录](docs/demo/v0.12.0/README.md)）。
- **期末结账页整理（UI-15，[#206](https://github.com/lingshf/ai-native-erp/pull/206)）**：页头多一句说明；期间准入摘要徽标显示“贸易 / 税务”（英文 Trade / Tax），读屏另读“已准入 / 未准入”；复选框中文改为“准入贸易 / 准入税务”。
- **总账四页页头说明（UI-16，[#210](https://github.com/lingshf/ai-native-erp/pull/210)）**：科目表、财务维度、凭证、业务事件页头各一句说明，教学模式关闭时也显示。

### Changed

- **通用加载与失败提示（UI-17，[#213](https://github.com/lingshf/ai-native-erp/pull/213)）**：共享键 `master.loading` / `master.error` 的文案由“正在读取主数据…”“主数据请求失败…”改为“正在加载…”“请求失败。请检查连接和目标库配置后重试。”（英文同步），迁移核对、发票等非主数据页不再出现“主数据”。各页专用提示不变。
- **订单开票状态来源（TORD-06）**：列表“开票状态”列不再逐页聚合，改读新表 `trade_order_invoicing`；取值规则不变（已作废发票不计入，贷项、核销、冲销不改变状态）。

### Internal（无用户可见变化）

- **REFAC-02（[#214](https://github.com/lingshf/ai-native-erp/pull/214)）**：`BusinessEvents.tsx` 拆为 `business-events/` 下的模块，只搬移、不改行为。
- **REFAC-01（[#217](https://github.com/lingshf/ai-native-erp/pull/217)）**：端到端场景支撑代码 `trade-gui-scenario.ts` 拆到 `trade-gui/`，只搬移、不改行为。
- **SLOT-02（[#220](https://github.com/lingshf/ai-native-erp/pull/220)，`e703971`）**：独占时段 runner（`scripts/slot/`）开跑前先做静态检查（tsc + TDZ，退出码 0 / 4 / 6，基线只减不增），并在每个步骤子进程重置 `PSModulePath`，修复 D387 的 `Get-FileHash` 缺失；采样规则升为 R2（D411：SR-X1 外仓判定在命令行读不到时沿用）。开发者本机工具，不影响产品。
- **文档与流程**：S12 计划与任务书 [#205](https://github.com/lingshf/ai-native-erp/pull/205)、[#207](https://github.com/lingshf/ai-native-erp/pull/207)、[#211](https://github.com/lingshf/ai-native-erp/pull/211)、[#212](https://github.com/lingshf/ai-native-erp/pull/212)（含可读性 DoD）、[#218](https://github.com/lingshf/ai-native-erp/pull/218)；S11 评审与回顾 [#216](https://github.com/lingshf/ai-native-erp/pull/216)；v0.11.0 Demo [#204](https://github.com/lingshf/ai-native-erp/pull/204) 与日期 [#215](https://github.com/lingshf/ai-native-erp/pull/215)。
- **测试**：新增 `trade-invoice-links.test.tsx`、`trade-order-invoicing-migration.test.ts` 等；按任务书授权改写 TINV-05 / TINV-06 中 4 处“地址不变”的断言（TINV-07 D370）和 3 处徽标相关断言（TINV-08）。

### 面向调用方（HTTP API、迁移）

- **迁移 019**（`019-trade-order-invoicing.sql`）：新表 `trade_order_invoicing(company_id, order_id, status)`，每张订单恰一行，新订单由触发器写入 `none`，迁移时按已有发票回填；在过账与作废的既有事务内同步维护。**已有账套须先 `migrate` 到 019**；迁移在事务内，失败回滚、版本仍为 018。
- **契约**：`GET /api/v1/trade/orders` 追加可选 `invoicing`（纯追加，返回体不变）。其余契约、过账规则不变。
- **依赖**：无变化。

### 已知限制与已接受的决定

- 深链接不记游标和每页条数；筛选参数有任一项无效时整组忽略；有未保存草稿时刷新仍由浏览器离开警告拦截；取消后退会丢弃前进历史（D275）。
- 订单页筛选不写地址栏；开票状态筛选只能单选，没有按开票状态排序。
- 键名 `master.*` 仍被多页借用（命名债，候选池）。
- **性能（PG-05，gzip-9，数字取自各 PR 正文，各自的 base 不同，不能相加）**：UI-15 入口 +103 B、期末结账块 +73 B、CSS 0；UI-16 入口 +274 B、CSS 0；TINV-07 入口 +3 B、发票页块 +853 B；TINV-08 入口 0、发票页块 +219 B、发票页 CSS +17 B。UI-17（[#213](https://github.com/lingshf/ai-native-erp/pull/213)）入口 −11 B、CSS 0 B；TORD-06 未测量构建字节数；与 v0.11.0 相比的净变化未测量，发布前未重测。
- 真实 Chrome 验证在 PR 取证 head 上，不在合并后的 squash 提交上；UI-15 / 16 / 17、TINV-08 按 D375 / D377 / D384 / D406 以 jsdom 验收；视觉由 Demo 截图覆盖 UI-15、UI-16、TINV-08，UI-17 不进截图（D384）。
- 旧账迁移（M2）仍未完成：M2-05（演练）与 M2-06（切换）未开始，另需用户授权。
- Demo 记录与截图：[docs/demo/v0.12.0](docs/demo/v0.12.0/README.md)（真实 Chrome，4 个组合共 52 张）。

## [0.11.0] - 2026-11-22

> 产品代码基线为 `main` 68620fd（Full run 45114359894 绿）。自 v0.10.0（tag 所指提交 ae4fbaa）到 68620fd 共 10 个已合并 PR（#193–#202）；产品与测试提交是 TINV-06 [#199](https://github.com/lingshf/ai-native-erp/pull/199) + 修复 [#200](https://github.com/lingshf/ai-native-erp/pull/200)、UI-14 [#197](https://github.com/lingshf/ai-native-erp/pull/197)；其余为流程、脚本、权重与文档。**tag 目标（D335 的做法无法照搬）**：基线之后 main 上有 S12 的三个产品提交 UI-15 [#206](https://github.com/lingshf/ai-native-erp/pull/206)、UI-16 [#210](https://github.com/lingshf/ai-native-erp/pull/210)、UI-17 [#213](https://github.com/lingshf/ai-native-erp/pull/213)（`git diff --stat 68620fd 1d2602d -- packages` 为 19 个文件、389 行增、15 行删），它们在 Demo PR [#204](https://github.com/lingshf/ai-native-erp/pull/204)（squash 提交 `1d2602d`）之前合并，所以 `git diff 68620fd 1d2602d -- packages` 不为空，tag 不能打在 `1d2602d` 或本日期 PR 的 squash 提交上，否则 v0.11.0 会带入未做 Sprint 评审的 S12 改动。**已定（D398）：tag 目标 `024b7fa`**，即 RC [#203](https://github.com/lingshf/ai-native-erp/pull/203) 之后、S12 产品提交之前的最后一个提交（S12 计划 [#205](https://github.com/lingshf/ai-native-erp/pull/205)），`git diff 68620fd 024b7fa -- packages` 为空（已核对）；Demo 在该产品代码上取图，记录见 [docs/demo/v0.11.0](docs/demo/v0.11.0/run-through.md)（Demo 文档在 tag 之后合并，tag 内不含）。UI-15 #206、UI-16 #210、UI-17 #213 不在 v0.11.0，归入 v0.12.0。

S11 Sprint：发票详情对话框与侧栏分组。**无迁移**（最新仍是 018），无依赖变化，不改 HTTP 契约与过账规则。

### Added（用户可见）

- **发票详情对话框（TINV-06，#199、#200）**：发票列表的“外部单号”变为按钮（`aria-haspopup="dialog"`，`packages/web/src/TradeInvoices.tsx:1286–1297`），点击、Enter 或空格打开只读对话框（`TradeInvoiceDetail.tsx`），含抬头、九列行明细、合计、未结项（状态与未结余额）、核销记录与调整记录；Esc 或“关闭”后焦点回到原按钮，筛选、已加载页和滚动位置保持。读取失败显示错误和“重试”；404 只显示“发票不存在或已不在本公司。”，不提供重试（`TradeInvoiceDetail.tsx:88–126`）。教学开启时显示教学卡片（`:186–192`）。每次打开都重新请求一次 `GET /api/v1/trade/invoices/:id`（`staleTime` 0、`gcTime` 0，`:47–50`）。对话框不写地址栏、不新增深链接、不触发离开确认。
- **390 宽**：行明细表所在区域是可 Tab 聚焦的滚动区（`<section tabIndex=0>`，`:205–210`），在区域内横向滚动，页面本身不横向溢出（#199 的端到端断言）。
- **侧栏分组（UI-14，#197）**：原“总账”组拆成“凭证与业务事件”“贸易往来”“总账与结账”三组；链接文字、顺序与目标不变（共 16 个）；5 个有标题的组带 `role="group"` 与 `aria-labelledby`（`packages/web/src/App.tsx:205–237`；标签 `labels.ts:30–32`、`:93–95`）。≤760 px 组标题仍隐藏，样式未改（#197 正文）。

### Changed

- 侧栏“总账”组名不再出现（`journal.group` 标签已删除，`journal-labels.ts`）。

### Internal（无用户可见变化）

- **SLOT-01（#198）**：独占时段采样器入库 `scripts/slot/`（只支持 PowerShell 7，规则版本 R1），开发者本机工具，不进构建产物和 CI。
- **WEIGHT-01（#201、#202）**：`scripts/test-shard-weights.json` 三行权重按 CI 实测校准；合并后复测偏差 −20.3% / +10.3% / −1.4%，都在 ±25% 内。
- **PROC-08（#196）**：Demo 模板与发布清单落实 S10 回顾行动（日志入库与 `-text`、`-ErrorAction Stop` 负例、RC 正文证据索引）。
- **#193、#194、#195**：日期文档、S10 回顾与 S11 计划，只含文档。
- **测试**：新增 `trade-invoice-detail.test.tsx` 和端到端场景；#200 把 390 键盘滚动断言改为逐键等待滚动稳定（只改测试，产品代码不变）。

### 面向调用方（HTTP API）

- **未变**：`git diff --numstat v0.10.0 68620fd -- packages` 只涉及 `packages/web` 的 App、TradeInvoices、TradeInvoiceDetail（新）、样式、标签与测试，以及 `packages/infra/test/support/trade-gui-scenario.ts`；`packages/core/src`、`packages/infra/src`、`packages/infra/migrations` 无变化，`package.json` 与 lock 无变化。详情对话框使用既有的 `GET /api/v1/trade/invoices/:id`。

### 已知限制与已接受的决定

- **详情对话框是只读的**：没有地址栏深链接，不自动刷新（每次打开才读取）；404 不重试。
- **390 宽行明细在容器内横向滚动**，不是自动换行。
- **性能（PG-05，gzip-9，#199 取自 base `2a2dca1` 对 head `a8c4968`）**：入口 +10 B，发票路由块 +2447 B，发票页 CSS +228 B；#197 入口 +128 B（gzip-9），CSS 0 B。两者基线不同，不能相加；与 v0.10.0 相比的净变化未测量，发布前未重测。
- 真实 Chrome 验证在 PR 取证 head 上，不是合并后的 squash 提交。
- 旧账迁移（M2）仍未完成：M2-05（演练）与 M2-06（切换）未开始，另需用户授权。

## [0.10.0] - 2026-11-22

> 产品代码基线为 `main` 108684d（TINV-05 #189、GATE-01 #188 合并；PROC-07 #187）；历史说明：RC [#191](https://github.com/lingshf/ai-native-erp/pull/191) 基于 main `58e8422`（Full run 45006555904 绿），正式版 tag 在 `ae4fbaa`。自 v0.9.0（tag 所指提交 f943b8b）到 58e8422 共 5 个已合并 PR（#186–#190），其中 #186 是 S10 计划，#187 是流程文档，#190 是文档，#188、#189 是产品与测试提交。之后 main 只有文档提交，产品代码与 108684d 相同。按 D335，tag `v0.10.0` 打在 Demo PR [#192](https://github.com/lingshf/ai-native-erp/pull/192) 的 squash 提交 `ae4fbaa` 上（main Full run 45010014104 绿），不是 108684d；`git diff 108684d ae4fbaa -- packages` 为空。Demo 记录：[docs/demo/v0.10.0](docs/demo/v0.10.0/run-through.md)。

S10 Sprint：发票列表筛选。发票列表能按伙伴、方向、记账日期筛选；S9 回顾行动落入流程文档。**新增迁移 018**（只加一条索引，不改表、不改数据），无依赖变化，不改过账规则。

### Added（用户可见）

- **发票列表筛选（TINV-05，#189）**：「采购与销售发票」页的发票列表上方新增筛选栏：伙伴（伙伴代码，文本输入）、方向（全部 / 采购 AP / 销售 AR）、记账日期起、记账日期止（闭区间），以及「应用」「清除」；在任一输入框按 Enter 等同「应用」（`packages/web/src/TradeInvoices.tsx:1162–1226`）。「加载更多」沿用当前筛选；过账成功后按当前筛选刷新。起始日期晚于截止日期或伙伴代码格式不对时，在控件旁提示（`aria-describedby` 关联）且不发请求；有筛选但无结果时显示“没有符合条件的发票。” / “No invoices match the filters.”（`:1288`）。中英双语。
- **筛选不进地址栏**：地址、浏览器历史和离开确认的行为都不变，只改筛选栏不会弹离开确认；刷新、切换账套后筛选清空（`TradeInvoices.tsx:1077–1078`）。
- **布局**：1440 宽英文界面下四个字段占满一行，Apply / Clear 换到第二行（中文一行）；390 宽（#189 实测的英文绿色主题）下四个字段各占一行，Apply / Clear 在同一行（`TradeInvoices.tsx:1222–1229` 两按钮同在一个容器；截图 `head-en-green-part2-invoice-filter-plain-390.png`）；“来源订单”列宽与行高不变（#189 正文 §6.2）。

### Changed

- **迁移**：最新迁移 017 → **018**，只加索引 `trade_documents_party(company_id, party_id, sequence)`（`packages/infra/migrations/sqlite/018-trade-invoice-filters.sql`）。已有账套须先显式 migrate 到 018；升级前后 `trade_documents`、`trade_document_lines`、`open_items` 的全部行逐字相同（用例 “TINV-05 a 017 ledger with posted invoices upgrades to 018…”）。
- 发票列表的页面结构：无筛选时请求与响应与 v0.9.0 逐字节相同（见下“面向调用方”）。

### Internal（无用户可见变化）

- **GATE-01（#188）**：新增 `packages/web/src/leave-guard-gate.ts`（最小常驻闸门），`leave-guard-history.ts` 保留按页守卫，`App.tsx` 第 4–5 行改为静态导入闸门；入口块 gzip-9 相对 #188 自己的 base 减少 82 B（160517 → 160435，Node zlib；来源 #188 正文）；离开确认的触发时机、文案和渲染不变；新增 2 条 jsdom 用例。
- **PROC-07（#187）**：Demo 模板新增 390 px 页面宽度断言（`scrollWidth <= innerWidth`）、截断容差 `max(0, (字形盒高 − 行高) / 2) + 1 px`、核对表“seed 来源”“工具判定复核”两栏、日志完整保留写法；发布清单新增“行为描述有出处”“范围词逐项枚举”两项。
- **S10 计划（#186）与 #190**：只含设计文档。CSS-02 结案不合并（D325），`min-width: 8ch` 保留。
- **测试与权重（#188、#189）**：新增迁移测试、契约 / 页面 / 兼容性用例与端到端场景；`scripts/test-shard-weights.json` 增加 `trade-invoice-filters-migration.test.ts: 1000`；`trade-order-filters-migration.test.ts` 按 D307 改为“迁移到 017 为止”（断言值不变）。

### 面向调用方（HTTP API）

- **发票列表** `GET /api/v1/trade/invoices`：请求新增可选参数 `party`、`side`（`AP` / `AR`）、`from`、`to`（闭区间，`from > to` 返回 400，未知参数仍 400；`packages/core/src/contracts/trade-documents.ts:451–464`）。
- **响应不变**：不带新参数时，首页（`?company=DEFAULT&limit=2`，672 B）与带游标续页（668 B）的未解析响应体在 base（`c175a32`）与 head 上逐字节相同（SHA-256 见 #189 正文 §2；用例 `TINV-05 invoice list compatibility…`，`packages/infra/test/application/trade-documents.test.ts:4593–4642`）。旧客户端不传新参数即与之前相同。
- **未变**：发票预览 / 过账请求与响应、过账与匹配规则、CLI、日志、端口。`git diff --numstat v0.9.0 58e8422 -- packages/core/src packages/infra/src` 只涉及 trade-documents 的契约、应用、HTTP、存储四个文件和 `migrations.ts`。
- 无依赖变化。

### 已知限制与已接受的决定

- **筛选不保留**：刷新、切换账套或离开页面再回来都会清空；没有地址栏深链接（TINV-05 任务书决定 5）。
- **伙伴筛选是精确的伙伴代码**，不是名称搜索。
- **性能**：1 万张发票下 4 个场景热读 p95 为 12.9–15.5 ms（#189 正文 §3）；只有按伙伴筛选走新索引，按方向、按日期沿用公司索引并过滤。入口 gzip：#189 相对其 base +382 B（159645 → 160027，Python gzip-9；文案 +384 B、契约 +10 B），#188 相对其 base −82 B（160517 → 160435，Node zlib gzip-9）；两者基线与压缩实现不同，不能相加得出版本净值，与 v0.9.0 相比的入口净变化未测量。CSS +44 B（#189）。数字取自 PR 正文，发布前未重测。
- **取消离开确认会截断前进历史**（D275，沿用 v0.9.0）。
- 订单列表仍没有按开票状态的筛选 / 排序；发票列表“来源订单”列没有筛选。
- 真实 Chrome 的验证在 PR 取证 head 上，不是合并后的 squash 提交：#189 为 be9f566（= 最终 head），#188 为 a0bc28a（= 最终 head）。
- 旧账迁移（M2）仍未完成：M2-05（演练）与 M2-06（切换）未开始，另需用户授权。
## [0.9.0] - 2026-11-21

> 产品代码基线为 `main` 6478d10（S9 功能全部合并，Full 12/12，run 44985493365）；自 v0.8.0（tag 所指提交 deb80fc）到 6478d10 共 5 个已合并 PR 的 5 个 squash 提交（#177–#181；`git rev-list --count v0.8.0..6478d10` = 5），其中 #177 是 S9 计划，#178 是流程与文档，#179、#180、#181 是产品与测试提交。之后 main 只有文档提交（RC [#182](https://github.com/lingshf/ai-native-erp/pull/182)、Demo [#183](https://github.com/lingshf/ai-native-erp/pull/183)、S9 评审与回顾 [#184](https://github.com/lingshf/ai-native-erp/pull/184)，main `2df0a17` 为日期 PR 的基线），产品代码与 `6478d10` 相同。按 D21，tag `v0.9.0` 打在本日期 PR 合并后的 squash 提交上，不是 `6478d10`。Demo 记录（基线 `9bbabe7`）：[docs/demo/v0.9.0](docs/demo/v0.9.0/run-through.md)；Sprint 评审与回顾：[S9 评审](design/reviews/S9.md)、[S9 回顾](design/reviews/S9-retro.md)。

S9 Sprint：订单与发票双向可追溯。订单列表显示开票状态并支持深链接；发票列表显示来源订单；五个贸易页统一离开确认，并修复真实 Chrome 中后退不弹确认框的问题。**无新增迁移**（最新仍为 017），无依赖变化，不改过账规则。

### Added（用户可见）

- **订单列表新增“开票状态”列（TINV-03，#179）**：订单列表最后一列，文字 Badge：未开票（`!`）/ 部分开票（`i`）/ 已开完（`✓`），英文界面为 Not invoiced / Partly invoiced / Fully invoiced；不只靠颜色区分。状态与订单详情里的“已开票 / 未开票数量”用同一口径（已作废发票不计）。390 px 宽下该列不隐藏、不换行，表在 `.grid-wrap` 内横向滚动，页面本身不横向滚动。
- **订单页深链接 `#/trade-orders?company=<公司>&order=<订单号>`（#179）**：直接打开该公司下的这张订单只读详情，焦点落在详情区，刷新后仍是同一画面；之后改选公司会重写 `company` 并去掉 `order`，打开另一张订单会重写 `order`；只带 `company` 时只切换公司，缺省 `company` 时在当前公司下打开。异常提示：公司不在已加载列表（提示 + “返回列表”，清掉 `company` 与 `order`，焦点回公司下拉框）；订单号无效（含 `order=`，“值或格式无效。”）；订单不存在（“本公司没有该订单号的订单。”）；这两种“返回列表”只去掉 `order`，地址里原本有 `company` 就保留、没有就继续没有；其他读取失败沿用“重试”。
- **发票列表新增“来源订单”列（TINV-04，#181）**：有来源订单时显示链接，点击进入该订单详情；没有来源显示“—”，读屏读作“无来源订单”。390 px 宽下换行不隐藏：链接固定宽 26ch，最多 3 行，行高仍为 44，完整单号放在 `title` 中；列表变宽时在表格内横向滚动，页面本身不横向滚动。
- **五个贸易页统一离开确认（TINV-04，#181）**：发票、结算、调整、报表、期间准入五页有未提交修改时，点击链接、导航或浏览器后退 / 前进，都只弹一次统一确认框“本页有未提交的修改，仍要离开吗？”（英文 “This page has changes that are not submitted. Leave anyway?”）。订单页和主数据编辑器沿用各自的确认文案，后退 / 前进的处理改用同一个共享模块。

### Changed

- **报表、期间准入页（#181）**：旧 → 新：有未提交修改时，旧版直接阻止跳转；新版弹确认框，确认后可以离开。提交进行中或结果未知（busy）时，链接和历史导航仍直接阻止，不询问；付款与收款、调整、期间准入页存在待重试时同样阻止，期间准入页本地待确认记录读不出时也阻止；发票页的待重试算未保存修改，会询问，确认后可离开；报表页没有提交状态。
- **发票、结算、调整页（#181）**：离开时只确认，草稿不会丢；草稿和待处理的过账按公司保存在 sessionStorage，返回后恢复（D266）。
- **取消后退 / 前进（#179、#181）**：取消时地址和草稿保留，只询问一次，不调用 `history.go`；取消是通过在当前位置之后重新加入原地址实现的，所以**原来在前方的历史项（可前进到的页面）会被丢弃**，这是 D275 已接受的限制。
- 迁移：**无**。最新迁移仍为 017，已有 v0.8.0 账套不需要再 migrate（`git diff --name-only v0.8.0 6478d10` 中没有迁移目录或 `package.json` / lock 变化）。

### Fixed

- **真实 Chrome 中后退不弹确认框（#181，D280、D282）**：HashRouter 的 popstate 监听器先于离开确认执行；现改为模块加载时就装上常驻闸门（`App.tsx` 静态引入 `leave-guard-history.ts`），取消时先拦下事件再恢复原地址。离开确认的安装改为 layout effect，输入第一个字符后紧接着后退也会询问。订单页同样受益。
- **付款 / 收款、调整页过账进行中闪现“结果未知”（FLAKE-06，#180）**：点“确认过账”后请求还在进行时，不再出现“过账结果未知”警告和禁用的“安全重试过账”按钮；只有确实没收到服务器答复（或刷新后恢复出待处理过账）时才显示。
- **从订单开票时偶发带入两次（FLAKE-07，#180）**：发票页消费 `fromOrder` 只取用一次，不会再偶发第二次带入并无故弹出“放弃未保存的草稿？”确认框，焦点稳定停在“外部发票号”。

### Internal（无用户可见变化）

- **PROC-06（#178）**：Demo 模板增加“先 build 并断言 dist 严格晚于 HEAD 提交时间”、要求 12 的两条验证路径和断言逐条核对表；发布清单增加“CHANGELOG 只增不删”“‘已验证’写明命令与取证 head”两项；v0.8.0 release-notes 第 3 行去掉过时提示；`components.css` 第 3–4 行注释改为现状（CSS 产物字节不变）。
- **测试与权重（#180、#181）**：新增 web / infra 用例与端到端场景；`scripts/test-shard-weights.json` 增加 `leave-guard-history.test.ts` 的权重 150（手工估计，待 CI 耗时复核）。
- **S9 计划（#177）**，只含设计文档。

### 面向调用方（HTTP API）

- **订单列表** `GET /api/v1/trade/orders`：每个列表项新增必填 `invoicing`（`none` / `partial` / `full`），与 `GET …/orders/:orderId/invoicing` 推算的状态一致（#179）。请求参数、排序与分页不变。
- **发票列表**：每个列表项新增可空 `orderId`（来源订单号）（#181）。
- **未变**：`tradeOrderListQuerySchema`、`tradeOrderSchema`、`tradeOrderInvoicingSchema`（#179 正文，`git diff` 为空）；发票预览 / 过账请求与响应、过账与匹配规则、CLI、日志、端口。新增字段是响应里的增量：请求契约不变；能忽略未知字段的客户端无需改动，但 v0.8.0 的两个列表项 schema 是 z.strictObject，仍用旧严格校验的客户端会拒绝带新字段的响应，需要更新。依据：`git diff --numstat v0.8.0 6478d10 -- packages/core/src packages/infra/src` 只涉及 trade-documents 的三个文件（+2/−0、+3/−1、+47/−5），删除 / 改写的行是把已开票谓词抽成共用片段（#179 正文）。
- 无依赖变化。

### 已知限制与已接受的决定

- **取消离开确认会截断前进历史**（D275）：见上。
- **PG-05 体积预算超出，均已接受**：入口 gzip +375 B（预算 +300 B，超 75 B，D284，换来修复真实 Chrome 的草稿丢失）；CSS 实测 +106 B，超预算 6 B（D295 已接受）。数字取自 #181 正文，发布前未重测。后续可选清理：入口只保留最小常驻闸门；删除已冗余的 `.tinv-source { min-width: 8ch }`。
- 真实 Chrome 的验证在 PR 取证 head 上，不是合并后的 squash 提交；#179 的取证 head 是 470fb6d，最终合并 head 是 d4967af，评审修复（只涉及导航与历史逻辑）沿用前者的时段证据（D270），这部分只由 jsdom 历史轨迹用例证明。#181 的取证 head 就是最终 head 5f3be0a。
- 旧账迁移（M2）仍未完成：M2-05（演练）与 M2-06（切换）未开始，另需用户授权。

## [0.8.0] - 2026-11-21

> 产品代码基线为 `main` 3720e96（S8 功能与流程任务全部合并，Full 12/12，run 44956152354）；自 v0.7.0（tag 所指提交 9f557f7）到产品基线 3720e96 共 5 个已合并 PR 的 5 个 squash 提交（#168–#172；`git rev-list --count v0.7.0..3720e96` = 5），其中 #168 是设计提交，#169、#170 是流程文档，#171、#172 是产品与测试提交。之后 main 只有文档提交（RC #173、Demo #174、S8 评审与回顾 #175，main `fc54f69` 为日期 PR 的基线），产品代码与 `3720e96` 相同。按 D21，tag `v0.8.0` 打在本日期 PR 合并后的 squash 提交上，不是 `3720e96`。Demo 记录（基线 981151d）：[docs/demo/v0.8.0](docs/demo/v0.8.0/run-through.md)。

S8 Sprint：从订单开票。订单详情逐行显示已开票 / 未开票数量，并提供“开票”入口；发票页按订单带入还没开票的数量，生成发票草稿。**无新增迁移**（最新仍为 017），无依赖变化，不改过账规则。

### Added（用户可见）

- **订单详情显示已开票 / 未开票数量，并提供“开票”入口（TINV-02，#172）**：已保存订单（保存后或按订单号查询）的详情，订单行表在“数量”后新增“已开票数量”“未开票数量”两列；未开票数量 = 订单数量 − 已开票数量，用精确小数计算（百万分位，不经浮点）。某行没有剩余时显示绿色“已开完”徽标；超开的行在徽标前显示负数余量。表下方有“开票”入口，指向 `#/trade-invoices?company=<公司>&fromOrder=<订单号>`；所有行都已开完时变成禁用按钮，`aria-describedby` 指向原因“该订单所有行都已开完发票，没有可开票的数量。”。每次详情挂载时读取一次开票信息（见下“面向调用方”）；读取中两列显示“…”、入口禁用并有状态行；读取失败时订单照常显示，出现错误提示和“重试”，两列仍为“…”，入口保持禁用。教学说明改为介绍这两列和“过账时仍按订单匹配校验”。
- **发票页按订单带入草稿（TINV-01，#171）**：从 `#/trade-invoices?company=X&fromOrder=Y` 打开发票页，按订单填入表头（方向、往来方、订单号、价格含税、舍入）和行（商品、税码、单价、折扣 %、可计税费用、订单行号），数量只带入**每行还没开票的部分**，已开完的行跳过；行号在草稿中重新编为 L1、L2…。外部发票号留空，记账 / 单据 / 税日期沿用空白草稿的默认值（当天），需要自己核对修改；填好后焦点停在“外部发票号”。打开后地址里的 `fromOrder` 立即去掉，刷新不会再填一次。当前有未保存草稿时先弹确认框，取消则保留原草稿。提示：订单已全部开票（信息，不生成行）；订单不存在（接口错误码 `NOT_FOUND`，错误）；其他读取失败（含其他 400、503、网络错误，错误 + “重试”）；链接里的公司不在已加载的公司列表（错误“公司不在已加载列表中，未带入”+“取消”，不显示录入区、不读订单；点“取消”或改选其他公司后丢弃这次带入并回到录入区，已有草稿照常恢复）；存在结果未知的过账（警告，不填）。教学模式打开时，发票页教学提示末尾多一句“数量按订单未开票数量带入，过账时仍按订单逐行匹配校验。”。

### Changed

- **订单详情表更宽（#172）**：订单行表的最小宽度 760 → 920 px（`packages/web/src/pages/trade-orders.css`）；390 px 视口下在 `.grid-wrap` 内横向滚动，页面本身不横向滚动（#172 正文，真实 Chrome 的 16 对基线 / 新版截图见其证据 gist）。
- **教学说明文案（订单页，#172）**：旧 → 新：去掉“开票时在发票页填写订单号和订单行号，并在那里预览匹配结果”，改为“已保存的订单逐行显示已开票与未开票数量；‘开票’打开发票页并按未开票数量带入草稿，过账时仍按订单匹配校验”（中英同步）。教学模式关闭时不显示。
- 迁移：**无**。最新迁移仍为 017，已有 v0.7.0 账套不需要再 migrate（`git diff --name-only v0.7.0 3720e96` 中没有迁移目录或 `package.json` / lock 变化）。

### Internal（无用户可见变化）

- **测试与权重（#171、#172）**：web、infra 新增用例与端到端两步开票场景写入已有测试文件；`scripts/test-shard-weights.json` 为 `trade-gui-zh-red-2`、`trade-gui-en-green-2` 调整权重（6230 → 7791、5662 → 7350；#172 正文称只有两轮样本，噪声大于与均值的差，合并后应按首批 CI 耗时复核）。
- **PROC-04（#169）**：Demo 模板新增要求 11（替身必须以脚本路径为参数、执行每个写入脚本并断言产品规则）和要求 12（申请时段前先做不开浏览器的真实服务演练）。**PROC-05（#170）**：发布清单新增“固定负例组”六项。两项只含文档。
- **文档与设计**：#168（S8 计划）。

### 面向调用方（HTTP API）

- **新增** `GET /api/v1/trade/orders/:orderId/invoicing?company=<公司>`（operationId `getTradeOrderInvoicing`，只读，轻量 lane）：返回 `{order, invoiced:[{lineId, invoicedQuantity}]}`，`order` 与订单查询的 `TradeOrder` 同形，`invoicedQuantity` 取自过账匹配所用的同一个已开票数量查询（`tradeOrderInvoiced`）。订单不存在为 404（`NOT_FOUND`）；同一路径的非 GET 方法返回 405；OpenAPI 同步新增路径与 `TradeOrderInvoicing` 组件。
- **未变**：现有订单契约（`tradeOrderSchema`、订单的 GET / POST、OpenAPI `TradeOrder`）、发票预览 / 过账请求与响应、`GET /api/v1/trade/orders` 的参数与排序、CLI、日志、端口。依据：`git diff --numstat v0.7.0 3720e96 -- packages/core/src packages/infra/src` 只有新增行（trade-documents 用例 +29、use-cases +2、contracts +19、http +12、executor +1，删除均为 0），没有改动已有语句。界面预填的“剩余数量”是页面从该接口读到的值算出的，发票的 API 请求格式未变。
- 无依赖变化。

## [0.7.0] - 2026-11-21

> 产品代码基线为 `main` 9421906（S7 功能任务全部合并，Full 12/12）；自 v0.6.0（tag 所指提交 3548d58）到产品基线 9421906 共 6 个已合并 PR 的 6 个 squash 提交（#155–#157、#159–#161；`git rev-list --count v0.6.0..9421906` = 6），其中 #155、#160 是设计提交，#156 是流程文档，其余为产品与测试提交。基线之后 main 只有文档提交（#162 任务表、#163 发布候选、#164 Demo、#165 Sprint 评审、#167 回顾，以及本日期 PR）；`git diff --name-only 9421906 9f557f7` 只含 docs/、design/、CHANGELOG 与根 README，产品代码与 9421906 相同。按 D21，tag `v0.7.0` 打在本日期 PR 合并后的 squash 提交上。Demo 记录：[docs/demo/v0.7.0](docs/demo/v0.7.0/run-through.md)。

S7 Sprint：订单列表可按伙伴、方向、订单日期区间筛选（新增迁移 017，只加一个索引）；D-7 完成（`styles.css` 删除）；CI 新增分片权重守卫。无依赖变化。

### Added（用户可见）

- **订单列表筛选（TORD-05，#161）**：采购 / 销售订单页的订单列表上方新增筛选栏：“伙伴代码”、“方向”（全部 / 采购 AP / 销售 AR）、“订单日期起”、“订单日期止”，以及“应用”“清除”；在任一输入框按 Enter 等同“应用”。应用后从第一页重新读取，“加载更多”沿用筛选；“清除”恢复无筛选首页；保存新订单成功后按当前筛选刷新。起始日期晚于截止日期，或伙伴代码格式不对时就地提示且不发请求（“起始日期不能晚于截止日期。”“值或格式无效。”）。无结果时区分“本公司还没有订单。”（无筛选）与“没有符合条件的订单。”（有筛选），中英同步。教学说明末尾补一句“筛选只作用于列表、不会被记住”，关闭教学模式后不显示。筛选条件不保存。#161 已在真实 Chrome 做过筛选验收（8 个变体，截图与逐像素对比见其正文）；本轮 RC 未新增复测。

### Changed

- **迁移 017（运维可见，#161）**：新增 `017-trade-order-filters.sql`，只有一条 `CREATE INDEX trade_orders_party ON trade_orders(company_id, party_id, order_id)`。**最新迁移 016 → 017**；既有账套须先显式 migrate 到 017 才能由新版启动（启动只校验最新 schema，不自动迁移）。`trade_orders` 的列、约束和触发器不变（#161 正文，测试 `trade-order-filters-migration.test.ts`）。

### Internal（无用户可见变化）

- **D-7 完成（UI-11e，#159）**：订单号按钮 `button.cell-link` 的圆角改由 `trade-orders.css` 的类规则提供，`styles.css` 及其入口 import 删除。#159 正文称 33 个页面状态 × 5 种变体的计算值差与像素差均为 0；发布前未重测。
- **CI-01（#157）**：`scripts/ci.ts` 新增分片权重完整性守卫，PR CI 新增无条件步骤 “Shard weight guard”（`node scripts/ci.ts weights-check`）；新增测试文件必须在 `scripts/test-shard-weights.json` 登记权重，否则失败。同时补上 5 个缺失权重。附带 D204 Full 墙钟与 D199 用例耗时的观察数据（只观察，不改预算）。
- **PROC-03（#156）**：v0.6.0 回顾行动项写入 Demo 模板与发布清单（只含文档）。
- **文档与设计**：#155（S7 计划）、#160（任务表同步）。

### 面向调用方（HTTP API）

- `GET /api/v1/trade/orders` 新增可选参数 `party`、`side`（`AP` / `AR`）、`from`、`to`（`YYYY-MM-DD`）；不带这些参数时请求、排序（订单号升序）与游标契约不变，语句文本与 v0.6.0 逐字相同（#161 正文）。不存在的伙伴返回空页；`side` 非法、日期非法、`from > to`、未知参数仍返回 400。**旧 → 新**：此前 `party` 是未知参数（400），现在是合法参数。
- 其余 API、CLI、日志、端口未变，无依赖变化。
## [0.6.0] - 2026-11-21

> 产品代码基线为 `main` 0f74db9（S6 功能任务全部合并）；自 v0.5.0（tag 所指提交 5e222e7）起 #132–#148 共 17 个提交，其中设计 / 文档提交为 #140、#143、#145、#146，其余为产品与测试提交。0f74db9 之后 main 只有文档提交（#149–#154），产品代码与 0f74db9 相同；按 D21，tag `v0.6.0` 打在日期 PR（#154）合并后的 squash 提交上。

S6 Sprint：订单页补上订单列表与保存前预览（两个新 API，无迁移）；修复业务事件与迁移核对页的几处显示 / 焦点问题；标签页有了图标；`styles.css` 继续瘦身（D-7 仍只是部分完成）。**无新增迁移**（最新仍为 016），无依赖变化。

### Added（用户可见）

- **订单列表（TORD-03，#132）**：采购 / 销售订单页（`#/trade-orders`）在“新订单”表单与“查询订单”之间新增“订单列表”区。列：订单号、子账（方向）、伙伴、订单日期、币种、行数、价税合计；按订单号升序，每页 100 条，有更多时显示“加载更多”。订单号是链接按钮，点击或按 Enter 等同于在“查询订单”里查该号并把焦点移到只读详情（查询区折叠时自动展开）。保存新订单成功后列表重新读取首页。有加载中、空列表（“本公司还没有订单。”）、错误加重试三态，中英双语；教学说明补了一句列表排序与点击订单号的作用。订单筛选不在本版。
- **订单保存前预览（TORD-04，#138）**：命令栏顺序为“预览 → 保存 → 放弃”。预览由服务端计算每行净额、税额、价税合计和整单合计，显示在带“预览”标记的“金额预览”区，并说明“预览不保存、不占号”；明细表多出三列金额和合计行。改动任一字段、放弃或保存成功都会清除预览；失败提示与保存共用同一个 MessageBar，焦点回到“预览”按钮，成功时焦点移到预览结果区。
- **标签页图标（UI-13，#136）**：新增 16×16 SVG 图标（红、绿主题共用）。首页加载不再请求 `/favicon.ico`：#136 在真实 Chrome 中抓包证实，修复前那一条 404 就是 `/favicon.ico`。

### Changed（用户可见）

- **业务事件“待转队列”操作列（UI-11a，#133）**：“查看 / 预览（Ctrl+Enter）/ 撤回”三个按钮完整显示，不再截成“…”，三个按钮都能点中（此前点“预览”“撤回”会落在单元格上）；操作列变宽到 312px，前三列相应变窄；390px 下横向滚动宽度由 560px 增到 760px；窄屏用 Tab 聚焦按钮时，按钮会被完整滚入可见区。凭证列表页无变化。
- **业务主数据保存失败后的焦点（FOCUS-02，#135）**：业务事件 → 业务配置 → 服务 / 往来方（B3）、过账规则（B4）保存失败（如重复代码 409）后，焦点在保存按钮恢复可用的同一帧回到第一个可用输入框；此前真实 Chrome 中先停在 `body`，下一个任务才回到输入框。最终焦点目标不变。B4 的成功保存 / 取消路径未经真实 Chrome 验证，只有 jsdom 覆盖。
- **迁移核对页 390 宽的键值表（UI-12，#148）**：仅在 ≤599px 生效，各键值表按内容分配列宽，字段名、表头和普通值只在词边界换行，不再出现 `enterpri|se` 这类词内断开；放不下时在自己的滚动区内横向滚动，页面不被撑宽。390px 下页面变短（zh 8464 → 7600 px，en 8704 → 7822 px）。1440 宽像素差为 0。

### Internal（无用户可见变化）

- **D-7 继续（UI-11b #134、UI-11c #141、UI-11d #142）**：补上 `.btn-primary:active`、概览重试按钮、维度命中列复选框、VirtualRows 占位行的类规则，并删除 `styles.css` 中已被覆盖的全局声明；各 PR 的采集状态下像素差为 0。**D-7 仍只是部分完成**：订单列表 `button.cell-link` 的圆角还靠 `styles.css` 的全局 `button { border-radius }`，UI-11e（S7 候选）补类规则并删除 `styles.css` 后才算完成。
- **旧账核对 CLI（FLAKE-04 #144 部分修复、FLAKE-05 #147 最终修复）**：CLI 不再加载 Kysely 与导入管线，相关用例改为进程内调用 + 少量 spawn 冒烟；`@erp/core` 新增 3 条仅供仓库内部使用的子路径导出（`private: true` 的 workspace 包，D199 单项豁免）。CLI 参数、输出和退出码不变：#144 在 13 个用例上逐字比对一致；#147 最终验证为修复前后逐字比对 **11/11 一致**、前后均 0 失败（[验证 gist，固定修订 55f1bc1](https://gist.github.com/lingshf/d1752c2ae3049930000445f77b623f6c/55f1bc1df52c9c6bda16e7a0cc904a3def2f7873)）。3000 ms 超时预算未调整（D199）。
- **测试**：FLAKE-03（#137）`navigate()` 等待目标页自己的标题；E2E-01（#139）并发真实 Chrome E2E 干扰调查，只含文档与脚本。

### 面向调用方（HTTP API）

- 新增 `GET /api/v1/trade/orders?company&limit&cursor`（`listTradeOrders`，keyset 分页，走主键，无迁移）。
- 新增 `POST /api/v1/trade/orders/preview`（`previewTradeOrder`，只读、与保存金额同源）。
- 既有 `POST /api/v1/trade/orders` 行为不变；CLI、日志、端口、迁移编号未变。

### 已知限制与未验证项

- D-7 仍只是部分完成（见上，UI-11e）。
- 订单列表无筛选（需要新索引即为迁移，另行立项）；订单页仍只限非库存订单。
- 旧账迁移 M2-05 / M2-06 仍未开始，需要用户授权。
- 焦点相关说明只指 DOM 焦点落位；读屏播报时序未实测。
- CLI 冒烟 3000 ms 是防挂死阈值，未放宽（D199）；验收只针对 PR 层实际负载，整机 CPU 满载（load-cpu）下 CLI 冒烟仍会超时。
- 本节 PR 描述里的数字（像素差、页面高度、字节数）取自各 PR 正文，发布前未重测。

## [0.5.0] - 2026-11-20

> 产品代码基线为 `main` 6c8724b（S5 全部合并：#112、#113、#115、#117、#118、#120–#123、#125、#126）；自 v0.4.0（tag 所指提交 b3b3fb7）起共 17 个提交，其余为文档与设计提交（#110、#111、#114、#116、#119、#124）。`packages/` 的变化只在 `packages/web/src`（样式、两处焦点修复、迁移核对页的表格容器）和测试。按 D21，tag `v0.5.0` 打在发布 PR 合并后的 squash 提交上。

S5 Sprint：把 `styles.css` 里的全局元素规则逐页改成页面类 / 组件规则，并删除其中已被覆盖的部分；修复订单、凭证、业务事件页的焦点落点时序；为一个偶发的 E2E 失败加诊断。**无新增迁移**（最新仍为 016），无后端 / API / CLI / 日志 / 端口变化，无依赖变化；已升到 v0.4.0 的账套升级无需额外步骤。版本号按 SemVer 取 minor：有少量用户可见改进，无不兼容变化。

### Changed（用户可见）

- **迁移核对页的键值表（S5-b，#112）**：“字段 / 快照预期 / 目标实际 / 差额”表放进自己的滚动区，不再超出折叠区右缘（原来右侧多出 8px，越过分隔线）；表格比原来窄 16px，窄屏放不下时在表格自己的区域内横向滚动，页面不被撑宽。窄屏（390px）下个别单元格可能多折一行（#112 自建夹具中一张表增高 18px，其下内容下移 18px）。页面仍只读，内容与文案不变。
- **保存订单后的焦点（S5-h，#117）**：保存提示出现的同一次提交里，焦点就落到提示上，DOM 焦点更早落位；此前提示先出现，焦点暂留在 `body`，3.6–28.3 ms 后才移到提示（#117 在真实 Chrome 中的测量）。读屏播报时序未实测，不作承诺。最终焦点位置不变，样式、文案和交互不变。
- **凭证与业务事件的焦点（FOCUS-01，#123）**：凭证页点“编辑”打开已保存的草稿后，焦点直接落在第一个输入框；保存草稿、查看已过账凭证、确认过账、确认删除结束后归还焦点，业务事件点已过账事件的“查看”、忙碌结束后焦点回到“查看”按钮，都是在结束状态提交的同一刻完成，不再晚一个任务。最终焦点位置与之前相同；业务事件“确认撤回”的唯一时序差异是先聚焦到“撤回”按钮，该按钮随后随行移除，焦点回到 `body`，与之前一致。#123 评估的其余 4 处在真实 Chrome 中未复现，保持原样。样式、文案和交互不变。
- **触控尺寸的来源（S5-g，#126；用户可见高度不变）**：`styles.css` 的全局 `button, select { min-height: 44px }` 已删除，各 `button` / `select` 的最小高度改由各组件和页面类规则提供（`.btn`、`.ui-field select`、`.filter-bar` / `.page-header` 中的 `.field > select`、`.jv-btn` / `.jv-select`、`.fasttab-toggle`、`.segmented button`、`.cell-link`、`.appbar-prefs select`、`.overview-failed button`）。#126 在 155 张截图（31 个状态 × 5 个变体）上 base 与 head 像素差均为 0，全元素计算值零差。v0.4.0 及更早版本中，“未被其他样式覆盖的 button / select 的 CSS 最小高度基线为 44px（`styles.css`）”自 v0.5.0 起不再成立（机制变了，不是实际高度变了）；该说法只指这类元素的 CSS 最小高度，不保证所有控件或点击区；分段按钮仍是按共享变量减 6px 的例外。
- 其余 S5 页面类规则迁移（#113 贸易页、#115 外壳与共享组件、#118 凭证 / 业务事件、#120 订单录入页、#122 共享表格对齐与 FastTab 禁用态、#125 总账 / 期末 / 科目表）**无用户可见变化**：新规则与原全局规则同值，各 PR 的截图与计算值对照均为 0 像素差。

### D-7（`styles.css` 全局元素规则）只完成了一部分

- **本版删除**：`legend`、`select`、`dl` / `dt` / `dd`（含 ≤ 680px 的 `dd`）、`caption`、`th, td` 的 `padding` 与 `text-align`、`thead, tfoot`、`button` 的 `padding` / `font-weight`、`button:disabled`，以及 `button, select` 的最小高度（#126）。
- **仍保留 4 项（D-7 剩余项）**，因为 #126 的源码检查发现它们在未采集的状态里仍生效：
  1. `button:active:not(:disabled)` 的背景（`.btn-primary` 没有 `:active` 规则）；
  2. 概览加载失败时重试按钮的 `background`、`color`、`border`、`border-radius`、`cursor`，以及 `:hover` / `:active` 背景；
  3. 财务维度列表中 `label.ui-master-hit` 内复选框的 `width`、`height`、`flex-shrink`、`accent-color`；
  4. `th, td` 的 `border-bottom`、`vertical-align`、`min-width`（VirtualRows 超过 100 行时的占位行）。
- 这 4 项在已采集状态里删除后计算值也为 0 差，但按 #126 的判断不能删。设计角色正在把它们登记为 backlog；**不要把 D-7 写成“已完成”或“全局元素规则已全部删除”**。

### Fixed

- 订单、凭证、业务事件三处焦点时序见上（#117、#123）；这是时序修复，不是功能错误。

### Internal（非用户可见）

- FLAKE-02（#121）：为贸易 GUI E2E 的期末月份下拉轮询偶发为空，以及 `afterAll` teardown 超时，增加 JSONL 定向诊断。**默认关闭**，设置 `ERP_E2E_DIAG=1` 才开启；只改测试支持代码与两个 slow E2E，不改断言、超时、重试，不改产品代码。**原因仍未知**，FLAKE-02 保持排队，不算已修复。
- CSS 预算（D133）：条件 1，S5-g（#126）相对 merge-base 的 CSS 减少 122 B；条件 2，S5 累计全部 CSS gzip 为 +413 B（28f9de8 → #126 head a456f33，gzip -9，同一口径），扣除 D112 允许的 Journals.css +222 B 后为 +191 B，在 +0.3 kB（300 B）以内；原 D131 的“累计净负”不再作为条件。数字取自 #126 正文，发布前未重测。
- PROC-02（#111）：发布流程补充范围类断言与 API / GUI 分条规则，Demo 模板补充截图状态断言与进程归属检查（`docs/release/README.md`、`docs/demo/TEMPLATE.md`）。

### 已知限制

- **旧账迁移（M2）仍未完成**：M2-05（演练）与 M2-06（切换）未开始，另需授权；迁移核对页只读，核对通过不等于允许切换。
- 真实迁移演练需用户提供期初未结明细文件（导入范围含 AP/AR 控制科目时必须）；期初未结项不能开贷项或取消（D30）。
- 订单页仅限非库存订单；导入、核对确认与备份 / 恢复仍是命令行。
- D-7 还有上述 4 项全局规则保留（概览失败重试按钮、财务维度复选框、`:active` 背景、VirtualRows 占位行 `td`）。
- 已登记、本版未处理：业务事件“待转队列”操作列按钮截成“…”且 `<td>` 拦截点击（UI-11a）；业务事件主数据保存失败（409）后焦点晚一帧（FOCUS-02）。两项在 v0.4.0 的 base 上已存在，不是本版引入。
- FLAKE-02 的偶发失败原因未知；#125、#126 取证时在 390 宽下曾偶发一个 `journals-detail` 链接高度检查失败（20px），未能稳定复现，也未重跑或放宽断言。
- 触控 / 点击区：本版没有新增真机粗指针测量；v0.4.0 的 36px / 44px 说法的范围限制仍然有效。

## [0.4.0] - 2026-11-20

> S4 Sprint 发布，已获协调者授权（D102）。产品代码基线为 `main` 662a763（S4 全部合并：#86–#104、#106）；之后 main 只增加了文档与设计提交（#105、#107、#108），`packages/` 与 662a763 相同。按 D21，tag `v0.4.0` 打在本日期 PR 合并后的 squash 提交上。

S4 Sprint：补上非库存订单录入页，完善教学提示与未结项筛选，并统一各页的控件高度、徽标与表格细节。产品代码变化只在 `packages/web`（界面、文案、样式）与测试；**无新增迁移**（最新仍为 016），无后端 / CLI / 日志 / 端口变化；已升到 v0.3.0（迁移 016）的账套升级无需额外步骤。

### Added（用户可见）

- **采购 / 销售订单录入页（M1-R1a，#91）**：“总账”导航组中“业务事件”与“采购与销售发票”之间新增页面。表头含订单号、子账 AP/AR、伙伴、币种（公司本位币，只读）、日期、价格含税、舍入；订单行含商品、税码、数量、单价、折扣 %，最多 100 行，行号自动为 L1、L2…。保存前不显示金额，保存后显示服务端算出的每行净额 / 税额 / 价税合计和合计，并链接到发票页。可按订单号只读查询；未保存的草稿离开前会确认。仅限非库存订单，订单不过账、不生成凭证。
- **预付 / 贷项 / 专用纠错页新增“按伙伴代码筛选未结项”（M1-R2b，#90）**：回车或离开输入框生效，由服务端只返回该伙伴的未结项；预付不显示此项；非法代码不发请求并保留已选项；改变筛选会清空已选来源 / 目标并从第 1 页重新加载；“清空草稿”同时重置筛选。默认不筛选时与之前相同。
- **更多教学提示（M1-R2a，#88；UI-10e，#87）**：付款与收款、预付 / 贷项 / 纠错、贸易主数据补充借贷方向与配置说明；期末结账的“期间准入说明”（准入只控制贸易单据能否记账，不结账）；迁移核对页教学提示“核对通过 ≠ 批准切换；切换须用户另行授权。”。均只在教学开启时显示，关闭后边界说明仍保留。

### Changed

- **只读“启用”列改为徽标（#100 科目表，#103 贸易主数据五个页签）**：原为灰色禁用复选框，现为“✓ 启用 / ✓ Active”或“停用 / Inactive”；列宽 72px → 104px（财务维度页该列加宽 32px，仍为复选框）。编辑表单中的复选框不变。
- **凭证已过账列表操作列（#101）**：最后一列表头原为空，现为“操作 / Actions”；按钮可见文字原为带来源号且被截断，现为“查看 / 编辑”；可访问名称（含来源号）不变。
- **窄屏品牌名（#102）**：宽度 ≤ 760px 时顶栏只显示图标，标题视觉隐藏但仍在无障碍树中；1440 宽不变。
- **控件高度（#92 #97 #98）**：桌面（细指针、宽 > 760px）下，财务维度、贸易主数据（#92）、发票、付款与收款、预付 / 贷项 / 纠错（#97）、期末结账（#98）这些页面中改用共享控件高度变量的输入、选择、按钮由 44px 改为 36px；**仅限这些页面的这些控件，不是全站**：v0.4.0 发布时，未被其他样式覆盖的 button / select 的 CSS 最小高度来自 `styles.css` 的全局基线（不保证所有控件或点击区），分段按钮按共享变量减 6px；v0.5.0（#126）起该全局规则已删除，改由各组件和页面类规则提供触控尺寸，实际高度不变。窄屏（≤ 760px）仍为 44px；#92 / #97 的实测表显示，在模拟粗指针的桌面 Chrome 中所列控件为 44px。页面更短。结算分配复选框标签桌面 36×36、窄屏或粗指针 44×44。
- **发票“新增行”按钮（#93）**：可见文字由“新增行（Alt+Shift+N）”改为“新增行”加 `Alt+Shift+N` 徽标；可访问名称由“新增行（Alt+Shift+N）”变为“新增行”；`aria-keyshortcuts` 与快捷键行为不变。
- **迁移核对页（#87）**：页头统一；差异和核对明细展开后先显示“字段 / 快照预期 / 目标实际 / 差额”键值表，值不同的标“× 不符”，原始 JSON 默认折叠。差额只对金额与计数字段计算，明细行不配对。页面仍只读。
- **外壳偏好警告（UI-10a，#104）**：偏好读取 / 保存失败时的“偏好设置警告”由四边 1px 边框的卡片改为共享警告消息条：左侧 4px 实色条、圆角更小，符号由标题里的 `⚠` 改为消息条自带的 `!`（辅助技术忽略）。文案、`role="alert"`、无障碍名称、显示条件（关闭教学后照常显示）与颜色不变。
- **期间准入保存提示（UI-10g，#94）**：由“原操作已成功；请以当前期间状态为准。”改为“贸易期间准入已保存。” / “Trade period admission saved.”。
- **样式细节**：表格内金额 / 科目链接改为点线下划线，悬停或聚焦为 2px 实线，期末结账行标题不再着色或吸顶（#98）；凭证编辑器去掉“框中框”（#99）；分段控件选中态、禁用次要按钮、宽表格横向滚动右缘阴影（#89）；科目表同样加滚动阴影（#92）。均不改会计规则、校验与键盘操作。

### Internal（非用户可见）

- M1-R1b（#95）：E2E 主流程改为通过订单页录入 PO-DEMO，订单行号 `OL1` → `L1`；根 README 的订单步骤同步为界面操作。
- UI-09g（#106，部分完成：删除 dl 布局与 table 声明，其余转 S5）：删除 `styles.css` 中经证实计算值不变的全局 `dl` / `table` 声明；**无用户可见变化**（100 张截图 base→head 像素差均为 0）。其余全局元素规则保留，列为下一 Sprint 迁移待办。
- PROC-01（#86）：发布流程 `docs/release/README.md` 与 Demo 模板 `docs/demo/TEMPLATE.md`；D79 用户文档同步（#96）。

### 已知限制

- **旧账迁移（M2）仍未完成**：M2-05（演练）与 M2-06（切换）未开始，另需授权；迁移核对页只读，核对通过不等于允许切换。
- 真实迁移演练需用户提供期初未结明细文件（导入范围含 AP/AR 控制科目时必须，即使各科目都声明为 empty）；期初未结项不能开贷项或取消（D30）。
- 订单页仅限非库存订单，不含库存与收货。
- 导入、核对确认与备份 / 恢复仍是命令行。
- 36px 仅限上述页面与控件；v0.4.0 发布时，未被其他样式覆盖的 button / select 的 CSS 最小高度来自 `styles.css` 的全局基线（不保证所有控件或点击区），v0.5.0（#126）起改由各组件和页面类规则提供，实际高度不变。粗指针桌面只有 #92 / #97 的模拟粗指针 Chrome 测量（所列控件 44px），没有真机验证。发票行高 53 → 45 仅指桌面细指针。

## [0.3.0] - 2026-11-19

UI-1 界面改进 Sprint（UI-01..UI-08，共 13 项）与 M2 旧账迁移前段完成：全站界面统一为新的设计规范，旧账导入补齐期初未结项与核对。**M2 迁移仍未完成**（M2-05 演练、M2-06 切换未开始，且需另行授权），见“已知限制”。产品代码基线为 `main` c7e5783（#82）；按 D21，tag `v0.3.0` 打在本发布 PR 合并后的 squash 提交上。**升级：新增迁移 015、016，目标库须先显式 `migrate`**（`start:local` 不自动迁移；016 建索引，20 万核销历史下约 7.2 s）。版本号依据 D66（新增界面能力，SemVer 次版本）。

### Added（用户可见）

- **全站新界面（UI-01..UI-08，#62 #65 #67 #68 #69 #71 #72 #74 #75 #76 #77 #80 #82）**：深色品牌顶栏（专业红 / 专业绿），语言、主题、教学说明移到顶栏右侧；248px 分组侧栏；统一的页头、命令栏、FastTab 折叠分区、KPI 卡、卡片表格、徽标（颜色加符号）与消息条；主操作用主色按钮，“预付、贷项与专用纠错”页的取消 / 反向确认按钮用危险样式。窄屏（≤ 760 px）或粗指针下按钮、输入、选择等控件 ≥ 44 px（表格内金额链接高 44 px、宽 26–41 px），390 px 宽下页面不再横向溢出，宽表格在自身卡片内滚动。界面改版不改会计规则、过账校验和键盘操作。
  - 总览 / 运行状态（#71）、科目表（#67）、财务维度与贸易主数据（#77）、凭证与业务事件（#69）、采购与销售发票（#75）、付款与收款及预付 / 贷项 / 专用纠错（#76）、往来未结项与账龄（#65）、总账报表与明细（#68）、期末结账与期间准入（#80）、迁移核对（#74）。
  - 凭证草稿分为“常规”“分录行”两个分区，分录表带借贷合计行，不平时标题显示“借贷不平”徽标（仅提示，仍以服务端预览为准）；预览仍为对话框。
  - 期末结账页新增“期间列表”卡片；结账区位于准入区上方；准入状态用徽标显示。
  - 付款与收款的核销分配新增“应付/应收、已分配、剩余”KPI。
  - AI 面板卡片化：“仅为候选，需人工确认。”边界说明始终显示（不受教学开关影响），候选结果带“候选 · 未保存”或“未通过校验”徽标（#72）。
  - 财务维度、贸易主数据、付款、纠错、期间准入等页新增教学说明卡片（关闭教学说明后不渲染；边界说明始终显示）。
- **贸易子账按期初公式核对（M2-04b，#70）**：往来未结项与账龄的 GL 核对新增“期初”列（旧账期初未结项原始金额 P）；`tradeDifference = 贸易 GL + P − 子账`，`otherSource = 全部 GL − 贸易 GL − P`。没有旧账期初项的账套 P = 0，数值与此前相同。
- **旧账期初未结项导入（M2-03b，#63，D25/D30）**：`legacy-import --opening-items FILE.json`。导入范围含 AP/AR 控制科目就必须提供明细文件（即使各科目都声明为 empty），缺失或有问题时以 `INVALID_INPUT` 退出且不建库，错误逐条列出规则。导入后期初未结项出现在未结项、账龄和历史余额中，可用付款 / 收款核销，也可用预付 / 预收应用；**期初未结项不能开贷项或取消**（返回 `reference` 错误，D30）。
- **旧账核对与迁移核对页（M2-04，#59）**：导入结束自动核对并保存报告；新增 `legacy-reconcile --snapshot-dir DIR --target DB --check` 与 `--confirm FILE`（真实差异拒绝确认）；新增只读页面“迁移核对”（`/#/migration`，`GET /api/v1/migration`），没有确认、演练或切换按钮。有 AP/AR 控制科目而缺 `opening=done` 时判“阻断”；有 `opening=done` 但两式不为零判“差异”。

### Changed

- 迁移核对：默认夹具（全部 `empty`）的结论由“阻断”变为“待确认”（门禁现在能看到 `opening=done`）（#63）；缺 `opening=done` 的阻断提示改为说明需用期初明细文件重新导入（#70）。
- 日志：服务端错误日志（`{requestId, errorType}`）的 `errorType`：领域 / 存储拒绝的 400 由 `ParseError`、404/409 由 `HttpError` 改为 `DomainRejection`；AI 取消的 400 由 `ParseError` 改为 `HttpError`；请求解析失败（含 415）仍为 `ParseError`。HTTP 响应体与状态码不变（#81）。
- 账龄、历史余额与 GL 核对在大量核销历史下更快，内容逐字段不变；新增迁移 016（索引 `settlements_report`）（#78）。
- 凭证已过账列表的“查看”按钮改为从行首显示并以省略号结尾（原先截成单据号中间一段，像乱码）；付款与收款分配表行间由 2px 双线改为 1px 线（#82）。

### Fixed

- 发票页在预览 / 过账请求刚返回的瞬间按 Alt+Shift+N，原来可能被静默忽略，现在会新增行；过账成功后旧草稿存储也及时清理（FLAKE-01，#79）。
- 窄屏下期末结账金额链接、往来报表单元格链接和明细“凭证”链接的点击区提高到 44 px；多页在 390 px 宽度的横向溢出已消除（#62 #65 #68 #72 #82）。

### Internal（非用户可见）

- 设计规范与原型 `design/ui/`、设计一致性审查 `design/reviews/UI-1.md`（有条件通过，条件 C1–C5 已在 #82 完成）、95 张终版截图 `design/ui/screenshots/final/`（#60 #82）。
- CI：Full 浏览器场景拆分与分片重平衡（R6 #55，R6b #73：Chrome 磁盘预热、拆分贸易 GUI 场景，现为 6 个 browser + 6 个 unit 作业）、隔离测量的浏览器作业与 CLI 隔离（#61 #64 #66）。至此 v0.2.0 已知的“Full 一片约 147 s”问题已按 D15/D38 处理，以后续 main Full 实测为准。
- M1-R3（#78）：新增含 20 万核销历史与 3 客户端并发的容量基准（只在 Bench 层运行）。M1-R4（#81）：精简贸易 E2E、细化拒绝断言、统一 LF。

### 已知限制

- **旧账迁移（M2）尚未完成**：M2-05（迁移演练）与 M2-06（受控切换）未开始，且需用户另行授权；迁移核对页只读，没有演练或切换入口。核对通过不等于允许切换。
- **真实迁移演练时，用户需提供期初未结明细文件**（旧账没有子账）。只要导入范围含 AP/AR 控制科目就必须提供，即使各科目都声明为 empty。
- 非库存订单仍只有 API，没有录入界面（M1-R1）。
- 保存期间准入成功后，页面提示仍沿用“原操作已成功；请以当前期间状态为准。”（与“响应丢失后重试”共用文案）。
- 导入、核对确认与备份 / 恢复仍是命令行，不提供界面。
- 随 v0.3.0 发布的终版截图由虚构夹具生成，页面中的编码与金额（如 PARTY、AP-DEMO、DEMO 公司）不是真实账套数据。
## [0.2.0] - 2026-11-19

M1 贸易里程碑完成（M1-01..07，M1-R 评审通过，无阻塞项）。产品代码为 `main` 自 v0.1.0 以来合并的 #49、#47、#53、#54、#56；#57 为 M1-R 评审文档。按 D21，tag `v0.2.0` 打在本发布 PR 合并后的 squash 提交上。v0.1.0 中标为“预览”的 M1-01..05 自本版本起视为 M1 完成。**M2 旧账迁移尚未完成**，见下文“已知限制”。迁移：新增 013、014，目标库须先显式 `migrate`（`start:local` 不自动迁移）。

### Added（用户可见）

- **未结项、账龄与 GL 核对（M1-06，#49）**：新页面“往来未结项与账龄”（`/#/trade-reports`），三个视图——未结项、账龄、GL 核对；可查当前余额或指定月末的历史余额，按往来方和 AP/AR 筛选，并下钻到单据、原发票行、核销记录和凭证。账龄分未到期及逾期 1–30、31–60、61–90、91+ 天；贷项与预付款单列，不抵消发票。GL 核对覆盖全公司全部往来，分列子账、贸易 GL、其他来源 GL 与真实贸易差异，不自动抵平。支持虚拟滚动，贸易数据不会自动发给 AI。
- **期间 trade/tax 准入（M1-06，#49）**：“期末结账”页新增“期间贸易模块准入”：勾选 trade 与 tax、填写原因并保存。旧期间、新公司期间、新开下期默认**不**准入；新增任何贸易过账（含无 GL 的反向和专用取消）前，会计日期间须开放且两个模块都已准入。准入改动会使旧预览失效，且与结账操作互锁。
- **旧账导入命令（M2-03，#47）**：`storage:admin legacy-import`，命令行，无界面。输入已校验的旧账快照、新目标路径和六项导入决定，导入历史凭证与关闭状态；拒绝合并或覆盖已有业务库，同一工具的未完成导入可断点续跑。完成状态为 `imported`，**核对通过（`reconciled`）前不能作为活动库打开**。导入凭证以 `LEGACY` 来源显示，贸易 GL 核对把它们列为“其他来源”，不隐藏差额。
- **贸易 GUI 主路径验收（M1-07，#54）**：README 提供一条完整的贸易主路径（期间准入、主数据、PO 匹配采购、部分付款含折扣、预付应用、销售、贷项、专用取消、月末账龄与 GL 核对）；真实浏览器中/英 × 红/绿纯键盘验收在 Full 层运行。

### Changed

- 期间新增 `modules` 字段（迁移 013）；`PUT /api/v1/periods` 现在必须带 `modules`，保存期间准入要求显式确认（#49）。
- 贸易过账的核销与期间准入确认，在发请求前先持久化完整确认封套并逐字读回；浏览器存储失败时阻止提交，不冒充成功。结果未知时只用原封套重试（#49）。
- 新增迁移 014（M2-03，schema 版本 14）；根 README 的升级说明更新为迁移 014（#47）。已发布的 001–013 不变。

### Fixed

- 凭证页草稿/已过账列表为空时显示“没有凭证。” / “No journals.”，不再误显示“没有科目。”（#53）。
- 未配置旧账快照时，“只读报表 → 试算平衡表”将上下文接口的有效 503 显示为中性“未配置或暂不可用”，说明不影响当前账套并链接到总账报表，可显式重新加载；运行状态页仅请求 health。网络、契约与读取错误仍显示为错误（#53）。
- 返回付款/纠错页时重新读取未结项，能看到刚过账的发票和最新余额/版本（#54）。
- 根 README 升级说明从 008 更正（#53），随 #47 再更新为 014。

### Internal（非用户可见）

- Full 改用 runner 自带 Chrome（`ERP_E2E_BROWSER_CHANNEL=chrome`），修复 Ubuntu 26 上 Playwright 浏览器安装失败导致慢测未运行的问题（#56）。
- 贸易 HTTP 性能基准（`http-contract-v2`，含契约解析）：1M GL、1000 伙伴、10 万未结项，正式 Linux Bench 三轮全部达标，账龄 p95 最高 484 ms（预算 1000 ms）；证据见 `docs/performance/`（#54）。
- M2-03 在 100 万 GL 行 / 5 万凭证导入的验收：三轮总耗时约 200 s，导入进程峰值 RSS ≤ 347.5 MiB，HTTP p95 ≤ 450 ms；导入写连接页缓存由 128 MiB 降至 16 MiB（#47）。
- M1 里程碑评审与测试审计 `design/reviews/M1.md`、任务表更新、后续任务 M1-R1..R4（#57）。
- Full 三个分片的 Vitest 耗时（run 44551649788，336c0cd）：24.47 s / 21.54 s / **147.52 s**；第 3 片超出 D15 的每片 ≤ 25 s 目标，由 R6 #55 与 M1-R4 处理。

### 已知限制

- **Full 第 3 片约 147 s**，超出 D15 的分片耗时目标（≤ 25 s）；R6 #55 正在处理。不影响功能与用户行为。
- **旧账迁移（M2）尚未完成**：按 D25/D26，交付顺序为 M2-04 首批 → M2-03b（期初未结项）→ M2-04b（P 公式验收）→ M2-05（迁移演练）→ M2-06（受控切换）。导入的旧账 AP/AR 余额目前不会成为未结项，贸易 GL 核对会将其列为“其他来源”差额，也不能用付款/收款核销。
- **真实迁移演练时，用户需提供期初未结明细文件**（旧账没有子账）。只要导入范围含 AP/AR 控制科目就必须提供，即使各科目都声明为 empty；未提供时迁移不能放行。
- 非库存订单只有 API，没有录入界面（M1-R1）；教学提示只覆盖发票和报表页，付款、调整、主数据、期间准入页没有（M1-R2）；调整页未结项选择列表只有“加载更多”，没有虚拟滚动（M1-R2）。
- 预付发票路线和预收税不在本版本范围（FR-T06 明确延后）。
- 保存期间准入成功后，页面提示沿用文案“原操作已成功；请以当前期间状态为准。”（与“响应丢失后重试”的提示相同）。
- 导入 CLI（M2-03）与导入映射不提供界面；真实旧账操作须另行授权。
- 账龄/当前余额每次聚合全部未结项；容量基准尚无带核销历史与并发的场景（M1-R3）。

## [0.1.0] - 2026-11-19

产品代码基线为 `main` 提交 `d8fa0bb`；此后 main 仅有文档提交（#50、#52），产品代码与 d8fa0bb 相同。按 D21，tag `v0.1.0` 打在本发布 PR（#51）合并后的 squash 提交上（含 M0 核心账务、M1-01..05 贸易功能、M2-01/02 旧账预演工具）。**贸易（AP/AR）功能尚不完整**（缺 M1-06 未结项/账龄/GL 核对、M1-07 端到端验收），因此本版本标为“预览”。非生产演示版，不承诺符合某国会计准则。

### Added（用户可见）

- **公司、科目、期间**：类型化公司/科目/期间主数据，内置八个科目，12 个开放期间；实体 revision 乐观并发，409 冲突保留输入（#15）。
- **财务维度**：六类维度配置与统一规则，必填/禁止/默认/派生，凭证最多 32 个维度键（#17、#19）。
- **凭证**：草稿保存、只读预览（Ctrl+Enter）、事务内确认过账、历史镜像纠错/替换/重分类；记账日期、单据日期、税日期分别记录，仅记账日期决定期间（#19、#34）。
- **业务事件与待转队列**：现金服务收付及取消、统计事件、清算匹配、普通凭证“排队，暂不过账”（#20）。
- **总账报表**：试算（三阶段）、利润表、资产负债表、六项对账、总账明细，金额→科目→GL 行→原凭证下钻，游标分页（#21）。
- **期末结账**：结账向导、年度冻结、结转凭证、推进到下一期间（#22）。
- **AI 助手（仅候选）**：在凭证编辑器旁起草候选/讲解；绝不保存、排队或过账（#24）。
- **教学说明开关**：侧栏“显示教学说明”，默认关闭，仅影响说明文字，不改变会计规则（随 #15 起的壳及各页面）。
- **贸易主数据**：往来伙伴、非库存商品、AP/AR 过账配置、付款条件、税码，按公司隔离（#36）。
- **采购/销售发票**：税/折扣精确计算预览、确认过账（TRADE 受控适配器）、外部发票号唯一、订单行匹配（数量剩余 + 单价 1% 容差）（#32、#44）。
- **付款与收款**：对 1–100 个未结项部分核销、现金折扣、幂等重试、分页与虚拟滚动（#46）。
- **预付/预收、贷项与专用纠错**：预付款/预收、非库存贷项、双边部分应用、退款、专用取消与反向（#48）。
- **旧账快照（命令行）**：`storage:admin legacy-snapshot`，仅 Windows、需显式授权、隔离已停写的源目录（#42）。
- **备份与恢复（命令行）**：`storage:admin backup|restore`（#37）。

### Changed

- 技术栈：API 由 NestJS 改为纯 Fastify；仅支持 SQLite（WAL 加固），删除 PostgreSQL；6 包合并为 core/infra/web，直接运行 TypeScript 源码；统一 Vitest + Biome（#4、#5、#6、#7）。
- 依赖精确锁定并配置 Dependabot；lockfile 仅使用公共 registry（#8、#13）。
- 控制科目（AP/AR/TAX）只能通过注册的受控适配器过账；手工、AI、导入/队列、通用冲销仍被拒绝（#34、#44）。
- 外部发票号按“往来方”统一唯一，AP 与 AR 同一规则（#44）。
- 启动前先校验运行配置，重依赖延迟加载（#18）。

### Fixed

- Windows 上旧快照间歇 INVALID_SNAPSHOT 的诊断与压力回归（未复现历史故障；增加只读回归与可诊断错误）（#38）。
- 测试时序不稳（计算器与启动器）（#40）。

### Removed

- 旧服务器、旧浏览器工作台、旧专属测试和备份/快照创建命令；仅保留后续 M2 需要的**只读旧账消费链**（#27）。

### Internal（非用户可见）

- CI 分层与预算、每晚 Bench 精简、Full 分片并加速 Vitest（#14、#31、#41、#45）。发布基线 `d8fa0bb` 的 Full 为 **3 分片**（`.github/workflows/full.yml`，`[1, 2, 3]`），run 44526425578 均通过：分片 1/3 约 45 秒、2/3 约 47 秒、3/3 约 51 秒（job 起止时间），整次运行约 54 秒；百万 GL 行容量与并发基准（#21、#22、#25）；SQLite worker 执行器（#25）。
- 设计文档、任务表与评审：#1、#2、#12、#23、#28–#30、#33、#35、#39。

### M2 旧账预演（对用户的实际可见度）

| 能力 | 可见度 | 说明 |
| --- | --- | --- |
| M2-01 旧账快照与 WAL 备份（#42） | 命令行 | 须显式授权；真实旧账尚未被任何自动流程读取 |
| M2-02 导入映射与 dry-run（#43） | 仅库代码/测试 | **没有命令行或界面入口**；决定 C 的六项无默认值，对真实数据仅允许 dry-run 清单 |
| M2-03 导入执行（#47） | 未合并 | 不在 v0.1.0 |

### 已知限制

- 内置八个科目不含 AP/AR/税控制科目；使用贸易单据前须先建立相应科目与贸易主数据。
- 贸易页面尚无未结项/账龄报表（M1-06）与端到端验收（M1-07）。
- 旧快照未配置提示、凭证空列表文案和根 README 迁移版本说明已在 v0.2.0 修复（见 `[0.2.0]`）；v0.1.0 原发布基线不包含这些修复。
- 偏好（语言、主题、教学开关）保存在浏览器 localStorage，不随账套保存。

[Unreleased]: https://github.com/lingshf/ai-native-erp/compare/v0.41.0...HEAD
[0.41.0]: https://github.com/lingshf/ai-native-erp/compare/v0.40.0...v0.41.0
[0.40.0]: https://github.com/lingshf/ai-native-erp/compare/v0.39.0...v0.40.0
[0.39.0]: https://github.com/lingshf/ai-native-erp/compare/v0.38.0...v0.39.0
[0.38.0]: https://github.com/lingshf/ai-native-erp/compare/v0.37.0...v0.38.0
[0.37.0]: https://github.com/lingshf/ai-native-erp/compare/v0.36.0...v0.37.0
[0.36.0]: https://github.com/lingshf/ai-native-erp/compare/v0.35.0...v0.36.0
[0.35.0]: https://github.com/lingshf/ai-native-erp/compare/v0.34.0...v0.35.0
[0.34.0]: https://github.com/lingshf/ai-native-erp/compare/v0.33.0...v0.34.0
[0.33.0]: https://github.com/lingshf/ai-native-erp/compare/v0.32.0...v0.33.0
[0.32.0]: https://github.com/lingshf/ai-native-erp/compare/v0.31.0...v0.32.0
[0.31.0]: https://github.com/lingshf/ai-native-erp/compare/v0.30.0...v0.31.0
[0.30.0]: https://github.com/lingshf/ai-native-erp/compare/v0.29.0...v0.30.0
[0.29.0]: https://github.com/lingshf/ai-native-erp/compare/v0.28.0...v0.29.0
[0.28.0]: https://github.com/lingshf/ai-native-erp/compare/v0.27.0...v0.28.0
[0.26.0]: https://github.com/lingshf/ai-native-erp/compare/v0.25.0...v0.26.0
[0.25.0]: https://github.com/lingshf/ai-native-erp/compare/v0.24.0...v0.25.0
[0.24.0]: https://github.com/lingshf/ai-native-erp/compare/v0.23.0...v0.24.0
[0.23.0]: https://github.com/lingshf/ai-native-erp/compare/v0.22.0...v0.23.0
[0.22.0]: https://github.com/lingshf/ai-native-erp/compare/v0.21.0...v0.22.0
[0.21.0]: https://github.com/lingshf/ai-native-erp/compare/v0.20.0...v0.21.0
[0.20.0]: https://github.com/lingshf/ai-native-erp/compare/v0.19.0...v0.20.0
[0.19.0]: https://github.com/lingshf/ai-native-erp/compare/v0.18.0...v0.19.0
[0.18.0]: https://github.com/lingshf/ai-native-erp/compare/v0.17.0...v0.18.0
[0.17.0]: https://github.com/lingshf/ai-native-erp/compare/v0.16.0...v0.17.0
[0.16.0]: https://github.com/lingshf/ai-native-erp/compare/v0.15.0...v0.16.0
[0.15.0]: https://github.com/lingshf/ai-native-erp/compare/v0.14.0...v0.15.0
[0.14.0]: https://github.com/lingshf/ai-native-erp/compare/v0.13.1...v0.14.0
[0.13.1]: https://github.com/lingshf/ai-native-erp/compare/v0.13.0...v0.13.1
[0.13.0]: https://github.com/lingshf/ai-native-erp/compare/v0.12.0...v0.13.0
[0.12.0]: https://github.com/lingshf/ai-native-erp/compare/v0.11.0...v0.12.0
[0.11.0]: https://github.com/lingshf/ai-native-erp/compare/v0.10.0...v0.11.0
[0.10.0]: https://github.com/lingshf/ai-native-erp/compare/v0.9.0...v0.10.0
[0.9.0]: https://github.com/lingshf/ai-native-erp/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/lingshf/ai-native-erp/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/lingshf/ai-native-erp/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/lingshf/ai-native-erp/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/lingshf/ai-native-erp/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/lingshf/ai-native-erp/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/lingshf/ai-native-erp/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/lingshf/ai-native-erp/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/lingshf/ai-native-erp/releases/tag/v0.1.0