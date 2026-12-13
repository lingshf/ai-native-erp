# FAMA-55 资产组减值与商誉（FA-28）

- S66 候选（TL 派发到空闲开发位），设计决定 D1192（PO 提议，TL 授权决定号）。
- 基线：main `3642bee`（FG27-A #959 已合并）。与 FG26-B 并行：本项不碰银行对账域、不加迁移；共用文件都只追加，后合并者 rebase（见“冲突域”）。凡描述现有代码的句子都附基线上核对过的 `path:line`（规则 18）；开工与 rebase 时都重核，不符时停下报 PO。
- 只计算，不过账，不加迁移（D685）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–37 适用（规则 35–37 自 S65 起，D1180）；DoD 沿用 [S65](S65.md) 的“DoD”节，S66 计划另有更新时以 S66 为准。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-55-asset-group-impairment.md` @ `<main 上的提交>`”（规则 22）。

## 来由

《企业会计准则第8号——资产减值》（CPA《会计》“资产减值”章）：资产（资产组）的可收回金额按**公允价值减去处置费用后的净额**与**预计未来现金流量的现值**两者孰高确定；可收回金额低于账面价值的差额确认为资产减值损失。资产组的减值损失**先抵减分摊至该资产组的商誉**，再按资产组中其他各项资产的**账面价值所占比重**抵减；抵减后各项资产的账面价值不得低于其公允价值减去处置费用后的净额（如可确定）、预计未来现金流量的现值（如可确定）和零三者中的最高者，未能分摊的部分按其余资产的账面价值比重**再分摊**。按中国准则，资产减值损失一经确认，在以后会计期间不得转回（IAS 36 对商誉以外的资产允许在条件满足时转回，页面不把“不得转回”归给 IAS 36）。

学员的难点：两步顺序（先商誉、后其他资产）；按账面价值比例分摊后某项资产跌破下限时的二次（多轮）分摊；所有资产都已到限（无进一步可分摊空间）时，剩余减值无处分摊、**不确认**，资产组减值后账面价值仍高于可收回金额。

现状缺口：FA-22（`/intangible-assets`）只对单项无形资产做减值测试；FA-20 折旧、FA-27 投资性房地产都不含减值（FAMA-54 “不在范围”）；FA-9 是存货跌价准备，不是长期资产减值。检索表 P1（`asset-group-impairment` / `assetGroupImpairment` / `资产组` / `asset group`）在 `3642bee` 上 `packages scripts docs` 内 0 行。

先例：页面结构、严格 schema、contracts 层判定函数与子路径照 [FAMA-54](FAMA-54-investment-property.md)（`core/src/contracts/investment-property*.ts`；三处登记的基线末项为 `core/package.json:125`、`scripts/check-boundaries-data.mjs:169` 与 `:277`、`core/test/package-exports.test.ts:128`，均为 FG27-A 的 `cash-forecast-claims`）。

## 设计

### 口径（页面固定说明）

- 一个资产组，在某一资产负债表日做一次减值测试；可以带分摊至本资产组的商誉（G，可为 0）。G 视为已全额归属本资产组，不做非全资子公司的商誉还原。
- **两种义务分开写**（页面不判断减值迹象，固定说明写明以下两条）：
  - 第四条：商誉每年至少做一次减值测试，不以减值迹象为前提。只做年度测试时，测试的是**含商誉的资产组**，也就是下文“两步测试”的第二步本身（以原账面价值代入）。
  - 第二十五条：只有**不含商誉的资产组存在减值迹象**时，才要求先对不含商誉的资产组测试（第一步），再测含商誉的资产组（第二步）。年度测试本身不触发第一步。
  - 两种情形下，本页一步算法的结果都与准则要求的做法逐分相同：没有迹象时，一步算法就是第二步本身；有迹象时，见下文的等价论证。
- **两步测试**（准则第二十五条的顺序；同一资产组、同一 RA、同一单项下限）：
  - 第一步，不含商誉：L1 = max(0, ΣCA − RA)，用下文第 5 步的分摊规则在各资产间分摊，得各项损失 l1_i 与第一步未能分摊的 N1。第一步的账面差额不一定全部确认（N1 可能 > 0）。
  - 第二步，含商誉：L2 = max(0, G + Σ(CA_i − l1_i) − RA)；先冲商誉 g = min(L2, G)，余下 L2 − g 按第一步后的账面价值在各资产剩余可承担额（cap_i − l1_i）内再分摊，得 l2_i 与未分摊 N2。
  - 例（评审例，用例 16）：CA 100.00、NF 80.00、RA 50.00、G 10.00。第一步只能确认 20.00，余 30.00 未能分摊；第二步差额 40.00，冲商誉 10.00，余 30.00 无可分摊空间。合计：商誉 10.00、资产 20.00、未分摊 30.00。
- **一步算法**（本页实现）：L = max(0, G + ΣCA − RA)，先冲商誉 min(L, G)，余额按第 5 步分摊。在上述前提和口径下，它与两步测试的商誉减值、各项资产减值与未分摊额逐分相同：
  - 若 ΣCA > RA：两步时第一步分摊 ΣCA − RA，第二步 L2 = G + N1，商誉全额冲减；N1 > 0 时各资产已无剩余可承担额，N2 = N1。一步时余额同为 ΣCA − RA，在同一集合按同一规则分摊。
  - 若 ΣCA ≤ RA：第一步为 0，第二步与一步都是损失 ≤ G、全部冲商誉。
- 页面固定说明只写“本页在同一资产组、同一可收回金额与下限口径下合并计算两步，结果相同”，不教成可以替代准则的步骤，也不另列两步表。
- **单项资产的下限**只取该资产的公允价值减处置费用后的净额（留空 = 无法可靠确定）与 0 的较高者；单项资产的未来现金流量现值本页不输入（通常无法单独确定），固定说明写明。
- 可收回金额直接输入现值，不在本页折现（折现在 MA-6、FA-14、FA-15 已有）。
- 页面固定说明（不是论断，三端相同，明确依据中国《企业会计准则第8号》）：可收回金额取两者较高；减值损失先冲商誉，再按账面价值比例分摊；每项资产的抵减额不超过其账面价值高出下限的部分（下限 = 净额与 0 的较高者），账面价值已不高于下限的资产不抵减、保持原值（用例 17）；**资产减值损失一经确认，以后期间不得转回**（不归给 IAS 36）。

### 输入

| 字段 | 范围 | 错误码 |
| --- | --- | --- |
| 分摊至本资产组的商誉 G | 0.00–999,999,999.99，最多两位小数 | `required`、`invalid`、`out_of_range` |
| 资产组公允价值减处置费用后的净额 GNF | **可留空**（= 无法可靠计量）；0.00–9,999,999,999.99 | `invalid`、`out_of_range` |
| 资产组预计未来现金流量的现值 PV | 0.00–9,999,999,999.99 | `required`、`invalid`、`out_of_range` |
| 资产项数 k | 整数 1–5 | `required`、`invalid`、`out_of_range` |
| 第 i 项资产账面价值 CA_i（i = 1..k） | 0.01–999,999,999.99 | `required`、`invalid`、`out_of_range`（每格各自挂错） |
| 第 i 项资产公允价值减处置费用后的净额 NF_i | **可留空**；0.00–999,999,999.99 | `invalid`、`out_of_range` |

- 没有跨字段错误：NF_i ≥ CA_i 合法（该资产不承担减值）；GNF、PV 任意大小合法。
- 资产行标签固定为“资产 1..k” / “Asset 1..k”，**不收资产名称**（不外发自由文本）。
- 改 k 时：保留前 min(旧 k, 新 k) 行已填的值；增加的行账面价值为空（`required`）、净额为空（合法）；减少的行丢弃。k 不合法时资产行保持上一次合法 k 的行数。
- 留空与空白等价（去掉首尾空白后为空 → `null`）；页面与 schema 用同一规范化函数。

### 计算（整数分，BigInt；D11）

1. 可收回金额 RA = GNF 为空时取 PV，否则 max(GNF, PV)。
2. 资产组账面价值 GCA = G + ΣCA_i；**分摊前差额**（待分配减值）L = max(0, GCA − RA)。L 不等于已确认减值：**已确认减值 = L_G + Σloss_i = L − N**，N 为下文未分摊额（不确认）。
3. 商誉减值 L_G = min(L, G)；待分摊 R = L − L_G。
4. 各项资产可承担上限 cap_i = max(0, CA_i − max(NF_i ?? 0, 0))。
5. **多轮分摊**（集合 U 初始为全部资产，余额 R_r = R）：当 R_r > 0 且 U 非空时，令 S = Σ_{i∈U} CA_i；**按精确有理数判定**到限集合 C = { i ∈ U : R_r·CA_i > cap_i·S }（整数比较，无舍入）。
   - C 为空：在 U 内按输入顺序**累计舍入**分摊 R_r（第 j 项 = round(R_r·累计CA_j / S) − round(R_r·累计CA_{j−1} / S)，四舍五入远离零），结束；
   - C 非空：C 中各项损失 = cap_i，R_r −= Σ cap_i，U −= C，进入下一轮（下一轮在剩余资产间按账面价值比例重新分摊**全部**余额 R_r）。
   - **到限**指该项资产的应摊额超过其可承担额 cap_i，因而只承担 cap_i。cap_i = 0（NF_i ≥ CA_i）的资产只要分到余额就到限：它**不减值**、期末仍为原账面价值，不是“减到下限”。
   - U 为空而 R_r > 0：未分摊额 N = R_r，不确认。
   - 累计舍入后每项损失满足 0 ≤ loss_i ≤ cap_i（份额 < 精确值 + 1 分且 cap_i 为整数），单测与性质测试断言。轮数 ≤ k。
6. 恒等式：L_G + Σ loss_i + N = L；N = 0 且 L > 0 时，减值后 (G − L_G) + Σ(CA_i − loss_i) = RA。
7. 结果表（≤ 5 行，全部渲染）列：资产、账面价值、下限（留空显示“—”）、减值损失、减值后账面价值、是否到限（到限时文字为“到限”，cap_i = 0 的行另注“下限不低于账面价值，不承担”）；表上方一行汇总：RA（及依据）、GCA、分摊前差额 L、商誉减值、资产减值合计、未分摊额（不确认）、**已确认减值合计 L − N**；页面不把 L 标为“减值损失”。

### 样例 FA-28

某企业一条生产线构成资产组，含设备 A、B、C，账面价值 1,000,000.00、1,500,000.00、2,500,000.00；分摊至本资产组的商誉 600,000.00。年末资产组公允价值减处置费用后的净额 3,800,000.00，预计未来现金流量的现值 4,000,000.00；设备 B 公允价值减处置费用后的净额 1,400,000.00，A、C 无法可靠确定（自编，仿教材例题；参考 CPA《会计》资产减值章、IAS 36）。

结果：可收回金额 **4,000,000.00**（现值较高）；资产组账面价值 5,600,000.00，分摊前差额 **1,600,000.00**，全部确认（未分摊 0）；商誉全额冲减 **600,000.00**；其余 1,000,000.00 第 1 轮按 2 : 3 : 5 分摊，B 应摊 300,000.00 超过可承担 100,000.00 而到限，只承担 100,000.00；第 2 轮把剩余的 900,000.00 在 A、C 间按账面价值 1 : 2.5 重新分摊（相当于把 B 的超出部分 200,000.00 加给 A、C）；最终 A **257,142.86**、B **100,000.00**、C **642,857.14**；减值后 742,857.14、1,400,000.00、1,857,142.86，合计 4,000,000.00 = 可收回金额。

### 对照用例（每例只改所写字段，其余同样例；PO 复算命令与原始输出见本文 PR 描述，规则 34）

| # | 改动 | 结果 | 论断（依据；减值；商誉；到限；未分摊） |
| --- | --- | --- | --- |
| 1 | 样例 | 见上；2 轮 | `valueInUse`；`some`；`full`；`some`（1 项）；`none` |
| 2 | PV = 6,000,000.00 | RA 6,000,000.00 ≥ 5,600,000.00，不减值 | `valueInUse`；`none`；`untouched`；`none`；`none` |
| 3 | PV = 5,200,000.00 | L 400,000.00 全部冲商誉（余 200,000.00），资产不减 | `valueInUse`；`some`；`partial`；`none`；`none` |
| 4 | PV = 5,000,000.00 | L 600,000.00 恰好冲完商誉，资产不减 | `valueInUse`；`some`；`full`；`none`；`none` |
| 5 | NF_B 留空 | 1 轮：200,000.00、300,000.00、500,000.00 | `valueInUse`；`some`；`full`；`none`；`none` |
| 6 | NF = 900,000.00、1,400,000.00、2,300,000.00 | 三项都到限：100,000.00、100,000.00、200,000.00；未分摊 **600,000.00** | `valueInUse`；`some`；`full`；`some`（3 项）；`some` |
| 7 | G = 0 | L 1,000,000.00，分摊同样例 | `valueInUse`；`some`；`absent`；`some`（1 项）；`none` |
| 8 | G = 0，NF 同用例 6 | 未分摊 600,000.00 | `valueInUse`；`some`；`absent`；`some`（3 项）；`some` |
| 9a | GNF = 4,200,000.00 | RA 4,200,000.00；L 1,400,000.00；资产 200,000.00、100,000.00、500,000.00 | `fairValue`；`some`；`full`；`some`；`none` |
| 9b | GNF = 4,000,000.00 | 同样例 | `equal`；其余同样例 |
| 9c | GNF 留空 | 同样例 | `valueInUseOnly`；其余同样例 |
| 10 | G = 0，GNF 留空，PV = 2,100,000.00，k = 3：CA 各 1,000,000.00，NF = 900,000.00、700,000.00、留空 | 3 轮：A 第 1 轮到限 100,000.00，B 第 2 轮到限 300,000.00，C 500,000.00 | `valueInUseOnly`；`some`；`absent`；`some`（2 项）；`none` |
| 11 | G = 0，GNF 留空，PV = 500,000.00，k = 1：CA 1,000,000.00，NF 800,000.00 | 损失 200,000.00，未分摊 300,000.00 | `valueInUseOnly`；`some`；`absent`；`some`（1 项）；`some` |
| 12 | G = 0，GNF 留空，PV = 2,999,999.99，k = 3：CA 各 1,000,000.00，NF 留空 | L 0.01；累计舍入落在资产 2：0.00、0.01、0.00 | `valueInUseOnly`；`some`；`absent`；`none`；`none` |
| 13 | G = 999,999,999.99，GNF 留空，PV = 0.00，k = 5：CA 各 999,999,999.99，NF 留空 | GCA = L = **5,999,999,999.94**（最宽）；减值后全为 0.00 | `valueInUseOnly`；`some`；`full`；`none`；`none` |
| 14 | G = 0，GNF 留空，PV = 5,000,000.00，NF_B 留空 | RA = GCA，不减值 | `valueInUseOnly`；`none`；`absent`；`none`；`none` |
| 15 | k = 0；k = 6；k = 2.5；CA_1 = 0；CA_1 留空；NF_1 = `1.234`；PV 留空；G = −1 | `out_of_range` ×3（k、k、CA）；`invalid`（k）；`required`；`invalid`；`required`；`out_of_range`（可带负号解析，低于下限，照 `investment-property.ts:45`、`:55`） | — |
| 16 | G = 10.00，GNF 留空，PV = 50.00，k = 1：CA 100.00，NF 80.00（评审例） | L 60.00；商誉 10.00；资产 20.00，减到 80.00；未分摊 30.00；已确认减值 30.00；两步测试同（第一步 20.00 + 未能分摊 30.00，第二步差额 40.00） | `valueInUseOnly`；`some`；`full`；`some`（1 项）；`some` |
| 17 | G = 0，GNF 留空，PV = 50.00，k = 1：CA 100.00，NF 120.00 | 分摊前差额 L 50.00；资产减值 0.00，期末仍为 100.00（下限不低于账面价值，不承担）；未分摊 50.00；**已确认减值 0.00** | `valueInUseOnly`；`some`；`absent`；`some`（1 项）；`some` |

- **可达组合**：减值 × 商誉 × 到限 × 未分摊共 9 种可达结构——`none`+`absent`、`none`+`untouched`、`some`+`partial`、`some`+`absent`/`full` 各与（到限 `none`；到限 `some`+未分摊 `none`；到限 `some`+未分摊 `some`）组合；依据四种取值与结构独立，共 **36 种可达组合**。PO 以 20,000 组种子随机输入（seed 55）复算，恰出现上述 9 种结构。
- **不可达**（单测断言）：未分摊 `some` 而到限 `none`；未分摊 `some` 时到限项数 ≠ k；商誉 `partial` 时到限 `some`；减值 `none` 时商誉为 `partial`/`full` 或到限 `some`；商誉 `untouched` 时 G = 0。
- **金额宽度（规则 35 的事实输入，开发者须按渲染器重算）**：GCA、L、RA 至多 16 字符（用例 13 的 5,999,999,999.94；RA 输入上限 9,999,999,999.99）；单项金额至多 14 字符（999,999,999.99）；到限项数与资产项数 ≤ 5。

### 论断清单（规则 19、23、27、31）

| 论断 | 取值 | 由精确事实判定 | 正例 / 反例 |
| --- | --- | --- | --- |
| 可收回金额依据 `basis` | `fairValue` / `valueInUse` / `equal` / `valueInUseOnly` | GNF 为空 → `valueInUseOnly`；否则 GNF 与 PV 的比较 | 9a、1、9b、9c |
| 减值 `impairment` | `none` / `some` | 分摊前差额 L 的符号（`some` 不代表已确认额 > 0，见用例 17） | 2、14 与 1、17 |
| 商誉 `goodwill` | `absent` / `untouched` / `partial` / `full` | G = 0；L = 0；0 < L < G；L ≥ G > 0 | 7、2、3、4 |
| 到限 `floor` | `none` / `some`（附 `cappedCount`） | 有资产按精确份额超过可承担额 cap_i（含 cap_i = 0 而分到余额） | 5 与 1、10、17 |
| 未分摊 `unallocated` | `none` / `some` | N > 0 | 1 与 6、11 |

三端措辞（中文；英文同义，演示与出站同取）：

| 取值 | 说 | 不说 |
| --- | --- | --- |
| `fairValue` | “可收回金额 {RA} 取公允价值减处置费用后的净额，它高于未来现金流量的现值 {PV}” | “两者相加”“取较低者” |
| `valueInUse` | “……取未来现金流量的现值，它高于公允价值减处置费用后的净额 {GNF}” | 同上 |
| `equal` | “两者相等，可收回金额为 {RA}” | “取公允价值”或“取现值”的单向说法 |
| `valueInUseOnly` | “公允价值减处置费用后的净额无法可靠计量，可收回金额按未来现金流量的现值 {RA} 确定” | 任何 GNF 数值 |
| `none`（减值） | “可收回金额不低于资产组账面价值 {GCA}，不减值” | “减值为零后转回” |
| `some`（减值） | “资产组账面价值 {GCA} 高于可收回金额 {RA}，分摊前差额 {L}”；未分摊 `none` 时接“全部确认为减值损失”，`some` 时由未分摊一句给出已确认额 | 把 {L} 称为“减值损失”或“已确认减值” |
| `untouched` | 商誉不减值（随 `none` 一句带过） | “商誉需要单独计提” |
| `partial` | “差额全部冲减商誉，商誉剩余 {G − L_G}，其他资产不减值” | “按比例分摊到各项资产” |
| `full` | “先冲减商誉 {L_G}，冲完后余下 {R} 再按账面价值比例分摊到各项资产” | “商誉与其他资产按比例一起分摊” |
| `absent` | 不提商誉 | 任何商誉金额 |
| `some`（到限） | “有 {c} 项资产按比例应摊额超过其可承担额（账面价值高出下限的部分；下限不低于账面价值时为 0），只承担可承担额，超出部分按其余资产账面价值比例再分摊” | “低于下限的部分也确认”；“{c} 项资产都减到了下限”（cap_i = 0 的资产没有减值） |
| `some`（未分摊） | “各项资产都已没有进一步可分摊的空间，仍有 {N} 无法分摊，不确认；实际确认的减值为 {L − N}，减值后资产组账面价值仍高于可收回金额” | “所有资产都已减到下限”；“未分摊部分计入商誉”“计入营业外支出” |

- **不允许的论断**：“抵减后各项资产都不低于下限”或英文 “none below its floor” 一类的全称说法（用例 17 的减值后账面价值 100.00 低于下限 120.00）；“减值可以转回”（含“以后期间转回”）；“商誉减值可以转回”；把“不得转回”归给 IAS 36；把分摊前差额 L 说成“减值损失”或“已确认减值”（N > 0 时已确认额为 L − N）；“年度测试需要先测不含商誉的资产组”；任何关于折旧重算、所得税或比率的比较。样例与用例 3、6、9c 的完整回答都不出现。
- **单一判定**：`assetGroupImpairmentClaims` 放在 contracts 层新子路径 `core/src/contracts/asset-group-impairment-claims.ts`；计算函数（`asset-group-impairment-calc.ts`）返回前**调用一次**，把 `{ basis, impairment, goodwill, floor, cappedCount, unallocated }` 放进结果的 `claims`；页面、服务端、演示回答与 Copilot `claims?(context)` 都只读 `result.claims`（照 FAMA-54）。
- 新子路径三处登记：`core/package.json`、`scripts/check-boundaries-data.mjs` 两处、`core/test/package-exports.test.ts`，各在合并时末项之后（基线末项见“先例”）。
- 回答顺序：可收回金额及依据 → 资产组账面价值与减值 → 商誉 → 各资产分摊（到限与再分摊）→ 未分摊（`some` 时）→ 教学原则段（孰高；先商誉后其他资产；下限；按中国准则不得转回）。
- 重放识别分支时用完整的分支句（例如“冲完后余下”“仍有…无法分摊”），不用可能同时出现在教学段的短词（#947 评审提示）。

### 结果 JSON 与 ✦ `assetGroupImpairment`

- 新范围 `assetGroupImpairment`（`core/src/contracts/ai-interpret.ts` 在合并时最后一个 `kind: z.literal(` 条目之后追加；基线末项为 `:291` `cashForecast`，共 72 项），请求 `{ kind, input }`，服务端用同一纯函数重算。
- **线上 `input`**：`core/src/contracts/asset-group-impairment-schema.ts`，`z.strictObject`：`goodwill`、`groupNetFairValue`（十进制文本或 `null`）、`valueInUse`、`assets`（1–5 项 `z.strictObject({ carrying, netFairValue })`，`netFairValue` 为十进制文本或 `null`）；金额为十进制文本（≤ 20 字符），k 取 `assets` 长度。schema 内跑页面同一套字段规则。页面接受的每个输入，schema 也接受（规则 35；含前导零、`1.5`/`1.50` 与留空/空白 → `null` 的回归）。任何错误、多键、少键或附带 `result` → 400，不调用模型。
- AI 上下文 = `{ scope, teaching, language, input, result }`；`result` 白名单：`recoverable`、`groupCarrying`、`loss`、`goodwillLoss`、`assetLossTotal`、`unallocated`、`assetCount`、`claims`（已确认额 L − N 由渲染器用 `loss` 与 `unallocated` 两键算出，不另加键；`result` 恰为 8 键；其中嵌套的 `claims` 恰为 6 键：`basis`、`impairment`、`goodwill`、`floor`、`cappedCount`、`unallocated`）。**不发送逐项分摊表**（论断已带到限项数）。
- 隐私断言照 FAMA-54：两个适配器的记录端口，顶层五键、`input` 四键、`assets[*]` 两键、`result` 恰为上列 8 键、`result.claims` 恰为上列 6 键（分别断言键集合）、序列化串不含 `"status"`；附带 `result` 或多余键返回 400，模型调用 0 次。
- **D990（规则 33、35、36）**：在 AUDIT-13 搜索框架登记 `assetGroupImpairment`（由输入重算的计算器范围，照 `demo-answer-search-scopes.ts:124`、`:203–208` 的 `investmentProperty`）；放进哪个搜索文件由规则 37 决定（各文件 ≤ 10 s 设计目标）。搜索起点复用样例与合法对照用例（1–14、16、17），并对 9 种结构各取一条见证（2、3、4/5、6、7、8、12、14 与样例）按四种依据改写 `(GNF, PV)`：`fairValue` = (RA, RA − 0.01)、`valueInUse` = (RA − 0.01, RA)、`equal` = (RA, RA)、`valueInUseOnly` = (null, RA)；RA = 0 的见证（用例 13）改用同结构的用例 5。对实际起点集合断言覆盖 36 种组合。这些用例同时进入 `demo-answer-cases.ts`（基线 `:50` 导入、`:103` 展开之后追加），错误用例 15 只走契约测试，不进长度守护。最宽与随机样本在测长度前逐条通过与保存路径相同的域校验（规则 36）。结构上界按渲染器实际引用的原文宽度计算（规则 35，金额宽度见上），与合法实测样本分列；中英 × 教学开关四种组合都 ≤ 1200，PR 贴最大长度与结构上界。
- 登记：`calculator-instructions.ts`（基线 `:36` 导入、`:81` 映射之后）；`registry.ts`（`:102`、`:291` 之后）；`contexts.ts`（`:76` 之后）；演示分派 `infra/src/demo-ai-interpret.ts`（导入在 `:64` 之后，分派在 `:171` 之后、`:178` `scenario` 之前）；`docs/user/ai.md` 在末行之后加一行，范围总数按合并时 `git grep -c "kind: z.literal(" -- packages/core/src/contracts/ai-interpret.ts` 实测（基线 72）。

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- 一个 `InterpretButton`，在结果区标题“资产组减值”旁，`aria-label`“解读资产组减值”（英文 “Interpret the asset group impairment”），`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`。
- 状态与 FAMA-54 相同：面板关闭时有字段错误则 ✦ `blocked`；面板已打开时出现错误，✦ 仍可收起（点击或 Esc），收起后 `blocked`。
- **异步事件表**按 [S59 共用表](S59.md#计算器--共用状态与异步事件表fama-43fama-44) a–i 逐行验收：业务键 = 公司 + 各字段有效性 + 有效字段的规范值（金额为整数分，留空为 `null`，k 为整数，资产行为数组）；a′ 行同时锁定：同值但变无效（k 由 `3` 改为 `3.0`：回答过时、旧结果隐藏，打开的面板仍可用 ✦ 收起，收起后才 `blocked`）与合法同值不变（CA_1 由 `1000000` 改为 `1000000.00`，或 NF_1 由空改为空格，回答不过时）；合法修改：PV 改为 6,000,000.00（减值变为 `none`）；不合法修改：k 改为 6（`out_of_range`），另测 NF_1 改为 `1.234`（`invalid`）；第 i 行：有回答且面板打开时把 CA_2 清空（`required`），✦ 仍可关闭（点击与 Esc 各一个测试），关闭后焦点回到 ✦ 且 `blocked`，改回后可用。
- **规则 24、26（状态改变操作）**：改 k 会增删资产行。用键盘实际执行并断言：①把 k 由 3 改为 5，新增两行账面价值为空且显示 `required`、净额为空且无错，前三行值不变，焦点仍在 k；②把 k 由 5 改为 2，第 3–5 行消失，前两行值不变；③Tab 顺序为 G、GNF、PV、k、CA_1、NF_1 … CA_k、NF_k、“载入 FA-28”。PR 正文逐项写“操作 → `path:line`”。
- **规则 28 布局**：390 px 下用用例 13（5 行、16 字符金额）实测；分摊表需横向滚动时用 `infra/test/support/ai-interpret-layout.ts` 的 `expectFrameClear`，并断言 `expectNoOverflow` 与金额不跨行。
- 红绿主题：减值损失、到限标记与未分摊额用强调色（文字同时标“到限”“未分摊”，不只靠颜色）；字段错误为红色。

### 端到端场景（✦ 触点与 e2e）

- **GUI 走查慢测**（`textbook-walkthrough-fa-gui.slow.test.ts`，生产服务器夹具，`AI_PROVIDER=demo`）：新增支撑文件 `infra/test/support/textbook-walkthrough-fa28.ts`（照 `textbook-walkthrough-fa27.ts`），在 `walkthrough-fa-5`（基线 `:96`，FA-24…FA-27、FA-2）中 FA-27 之后加入 FA-28 并更新标题与文件头注释（基线 `:11` 之后加一行 FAMA-55 说明）；单个慢测用例超过 60 s 按 D1134 拆为 `walkthrough-fa-6`。只用键盘：公司页样例目录“打开 FA-28” → 页面已填样例、地址里已无 `sample` → 核对 4,000,000.00、1,600,000.00、600,000.00、257,142.86、100,000.00、642,857.14 与“到限”标记 → Enter 打开 ✦，演示回答引用 4000000.00、1600000.00 与 600000.00，表格不被面板遮挡（规则 28）→ Esc 关闭、焦点回到 ✦；390 px 中文红、英文绿各跑用例 13。全程不写库（沿用走查的写入监视）。
- **HTTP 端到端**（`infra/test/http/ai-interpret-fa-s66-asset-group-impairment.test.ts`，照 `ai-interpret-fa-s65-investment-property.test.ts`）：真实路由 + 演示适配器，样例与用例 6、9c 的请求得到完整回答且只含对应取值的说法；隐私与 400 断言在同文件。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `3642bee` 计数 |
| --- | --- | --- | --- |
| P1 | `git grep -n -i -e "asset-group-impairment" -e "assetGroupImpairment" -e "资产组" -e "asset group" <rev> -- packages scripts docs` | 没有已有实现；新标识符未被占用 | 0 |
| P2 | `git grep -n -e "资产减值" -e "asset-impairment" <rev> -- packages docs/user` | 已有用法逐条分类：FA-9 科目名“资产减值损失”、FA-22 单项减值、演示截图名 `57b-fa22-no-asset-impairment`，都不改 | 开工时实测（`packages docs/user` 内） |
| P3 | `git grep -n -e "toHaveLength(49)" -e "49 个" -e "49 条" -e "49 行" <rev> -- packages docs/user scripts` | 样例数 49 → 50，逐条分类 | 4（`demo-textbook.test.ts:159`、`teaching-samples.md:75`、`:77`、`ui-guide.md:186`） |
| P4 | `git grep -n -e "investment-property" <rev> -- packages/core/src/textbook/catalogue.ts packages/core/src/textbook/catalogue-fa.ts packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 末项锚点（基线：`catalogue.ts:90`、`catalogue-fa.ts:31`、`:202`、`demo-textbook.ts:97`、`routes.ts:74`、`lazy-pages.ts:146`、`navigation.ts:84`） | 7 |
| P5 | `git grep -n -e "FA-27" <rev> -- packages/infra/test` | FA 走查标题与 FA-27 所在用例（基线 `textbook-walkthrough-fa-gui.slow.test.ts:11`、`:96`） | 开工时实测 |

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateAssetGroupImpairment(" -e "assetGroupImpairmentClaims(" <head> -- packages/web/src` 的命令与输出：页面结果所有者调用一次计算函数，`packages/web/src` 中 `assetGroupImpairmentClaims(` 为 0 处。

## 冲突域

- **专属**：新页面 `web/src/asset-group-impairment/AssetGroupImpairment.tsx` 与 `asset-group-impairment-*`；`core/src/contracts/asset-group-impairment.ts`、`-calc.ts`、`-schema.ts`、`-claims.ts`；`core/src/application/asset-group-impairment.ts`；`ai-interpret-scopes/asset-group-impairment.ts`；演示 `infra/src/demo-ai-asset-group-impairment.ts`；样例 `fa28-asset-group-impairment.ts`、`fa28-asset-group-impairment-contrasts.ts`、`figures-fa28.ts`；D990 用例文件 `demo-answer-cases-asset-group-impairment.ts`；走查支撑 `textbook-walkthrough-fa28.ts`；HTTP 测试文件。
- **教材共享面**（只本项改样例计数）：
  - 目录：`catalogue-fa.ts` 在 FA-27（`:202`）之后加 FA-28，导入在 `:31` 与 `:50` 之后；路由联合类型在 `catalogue.ts:90` 之后追加；
  - 教材契约路由枚举在 `demo-textbook.ts:97` 之后追加 `/asset-group-impairment`；
  - `routes.ts:74`、`lazy-pages.ts:146` 之后各加一行；导航“总账与结账”组在投资性房地产（`navigation.ts:84`）之后、成本过账（`:85`）之前加“资产组减值”；`ui/labels.ts`（`:85`、`:202` 之后各加一键 `shell.assetGroupImpairment`：“资产组减值” / “Asset group impairment”）；
  - 样例数 49 → 50（`demo-textbook.test.ts:159`；`docs/user/teaching-samples.md:75` 之后加一条，`:77` 行数与 `:132` 之后的样例表各加一行；`docs/user/ui-guide.md:186` 之后加一行；`docs/user/ledger.md` 在 FA-27 节（`:245`）之后加 FA-28 节）。
- **共用（只追加）**：`ai-interpret.ts`、`registry.ts`、`contexts.ts`、`calculator-instructions.ts`、`demo-ai-interpret.ts`、`demo-answer-cases.ts`、AUDIT-13 搜索登记、`scripts/test-shard-weights.json`、`docs/user/ai.md`、contracts 子路径三处登记。
- **与 FG26-B**：FG26-B 在银行对账域（`bank-statement*`、`bank-match*`）与 D1186 的 422 码；本项不改这些文件，也不用 422（字段错误都是 400）。两者若同时追加 contracts 登记或 `labels.ts`，后合并者 rebase，不改对方的行。
- **不改**：`web/src/ai-interpret/` 共用代码；已有页面（含 FA-22 的单项减值）；仓储、SQL、迁移；`infra/http/errors.ts`。越界停下报 PO 与 TL。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 样例与用例 2–14、16、17 逐分相等（含用例 1、10 的轮数与用例 12 的舍入落点）；随机输入下 0 ≤ loss_i ≤ cap_i、L_G + Σloss + N = L、N = 0 且 L > 0 时减值后合计 = RA；判定到限用整数比较 | 纯函数单测 + 性质测试 |
| 2 | 论断五行按精确值判定；`cappedCount` 正确；“不可达”各条有断言；测试代码**独立实现**“口径”节的两步测试（第一步、第二步各自分摊），随机输入（含 G > 0 且 N > 0、NF_i ≥ CA_i）下与一步结果的商誉减值、各项损失、未分摊额逐分相同；用例 6、16 两步的中间值（第一步损失与未能分摊额、第二步差额）有显式断言 | 纯函数单测 |
| 3 | 字段规则：用例 15 各一例；GNF、NF 留空合法；有错误时结果区不显示旧结果 | 契约单测 + 组件测试 |
| 4 | 服务端重算与隐私：出站满足上节，`input` 恰为四键、`assets[*]` 两键，不含逐项分摊表；多键、少键、附带 `result` → 400、模型调用 0 次；页面接受的等价写法出站也被接受 | HTTP 测试 |
| 5 | D990：搜索框架登记，36 种可达组合 × 中英 × 教学开关都 ≤ 1200，对实际起点集合断言覆盖 36 种组合；样本先过域校验；PR 分列结构上界与合法实测最大长度 | 长度测试 + PR 正文 |
| 6 | 每个论断取值只在 `assetGroupImpairmentClaims` 一处判定；每个取值的反例下，完整教学回答（中英）、Copilot 外发指令与页面文案三端只出现该取值的说法，不出现“不说”列与不允许的论断（用例 17 为“减到下限”说法的显式反例）；用例 6 的三端说“分摊前差额 1,600,000.00”与“实际确认的减值为 1,000,000.00”，用例 17 说“分摊前差额 50.00”与“实际确认的减值为 0.00”，两例都不出现“减值损失 1,600,000.00 / 50.00”；三端都有标明中国《企业会计准则第8号》的“不得转回”固定说明（不归给 IAS 36） | 演示测试 + 适配器测试 + 组件测试 |
| 7 | 异步事件表 a–i 每行一个组件测试，第 i 行点击与 Esc 各一个；a′ 行同时锁定 `3`→`3.0` 与 `1000000`→`1000000.00`、空→空格；改 k 的三项键盘操作各一个测试；页面隐私文字与面板披露一致 | 组件测试 |
| 8 | **端到端场景**：GUI 走查按上节从样例目录打开 FA-28、核对数字、✦ 演示回答引用关键数、Esc 回焦，全程不写库；HTTP 端到端按上节；全仓样例数 50；检索表 P3 分类附 PR | 慢测 + HTTP 测试 + 教材契约测试 |
| 9 | 中英双语、红绿主题（强调色同时有文字标记）、键盘（Tab 顺序见上，Enter 打开 ✦、Esc 关闭后焦点回到 ✦）；390 px 真实 Chrome 实测用例 13：无横向溢出，金额不跨行 | 真实浏览器慢测 |
| 10 | bundle：首屏 ≤ +130 B；新路由 ≤ 20,480 B；公司页 ≤ +128 B；面板 ≤ +450 B；其余 ±0；PR 附最终 head 的 Linux bundle 原始数据（规则 8），超出停下按规则 17 报 TL | bundle-measure + PR 正文 |
| 11 | 合并前在最终 head 手动触发 Full 并全绿 | Full run 链接 |
| 12 | 检索表 P1–P5 逐行回应；调用点清单；规则 32 的 HTTP 检索与本地运行摘要；本文用例的复算命令原样重跑（规则 34） | PR 正文 |
| 13 | 新增或拆分的测试文件设计目标 ≤ 10 s，按 D1179 有效样本判定 ≤ 15 s；PR 贴总耗时、各文件耗时与基线比值（规则 37） | PR 正文 |
| 14 | 独立 QA 在 Demo 窗口外、真实 Windows Chrome 走查样例与用例 6、10、15，读中英回答确认通顺、同义 | QA 回执 |
| 15 | DoD 逐条勾选；规则 14 不适用（≤ 5 行全部渲染），写明 | PR 正文 |

## 性能、可读性、R3

- 纯计算：至多 5 项资产、≤ 5 轮，同步重算；解读请求服务端 < 50 ms（不含 AI）。
- **预算组成（规则 9）**：首屏 = 导航一项 + 路由登记 ≈ 110 B + 余量 20 B（FAMA-54 先例）；新路由 = 计算 ≈ 1.5 KB、准则说明与教学文字（中英）≈ 5 KB、输入与可变资产行 ≈ 6 KB、分摊表与汇总 ≈ 2 KB、过时提示与隐私文字 ≈ 1 KB，余量约 4.5 KB；公司页 = 目录一行 ≈ 64 B + 余量 64 B；面板 ≈ 390 B + 余量 60 B。
- **可读性**：具名函数各 ≤ 80 行、嵌套 ≤ 3；新文件各 ≤ 250 行；PR 列出最长的三个文件与三个函数（D940）。
- R3：需要。迁移：无。

## 不在范围

单项资产未来现金流量现值的输入与折现；非全资子公司的商誉还原（少数股东权益）；总部资产（共同资产）的分摊；减值后折旧重算；减值转回；递延所得税；分录预览与过账；固定资产卡片（OQ-08）。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1192 | FAMA-55 设计：新增 FA-28 资产组减值计算器 `/asset-group-impairment`（导航“总账与结账”组投资性房地产之后，目录追加在 FA-27 之后）。<br>① 输入商誉、资产组公允价值减处置费用后的净额（可留空）、现值、资产项数（1–5）与各项账面价值和净额（可留空），不收资产名称；<br>② 可收回金额取两者孰高；减值先冲商誉，再按账面价值比例多轮分摊，到限按精确有理数判定，单项下限 = max(净额, 0)，末轮累计舍入；无进一步可分摊空间时余额不确认（cap = 0 的资产不减值）；第四条的年度测试不以迹象为前提、本身不触发第二十五条的先测不含商誉资产组，两种情形下一步算法都与准则做法逐分相同（同一 RA、同一下限），测试独立复算两步；汇总与三端把 L 称为分摊前差额，已确认减值为 L − N；<br>③ 论断五行（依据、减值、商誉、到限、未分摊）在 contracts 子路径 `asset-group-impairment-claims.ts` 唯一判定，三端只读 `result.claims`；36 种可达组合；按中国《企业会计准则第8号》的“不得转回”为三端固定说明（不归给 IAS 36）；<br>④ 新 ✦ 范围 `assetGroupImpairment`，严格 schema 四键、服务端重算、白名单出站 `result` 8 键、`claims` 6 键，不含逐项分摊表；在 AUDIT-13 搜索框架登记，适用规则 35–37；<br>⑤ 端到端：FA 走查从样例目录打开 FA-28 并用 ✦ 演示回答，HTTP 端到端覆盖样例与用例 6、9c；<br>⑥ 预算：首屏 ≤ +130 B，新路由 ≤ 20,480 B，公司页 ≤ +128 B，面板 ≤ +450 B；不加迁移，不碰银行对账域，可与 FG26-B 并行；<br>⑦ 单项现值、商誉还原、总部资产、折旧重算、转回、所得税、过账不在本项 | 设计（PO 提议，TL 授权决定号） | 本文；D990；D1180；D1183（FAMA-54） |