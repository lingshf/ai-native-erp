# TBLINK-01 教材目录“打开”链接在公司确定前不生成（S43）

- Sprint：[S43](S43.md) 第 2 项（D954，P1 产品缺陷）。来源：PANEL-01 开发期间 TL 报告；候选与验收草案登记在 [S42 候选](S42.md)。
- 基线：main `bffa684`。打包基线：run [47733536422](https://github.com/lingshf/ai-native-erp/actions/runs/47733536422)，首屏 152,845 B、公司页路由 14,592 B。
- 不加迁移、不改端点与契约。实现中发现需要改服务端，停下报 PO。

## 问题

公司页教材目录的“打开”链接可能在目标公司确定之前就已渲染，此时链接不带 `company=`，用户点得快会进入 DEFAULT 公司。

- `packages/web/src/companies/textbook-sample-row.tsx` 第 15–25 行：`sampleLink` 在 `company` 为空时省略参数；第 80–86 行：`Link` 无条件渲染。
- `company` 对账簿样例取 `hosts[0]`；对计算器样例取 `packages/web/src/companies/textbook-samples.tsx` 第 42–45 行的 `active`。地址里的 `?company=` 在公司列表未加载时找不到，会先退到目录第一个宿主或空值。
- 确切触发时序是**待证假设**，修复前须先复现（验收 1）。

## 设计（D960）

一条规则：**目标公司未确定前不生成链接**；不加开关。

- “打开”与同一行的 ✦ 按钮一样，在目标公司确定前渲染为禁用按钮，并显示“正在加载公司…”（en “Loading company…”）。
- 账簿样例没有宿主时显示禁用按钮与已有的“尚未生成”提示，不再给出不带 `company=` 的链接。
- 地址带 `?company=` 时，计算器样例等公司列表加载完、确认该公司存在后再生成链接；不先退到目录宿主、`companies[0]` 或 DEFAULT。
- **可恢复状态**（“正在加载”只用于请求未完成时，不能停留不退）：
  - (a) **无效公司**：地址里的 `?company=` 在已加载的公司列表中不存在时，“打开”保持禁用；目录上方以 `role="alert"` 显示“地址中的公司 {code} 不存在”（en “Company {code} in the address does not exist”），并给出“选择公司”按钮，点击后聚焦已有的公司选择器；选定公司后按正常规则生成链接。
  - (b) **请求失败**：公司列表或目录请求失败（网络错误、非 2xx、中止）时，“打开”保持禁用；以 `role="alert"` 显示“加载失败”与“重试”按钮。重试只重新发起失败的请求，成功后按正常规则生成链接。失败期间不生成任何链接，也不退到其他公司。
- 新文案：上面两条错误、“选择公司”“重试”“正在加载公司…”，中英各一。放在公司页的懒加载块内（`ui/company-labels.ts` 或同目录文案文件），不进首屏。

## 冲突域

- web：`companies/textbook-sample-row.tsx`、`companies/textbook-samples.tsx`、公司页文案文件；必要时同目录新增一个小 hook（如 `use-textbook-host.ts`）。
- 测试：新增 `web/test/textbook-sample-link.test.tsx`；新增真实 Chrome 慢测 `infra/test/http/textbook-link-company-gui.slow.test.ts`（**不改** `textbook-walkthrough-gui.slow.test.ts`，该文件归 FAMA-20/21）；`scripts/test-shard-weights.json` 只追加。
- 不碰：教材契约与目录端点、公司端点、`App.tsx` 与首屏、各样例页面、迁移。
- 与 FAMA-20/21 的交集只有 `test-shard-weights.json`（只追加，后合并者 rebase）；与 TAXORDER-01、FLAKE-16 无交集。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 修复前复现：在本 PR 实际 base 上，延迟公司列表（或目录）响应，加载完成前点击“打开”，记录落到的地址不带 `company=`。复现提交单列，PR 写明命令与结果 | 组件测试或慢测 | Linux CI | PR 正文 |
| 2 | 修复后同一延迟下，加载完成前“打开”不可点（禁用、`aria-disabled` 或不是链接），键盘 Tab 与 Enter 也打不开 | 组件测试 | Linux CI | 新增 `web/test/textbook-sample-link.test.tsx` |
| 3 | 快速点击：真实 Chrome 中拦截并延迟公司列表请求，页面出现后立即连续点击“打开”（鼠标与键盘各一次），断言地址始终没有落到不带 `company=` 的样例页、也没有进入 DEFAULT；放行请求后点击，地址带正确的 `company=<宿主>` | 慢测 | Linux CI | 新增 `textbook-link-company-gui.slow.test.ts` |
| 4 | 地址带 `?company=TBxx` 时，计算器样例链接只会是 `company=TBxx`；加载过程中页面上不出现其他公司代码的链接 | 组件测试 | Linux CI | 同 2 |
| 5 | 没有宿主的账簿样例行显示禁用按钮与“尚未生成”提示 | 组件测试 | Linux CI | 同 2 |
| 6 | 现有走查（从清单经 Tab 与 Enter 打开 FA-3..FA-7、MA-5..MA-9）不改断言、仍通过 | 慢测 | Linux CI | 现有 |
| 7 | 无效公司：地址带不存在的 `?company=ZZ`，加载完成后不再显示“正在加载公司…”，显示含“ZZ”的错误提示与“选择公司”；“打开”仍禁用，页面上不出现任何其他公司代码的样例链接；点“选择公司”后焦点落在公司选择器上，选定公司后链接带该公司 | 组件测试 + 慢测各一例 | Linux CI | 同 2、3 |
| 8 | 请求失败：公司列表请求返回 500、以及无响应后中止，各一例；显示加载失败提示与“重试”，“打开”禁用、无任何样例链接；点“重试”（鼠标与键盘 Enter 各一次）且请求放行后，链接带正确的 `company=`；目录请求失败同样一例 | 组件测试 | Linux CI | 同 2 |
| 9 | 中英、红绿；缺键测试（含新文案与按钮）；错误提示由 `role="alert"` 朗读 | 组件测试 | Linux CI | 同 2 |
| 10 | 可读性常设门槛（D940：文件 ≤ 250 行、函数 ≤ 80 行、嵌套 ≤ 3 层），PR 列出最长的三个文件与三个函数 | PR | — | PR |
| 11 | 打包：首屏 ±0、公司页路由增量 ≤ +768 B（D965，取代 D963 的 +512 B；原为各 ≤ +128 B），按本 PR 实际 base → head 计，附 bundle-measure 结果；S43 首屏总量上限 153,273 B 不变（D956） | bundle-measure | Linux CI | PR |

## 性能考虑

只改渲染条件，不加请求；重试只在用户点击时发出一次请求。

## 可读性

- 加载、无效公司、请求失败三种状态各有一句话说明，放在目录上方同一位置，不在每行重复。
- 禁用的“打开”按钮保留可见文字，不只靠灰色表达不可用；`aria-disabled` 与提示文字关联（`aria-describedby`）。

## R3 与迁移

**R3**：需要（界面）。证据：加载中一张；无效公司一张；请求失败一张；中英、红绿各一张。

**迁移**：不加。

## 不在范围

- 公司选择器本身的改动；公司列表或目录端点的重试策略与超时。
- LAYOUT-01（1024 px 横溢）与其他公司页布局问题。
