# S76 ②：FA-37 职工薪酬（凭证走查）

- **来源**：[S76](S76.md) 有序 Backlog ②（D1297）；范围由 D1300 先定（①–⑧）。设计决定 **D1304**。
- **冲突域**：
  - 改：FA 教材目录与走查宿主（只追加，见“改动清单”）；`packages/core/src/contracts/demo-textbook.ts` 一处长度；`packages/infra/src/http/demo.ts` 注释；`packages/web/src/ui/company-labels.ts` 的 `tb.description` 中英两句与 `packages/web/src/companies/textbook-samples.tsx:48` 的注释（见“公司页文案”）；下列既有测试与基准；`docs/user/teaching-samples.md`。
  - 新增：`packages/core/src/textbook/fa37-employee-compensation.ts`；场景测试 `packages/infra/test/scenarios/textbook/fa37-employee-compensation.test.ts`；`scripts/test-shard-weights.json` 加这一键（另有新 E2E 测试文件时同样加键）。
  - 不改：web 的其他文件（页面组件、钩子、`navigation.ts`）、`icons.tsx`、解读登记（✦ 范围）、`ai-interpret/**`、迁移、`docs/demo/**`。
  - 与 S76 其他项：① MA-32 在 MA 侧（已合并 `14b82da`）；④ 只改 `theme/shell.css`；⑤ 只改 5 页输入组件。与本书都不相交，只共用权重文件，后合并者 rebase。
- **基线**：main `c0965a1`。凡描述现有代码的句子都附 `c0965a1` 上核对过的 `path:line`（规则 18）。**开工与 rebase 时在实际 base 上重核**；不符时停下报 PO。
- **PR 正文第一行**（开工前写好）：“任务书：`design/tasks/FA-37-employee-compensation.md` @ `<main 上的提交>`”（规则 22）。
- **适用规则**：规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并)，以及 S76“防止打回”新增的两条：验收命令先在基线上跑；字节预算先做原型实测。两条 PO 都已做过，结果见“基线命令”与“首屏与 bundle”。
- **本地测试**：只用 `npm run test:local` 或 `test:changed`。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- **改动性质**：新增一个总账样例与一家生成的沙盒公司；公司页一句说明改成不写死家数。**不加迁移**（仍为 039），不加页面、导航项、图标或 ✦ 范围。
- **独立 QA**：**需要**（D1300 ⑦：教学样例端到端与可见 ✦）。
- **开工顺序**：S76 位 ②，位 1 做完 ④ 之后；先 plan 模式。

## 来由

D1300 把“职工薪酬”一章排进 S76：必做短期薪酬的计提与发放、累积带薪缺勤；辞退福利可选，以同一走查内 ≤ 1 个样例完成为条件。D1300 ⑥ 要求优先用现有凭证与科目走查，只有走查表达不了累积带薪缺勤的计提依据时才做计算页。

PO 在 `c0965a1` 上核对后选**凭证走查**，理由：

1. 计提依据（12 天 × 400 元）是凭证摘要与目录步骤文字能完整写出的一行乘法，不需要交互输入；复算脚本验证了这一点。
2. 现有“总账样例”机制已能承载：FA-1 由 `catalogue-fa.ts:106`–`:114` 的 `kind: "ledger"` 条目加生成器宿主（`textbook-generator.ts:54`–`:63`）完成，凭证、试算三阶段、报表与现金流量都由已有页面展示。
3. ✦ 来自已有的 AI-14 已过账凭证解读（`demo-ai-journal-entry.ts`），不新增解读范围；可见入口在凭证页已有。
4. 不加页面、导航与图标。首屏 ±0；只有公司页因文案改短 −16 B（原型实测，见下）。

## 设计

### 1 宿主公司：生成器的第 4 家

现在一次生成 3 家公司（`textbook-generator.ts:54`–`:58` 的 `hostSamples`、`:59` 的 `hostOrder`）：TBnn 装 FA-1，TBnn+1 装 FA-2，TBnn+2 装 MA-3。FA-37 的科目表与 FA-1 不同（比默认科目表多 9 个科目，见第 2 节），不宜并入 FA-1 的公司，否则 FA-1 的试算与报表数字全部改变。所以：

- `hostOrder` **末尾**追加 `"FA-37"`，一次生成 **4 家**：TBnn（FA-1）、TBnn+1（FA-2）、TBnn+2（MA-3）、**TBnn+3（FA-37）**。前三家的代码与内容不变。
- 首次生成：TB01–TB04；第二次：TB05–TB08。

### 2 样例公司与科目

- 公司：“青禾软件公司 / Qinghe Software Co.”；CNY，小数 2 位，2026 年，`closeMode: "monthly-teaching"`，月份 **2026-01**（与 `fa2-merchandising.ts:40`、`ma3-allocation.ts:29` 一致）。目录条目取自己的月份（同 FA-2，`catalogue-fa.ts:117`）。
- 科目：默认科目表（`packages/core/src/domain/master-data.ts:206`–`:217` 的 `defaultAccounts`：1000、1200、2000、3000、3100、4000、5000、5100）之外，`accounts` 新增 9 个：

| 代码 | 名称（中文 / English） | 报表分组 |
| --- | --- | --- |
| 2010 | 应付职工薪酬—工资 / Payroll payable — wages | otherLiabilities |
| 2011 | 应付职工薪酬—社会保险费 / Payroll payable — social insurance | otherLiabilities |
| 2012 | 应付职工薪酬—住房公积金 / Payroll payable — housing fund | otherLiabilities |
| 2013 | 应付职工薪酬—累积带薪缺勤 / Payroll payable — accumulating paid absences | otherLiabilities |
| 2014 | 应付职工薪酬—辞退福利 / Payroll payable — termination benefits | otherLiabilities |
| 2210 | 其他应付款 / Other payables | otherLiabilities |
| 2220 | 应交税费—应交个人所得税 / Taxes payable — individual income tax | otherLiabilities |
| 5300 | 管理费用 / Administrative expenses | operatingExpense |
| 5400 | 销售费用 / Selling expenses | operatingExpense |

  另用默认的 1000（现金 / Cash，本样例作银行存款）、3000、3100、4000。`accountMap` 列出全部用到的科目。英文名开发可润色，中文名不改（✦ 断言用中文半段）。

### 3 凭证

| 步 | 日期 | 类型 | 分录 | 说明 |
| --- | --- | --- | --- | --- |
| 1 | 2026-01-02 | 普通 | 借 1000 / 贷 3000 500,000 | 投入资本 |
| 2 | 2026-01-15 | 普通 | 借 1000 / 贷 4000 200,000 | 服务收入 |
| 3 | 2026-01-20 | 普通 | 借 5300 60,000、借 5400 40,000 / 贷 2010 100,000 | 计提本月工资（管理 60%、销售 40%） |
| 4 | 2026-01-20 | 普通 | 借 5300 20,400、借 5400 13,600 / 贷 2011 24,000、贷 2012 10,000 | 单位社保 24%、公积金 10%，按同比例分摊 |
| 5 | 2026-01-25 | 普通 | 借 2010 100,000 / 贷 2210 20,500、贷 2220 2,350、贷 1000 77,150 | 发放工资：代扣个人社保 10.5% 与公积金 10%、代扣个税（给定） |
| 6 | 2026-01-28 | 普通 | 借 2011 24,000、借 2012 10,000、借 2210 20,500、借 2220 2,350 / 贷 1000 56,850 | 缴纳社保、公积金与个税 |
| A1 | 2026-01-31 | 调整 | 借 5300 / 贷 2013 4,800 | 累积带薪缺勤：预期下期使用 12 天 × 日薪 400 |
| A2 | 2026-01-31 | 调整 | 借 5300 / 贷 2014 30,000 | 辞退福利：已公告、不可撤回的一次性补偿（D1300 ③，1 个样例） |

- 凭证 `sourceRef` 用 `TEXTBOOK:FA-37:<步>`，同 FA-1（`textbook-generator-samples.ts:20`–`:25`）。FA-37 不做预算，`postFa37` 只存科目与过账。
- 步骤文字写清计提依据：A1 写“12 天 × 400 元 = 4,800 元”；A2 写“一次性计提，不分期”。

### 4 预期数字（复算脚本已验证）

| 阶段 | 借 = 贷 | 余额要点 |
| --- | --- | --- |
| 未调整 | 700,000 | 1000 566,000；5300 80,400；5400 53,600；3000 500,000；4000 200,000；2010–2012、2210、2220 均为 0 |
| 调整后 | 734,800 | 5300 115,200；2013 4,800；2014 30,000 |
| 结账后 | 566,000 | 3100 31,200 |

- 报表：收入 200,000；费用 168,800；利润 31,200；资产 566,000；负债 34,800；实收资本与留存 500,000；本期利润 31,200；权益 531,200；无备抵科目。
- 现金流量（直接法，默认分类 `packages/core/src/domain/cash-flow.ts:36`–`:41`）：经营 流入 200,000、流出 134,000、净 66,000；投资 0；筹资 净 500,000；现金变动 566,000；未分类 0。

### 5 参考

`references` 照 `fa2-merchandising.ts:27`–`:32` 的写法：openstax-fa“12 Current Liabilities”；chuji-shiwu“负债”；cpa-kuaiji“职工薪酬”。开发核对章名与书目键。

- **分组**：FA 节按《会计》的第一章分组（`demo-textbook.ts:201`–`:208` 的 `chapterOf`），所以 FA-37 自成新组 **“职工薪酬”**。组按首次出现排序，FA-37 排在目录末尾，新组接在“会计政策、会计估计变更和差错更正”之后（`demo-textbook.test.ts:228`）。

### 6 aiTouchpoint

类型要求必填（`types.ts:112`），但只有 FA-1、FA-2 用它驱动脚本起草（`demo-ai-scripts.ts:49`）。FA-37 只填数据，例如 `{ step: "A1", prompt: "…" }`，**不新增演示脚本**。AI 验收以已过账凭证的 ✦ 为准（见下）。

## 改动清单（`c0965a1` 上核对）

| 文件 | 位置 | 改动 |
| --- | --- | --- |
| `core/src/textbook/fa37-employee-compensation.ts` | 新文件 | `JournalCycleScenario`，形同 `fa1-service-cycle.ts`；从教材 index 导出 |
| `core/src/textbook/catalogue.ts` | `:129`–`:130` | 注释“three samples”与 `TextbookHostSample` 加 `"FA-37"` |
| 同上 | `:152`–`:221` | `order` 在 FA-36（`:220`）之后追加 `"FA-37"` |
| `core/src/textbook/catalogue-fa.ts` | `:105`–`:255` | `financialEntries` 末尾（FA-36 在 `:249`–`:254`）追加 `{ ...about(fa37), month: fa37.company.month, kind: "ledger", route: "/journals", host: "FA-37", steps: summaries(fa37.steps), figures: fa1Figures(fa37) }` |
| `core/src/application/textbook-generator.ts` | `:54`–`:63` | `hostSamples` 加 FA-37（markers `refs("FA-37", fa37.steps)`）；`hostOrder` 末尾加；`hostedBy`、`companyName` 随之 |
| 同上 | `:136`–`:145` | `postSamples` 在最后的 `else`（MA-3）之前加显式 FA-37 分支 |
| `core/src/application/textbook-generator-samples.ts` | `:1`–`:3`、`:20`–`:25` | 注释；新增 `postFa37`（无预算） |
| `core/src/contracts/demo-textbook.ts` | `:7`–`:8`、`:162` | 注释“three companies”→ four；`.length(3)` → `.length(4)` |
| `infra/src/http/demo.ts` | `:12`–`:16` | 注释“three sandbox companies”→ four（`:36`–`:44` 按 `textbookHostOrder` 循环，无需改逻辑） |
| `web/src/ui/company-labels.ts` | `:37`、`:101` | `tb.description` 改为不写死家数与代码范围，见“公司页文案” |
| `web/src/companies/textbook-samples.tsx` | `:48` | 注释“the next three sandbox `TBnn` companies”改为不写家数（如“the next sandbox `TBnn` companies”） |

`fa1Figures`（`figures.ts:23`–`:36`）对任何 `JournalCycleScenario` 都适用，不改。

### 公司页文案

`company-labels.ts:37`、`:101` 的 `tb.description` 显示在公司页“一键生成”上方（`textbook-samples.tsx:172`），现写死“三家、TB01–TB03，再点是 TB04–TB06”，一次 4 家后中英两句都错（#1158 评审 B1）。改成**不写家数**，以后宿主再增减也不用改：

| 语言 | 现文案 | 新文案 |
| --- | --- | --- |
| 英 | Each click adds three sandbox companies (TB01–TB03, then TB04–TB06 …) with every sample; existing ones stay unchanged. | Each click adds the next sandbox TBnn companies, which together hold every sample; existing ones stay unchanged. |
| 中 | 每点一次新建三家沙盒公司（TB01–TB03，再点是 TB04–TB06……），合起来含全部样例；已有公司不变。 | 每点一次按顺序新建一组沙盒公司（TBnn），合起来含全部样例；已有公司不变。 |

开发可润色措辞，但不得写回家数或具体代码；措辞变动后重测公司页预算。测试里没有断言这句文案（`c0965a1` 上 `git grep` 只命中 `company-labels.ts` 与 `textbook-samples.tsx:172`）。

## 测试

**新增**：`packages/infra/test/scenarios/textbook/fa37-employee-compensation.test.ts`，照 `fa1-service-cycle.test.ts`：建公司、按步过账，断言上节三阶段试算、报表与现金流量的全部数字，以及 A1、A2 为调整凭证。权重文件加一键。

**修改**（都是“一次 3 家”变“一次 4 家”或计数 +1）：

| 文件 | 位置 | 改动 |
| --- | --- | --- |
| `infra/test/support/textbook-generated.ts` | `:18`–`:29` | `generatedFrom` 加第 4 家 `{ code: tb(first + 3), …, samples: ["FA-37"] }`；`hostsFrom` 随之 |
| `infra/test/scenarios/textbook/generator-all.test.ts` | `:2`–`:3`、`:66`、`:76`、`:78` | 注释与用例名 TB01–TB04 / TB05–TB08；`generatedFrom(5)`、`hostsFrom(5)` |
| `infra/test/scenarios/textbook/generator-hosts.test.ts` | `:23`–`:28` | 手工建的 TB04、TB05 改为 TB05、TB06（TB04 已被 FA-37 占用） |
| `infra/test/http/demo-textbook.test.ts` | `:29`、`:37`、`:45` | TB04 → TB05 |
| 同上 | `:113`–`:174` | “末尾都是计算器”用例：FA-37 是总账样例且排在最后，偏移改为 `-tail.length - 1`，另断言最后一条是 `{ id: "FA-37", kind: "ledger", route: "/journals" }` |
| 同上 | `:184` | 68 → 69（`:182`–`:183` 注释要求只改此数与文档样例数一行） |
| 同上 | `:228` 之后 | 加 `["FA", "职工薪酬", ["FA-37"]]` |
| `infra/test/http/companies-textbook-gui.slow.test.ts` | `:3`、`:7`–`:8`、`:54`、`:141`–`:145`、`:186`–`:215`、`:229`–`:257`、`:284`、`:300`–`:313` | 代码按每次 4 家顺移：第一次 TB01–TB04；第二次 TB05–TB08（`:229`–`:235` 的 TB04/05/06 → TB05/06/07，`:241`、`:248`–`:284` 的 TB04/05 同移）；失败注入从 TB08 改为 TB12（第三次点击的第 4 家），完成列表 TB09–TB11，下一次从 TB13 开始。**建议**用“每次 4 家”的常量推导代码，不再手写 |
| `infra/bench/textbook-generate.ts` | `:3`、`:52`、`:57`、`:88`、`:97`、`:99` | 3 → 4（`[1, 2, 3, 4]`、`iteration * 4`、`* 4`、`companies: 4`）；注释与 note 里的“three”和生成数随之 |

不受影响（已核对，数据驱动）：web 公司页存根（`companies-stub.ts:33`）、`companies.test.tsx`、`textbook-sample-row.tsx`、`use-textbook-host.ts`、`ledger-ratio-analysis-page.test.tsx`；✦ 答案长度用例按目录自动覆盖（`demo-answer-cases-ledger.ts:115`）。

## 端到端场景（教学样例 E2E，D1300 ⑦）

真实浏览器，中文界面、教学模式开：

1. 公司页“一键生成”上方的说明不写家数；点击后状态行列出 TB01–TB04；
2. 教学样例目录的“职工薪酬”组 → FA-37 行 → “打开” → `/journals?company=TB04`；
3. 打开凭证 A1 → 按 ✦ → 回答含下列各子串（两科目金额相同，排列顺序依排序稳定性，**逐条断言子串，不断言整句**）：
   - `这张凭证记录了 2026-01-31 的 2 行分录，借贷各 4800.00。`
   - `借记 5300 管理费用 4800.00`
   - `贷记 2013 应付职工薪酬—累积带薪缺勤 4800.00`
   - 教学模式下的原则：`应付职工薪酬—累积带薪缺勤增加记贷方。` 与 `这是一张期末调整分录：按权责发生制把本期应承担的金额计入本期。`
4. Esc 关闭 ✦，焦点回到 ✦ 按钮；
5. 同一公司的试算（调整后）借贷合计 734,800.00。

可放进上表的 GUI 慢测试，或新建走查文件（新建则加权重键）。开发开工时先在基线上确认 AI-14 演示回答的原句（`demo-ai-journal-entry.ts`），与上面不符时报 PO，不改断言迁就。

## 检索表

| 场景 | 入口 | 依据 |
| --- | --- | --- |
| 看计提依据 | 目录 FA-37 行的步骤文字 | `summaries(fa37.steps)` |
| 看分录 | `/journals?company=TB04` | 已有凭证页 |
| 看试算三阶段、报表、现金流量 | 已有总账报表页 | `fa1Figures` 的键 |

## AI 能力在界面上的体现

- 可见 ✦：凭证页每张已过账凭证上已有的 ✦（AI-14）；本书不加新入口与范围（范围仍 93）。
- 场景 ✦（`demo-ai-scenario.ts`）：目录行的 ✦ 读 `fa1Figures` 的键（都已有标签）。可选在 `subjects`（`:89`–`:102`）加 `"FA-37": "职工薪酬"`；不加时回退为原 id。

## 可读性

- 中文名用“应付职工薪酬—明细”格式，与教材一致；英文名同样分段。
- 步骤文字用一句写清“谁、多少、为什么”，金额带千分位。

## 首屏与 bundle（原型实测）

PO 在 `c0965a1` 上做了原型：改 `demo-textbook.ts:162` 为 `.length(4)`（web 会打进的唯一 core 改动；目录与样例数据在服务器端），并按上节新文案改 `company-labels.ts:37`、`:101`。`npm run build --workspace @erp/web -- --manifest` 后与基线 dist 用 `bundle-compare` 比较，结果如下（masked gzip-9）：

| 项 | 基线 | 原型 | Δ |
| --- | --- | --- | --- |
| 首屏 | 132,396 | 132,396 | 0 |
| 路由 `src/companies/Companies.tsx` | 44,148 | 44,132 | −16 |
| chunk `src/companies/Companies.tsx` | 7,696 | 7,680 | −16 |
| 其他路由与 chunk | — | — | 0 |

`company-labels` 不在首屏入口，所以首屏 ±0。命令 `--first-screen 0 --route src/companies/Companies.tsx=+0 --chunk src/companies/Companies.tsx=+0` 结果为 `RESULT: PASS`。原型已撤回，并已干净重建。

- **预算**：首屏 ±0；公司页路由与 chunk 各 ≤ +0（允许变小，须同时传 `--route` 与 `--chunk`，否则变小也判失败）；其他路由与 chunk ±0。

## 性能

- 生成从 3 家变 4 家。基准 `textbook-generate.ts` 的 POST p95 预算 5,000 ms、GET 200 ms 不变（记录，不作 CI 门槛）；PR 里贴新旧两次实测。
- 新场景测试与 GUI 测试的 Full 实测耗时变化超过一个整数秒时，在同一 PR 更新权重值。

## 计数

样例 68 → **69**；一次生成 3 → **4** 家；FA 章组 +1（职工薪酬）；✦ 范围 93、导航 89、MA 组 18 不变；迁移 039 不变。

## 文档

`docs/user/teaching-samples.md`：

- `:35` 之后说明自 FA-37 起一次生成 4 家（TBnn+3 装 FA-37）；
- `:95` 之后加一条：“**FAMA-74 / FA-37 起样例共 69 个**：新增总账样例 FA-37 职工薪酬，排在 FA-36 之后，一键生成 4 家公司。`demo-textbook.test.ts` 断言目录为 69 条。”（条目名以实际 PR 为准）；
- `:200` “每次固定 3 家”改为 4 家；
- 公司页表格补 FA-37 一行。

## 验收标准

1. 复算：`python design/tasks/FA-37-evidence/recompute-fa37.py` 退出 0，输出与 `recompute-fa37.out.txt` 逐字一致，末行 `ALL MATCH`；样例常量与脚本数字一致。
2. 场景测试断言第 4 节全部数字，A1、A2 为调整凭证。
3. 一次生成 4 家，代码连续且不覆盖已有公司；生成器的“部分失败”语义不变（GUI 用例按新代码通过）。
4. 目录 69 条、FA-37 为 `ledger`、路由 `/journals`、宿主 TBnn+3；分组多出“职工薪酬”，其他组不变。
5. E2E 第 1–5 步通过，✦ 子串逐条命中，Esc 归还焦点。
6. `bundle-compare --first-screen 0 --route src/companies/Companies.tsx=+0 --chunk src/companies/Companies.tsx=+0` 通过：首屏 ±0，公司页不增大，其他路由与 chunk ±0。
7. 公司页说明中英两句都不写家数与代码范围（“公司页文案”）；不加迁移、页面、导航项、图标、✦ 范围；`npm run check`、`npm run typecheck` 与 `node scripts/slot/preflight.mjs --root .` 通过。
8. 文档按上节更新；权重文件含新测试文件的键（`node scripts/ci.ts weights-check` 在 CI 通过）。
9. 独立 QA 在真实浏览器按 E2E 走一遍，中英文各一次，深浅主题各截一张。

## 基线命令（S76 防止打回第 1 条）

PO 已在 `c0965a1` 上跑过：复算脚本退出 0、`ALL MATCH`；`.length(4)` 原型的 web 构建与 `bundle-compare` 通过。Vitest 类命令因 Demo 窗口（规则 16）未在本地跑，由 CI 给证据。

## 复算

`design/tasks/FA-37-evidence/recompute-fa37.py`（只用 Python 标准库，十进制精确运算）与输出 `recompute-fa37.out.txt`（LF）：逐张凭证借贷相等、派生金额、三阶段试算、报表与现金流量，全部 OK。

## 不在范围

- D1300 ④：非累积带薪缺勤、设定受益计划、其他长期职工福利、非货币性福利；股份支付（已有 FA-29）。
- 个税的计算（本样例个税金额给定）。
- 计算页、新导航项、新 ✦ 范围、新演示 AI 脚本。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1304 | ② FA-37 职工薪酬任务书（PO 提议，随 #1158 评审合并；实现 #1160）：<br>① **形式**：凭证走查（D1300 ⑥ 的优先方案）。计提依据写在步骤文字里，不做计算页；<br>② **宿主**：生成器 `hostOrder` 末尾加第 4 家公司 TBnn+3，一次生成 3 → 4 家，前三家不变；契约 `.length(3)` → `.length(4)`；<br>③ **内容**：短期薪酬计提与发放（单位社保 24%、公积金 10%，代扣个人 10.5% + 10%、个税给定）、累积带薪缺勤 12 天 × 400、辞退福利 30,000 一次性计提（D1300 ③，1 个样例）；月份 2026-01；<br>④ **AI**：用已有 AI-14 凭证 ✦，验收按子串逐条断言；`aiTouchpoint` 只填数据，不加演示脚本；<br>⑤ **预算**（含文案改动的原型实测）：首屏 ±0；公司页路由与 chunk 各 −16 B，预算 ≤ +0（允许变小）；其他路由与 chunk ±0；<br>⑥ **计数**：样例 69，FA 组 +1“职工薪酬”，范围、导航、迁移不变；<br>⑦ 数据由 PO 自拟，复算脚本与输出入库；<br>⑧ **公司页文案**：`tb.description` 中英两句改为不写家数与代码范围，以后宿主增减不用再改（#1158 评审 B1） | 场景 | 本书；D1300；D1297 |
