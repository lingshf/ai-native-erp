# FAMA-66 资产负债表日后调整事项（FA-34）

- 来源：[S72](S72.md) 有序 Backlog ①（D1260 ①）；设计决定 D1261（PO 提议，TL 已裁定，照提议通过）。与 ② [UI-18 第 5 步](UI-18-step5-decisions.md)（D1262）并行，冲突域见下文。
- 基线：main `c62ed8e`（S71 开发项已全部合并）。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。开工与 rebase 时重核；不符时停下报 PO。
- **开工条件**：现在就可以开工。
- 只计算，不过账，不加迁移（D685；迁移仍为 039，`packages/infra/migrations/sqlite/039-accruals.sql`）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 追加的 DoD 项 ②③④、D1228、D1230、D1231 与 D1253 ①②（本页改动 UI，两项真实 Chrome 自查**都适用**，见“D1253 自查”）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-66-subsequent-events.md` @ `<main 上的提交>`”（规则 22）。
- 样例按钮用统一措辞：“载入教学样例 FA-34” / “Load teaching sample FA-34”。
- **结构照 FAMA-64**：见 [FAMA-64 任务书](FAMA-64-held-for-sale.md)，下文只写本项与它的不同之处。凡本文没写的做法，一律照 FAMA-64 的对应小节（它又照 FAMA-63 / FAMA-62）：字段规范化、20 字符规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式、三端措辞的验收方式、复算脚本的入库方式、bundle 取证方式、验收 #13–#15 的写法。
- **与 FAMA-64 的主要不同**：
  - 有一个两值选择字段（是否在资产负债表日已存在）和两个百分比字段；百分比带来乘法与**舍入**（每步一次，半分远离零，照 `packages/core/src/contracts/exact-decimal.ts:4–11` 的 `roundedUnits`）。
  - 金额可为负（判决额低于已确认的预计负债），显示最宽 15 字符（见“宽度”）。
  - **没有整组规则**：每个字段都合法的组合都能计算，所以没有 `invalid` 状态，✦ 没有 `outOfScope` 阻断。
  - 两个论断，4 个可达分支、2 个不可达分支。
  - 换公司重置直接导入共享 hook `packages/web/src/ui/use-reset-on-company-change.ts`（UI-19 已于 `384589b` 合并），不再复制页面内副本。

## 来由

- **难点**：日后事项是教材的必考章，学生常错在两处：一是按“事项发生在资产负债表日之后”就一律不调整，忽略“资产负债表日已存在的状况”这一判据；二是调整分录走“以前年度损益调整”后，所得税、盈余公积、未分配利润三步连锁计算出错。
- **现状缺口**：
  - P1：`c62ed8e` 上 `git grep -n -I -i -e "日后事项" -e "subsequentEvent" -e "subsequent-event" -e "SubsequentEvent" -e "FA-34" -e "subsequent event" c62ed8e -- packages scripts docs` 为 0 行（`-i -w fa34` 也为 0）。没有已有实现，新标识符未被占用。
  - P2：`以前年度损益调整`、`资产负债表日后`、`汇算清缴`、`prior-year`、`CAS 29` 在 `packages` 与 `docs/user` 中均为 0 行，措辞无冲突。
  - [S71](S71.md) `:45`、`:116` 已写明 S72 先做日后事项、再做差错更正。
- **先例**：FA-24 或有事项（`/provisions`，`packages/web/src/app/navigation.ts` “负债与权益”子组）确认预计负债；本项讲它在日后期间被判决后的调整，两页互不依赖，不改 FA-24。

## 设计

### 口径（页面固定说明）

- 一项在报告年度资产负债表日**未决的诉讼**：企业已按最佳估计确认预计负债 P0；财务报告批准报出前，法院判决企业赔偿 S。
- **判据**（CAS 29）：资产负债表日已存在该状况 → **调整事项**，调整报告年度报表；不存在（状况在日后才发生）→ **非调整事项**，不调整报告年度报表，只在附注披露。本页只回答“是否调整、调整多少”，不计算披露内容。
- 调整事项的损益通过“以前年度损益调整”；假定判决在报告年度所得税**汇算清缴之前**，赔偿可在报告年度税前扣除，所以所得税费用随之调整。应交所得税与递延所得税资产之间如何拆分不在本页范围，只给所得税费用的净影响。
- 净影响结转利润分配：按法定盈余公积比例调整盈余公积，其余调整未分配利润。

### 输入

| 键 | 中文标签 | 英文标签 | 缩写 | 取值 |
| --- | --- | --- | --- | --- |
| `conditionExisted` | 资产负债表日已存在该状况 | Condition existed at the reporting date | E | `yes` / `no`（下拉：是 / 否；初始为“请选择”，未选为 `required`） |
| `recognisedProvision` | 已确认的预计负债 | Provision recognised at the reporting date | P0 | 0–999,999,999.99，至多两位小数 |
| `settlement` | 判决确定的赔偿额 | Settlement set by the judgment | S | 0–999,999,999.99，至多两位小数 |
| `taxRate` | 所得税税率（%） | Income tax rate (%) | r | 0–100.00，至多两位小数 |
| `reserveRate` | 法定盈余公积提取比例（%） | Statutory surplus reserve rate (%) | k | 0–100.00，至多两位小数 |

- 金额字段规则照 FA-33（`packages/core/src/contracts/held-for-sale-fields.ts:29–49`：20 字符、`/^-?\d+(?:\.\d{1,2})?$/u`、`out_of_range` 判上下界）；百分比字段同一写法，上界 100.00（以万分之一为单位即 10000）。
- `conditionExisted` 只接受 `yes` / `no`；线上其他值 → 400。
- **没有整组规则**：P0、S 大小任意，r、k 在界内任意，都能计算。

### 计算

以分为单位（`d`、`t`…为整数分），`r`、`k` 以万分之一为单位：

```text
E = no  : D = T = N = R = U = 0
E = yes : D = S − P0                      以前年度损益调整（税前），正数 = 损失调增
          T = round(D × r / 10000)         所得税费用调减额（随 D 带号）
          N = D − T                        净利润调减额
          R = round(N × k / 10000)         盈余公积调减额
          U = N − R                        未分配利润调减额
round = 半分远离零（roundedUnits）；恒有 T + N = D、R + U = N
```

### 样例 FA-34

| 项目 | 值 |
| --- | --- |
| E | 是 |
| P0 | 800,000.00 |
| S | 1,000,000.00 |
| r | 25.00% |
| k | 10.00% |
| D 营业外支出调增 | 200,000.00 |
| T 所得税费用调减 | 50,000.00 |
| N 净利润调减 | 150,000.00 |
| R 盈余公积调减 | 15,000.00 |
| U 未分配利润调减 | 135,000.00 |
| 论断 | 调整事项；损失调增 |

### 对照用例

| 用例 | 改动（其余同样例） | D / T / N / R / U | 论断 |
| --- | --- | --- | --- |
| a | S = 600,000 | −200,000.00 / −50,000.00 / −150,000.00 / −15,000.00 / −135,000.00 | 调整；损失调减 |
| b | S = 800,000 | 全 0.00 | 调整；不调整损益 |
| c | E = 否 | 全 0.00 | 非调整；— |
| d1 | P0 = 0、S = 0.02 | 0.02 / 0.01 / 0.01 / 0.00 / 0.01 | 调整；损失调增（T 恰为半分，进位） |
| d2 | P0 = 0.02、S = 0 | −0.02 / −0.01 / −0.01 / 0.00 / −0.01 | 调整；损失调减（负半分远离零） |
| d3 | P0 = 0、S = 0.01、r = 33.33 | 0.01 / 0.00 / 0.01 / 0.00 / 0.01 | 调整；损失调增（不足半分，舍去） |
| e | P0 = 0、r = 0、k = 0 | 1,000,000.00 / 0.00 / 1,000,000.00 / 0.00 / 1,000,000.00 | 调整；损失调增 |
| f | P0 = 0、r = 100 | 1,000,000.00 / 1,000,000.00 / 0.00 / 0.00 / 0.00 | 调整；损失调增 |
| w1 | P0 = 0、S = M、r = 0、k = 0 | M / 0 / M / 0 / M | 调整；损失调增 |
| w2 | P0 = M、S = 0、r = 100、k = 0 | −M / −M / 0 / 0 / 0 | 调整；损失调减 |
| w3 | P0 = 0、S = M、r = 0、k = 100 | M / 0 / M / M / 0 | 调整；损失调增 |
| w4 | P0 = M、S = 0、r = 0、k = 0 | −M / 0 / −M / 0 / −M | 调整；损失调减 |
| n1 | P0 清空；或 E 为“请选择” | `required`，无结果 | — |
| n2 | r = 100.01 | `out_of_range`，无结果 | — |
| n3 | S = 1000000.001 | `invalid`，无结果 | — |
| n3′ | 线上 `conditionExisted: "maybe"` | 400，模型调用 0 次 | — |

M = 999,999,999.99。c 中 P0 与 S 仍须合法，页面照常显示 5 行 0.00。

c 的教学说明：E = 否且 P0 > 0 时结果全 0，不是遗漏。判决反映的状况在资产负债表日不存在，所以报告年度报表不调整，已确认的 P0 维持原数，判决只在附注披露；实务中 P0 > 0 通常说明资产负债表日已存在现时义务，应先复核 E 的判断。

### 宽度

所有显示金额都在 [−M, M] 内（|D| ≤ M；0 ≤ r、k ≤ 1 使 |T| ≤ |D|、|R| ≤ |N|，同号）：无符号 14 字符，带负号 `-999,999,999.99` 15 字符；上界由 w1–w4 达到（复算输出 `reached:` 行）。

### 论断清单（规则 19、23、27、31）

- `classification`：`adjusting`（E = 是）/ `non_adjusting`（E = 否）。
- `effect`：`loss_increase`（D > 0）/ `loss_decrease`（D < 0）/ `none`（D = 0）。
- 分支格：

  | classification \ effect | loss_increase | loss_decrease | none |
  | --- | --- | --- | --- |
  | adjusting | 样例、d1、d3、e、f、w1、w3 | a、d2、w2、w4 | b |
  | non_adjusting | **不可达**（E = 否时 D 恒为 0） | **不可达** | c |

  4 个可达分支各有固定见证；复算的随机段（种子 66，20,000 组）两个不可达分支计数为 0。
- **三端措辞**（页面 Claim、演示回答、AI 指令同义）：
  - 说：调整 / 非调整的判据是“资产负债表日是否已存在该状况”；调整事项通过以前年度损益调整，调整报告年度报表；损失调增或调减的金额 |D|；所得税费用、净利润、盈余公积、未分配利润的调整额；非调整事项只在附注披露。
  - 不说：应交所得税与递延所得税资产的拆分；现金流量表的调整（日后调整不调整报告年度现金流量表中的现金项目，本页不展开）；报告年度以前各期的追溯；非调整事项的金额与披露内容；判决在汇算清缴之后的处理；股利分配（日后宣告的股利是非调整事项，本页不计算）；“调整当年报表”（应为“报告年度报表”）。
- **单一判定**：两个论断只在 contracts 子路径 `subsequent-events-claims.ts` 判定；页面、演示、应用层都调用它（规则 31）。
- **Claim 渲染清单**：按 D1253 ②，句子在 `-claim-text.ts`，中英同义：

  | 分支 | 中文 | 英文 |
  | --- | --- | --- |
  | classification = adjusting | 资产负债表日已存在该状况，属于调整事项，调整报告年度报表。 | The condition existed at the reporting date, so this is an adjusting event and the reporting year's statements are adjusted. |
  | classification = non_adjusting | 资产负债表日不存在该状况，属于非调整事项，不调整报告年度报表，只在附注中披露。 | The condition did not exist at the reporting date, so this is a non-adjusting event: the reporting year's statements are not adjusted, only disclosed in the notes. |
  | effect = loss_increase | 判决额高于已确认的预计负债，报告年度损失调增 {D}。 | The settlement exceeds the provision, so the reporting year's loss increases by {D}. |
  | effect = loss_decrease | 判决额低于已确认的预计负债，报告年度损失调减 {−D}。 | The settlement is below the provision, so the reporting year's loss decreases by {−D}. |
  | effect = none 且 adjusting | 判决额等于已确认的预计负债，报告年度损益不调整。 | The settlement equals the provision, so the reporting year's profit is not adjusted. |
  | effect = none 且 non_adjusting | 不渲染第二句。 | No second sentence. |

  {D}、{−D} 用页面金额格式（正数）。
- **中英教学段**（教学开关开时追加，各 ≤ 3 句）：判据的含义；“以前年度损益调整”结转利润分配的顺序；“本页假定汇算清缴前判决”。两种语言逐句同义，PR 附对照表（照 FAMA-64“中英教学段对照”）。

### 结果 JSON 与 ✦ `subsequentEvents`

- **新范围** `subsequentEvents`：追加在 `packages/core/src/contracts/ai-interpret.ts` 当前末项 `financialLeverage`（注释 `:352`，`kind` 在 `:354`）之后。基线 `kind: z.literal(` 共 85 项，合并后 86。
- **线上 `input`**：`core/src/contracts/subsequent-events-schema.ts`，恰好 5 键的严格对象，值都是字符串。多键、少键、字段错误 → 400，模型调用 0 次（没有 200 + `invalid` 的路径）。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 6 键：`lossAdjustment`（D）、`taxExpenseReduction`（T）、`netProfitReduction`（N）、`surplusReserveReduction`（R）、`retainedEarningsReduction`（U）（都是 `fixed(cents, 2)` 的带号字符串）与 `claims`（恰好 2 键）。
- **D990**：登记照 `financialLeverage`，在 `packages/infra/test/support/demo-answer-search-scopes.ts` 导入（`:107–109`）、论断函数（`:218` 起）、条目（`:379–384`）各自之后追加；拆分清单（`:424` 附近）按规则 37 实测决定。搜索起点：样例、a–f、d1–d3、w1–w4；断言覆盖 4 个可达分支。长度守护进入 `demo-answer-cases.ts`（导入 `:54`、展开 `:120` 之后），新文件 `demo-answer-cases-subsequent-events.ts`。结构上界：4 个分支、金额 15 字符、中英 × 教学开关各取最大，四种模式都须 ≤ 1200；超过时先删教学段从句并报 PO。
- **登记**（都在当前末项 MA-27 `financialLeverage` 之后追加）：

  | 文件 | 末项所在行 |
  | --- | --- |
  | `packages/core/src/contracts/ai-interpret-request.ts` | 导入 `:64`、注释 `:193`、严格范围 `:326` |
  | `packages/core/src/application/ai-interpret-scopes/calculator-instructions.ts` | `:47`、`:103` |
  | `packages/core/src/application/ai-interpret-scopes/registry.ts` | `:115`、`:317` |
  | `packages/core/src/application/ai-interpret-scopes/request-scope.ts` | `:131`（`;` 移到新行） |
  | `packages/core/src/application/ai-interpret-scopes/contexts.ts` | `:96` |
  | `packages/core/src/application/ai-interpret-scopes/index.ts` | `:96`、`:220`（`;` 移到新行） |
  | `packages/core/src/application/index.ts` | `:144` |
  | `packages/infra/src/demo-ai-interpret.ts` | 导入 `:76`、分派 `:196` |
  | `packages/web/src/ai-interpret/interpret-labels-calculators.ts` | `:51`、`:112`、`:172` |
  | `docs/user/ai.md` | `:97` 之后加一行；范围总数写合并时实测值（预期 86） |

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面** `web/src/subsequent-events/SubsequentEvents.tsx`：输入区分两组：“资产负债表日”E、P0；“日后期间”S、r、k。结果区一张两列表“日后调整事项对报告年度的影响”（项目 / 金额），5 行按“样例”表的 D–U 顺序，表头注明“负数表示相反方向”；表下论断句，再是固定说明。
- **✦ 入口**：一个 `InterpretButton`，在结果区标题旁；`aria-label` 为“解读日后调整事项” / “Interpret the event after the reporting period”；`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`；字段有错或输入不完整时为 `blocked`（D1110）并显示原因。本页没有 `outOfScope`。
- **换公司重置**：`panel` 与 `opened` 用共享 `useResetOnCompanyChange`（`packages/web/src/ui/use-reset-on-company-change.ts`），不写本地副本，不用 `usePerCompany`。自有延迟加载往返用例照 FA-33 的 `packages/web/test/held-for-sale-loading.test.tsx`：按 ✦ 后扣住面板模块、**不收起**，清空 P0 → 换 B → 回 A → 放开；回 A 与放开后 ✦ 都为 `blocked`、`aria-expanded="false"`，点击与 Enter 都不打开面板、不发请求。不在 `company-round-trip-reset-fa.test.tsx` 的共享矩阵加行（该文件 `:1–2` 的约定：自带往返用例的页面不进矩阵）。
- **让回答过时的入口**：5 个字段中任一值的规范值或有效性变化；切换公司；载入样例或 `?sample=FA-34`；切换语言或教学开关按 S59 共用表。除此之外不得有别的入口。
- **异步事件表**：S59 共用表 a–i 逐行验收。业务键 = 公司 + 5 个字段的有效性 + 有效字段的规范值。
  - **a′ 行**：S 由 `1000000` 改为 `1000000.001` → 过时（`invalid`）；改为 `1000000.0` 或 `01000000` → 不过时。
  - **合法修改**：S 改为 600,000（用例 a）→ `effect` 由 `loss_increase` 变为 `loss_decrease`；E 改为“否”（用例 c）→ `classification` 变为 `non_adjusting`，5 行变为 0.00。
  - **第 i 行**：有回答且面板打开时清空 P0：✦ 仍可关闭（点击与 Esc 各一个测试），关闭后焦点回 ✦，且为 `blocked`。
- **规则 24、26**：E 是下拉，改 E 不改变字段集合（非调整事项时 P0、S、r、k 照常显示并校验）。
- **Tab 顺序**：E、P0、S、r、k、“载入教学样例 FA-34”，由组件测试断言。E 的下拉用原生 `<select>`，键盘可选。
- **规则 28 布局**：照 FAMA-64（项目列 `tbody th` `min-inline-size: 8rem`、`white-space: normal`、`overflow-wrap: normal`；金额与表头 `white-space: nowrap`；表格在自身容器横滚，页面不溢出）。
- **红绿主题**：负数金额与字段错误用强调色，同时有负号或文字，不只靠颜色。
- **菜单搜索别名**：不加；nav-search ±0。

### D1253 自查（两项都适用）

- **往返**：适用（公司切换 + 懒加载 ✦）。照 FAMA-64“D1253 自查”原样做冷路径（新页面文档、扣住面板 chunk、按 ✦ 不收起、清空 P0 → B → A、放开前后记录 `aria-expanded`/`aria-disabled`/`title`、点击与 Enter 无 `/ai/interpret` 请求）与已加载路径。任一步前置未达到时记“未测”并重做。
- **窄屏**：适用。390 px，中、英各一次，用 w1、w2、w4。**最宽合法值**为 −M = `-999,999,999.99`（15 字符，w2 的 D、T 与 w4 的 D、N、U）与 M（14 字符，w1）。量测：项目列每格渲染宽度 ≥ 8rem（根字号 16 px 时 ≥ 128 px）、`overflow-wrap: normal`；英文每个单词 `Range.getClientRects()` 恰为 1 个矩形；值为 ±M 的单元格 1 个矩形且 `scrollWidth ≤ clientWidth`；`document.documentElement.scrollWidth ≤ 390`。PR 附每个 w × 语言的量测值。

### 端到端场景

- **GUI 走查慢测**（`packages/infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts`）：新增 `infra/test/support/textbook-walkthrough-fa34.ts`（照 `textbook-walkthrough-fa33.ts`），在 `textbook-walkthrough-samples.ts:44`（`walkFa33`）之后导出 `walkFa34`；在 `:129`（`walkFa33`）之后、`fillFa2` 之前调用，标题 `:115` 改为 “…, FA-33, FA-34, FA-2”；文件头 `:17` 之后加一行 FAMA-66 说明。单个用例超过 60 s 时按 D1134 拆分。步骤（只用键盘）：
  1. 公司页样例目录“打开 FA-34”；页面已填好，地址里已没有 `sample`。
  2. 核对 200,000.00、50,000.00、150,000.00、15,000.00、135,000.00。
  3. Enter 打开 ✦：演示回答引用 200,000.00 与 150,000.00，并说“调整事项”。Esc 关闭，焦点回 ✦。
  4. S 改为 600,000（用例 a）：D 为 −200,000.00，论断为损失调减。
  5. E 改为“否”（用例 c）：5 行为 0.00，论断为非调整事项。
  6. 清空 P0：结果区无旧结果，✦ 为 `blocked`。
  - 390 px 矩阵：w1 中文 / 红、w2 英文 / 绿、w4 中文 / 绿。金额比较按 D1228 调用 `money()`，不改 `textbook-walkthrough.ts`。
- **HTTP 端到端**（`infra/test/http/ai-interpret-fa-s72-subsequent-events.test.ts`）：样例、a–f 得到完整回答且只含对应取值的说法；n1–n3′ → 400，模型调用 0 次；隐私断言同文件。
- **场景测试**：`infra/test/scenarios/textbook/fa34-subsequent-events.test.ts`，照 `fa33-held-for-sale.test.ts`。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `c62ed8e` 计数 |
| --- | --- | --- | --- |
| P1 | 见“现状缺口”P1 | 没有已有实现；新标识符未被占用 | 0 |
| P2 | `git grep -n -I -e "以前年度损益调整" -e "资产负债表日后" -e "汇算清缴" -e "prior-year" -e "CAS 29" <rev> -- packages docs/user` | 措辞不冲突 | 0 |
| P3 | `git grep -n -e "toHaveLength(60)" -e "样例共 60" -e "60 行" -e "目录 60" <rev> -- packages docs/user scripts` | 样例数 60 → 61，逐条分类 | 6 行：`packages/infra/test/http/demo-textbook.test.ts:176`、`docs/user/teaching-samples.md:86`、`:88`、`docs/user/ui-guide.md:208` 要改；`packages/web/test/bond-payable.test.tsx:158`、`packages/web/test/debt-investment.test.tsx:127` 与样例数无关 |
| P4 | `git grep -c -e "held-for-sale" -e "debt-restructuring" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录 FA 末项（FA-33）与导航位置（“负债与权益”子组末项） | 15 个文件共 33 行；PR 逐文件回应 |
| P5 | `git grep -c -e "FA-33" <rev> -- packages/infra/test` | 教材契约顺序串、分组表与 FA 走查标题 | 7 个文件共 34 行；PR 逐文件回应 |

| 计数 | `c62ed8e` | 合并后 | 命令 |
| --- | --- | --- | --- |
| 样例 | 60（FA 33） | 61（FA 34） | `demo-textbook.test.ts:176`；契约上限 `demo-textbook.ts:138` `.max(100)` |
| ✦ 范围 | 85 | 86 | `git --no-pager grep -c "kind: z.literal(" <rev> -- packages/core/src/contracts/ai-interpret.ts` |
| 导航 | 81 | 82 | `git --no-pager grep -c "{ to: " <rev> -- packages/web/src/app/navigation.ts` |
| 迁移 | 039 | 039 | — |

- 若 UI-18 第 5 步（D1262）或 UI-20 后续先合并改了上述计数或行号，rebase 时按实际 base 重跑并在 PR 写明。

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateSubsequentEvents(" -e "subsequentEventsClaims(" <head> -- packages/web/src` 及输出。预期：页面的结果所有者只调用一次计算函数；`packages/web/src` 中 `subsequentEventsClaims(` 为 0 处。

## 冲突域

- **专属文件**：页面 `web/src/subsequent-events/`；契约 `core/src/contracts/subsequent-events*.ts`（`-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；应用层 `core/src/application/subsequent-events.ts` 与 `ai-interpret-scopes/subsequent-events.ts`；演示 `infra/src/demo-ai-subsequent-events.ts`；标签 `web/src/ai-interpret/interpret-labels-subsequent-events.ts`；样例 `core/src/textbook/fa34-subsequent-events.ts`、`fa34-subsequent-events-contrasts.ts`、`figures-fa34.ts`、`subsequent-events-types.ts`；D990 用例文件、走查、HTTP、场景与页面测试。
- **教材共享面**（每处都在 FA-33 之后追加，FA-33 现为 FA 末项）：
  - `packages/core/src/textbook/catalogue.ts`：路由联合 `:111–112` 以 `| "/held-for-sale";` 结束，其后加 `// FAMA-66 (D1261): FA-34 alone; appended after FA-33.` 与新路由；ID 顺序表 `"FA-33"`（`:196`）之后加 `"FA-34"`。
  - `packages/core/src/textbook/catalogue-fa.ts`：`:37`（fa33 导入）、`fa33Figures` 导入、`:225–230`（条目，数组在 `:231` 结束）之后。样例的 `references` 用 `{ book: "cpa-kuaiji", chapters: ["资产负债表日后事项"] }`（照 `fa33-held-for-sale.ts:88`）。
  - `packages/core/src/textbook/index.ts`：FA-33 导出块 `:452–464` 之后。
  - `packages/core/src/contracts/demo-textbook.ts`：`:118–119`（FA-33）之后，枚举在 `:120` 结束。
  - `packages/web/src/app/routes.ts`：`:85`（held-for-sale）之后、`:86`（costing-postings）之前；`packages/web/src/app/lazy-pages.ts`：`:168`（HeldForSale）之后。
  - `packages/web/src/app/navigation.ts`：**只加一行** `{ to: "/subsequent-events" }`，加在“负债与权益”子组末项 `/debt-restructuring`（`:107`）之后、子组链接表结束之前。标签键由路径推出为 `shell.subsequentEvents`。
  - `packages/web/src/ui/labels.ts`：`shell.subsequentEvents` 加在中文 `:112`、英文 `shell.heldForSale` 之后，值为“资产负债表日后事项” / “Events after the reporting period”。
  - `packages/infra/test/http/demo-textbook.test.ts`：顺序串 `:75` 中 FA-33 之后加 “FA-34”；路由表 `:162` 之后加一行；`:176` 改为 61；分组表 `:218` 之后加 `["FA", "资产负债表日后事项", ["FA-34"]]`（按 D1257 ⑤，位置以 `textbookSampleGroups` 实际输出为准）；来源表 `:453` 之后加 `["FA-34", "/subsequent-events", "/subsequent", "FAMA-66"]`。
  - 用户文档：`docs/user/teaching-samples.md` 在 `:86` 后加“FAMA-66 起样例共 61 个”，`:88` 改为 61 行并补“FAMA-65 时是 60 行”，表格在 `:155`（FA-33）之后加 FA-34 行（入口“侧栏‘财务会计专题’ → ‘负债与权益’ → ‘资产负债表日后事项’，排在债务重组之后”）；`docs/user/ui-guide.md` 在 `:208` 之后加一行；`docs/user/ledger.md` 在持有待售资产节（`:304–313`）之后、`## 成本结转过账（GL-COST-01，v0.36.0）`（`:314`）之前加 `## 资产负债表日后事项（FA-34，S72）`；`docs/user/README.md:12` 总账行在 FA-33 之后加“资产负债表日后事项计算器（FA-34）”。
- **共用文件**（只追加）：上节“登记”表各文件、`demo-answer-cases.ts`、`demo-answer-search-scopes.ts`、`textbook-walkthrough-samples.ts`、FA 走查慢测、`docs/user/ai.md`；contracts 子路径三处登记，各在末项之后：`packages/core/package.json`（`./textbook` 在 `:165`，之前追加）、`scripts/check-boundaries-data.mjs`（`:203–205` 与 `:351–353` 附近的两张表末项之后）、`packages/core/test/package-exports.test.ts`（`:162–164` 附近末项之后）；新子路径为 `subsequent-events`、`subsequent-events-claims`、`subsequent-events-schema`。
  - 导航与路由基线：`packages/web/test/App.test.tsx` “负债与权益”子组列表（`:456` 起）中 `shell.debtRestructuring`（`:463`）之后加一行；`packages/web/test/app-route-table-baseline.ts` 路由表照 FAMA-64 在末个计算器项之后追加，导航表在 debtRestructuring 项（`:629–631` 起）之后、`shell.nav.revenueTax` 项（`:636`）之前加一项。
- **与 ② UI-18 第 5 步**（并行，D1262）：UI-18 第 5 步只改管理会计“决策”子组的 6 个页面、其测试与 CSS，不改 `navigation.ts`、教材共享面与 `ai-interpret/**` 登记。唯一共用文件是 `scripts/test-shard-weights.json`：两项都只在文件末尾（现末键在 `:1012`，文件在 `:1013` 结束）另起自己新文件的键，不改已有键；FA 走查键（`:287`）只由本项按实测更新；后合并者 rebase。
- **与 ③ FAMA-67**：任务书号 D1263，同属教材共享面，**串行**，本项合并后才开工。
- **不改**：`web/src/ai-interpret/` 共用代码（除追加本页登记）；已有页面，包括 FA-24 或有事项与 FA-33；`textbook-walkthrough.ts`；共享 hook 本身。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例与对照用例 a–f、d1–d3、w1–w4 的 5 个金额与 2 个论断逐值相符；恒等式 T + N = D、R + U = N 由性质测试（固定种子）覆盖 | 契约单测 |
| 2 | **字段**：n1–n3、20/21 字符、首尾空白照 FAMA-64；E 未选为 `required`；页面与 schema 互相接受 | 契约单测、组件测试 |
| 3 | **论断**：唯一判定在 `subsequent-events-claims.ts`；4 个可达分支各有固定见证；两个不可达分支由性质测试断言不出现 | 契约单测 |
| 4 | **三端措辞**：页面 Claim、演示回答、AI 指令只含“说”的内容，不含“不说”清单中的任一项；Claim 渲染清单中英逐行对应 | 组件测试、演示测试 |
| 5 | **✦ 与 HTTP**：新范围 86 项；严格 5 键；字段错误与非法 E → 400、模型调用 0 次；白名单 6 键；隐私断言 | HTTP 测试 |
| 6 | **D990**：搜索覆盖 4 个分支；结构上界与合法实测最大长度在 PR 分列，均 ≤ 1200 | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改、第 i 行；Tab 顺序；Esc 回焦点 | 组件测试 |
| 8 | **换公司重置**：共享 hook；自有延迟加载往返用例（不收起 ✦）；不进共享矩阵 | 组件测试 |
| 9 | **教材共享面**：目录 61 条、分组表新增一行、顺序串、来源表、路由表、导航 82、用户文档同步；P3–P5 逐条回应 | 契约测试、PR 正文 |
| 10 | **导航与搜索**：“负债与权益”子组在债务重组之后新增一项；nav-search ±0 | App 测试、bundle 报告 |
| 11 | **走查慢测**：步骤 1–6 与 390 px 矩阵在 CI 通过 | CI 链接 |
| 12 | **D1253 自查**：往返（冷路径 + 已加载路径）与窄屏量测结果附在 PR 正文 | PR 正文 |
| 13 | **PR 正文与耗时**：照 FAMA-64 #13；复算命令原样重跑 | PR 正文 |
| 14 | **独立 QA**：照 FAMA-64 #14，走查样例与 a、b、c、d1、w2，确认“资产负债表日已存在的状况”“报告年度报表”“以前年度损益调整”说法正确；另验 n1：结果区无旧结果，✦ 不发请求 | QA 回执 |
| 15 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②） | PR 正文 |

## 性能、可读性、R3

- **性能**：纯计算，两次整数乘除与舍入；解读请求在服务端 < 50 ms（不含 AI）。
- **预算组成**照 FAMA-64：首屏约 100 B（导航一项 + 路由登记 + 标签键），新路由约 10 KB，公司页目录一行，面板登记一行。首屏 153,271 B（MA-27 head `d4f8fe9` 的 bundle 报告，run 49817442122；开工时在实际 base 上重测），距上限 154,700 余 1,429 B；本项 +130 B 后仍 ≥ D1076 ④ 要求的 1,024 B。
- **预算串**（未列出的项一律须 ±0）：

  ```text
  --first-screen +130 --route src/subsequent-events/SubsequentEvents.tsx=+20480 --chunk src/subsequent-events/SubsequentEvents.tsx=+20480 --chunk assets/<页面 CSS>.css=+20480 --route src/companies/Companies.tsx=+128 --chunk src/companies/Companies.tsx=+128 --route src/ai-interpret/interpret-panel.tsx=+450 --chunk src/ai-interpret/interpret-panel.tsx=+450
  ```

  `<页面 CSS>` 先不带预算跑一次读出准确键（预期 `SubsequentEvents`），再带预算跑；两次 run 链接贴进 PR。命令照 FAMA-64。
- **可读性**：照 FAMA-64（函数 ≤ 80 行、嵌套 ≤ 3 层、新文件 ≤ 250 行；计算与论断分文件；热点文件只追加并在 PR 写明，包括 `App.test.tsx`、`textbook/index.ts`、`demo-answer-search-scopes.ts`、`ai-interpret.ts`、`ai-interpret-request.ts`、`app-route-table-baseline.ts`）。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python 整数（金额为分、比例为万分之一）独立复算，只用标准库：

- 脚本：[`FAMA-66-evidence/recompute-fama66.py`](FAMA-66-evidence/recompute-fama66.py)；
- 输出：[`FAMA-66-evidence/recompute-fama66.out.txt`](FAMA-66-evidence/recompute-fama66.out.txt)（Python 3.14.4 生成，37 行，LF 行尾，只含 ASCII）；
- 复跑：`python design/tasks/FAMA-66-evidence/recompute-fama66.py > out.txt`，再 `git diff --no-index --ignore-cr-at-eol design/tasks/FAMA-66-evidence/recompute-fama66.out.txt out.txt`，应无差异；随机段种子 `random.Random(66)`。
- 随机段只证明分支可达与不可达，不作测试依据；开发者的单测须独立实现，不复制脚本。

要点（输出原行，略去部分行）：

```text
sample: in existed yes P0 800,000.00 S 1,000,000.00 r 25.00% k 10.00%
    D 200,000.00 T 50,000.00 N 150,000.00 R 15,000.00 U 135,000.00 ('adjusting', 'loss_increase')
d1 half up D 0.02 r 25: in existed yes P0 0.00 S 0.02 r 25.00% k 10.00%
    D 0.02 T 0.01 N 0.01 R 0.00 U 0.01 ('adjusting', 'loss_increase')
d2 half down D -0.02 r 25: in existed yes P0 0.02 S 0.00 r 25.00% k 10.00%
    D -0.02 T -0.01 N -0.01 R 0.00 U -0.01 ('adjusting', 'loss_decrease')
cap M 999,999,999.99 -> 14 chars; signed -M -999,999,999.99 -> 15 chars
reached: w1 D = M True ; w1 U = M True ; w2 D = -M True ; w2 T = -M True ; w3 R = M True ; w4 U = -M True
unreachable ('non_adjusting', 'loss_increase') seen: False
unreachable ('non_adjusting', 'loss_decrease') seen: False
```

## 不在范围

- 诉讼以外的调整事项（如日后发现的资产减值、销售退回、差错）；多项事项合并。
- 应交所得税与递延所得税资产的拆分；判决在汇算清缴之后的处理；现金流量表。
- 非调整事项的金额计量与附注内容；日后宣告的股利。
- 分录预览、读账、生成凭证、过账；迁移。
- 会计差错更正（FA-35，FAMA-67，D1263，本项合并后另做）。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1261 | FAMA-66 设计：新增 FA-34 资产负债表日后调整事项计算器 `/subsequent-events`（导航“财务会计专题”组“负债与权益”子组、债务重组之后；目录 FA 段紧接 FA-33，分组表新章“资产负债表日后事项”；样例 60 → 61；✦ 范围 85 → 86；导航 81 → 82；迁移 039 不变）。<br>① 口径：一项资产负债表日未决诉讼，日后期间判决；资产负债表日已存在该状况为调整事项，否则为非调整事项、不调整只披露；假定汇算清缴前判决，所得税费用随之调整，不拆分应交所得税与递延所得税资产；<br>② 输入：E（是 / 否）与 P0、S（0–999,999,999.99）、r、k（0–100.00），字段规则照 FA-33；没有整组规则；5 键严格对象，服务端重算，白名单出站 6 键；<br>③ 计算：D = S − P0，T、R 各舍入一次（半分远离零），T + N = D、R + U = N 恒成立；<br>④ 论断：`classification`（adjusting / non_adjusting）与 `effect`（loss_increase / loss_decrease / none），在 contracts 子路径 `subsequent-events-claims.ts` 唯一判定；4 个可达分支各有固定见证，非调整事项下的两个损益分支不可达；<br>⑤ 宽度：所有显示金额在 [−M, M] 内，最宽 15 字符，上下界可达；<br>⑥ 换公司重置直接用共享 hook，自有延迟加载往返用例、不进共享矩阵；D1253 两项真实 Chrome 自查都适用；预算首屏 ≤ +130 B、新路由 ≤ 20,480 B、公司页 ≤ +128 B、面板 ≤ +450 B、nav-search ±0，其余 ±0；与 UI-18 第 5 步（D1262）只共用 `scripts/test-shard-weights.json` 且按键分工；与 FAMA-67 串行；需要独立 QA | 设计（PO 提议，TL 已裁定，照提议通过） | 本文；CAS 29《资产负债表日后事项》；《中级会计实务》资产负债表日后事项章；D990；D1228；D1253；D1255；D1257 |
