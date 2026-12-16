# UI-20：教材样例目录按 FA / MA 与章节分组

- 来源：[S71](S71.md) 有序 Backlog ③（D1254 ①④）；设计决定 D1257（PO 提议，TL 已裁定，照提议通过）。冲突域见下文。
- 基线：main `ef0b9b3`（`ef0b9b3f842f96e092b7d037a0fae40b6591c129`）。凡描述现有代码的句子都附 `ef0b9b3` 上核对过的 `path:line`（规则 18）。**开工与 rebase 时在实际 base 上重核**；不符时停下报 PO。
- 开工前 PR 正文第一行写“任务书：`design/tasks/UI-20-textbook-grouping.md` @ `<main 上的提交>`”（规则 22）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 追加的 ②③④、D1230、D1231 与 D1253 ①（适用项见“真实 Chrome 自查”）。
- 本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 不加迁移，不改样例内容与目录顺序，不改 ✦ 解读范围与文案。独立 QA：**需要**（见“验收”）。
- 证据脚本：[`UI-20-evidence/measure-ui20.ts`](UI-20-evidence/measure-ui20.ts)，输出 [`measure-ui20.out.txt`](UI-20-evidence/measure-ui20.out.txt)（`node design/tasks/UI-20-evidence/measure-ui20.ts`，在 `ef0b9b3` 的工作树中运行；Node 直接运行 TS）。下文的字节数、引用数与分组都来自这份输出。

## 来由

- FAMA-45（D1134）把契约上限定为 60 个样例，并写明“到 60 个时重新评估教材页是否按 FA / MA 与章节分组”（`packages/core/src/contracts/demo-textbook.ts:132–134`）。S71 ④ FAMA-65 是第 60 个样例，D1254 ④ 要求本项在 FAMA-65 合并之前合并。
- 现在教材页是一张 58 行的平表（`packages/web/src/companies/textbook-samples.tsx:59–83`），行序是目录顺序（FAMA §2.1，FA 与 MA 交错，`packages/core/src/textbook/catalogue.ts`）。学生要找“存货”一章的例子，得在 58 行里逐行看“教材章节”列。
- 上限两端都生效：服务端 GET 用 `textbookCatalogueSchema.parse` 返回（`packages/infra/src/http/demo.ts:34`），网页用同一 schema 解析（`packages/web/src/companies/use-companies.ts:25–26`）。第 61 个样例会让服务端返回 500、网页显示读取失败。

## 现状（`ef0b9b3`）

- **数据**：58 个样例（FA 32、MA 26）。每个样例 1–3 条教材引用 `{book, chapters[]}`；响应里的 `book` 是书名，不是书的 id（`packages/core/src/application/textbook-generator.ts:40`、`:41–48`）。引用次数：《会计》（CPA）31、《财务成本管理》（CPA）27；所有 MA 样例都引用《财务成本管理》；FA 中只有 FA-5 不引用《会计》，它引用《财务成本管理》“第二章 财务报表分析”（输出“books:”与 FA-5 行）。
- **表格**：一张表 `aria-label={t("tb.list")}`，5 列（样例、教材章节、所在公司、打开、AI 讲解，`textbook-samples.tsx:60–68`），一个 `<tbody>`（`:70–83`）。每行的第一格是 `th scope="row"`，内容“id · 标题”（`textbook-sample-row.tsx` 的 `SampleName`）。
- **样式**：`packages/web/src/companies/companies.css:24–43`。表格在 `.grid-wrap` 中，窄屏横向滚动（`companies.css:1–2` 注释）；`.grid th` 统一 `white-space: nowrap`、`position: sticky`（`packages/web/src/theme/components.css:547–564`），本页只对 `th[scope="row"]` 与 `td` 改成可换行（`companies.css:26–35`）。
- **文案**：`packages/web/src/ui/company-labels.ts`，英文 `tb.*` 在 `:35–64`，中文在 `:94–121`；`tb.list` 在 `:48`、`:105`。
- **首屏**：公司页是懒加载路由（`packages/web/src/app/lazy-pages.ts:65–67`），`@erp/core/contracts/demo-textbook` 只被公司页的 4 个文件导入（`git --no-pager grep -n -F "contracts/demo-textbook" ef0b9b3 -- packages/web/src`：`companies/textbook-sample-row.tsx:2`、`textbook-samples.tsx:2`、`use-companies.ts:6`、`use-textbook-host.ts:4`），`company-labels` 也只被公司页目录导入（`git --no-pager grep -l -F company-labels ef0b9b3 -- packages/web/src` 共 5 个文件，都在 `src/companies/`）。所以本项预期首屏 ±0。

## 设计

### 1. 分组规则（唯一一处：契约子路径）

在 `packages/core/src/contracts/demo-textbook.ts` 增加纯函数 `textbookSampleGroups(samples)`，网页与测试都用它，不在别处重写规则：

```ts
export type TextbookSampleGroup = {
  /** The id prefix: "FA", "MA", or any other prefix the sample id pattern allows. */
  section: string;
  /** The normalized chapter, or null when the sample has no chapter to group by. */
  chapter: string | null;
  samples: TextbookSampleDto[];
};
export function textbookSampleGroups(samples: readonly TextbookSampleDto[]): TextbookSampleGroup[];
```

规则（输入为响应里的样例，按书名判断）：

1. **节**：样例 id 的前缀（`FA-12` → `FA`）。节序 FA、MA，其他前缀按首次出现排在后面（现在没有）。
2. **用哪本书的章节**：FA 先取书名以 `《会计》` 开头的引用，没有再取以 `《财务成本管理》` 开头的；MA 反过来；其他前缀直接取第一条引用。都没有时取第一条引用。用该引用的**第一个**章节。
3. **章节名归一**：先去掉开头的章号，正则 `/^第\s*[0-9〇一二三四五六七八九十百]+\s*章\s*/u`；再去掉结尾的一对全角括注，正则 `/（[^（）]*）$/u`；最后 `trim()`。例：“第二章 存货（期末计量）” → “存货”；“金融工具（预期信用损失）” → “金融工具”。
4. 没有引用、或该引用没有章节、或归一后为空串：`chapter = null`（网页显示“其他章节”）。
5. **组序与组内顺序**：节内的组按首次出现排序；组内样例保持目录顺序。函数不改变、不丢弃、不复制样例：所有组的样例拼起来，与输入是同一组对象（每个恰好一次）。

书名前缀唯一：`《会计》` 不匹配《初级会计实务》，`《财务成本管理》` 只匹配 CPA 那本（输出“books:”行列出的 6 个书名）。

在 `ef0b9b3` 的结果（输出“section FA / section MA”段）：**FA 23 组、MA 13 组，共 36 组**。多于 1 个样例的组：存货（FA-2、8、9）、财务报告（FA-3、4、13）、金融工具（FA-7、15–19）、本量利分析（MA-1、22）、标准成本法（MA-2、5）、产品成本计算（MA-3、8、15、17、18）、全面预算（MA-4、19）、短期经营决策（MA-9–12）、业绩评价（MA-13、24）、营运资本管理（MA-20、25、26）；其余 26 组各 1 个。

规则按书中原文分组，不按教学主题重新归类。例如 FA-6（《会计》“金融资产（货币资金）”）归“金融资产”，与“金融工具”分开。这是教材原文的差异，不在本项里手工合并；若要改，改样例的引用数据，另立项。

**不采用的方案**：服务端在每个样例上加 `group` 字段。它会改变响应结构与所有网页测试桩，扩大范围；把规则放在契约子路径中，两端用同一个函数也能做到唯一来源。

### 2. 表格结构

保持**一张表**、同一个 `aria-label={t("tb.list")}`、同样 5 列表头。这样现有的 `findByRole("table", { name: tb.list })`（`git --no-pager grep -c -F tb.list ef0b9b3 -- packages`：测试中 `companies.test.tsx` 4、`ledger-ratio-analysis-page.test.tsx` 1、`textbook-sample-link.test.tsx` 1、`companies-textbook-gui.slow.test.ts` 1）都不用改。

`<tbody>` 从 1 个改为按组输出：

- **节**：每节一个 `<tbody className="textbook-section">`，只有一行，`<th scope="rowgroup" colSpan={5}><h4 className="textbook-section-title">{节标题}</h4></th>`。节标题用 `tb.sectionCount`，例如“财务会计（FA）· 32 个样例”。没有样例的节不输出。
- **章节**：每组一个 `<tbody className="textbook-chapter">`，第一行 `<th scope="rowgroup" colSpan={5} className="textbook-chapter-title">{章节名}</th>`，下面是该组的样例行（`TextbookSampleRow` 不改）。章节名是教材原文，中英文界面都原样显示，与“教材章节”列一致；`chapter = null` 时显示 `tb.otherChapter`。
- 行数：在 `ef0b9b3` 上为 1 表头 + 2 节 + 36 组 + 58 样例 = 97 行（输出“groups total”行）。
- **不变**：样例行的内容、链接、禁用按钮与提示、✦ 入口；宿主公司的计算（`hostsBySample`）；通知与生成按钮。
- **键盘**：不新增可聚焦元素（`th` 与 `h4` 不可聚焦）。Tab 依次经过的“打开”链接与 ✦ 按钮按**分组后的显示顺序**排列，与数据中的目录顺序不同，这是本项的预期改变。
- **读屏**：节标题是 `h4`（页标题 `textbook-title` 是 `h3`，`textbook-samples.tsx:103`），可以按标题跳转；章节行头 `scope="rowgroup"` 让组内每行带上章节名。

### 3. 文案（各 4 个键，中英同时加，放在 `tb.list` 之后）

| 键 | 中文 | 英文 |
| --- | --- | --- |
| `tb.sectionFa` | 财务会计（FA） | Financial accounting (FA) |
| `tb.sectionMa` | 管理会计（MA） | Management accounting (MA) |
| `tb.sectionCount` | {section} · {count} 个样例 | {section} · {count} samples |
| `tb.otherChapter` | 其他章节 | Other chapters |

其他前缀的节，`{section}` 直接用前缀本身。`companyZh` 以 `satisfies Record<keyof typeof companyEn, string>` 保证两边键一致（`company-labels.ts:122`）。

### 4. 样式（只改 `companies.css`）

- 新增 `.companies .textbook-table th[scope="rowgroup"]`：`position: static`（不跟表头一起粘顶，避免与 `thead` 叠在一起；`.grid th` 默认 sticky，`components.css:549–551`）、`white-space: normal`、`text-align: start`。
- 节标题 `h4` 去掉默认外边距，字号用现有变量；章节行头用常规字重以区别于节标题。颜色只用现有主题变量，红绿两种主题都不新增颜色。
- 完整选择器不得与已有选择器重复（D1231）：PR 用第 3 步的复算脚本或等价命令列出 `companies.css` 的完整选择器，新增选择器在 `ef0b9b3` 上为 0 处。

### 5. 契约上限 60 → 100

- `demo-textbook.ts:134` `.max(60)` 改为 `.max(100)`；`:132–133` 注释改为：上限仍是防护响应体大小（FAMA-45、D1134），不是产品规则；UI-20（D1257）已按 FA / MA 与章节分组；到 100 个样例时重新评估分页或筛选。
- **依据（实测，输出末行与“samples array bytes”行）**：
  - 现有样例最大 689 B（FA-1），平均 480.2 B，58 个共 27,851 B。
  - **按现有数据的投影**（不是契约最坏值）：100 × 689 B 的样例 69,001 B，加 200 家宿主（`textbookHostLimit = 200`，`textbook-generator.ts:20`）× 每家 20 个 5 字符 id 41,401 B，合计 110,423 B（约 108 KiB）。
  - **契约本身没有有限的最坏值**：书名与章节名各 ≤ 200 字符、引用 ≤ 10 条（`demo-textbook.ts:120–122`），但每条引用的 `chapters` 数组没有长度上限（`:121`）。所以上限 100 的依据改为“契约宿主上界 + 可执行的单样例守护”：
    - **宿主**（契约推出）：公司代码 ≤ 60 字符（`companyCodeSchema`，`packages/core/src/contracts/master-data.ts:4`）、id ≤ 7 字符（`sampleId`，`demo-textbook.ts:9`）、每家 ≤ 20 个（`:127`）、≤ 200 家（`:136`）。每家最多 301 B（含 `,"legacy":false` 字段），合计 200 × 301 + 201 = 60,401 B。
    - **样例**（由守护 t6 保证）：每个样例的 `JSON.stringify` UTF-8 字节数 ≤ 1,024 B（现最大 689 B，FA-1）。100 个合计 ≤ 100 × 1,024 + 101 = 102,501 B。
    - 外层 `{"samples":…,"hosts":…}` 21 B。**上界 162,923 B（约 159 KiB）**，对本机单用户的一次 GET 可接受。
  - **漂移检测**：t6 在真实 GET 上逐个样例断言 ≤ 1,024 B；超出时测试失败，失败信息写明“先按 D1257 ④ 重新评估上限或缩短样例，不要只放宽守护”。
  - **读取次数**：`useTextbookCatalogue` 的 `staleTime` 为无限（`use-companies.ts:27`），但这不等于每次会话只读一次。新建公司只让 `["companies"]` 失效（`:18`），生成教学样例公司会让全部查询失效（`:44`），之后目录会重读。每次生成都是用户的一次显式操作，重读次数与生成次数相同。
  - 现在的最坏响应（58 个样例、200 家各 4 个 id）为 42,873 B。
- 为什么是 100 而不是更大：分组后 36 组、每组平均 1.6 个样例，按 S71 节奏每个 Sprint 加 1–2 个，100 个大约还能用 20 个 Sprint；到那时一页 100 多行，分页或筛选更合适，届时再评估。
- 测试：`packages/infra/test/http/demo-textbook.test.ts:174–190` 改为“accepts up to 100 samples and refuses 101 (FAMA-45, D1134; UI-20, D1257)”，`parsesWith(100)` 为真、`parsesWith(101)` 为假。

### 6. 文档

- `docs/user/teaching-samples.md:66` 句末“FAMA-45 起教材契约上限为 60（D1134）”后补“UI-20 起为 100（D1257）”。
- `docs/user/teaching-samples.md:86` 之后加一行：样例目录按“财务会计（FA）”“管理会计（MA）”分两节，节内按教材章节分组（FA 用 CPA《会计》的章节、MA 用 CPA《财务成本管理》的章节，没有时用另一本），组内按目录顺序。`:86` 的行数说的是样例行，不含节与章节标题行，句子不改。

## 测试（不新增测试文件，不改 `scripts/test-shard-weights.json`）

| 编号 | 文件 | 内容 |
| --- | --- | --- |
| t1 | `packages/infra/test/http/demo-textbook.test.ts`（加在 `:172` 的目录用例之后） | **钉住真实目录的分组**：对真实 GET 的样例调用 `textbookSampleGroups`，断言完整的 `[section, chapter, ids[]]` 表，与 `measure-ui20.out.txt` 的 36 组一致（实际 base 上若已有 FA-33 等新样例，按实际 base 重跑证据脚本更新表，PR 附输出）；并断言所有组的 id 拼起来与 `textbookCatalogue` 的 id 是同一集合、每个恰好一次。书名漂移（如改了《会计》书名）会让本用例失败 |
| t2 | 同上 | **规则边界**（合成输入，每条一个最小见证）：① FA 无《会计》时用《财务成本管理》（照 FA-5）；② MA 同时有两本时用《财务成本管理》；③ 无引用 → `null`；④ 引用的 `chapters` 为空 → `null`；⑤ 归一只去开头章号与结尾一对全角括注：“第 10 章 预算管理” → “预算管理”，“财务报告（合并财务报表）” → “财务报告”，“产品成本计算：分批法”不变；⑥ 其他前缀（如 `FG-1`）排在 MA 之后；⑦ 组序按首次出现、组内保持输入顺序 |
| t3 | 同上 `:174–190` | 上限 100 / 101（见上） |
| t4 | `packages/web/test/companies.test.tsx` | 用 `companies-stub.ts` 的样例（FA-1 与 MA-1，引用 OpenStax，章节“3”）：表格中有 2 个 `h4`（中文“财务会计（FA）· 1 个样例”“管理会计（MA）· 1 个样例”），章节行头文字为“3”；样例行仍可按 `rowheader` 找到；另一用例用英文界面断言英文节标题。已有的 `:143` 式检查（页面无原始键名 `tb.`）覆盖新键 |
| t6 | `packages/infra/test/http/demo-textbook.test.ts`（接在 t3 之后） | **单样例字节守护**：对真实 GET 的每个样例断言 `Buffer.byteLength(JSON.stringify(sample), "utf8") ≤ 1024`，失败信息含样例 id、实际字节数与“先按 D1257 ④ 重新评估上限或缩短样例，不要只放宽守护”；变异检验：把阈值临时改为 688 时 FA-1 失败（PR 附输出） |
| t5 | `packages/infra/test/http/companies-textbook-gui.slow.test.ts:152` | 行数断言改为两条：样例行（`rowheader` 名称匹配 `^[A-Z]{2,4}-\d{1,2} ·`）数等于 `textbookCatalogue.length`；表格总行数等于 `1 + 节数 + 组数 + textbookCatalogue.length`，节数与组数由 `textbookSampleGroups` 算出，不写死。`sampleRow`（`:67–70`）按 `^${id} ·` 匹配，节与章节行头不会命中，不改 |

`ledger-ratio-analysis-page.test.tsx:97–98` 的桩样例全部 `references: []`，分组后每节一个“其他章节”组；它数的是“打开”链接数（`:119–120`），不受影响，不改。

## 真实 Chrome 自查（D1253 ①）

- **往返：不适用**。本项不涉及公司切换与懒加载 ✦（S71 “防止打回”已写明，`S71.md:99`），换公司时表格结构不变。
- **窄屏 390 px：适用**（本页有标签列：样例行头）。在真实 Chrome、视口 390 × 844、中文与英文各一次，打开 `#/companies`，生成样例公司后：
  1. 样例行头 `th[scope="row"]` 的计算宽度 ≥ 192 px（`min-width: 12rem`，`companies.css:32`，根字号 16 px），最宽合法值取最长的样例标题（中文与英文各取渲染后最宽的一行，PR 写明是哪个样例）；
  2. 节标题与章节行头的计算样式为 `white-space: normal`、`position: static`，`word-break` 与 `overflow-wrap` 为 `normal`；
  3. 英文节标题“Management accounting (MA) · 26 samples”（以实际数为准）与最长的英文章节行头（章节名是中文原文，英文界面也显示中文）不在词中间断开：在 DevTools 控制台对该元素的每个英文单词建 `Range`，`getClientRects().length` 都为 1；
  4. 纵向滚动时节与章节行头不叠在表头上（表在 `.grid-wrap` 内，截一张滚动后的图）。
- 结果（数值与截图）写进 PR 正文；不适用项写上面的理由。

## 验收

| 编号 | 标准 | 证据 |
| --- | --- | --- |
| u1 | 分组函数只在契约子路径定义一次，网页只调用它；网页不按书名、章节写第二份规则 | 评审检索 `《会计》` 与章号正则只出现在 `demo-textbook.ts` 与测试中 |
| u2 | 表格结构照 §2；样例行组件不改；5 列表头与 `aria-label` 不变 | t4、t5；diff |
| u3 | 中英文 4 个新键齐；红绿主题下节标题与章节行头可读（只用现有变量） | t4；QA 截图 |
| u4 | 上限 100、注释照 §5；单样例 ≤ 1,024 B 守护及其变异检验；用户文档两处照 §6 | t3、t6；diff |
| u5 | 首屏 ±0；公司页路由在预算内（见“首屏与 bundle”） | Bundle measure 工作流运行链接 |
| u6 | 请求评审前 exact head 的 CI 与 Full 全绿（D1223 ④） | 运行链接 |
| u7 | 真实 Chrome 自查（窄屏）结果在 PR 正文；PR 正文与实际回执一致（D1230） | PR 正文 |
| u8 | **QA**：在合并 head 上，中文红、英文绿各一次，核对：节与组的个数和 t1 的表一致；任选 3 组（至少 1 组 MA、1 组多样例）逐行核对样例与章节；键盘 Tab 走完一节，焦点顺序与显示顺序一致，✦ 可用；390 px 复核自查第 1–3 条中的一条 | QA 结论附在 PR |

## 首屏与 bundle

- 首屏 ±0；公司页路由与 chunk 允许小幅增加（分组函数、两层 `tbody` 与 4 个文案，估计 gzip 后数百字节）。`budgets`（整串原样填入，语法见 `scripts/measure/README.md:75–85`）：

```text
--first-screen 0 --route src/companies/Companies.tsx=+1024 --chunk src/companies/Companies.tsx=+1024 --chunk assets/Companies.css=+256
```

- 路由键 `src/companies/Companies.tsx` 已在 OPS-03 的预算中使用过（`design/tasks/OPS-03-bundle-measure-budgets.md:86`）。CSS 键 `assets/Companies.css` 是按其他页面的命名推断的**假设**：若 base 报告中公司页 CSS 键不同，用报告中的键（写错的键会使工作流以退出码 2 失败，不会悄悄放过）。
- 运行：`gh workflow run bundle-measure.yml --ref main -f base=<合并基> -f head=refs/pull/<PR 号>/head -f budgets="<上面整串>"`；PR 附运行链接与 `RESULT` 行。实测若超过上面的预算，停下报 PO，不自行放宽。

## 冲突域与顺序

- **独占**：`packages/web/src/companies/textbook-samples.tsx`、`companies.css`、`packages/web/src/ui/company-labels.ts`；`demo-textbook.ts` 的上限、注释与新函数（只在文件末尾追加函数与类型）。
- **与 ② FAMA-64、④ FAMA-65 共用**：`demo-textbook.ts` 的路由枚举（它们只追加枚举值，本项不碰枚举）；`demo-textbook.test.ts`（它们改顺序串、路由表、`toHaveLength` 与来源表，本项加 t1、t2 并改 `:174–190`）；`docs/user/teaching-samples.md`（它们加样例行与计数，本项改 `:66` 句末并在 `:86` 后加一行）。rebase 时按行合并。
- **分组钉住表（t1）的交接**：后合并者负责把新样例加入 t1 的表。FAMA-64（FA-33）若先合并，本项在实际 base 上重跑证据脚本，表中含 FA-33；若本项先合并，FAMA-64 在 rebase 时按本规则算出 FA-33 的组并加入 t1（TL 转告 FAMA-64 开发）。FAMA-65（MA-27）在本项之后合并（D1254 ④），由 FAMA-65 加入 t1（见其任务书）。
- **顺序**：本项必须在 FAMA-65（第 60 个样例）合并之前合并；FAMA-64（第 59 个）不受约束（`S71.md:65–66`）。
- 与 ① UI-19、⑤ UI-18 第 4 步不相交：它们不改 `src/companies/`。
- **不改**：`textbook-sample-row.tsx`、`use-companies.ts`、`use-textbook-host.ts`、`Companies.tsx`；`packages/core/src/textbook/**`（样例内容与顺序）；`packages/infra/src/http/demo.ts`；`ai-interpret/**`；`docs/demo/**`、`docs/release/**`。

## 与 Demo 的隔离

- 不使用端口 4173、4392、4393，不碰 Demo 的进程与数据目录；Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- **捕获脚本会受影响（交版本会话）**：v0.45.0 的场景 01 按 `table` 名“教材样例 / Textbook samples”取表（`docs/demo/v0.45.0/scripts/capture-v0.45.0.mjs:90`、`:464`），等待 `tbody tr` 的第一行（`:465`），假浏览器按 `tbody tr` 返回目录行数（`fake-browser.mjs:336`）。分组后 `tbody tr` 含节与章节行，数目不再等于样例数。下一版的捕获脚本应按样例行头计数（如 `tbody tr:has(th[scope="row"])`）。按 [Demo 模板要求 30](../../docs/demo/TEMPLATE.md)（D1223 ①）由版本会话在开窗前静态清扫；本项不改 `docs/demo/**`。

## 防止打回

| 改进 | 本项 |
| --- | --- |
| 有依据的阈值，不凭空定 | 上限 100 的响应上界 162,923 B = 契约宿主上界 60,401 B + 守护 t6 保证的样例上界 102,501 B + 21 B；110,423 B 只是现有数据的投影；bundle 预算超出即停 |
| 重复选择器按完整选择器统计（D1231） | 适用：新增选择器在 base 上为 0 处，PR 附检索 |
| bundle 预算由工作流判定（D1239） | 适用（u5） |
| 真实 Chrome 自查（D1253 ①） | 往返不适用，窄屏适用（u7） |
| 请求评审前 exact head 的 CI 与 Full 全绿（D1223 ④） | 适用（u6） |
| 合并前 PR 正文与实际回执一致（D1230） | 适用（u7） |
| 合并 head 有 QA 结论 | 需要（u8） |

## 决定

| 编号 | 决定 | 类型 | 依据 |
| --- | --- | --- | --- |
| D1257 | UI-20 教材样例目录分组（PO 提议，TL 已裁定，照提议通过）：<br>① **规则唯一**：契约子路径 `demo-textbook.ts` 新增纯函数 `textbookSampleGroups`，按 id 前缀分节（FA、MA，其他前缀在后），FA 取 CPA《会计》、MA 取 CPA《财务成本管理》引用的第一个章节（没有时取另一本，再没有取第一条引用），去掉开头章号与结尾一对全角括注；无章节为“其他章节”；组按首次出现、组内保持目录顺序；不改样例内容与顺序，不加服务端字段；在 `ef0b9b3` 上 FA 23 组、MA 13 组；<br>② **表格**：仍是一张表，`aria-label` 与 5 列不变；每节一个 `tbody`（`h4` 节标题带样例数），每组一个 `tbody`（`scope="rowgroup"` 章节行头）；不新增可聚焦元素，Tab 顺序随显示顺序；<br>③ **文案**：`tb.sectionFa`、`tb.sectionMa`、`tb.sectionCount`、`tb.otherChapter` 中英各 4 个；章节名为教材原文，两种语言原样显示；<br>④ **上限 60 → 100**：仍是响应体防护（D1134）；契约的 `chapters` 无长度上限，没有有限最坏值，上界改为契约宿主 60,401 B + 单样例 ≤ 1,024 B 守护（t6）下的样例 102,501 B + 21 B = 162,923 B，110,423 B 只是现有数据投影；t6 失败即重评本条；到 100 个时评估分页或筛选；<br>⑤ **测试**：不新增文件；真实 GET 的分组钉住表、规则边界、上限、单样例字节守护、网页节标题与 slow 行数断言；后合并的样例项负责更新钉住表；<br>⑥ **门槛**：首屏 ±0，公司页路由与 chunk ≤ +1,024 B、CSS ≤ +256 B；D1253 ① 往返不适用、390 px 窄屏适用；需要 QA；在 FAMA-65 之前合并；捕获脚本按样例行头计数，由版本会话按模板要求 30 清扫 | 设计 | 本文；D1134；D1254 ④；[S71](S71.md) |
