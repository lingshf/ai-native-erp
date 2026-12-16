# OPS-03 Bundle measure 工作流接受预算（D1229 的实现）

- S70 增补项（[S70](S70.md#增补d1238)，D1238），**可立即开工**；与 [FAMA-62](FAMA-62-nonmonetary-exchange.md) 并行，冲突域不相交（见“冲突域”）。设计决定 D1239（PO 提议，TL 授权决定号）。
- 基线：main `f1b29d5`。凡描述现有代码的句子都附基线上核对过的 `path:line`（规则 18）；开工时在实际 base 上重核，不符时停下报 PO。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 的 ②③④ 与 D1230。
- 只改工具：不改任何预算阈值、口径、退出码含义，也不改任何任务书已写的预算。不构建产品，首屏不适用。不需要独立 QA（理由见“验收”）。

## 背景

D1229（S69 回顾改进项 2，TL 裁定）：bundle-measure 接受预算，按任务书的单项上限判定，未列项仍按 ±0；只改工具，不改阈值。

现状：

- 脚本本身已支持预算：`bundle-measure.mjs` 把 `--first-screen`、`--route`、`--chunk`、`--d454` 原样交给比较（`scripts/measure/bundle-measure.mjs:44–46` 调 `parseBudgetArgs`，`scripts/measure/bundle-budgets.mjs:91`）；限额写法 `+N` / `±N` / `N`（`bundle-budgets.mjs:54–56`），未列项按 `DEFAULT_LIMIT` ±0（`:15`），预算键不存在为用法错误（`:68`）。
- 但 Linux 工作流不传预算：输入只有 `base`、`head`（`.github/workflows/bundle-measure.yml:7–16`），命令行不带预算（`:58–59`），于是退出码 1 只表示“有项不是 ±0”，作业照样成功（`:62–64`；`scripts/measure/README.md:56–57`）。
- 结果：每个改 Web 的 PR 都要由评审在工件里逐项比对原始数据，或另附本地带预算的运行（例如 [UI-18 第 2 步](UI-18-step2-financial-instruments.md) `:223`）。S69、S70 都因此多了评审往返。

## 要求

### ① 工作流增加可选输入 `budgets`

- `workflow_dispatch.inputs` 增加 `budgets`：`type: string`，`required: false`，默认空串。描述写明“与 `bundle-measure.mjs` 相同的预算参数，空格分隔，例如 `--first-screen +130 --route src/X.tsx=+20480 --chunk src/X.tsx=+20480`”。
- **不经 shell 拆词**：输入只经 `env:` 进入步骤（如 `BUDGETS: ${{ inputs.budgets }}`），命令行写 `--budget-input "$BUDGETS"`，整串作为一个参数交给脚本；不在 `run:` 中直接展开 `${{ inputs.budgets }}`，不用 `eval`、`$BUDGETS` 不加引号的写法或 `xargs`。
- `base`、`head` 的现有处理不变（`:43–49`）。
- **空白字符集**：本项所说的“空白”只指四个 ASCII 字符——空格 U+0020、制表 U+0009、换行 U+000A、回车 U+000D，工作流与脚本共用这一集合，不用 Bash `[[:space:]]`，也不用 JS 的 `trim()` 或 `\s`（两者的集合不同，例如 U+FEFF）。其余字符（含 U+FEFF、U+00A0、U+3000）一律不是空白。
- **空的判定**：去掉上述四个字符后为空即“不带预算”。步骤里写 `trimmed="${BUDGETS//[$' \t\n\r']/}"`，作业判定（③）与摘要都看 `trimmed` 是否为空，不看原始串；脚本侧 `parseBudgetInput` 用 `/[ \t\n\r]+/` 拆分并丢弃空记号，只含这四个字符的输入返回空数组（②）。所以 `budgets` 填 `"   "` 与留空的作业结果、摘要完全相同。
- **非 ASCII 边界**：只含 U+FEFF（或 U+00A0）的输入，两侧都判为非空：脚本把它当作一个记号，不在白名单，以用法错误（退出码 2）在构建前失败；作业因而失败，不会出现“脚本当无预算、作业按有预算判定”的分歧。

### ② 脚本增加 `--budget-input <text>`

- 在 `bundle-budgets.mjs` 新增导出 `parseBudgetInput(text)`：按上述四个 ASCII 空白字符拆成记号，返回与命令行相同的预算参数数组，交给现有 `parseBudgetArgs`，不另写一套限额解析。
- 白名单：
  - 只允许 `--first-screen <limit>`、`--route <key>=<limit>`、`--chunk <key>=<limit>`、`--d454`；其余记号（含 `--base`、`--head`、`--work`、`--repo`、`--budget-input` 本身）一律用法错误。
  - `key` 只允许 `[A-Za-z0-9._/@-]`，且不得以 `-` 开头；`limit` 沿用 `parseLimit`（`:54–56`）。
  - 同一键写两次为用法错误（现有 `target.set` 会静默覆盖，`bundle-budgets.mjs:87`；本项只在 `parseBudgetInput` 中拦截，不改命令行的现有行为）。
  - 空串或只由四个 ASCII 空白字符组成：返回空数组，等于不带预算（与工作流的 `trimmed` 口径一致，见 ①）；U+FEFF 等其他字符不算空白。
- `bundle-measure.mjs` 的 `parseMeasureArgs`（`:44`）接受 `--budget-input`，与直接写的预算参数**二选一**：两者同时出现为用法错误。**语法类**用法错误（未知记号、非法字符、限额非法、同键两次、与直接参数同时出现）在建 worktree 之前抛出（现有顺序：`:44–57` 先于 `measure`，`:122`），所以输入写错不会白跑两次构建。**键不存在**不同：语法合法但两边构建里都没有的键，要等两份构建清单都产出后才能判断（`measure` 先 `buildSide` 两次，`:124`，再经 `compareDists` 调 `checkBudgets`，`:126`；`bundle-budgets.mjs:62–68`），因此在两次构建之后以退出码 2 失败；本项不改这一顺序。
- 退出码沿用 `bundle-errors.mjs:2`：0 通过、1 超预算或未列项有变化、2 用法错误、3 来源问题。

### ③ 作业判定

| `budgets` 输入 | 脚本退出码 | 作业 |
| --- | --- | --- |
| 空或只有 ASCII 空白（`trimmed` 为空） | 0 或 1 | 成功（与现状相同，退出 1 仍只是证据） |
| `trimmed` 非空 | 0 | 成功 |
| `trimmed` 非空 | 1 | **失败** |
| 任意 | 2 或 3 | 失败（与现状相同） |

- 工件与作业摘要在作业失败时照常上传与写出（`:66`、`:79` 的 `if: always() && …` 不变）。
- 作业摘要第二行之后加一行 `budgets: <原样输入>`（`trimmed` 为空时写 `budgets: (none; exit 1 is evidence only)`，只有空白的输入也写这一行），再加报告末行 `RESULT: PASS|FAIL`。输入写进摘要前不做 shell 展开，只经 `env:` 读入。
- `:62–63` 的注释改写为上表的含义。

### ④ 文档

- `scripts/measure/README.md`：`:46` “不带预算参数”与 `:56–57` 改为上表；“在 Linux CI 上测量”的命令示例加一条带 `-f budgets=…` 的写法，并说明 `±` 可写成不带符号的 `N`（`parseLimit` 接受，`bundle-budgets.mjs:54–55`），免去终端输入非 ASCII 字符。
- 任务书模板不在本项修改；本项合并后，各任务书照旧写预算，PR 用同一串预算触发工作流即可。S65 规则 8、10、17 的文字不变。

## 测试

加在现有 `packages/infra/test/tooling/bundle-compare.test.ts`（基线 226 行，M1–M8 用例，`:74–201`），不新建测试文件，因此不改 `scripts/test-shard-weights.json`（该文件的键 `:358` 保留；若加用例后实测耗时变化较大，按 D1235 的规则只改本文件的键）。

| 用例 | 内容 |
| --- | --- |
| B1 | `parseBudgetInput` 解析三类预算与 `--d454`，结果与等价命令行经 `parseBudgetArgs` 的结果相同 |
| B2 | 空串、`" \t\n\r "` → 空数组，`parseMeasureArgs` 得到与不带预算相同的 `budgets`；`"\uFEFF"` 与 `" \u00A0 "` → `EXIT_CODES.usage`（不算空白） |
| B3 | 拒绝：未知记号、`--base` 等测量参数、`--budget-input` 嵌套、键含字符集以外的字符（如 `;`、`$`、`` ` ``、`|`）、键以 `-` 开头、限额非法、同键两次 → 都是 `EXIT_CODES.usage` |
| B4 | `--budget-input` 与直接预算参数同时出现 → 用法错误；用 `parseMeasureArgs` 的 `pathExists` 桩证明在任何 worktree 之前抛出（参照 M7，`:201`） |

工作流本身没有单测；它由下面的 CI 证据验收。

## 验收

| # | 验收 | 证据 |
| --- | --- | --- |
| 1 | B1–B4 通过；`bundle-compare.test.ts` 原有 M1–M8 不变且通过 | CI（unit 分片） |
| 2 | 在 PR 分支上手动触发工作流（`--ref <PR 分支>`），用固定 SHA 对（FAMA-61 #1059 的 Linux 测量，[run 49674352611](https://github.com/lingshf/ai-native-erp/actions/runs/49674352611)）：base `1770e0798989aab5c4061ef787c6642c468aa606`（FAMA-60 #1052 合并提交），head `eecbaaa38139487573e00a4c6df08d3c33e2f67c`（#1059 的最终 head，`refs/pull/1059/head`）。该运行不带预算，`RESULT: FAIL (11)`，11 个非 ±0 项是 AC3 通过串的全部来源。`budgets` 留空：作业成功，退出码 1，摘要 `budgets: (none; exit 1 is evidence only)`，报告 Budgets 表与 run 49674352611 逐行相同（除时间与路径）。再用同一对、`budgets` 填三个空格触发一次：作业结果、退出码、摘要与留空相同。再填一个 U+FEFF（在 `gh workflow run -f budgets=$'\uFEFF'` 中输入）触发一次：构建前以退出码 2 失败，作业失败 | 两个 run 链接 + 报告 diff |
| 3 | 同一对，`budgets` 填下面的**完整通过串**（11 项，限额取 run 49674352611 的实测 Δ；EOQ chunk 实测 −29，用 `+0` 放行缩小；只用 ASCII）：作业成功，退出码 0，摘要 `RESULT: PASS`，Budgets 表 0 个 FAIL | run 链接 |
| 4 | 同一对，把通过串中 `--route src/companies/Companies.tsx=+11` 改为 `=+10`，其余 10 项不变：作业**失败**，退出码 1，摘要 `RESULT: FAIL (1)`，唯一 FAIL 行是该路由，工件仍上传 | run 链接 |
| 5 | `budgets` 写 `--route src/X.tsx=+1;echo x` 与 `--work /tmp/x`（各触发一次）：作业在构建前失败，退出码 2；日志中没有 `x` 被执行的痕迹，也没有构建日志 | run 链接 |
| 6 | `budgets` 写语法合法但不存在的键（如 `--chunk src/NoSuch.tsx=+0`）：两次构建之后以退出码 2 失败（现有行为，`bundle-budgets.mjs:68`；见 ② 的顺序说明） | run 链接 |
| 7 | README 与上表一致；`git diff --name-only <base>...<head>` 全部落在冲突域内 | PR 正文 |

- AC3 的完整通过串（一行，原样粘进 `budgets`）：

  ```text
  --first-screen +84 --route src/ai-interpret/interpret-panel.tsx=+201 --route src/companies/Companies.tsx=+11 --route src/management/EconomicOrderQuantity.tsx=+72 --route src/optimal-cash-balance/OptimalCashBalance.tsx=+16640 --chunk _integer-square-root.js=+101 --chunk src/ai-interpret/interpret-panel.tsx=+201 --chunk src/companies/Companies.tsx=+11 --chunk src/management/EconomicOrderQuantity.tsx=+0 --chunk src/optimal-cash-balance/OptimalCashBalance.tsx=+5584 --chunk assets/OptimalCashBalance.css=+459
  ```

  各项对应 run 49674352611 的 FAIL 行：首屏 +84；路由 面板 +201、公司页 +11、EOQ +72（D1236）、新页 +16,640；chunk `_integer-square-root.js` +101（新共享 chunk）、面板 +201、公司页 +11、EOQ −29、新页 JS +5,584、新页 CSS +459。其余项实测 ±0，不列。若开工时重测这对 SHA 的 Δ 与上面不同（构建不确定），停下报 PO，不改通过串去凑。
- 不需要独立 QA：只改工具，不改产品行为；验收 2–6 是可复跑的 CI 运行，评审逐个打开核对（同 D1226 ⑤ 的理由）。
- 可读性：新函数 ≤ 40 行、嵌套 ≤ 3 层；`bundle-budgets.mjs` 改后 ≤ 150 行、`bundle-measure.mjs` ≤ 180 行、测试文件 ≤ 320 行。

## 冲突域

- 写域：`.github/workflows/bundle-measure.yml`、`scripts/measure/bundle-budgets.mjs`、`scripts/measure/bundle-measure.mjs`、`scripts/measure/README.md`、`packages/infra/test/tooling/bundle-compare.test.ts`。
- 与 FAMA-62 不相交：FAMA-62 不改 `scripts/measure/**` 与工作流；双方只可能共用 `scripts/test-shard-weights.json`，按键分工，后合并者在实际 base 上重验。
- 进行中的 PR 若要用新输入，须等本项合并；合并前照旧按 `README.md:56–57` 由评审核对原始数据。

## 风险

- 工作流输入是任意字符串：靠 ① 的 `env:` 传入与 ② 的白名单两层挡住注入，验收 5 实测。
- `±` 是非 ASCII：`gh workflow run -f` 在 Windows 终端可能被转码，README 推荐写成 `N`（验收 4 用 `+N` 或 `N`，不依赖 `±`）。
- 现有命令行同键两次静默覆盖（`bundle-budgets.mjs:87`）不在本项修改范围，只在新输入中拦截；如要统一，另开项。

## 决定

| 编号 | 决定 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1239 | OPS-03 Bundle measure 工作流接受预算（D1229 的实现，PO 提议，TL 授权决定号）：<br>① **输入**：`workflow_dispatch` 新增可选字符串 `budgets`，只经 `env:` 传入，整串作为 `--budget-input` 的一个参数，不经 shell 拆词；<br>② **解析**：`bundle-budgets.mjs` 新增 `parseBudgetInput`，白名单只含 `--first-screen`、`--route`、`--chunk`、`--d454`，键字符集 `[A-Za-z0-9._/@-]` 且不以 `-` 开头，同键两次与未知记号为用法错误，限额沿用 `parseLimit`，与直接预算参数二选一，用法错误在建 worktree 之前抛出；<br>③ **判定**：`budgets` 为空时作业与现状相同（0、1 成功）；非空时退出 1 使作业失败；2、3 照旧失败；工件与摘要照常输出，摘要写出原样预算与 `RESULT`；<br>④ **范围**：不改阈值、口径与退出码含义，不改任务书已写的预算与 S65 规则文字；测试加在 `bundle-compare.test.ts`，不新建测试文件；不需要独立 QA，验收由 6 个可复跑的工作流运行给出 | 工具 | D1229；D695；D460；D487 |
