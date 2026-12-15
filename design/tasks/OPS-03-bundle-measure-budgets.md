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

### ② 脚本增加 `--budget-input <text>`

- 在 `bundle-budgets.mjs` 新增导出 `parseBudgetInput(text)`：按空白拆成记号，返回与命令行相同的预算参数数组，交给现有 `parseBudgetArgs`，不另写一套限额解析。
- 白名单：
  - 只允许 `--first-screen <limit>`、`--route <key>=<limit>`、`--chunk <key>=<limit>`、`--d454`；其余记号（含 `--base`、`--head`、`--work`、`--repo`、`--budget-input` 本身）一律用法错误。
  - `key` 只允许 `[A-Za-z0-9._/@-]`，且不得以 `-` 开头；`limit` 沿用 `parseLimit`（`:54–56`）。
  - 同一键写两次为用法错误（现有 `target.set` 会静默覆盖，`bundle-budgets.mjs:87`；本项只在 `parseBudgetInput` 中拦截，不改命令行的现有行为）。
  - 空串或只有空白：返回空数组，等于不带预算。
- `bundle-measure.mjs` 的 `parseMeasureArgs`（`:44`）接受 `--budget-input`，与直接写的预算参数**二选一**：两者同时出现为用法错误。用法错误在建 worktree 之前抛出（现有顺序：`:44–57` 先于 `measure`，`:122`），所以输入写错不会白跑两次构建。
- 退出码沿用 `bundle-errors.mjs:2`：0 通过、1 超预算或未列项有变化、2 用法错误、3 来源问题。

### ③ 作业判定

| `budgets` 输入 | 脚本退出码 | 作业 |
| --- | --- | --- |
| 空 | 0 或 1 | 成功（与现状相同，退出 1 仍只是证据） |
| 非空 | 0 | 成功 |
| 非空 | 1 | **失败** |
| 任意 | 2 或 3 | 失败（与现状相同） |

- 工件与作业摘要在作业失败时照常上传与写出（`:66`、`:79` 的 `if: always() && …` 不变）。
- 作业摘要第二行之后加一行 `budgets: <原样输入>`（空时写 `budgets: (none; exit 1 is evidence only)`），再加报告末行 `RESULT: PASS|FAIL`。输入写进摘要前不做 shell 展开，只经 `env:` 读入。
- `:62–63` 的注释改写为上表的含义。

### ④ 文档

- `scripts/measure/README.md`：`:46` “不带预算参数”与 `:56–57` 改为上表；“在 Linux CI 上测量”的命令示例加一条带 `-f budgets=…` 的写法，并说明 `±` 可写成不带符号的 `N`（`parseLimit` 接受，`bundle-budgets.mjs:54–55`），免去终端输入非 ASCII 字符。
- 任务书模板不在本项修改；本项合并后，各任务书照旧写预算，PR 用同一串预算触发工作流即可。S65 规则 8、10、17 的文字不变。

## 测试

加在现有 `packages/infra/test/tooling/bundle-compare.test.ts`（基线 226 行，M1–M8 用例，`:74–201`），不新建测试文件，因此不改 `scripts/test-shard-weights.json`（该文件的键 `:358` 保留；若加用例后实测耗时变化较大，按 D1235 的规则只改本文件的键）。

| 用例 | 内容 |
| --- | --- |
| B1 | `parseBudgetInput` 解析三类预算与 `--d454`，结果与等价命令行经 `parseBudgetArgs` 的结果相同 |
| B2 | 空串、只有空白 → 空数组；`parseMeasureArgs` 得到与不带预算相同的 `budgets` |
| B3 | 拒绝：未知记号、`--base` 等测量参数、`--budget-input` 嵌套、键含字符集以外的字符（如 `;`、`$`、`` ` ``、`|`）、键以 `-` 开头、限额非法、同键两次 → 都是 `EXIT_CODES.usage` |
| B4 | `--budget-input` 与直接预算参数同时出现 → 用法错误；用 `parseMeasureArgs` 的 `pathExists` 桩证明在任何 worktree 之前抛出（参照 M7，`:201`） |

工作流本身没有单测；它由下面的 CI 证据验收。

## 验收

| # | 验收 | 证据 |
| --- | --- | --- |
| 1 | B1–B4 通过；`bundle-compare.test.ts` 原有 M1–M8 不变且通过 | CI（unit 分片） |
| 2 | 在 PR 分支上手动触发工作流（`--ref <PR 分支>`），base / head 取一对**已知有变化**的已合并 PR（例如 FAMA-61 #1059 的合并基与合并提交），`budgets` 留空：作业成功，退出码与报告的 Budgets 表和 main 上同一对的运行逐行相同（除时间与路径） | 两个 run 链接 + 报告 diff |
| 3 | 同一对，`budgets` 写该 PR 任务书的预算（FAMA-61 的首屏、新路由、公司页、面板、`nav-search` 各项）：作业成功，摘要 `RESULT: PASS` | run 链接 |
| 4 | 同一对，把其中一项限额改为比实测小 1 B：作业**失败**，摘要 `RESULT: FAIL`，工件仍上传 | run 链接 |
| 5 | `budgets` 写 `--route src/X.tsx=+1;echo x` 与 `--work /tmp/x`：作业在构建前失败，退出码 2；日志中没有 `x` 被执行的痕迹 | run 链接 |
| 6 | `budgets` 写不存在的键（如 `--chunk src/NoSuch.tsx=+0`）：退出码 2（现有行为，`bundle-budgets.mjs:68`） | run 链接 |
| 7 | README 与上表一致；`git diff --name-only <base>...<head>` 全部落在冲突域内 | PR 正文 |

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
