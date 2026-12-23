# scripts/measure：Web 体积测量

改动 Web 的任务在 PR 里报体积时用这里的脚本，不再每个 PR 临时附带测量脚本。
只用 Node 内置模块，不需要额外安装依赖。

| 文件                     | 作用                                                                                                                  |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| `bundle-measure.mjs`     | 在两个确切 SHA 上各建一个分离 worktree，`npm ci` 后构建，打印构建来源，再调用比较                                     |
| `bundle-compare.mjs`     | 比较两个已构建好的 `dist`（须带 `.vite/manifest.json`），检查预算。口径只在 `bundle-compare.mjs` 及其导入的模块中实现 |
| `bundle-errors.mjs`      | 退出码与带退出码的错误                                                                                                |
| `bundle-graph.mjs`       | 读取 manifest 与 `index.html`，哈希遮蔽，静态闭包、首屏与路由新增字节（D432）                                         |
| `bundle-d454.mjs`        | D454 首屏判定（只差预加载顺序时按 ±0）                                                                                |
| `bundle-budgets.mjs`     | 预算项、限额解析与预算参数                                                                                            |
| `bundle-moved-off.mjs`   | D1276 ⑤：`--moved-off-first-screen` 的白名单与判定（路由合计、全部 chunk 总和）                                       |
| `bundle-report.mjs`      | 比较报告与资产 SHA-256（D487）                                                                                        |
| `resolve-ref.mjs`        | OPS-01 工作流用：把一个分支、标签、SHA 或 `refs/pull/<n>/head` 解析成唯一的完整 SHA，拒绝形似选项或不合法的输入       |
| `first-screen-probe.mjs` | REFAC-46a 验收 5 取证：用 Vite `build()` 加探针插件，列出首屏 chunk 中来自 `contracts/` 的源模块（不计体积）          |
| `contracts-compare.mjs`  | REFAC-46a 验收 2：比较两份 `packages/core/src` 的契约 schema `toJSONSchema` 输出与 barrel 导出名集合                  |

## 用法

一般直接用 `bundle-measure.mjs`。base 用 PR 的合并基点，head 用最终推送的提交，两者都写完整 40 位 SHA：

```powershell
node scripts/measure/bundle-measure.mjs `
  --base <40 位 base SHA> --head <40 位 head SHA> `
  --work C:\tmp\meas-<任务号> `
  --route src/TradeOrders.tsx=+300 --chunk src/TradeOrders.tsx=+300
```

- `--work`：工作目录，必须是不存在的新目录。脚本在其中建 `base\`、`head\` 两个分离 worktree。
- `--repo`：仓库目录，默认是当前目录。
- 其余参数是预算，原样交给 `bundle-compare.mjs`（见下节）。也可以改用 `--budget-input "<预算参数>"` 把整串作为一个参数传入
  （工作流就这样传，见下节），两种写法不能同时出现。

已经有两份 `vite build --manifest` 的产物时，可以只做比较：

```powershell
node scripts/measure/bundle-compare.mjs <base-dist> <head-dist> [预算参数]
```

### 在 Linux CI 上测量（OPS-01）

D695 要的 Linux 证据用 GitHub Actions 的 `Bundle measure` 工作流（`.github/workflows/bundle-measure.yml`，
只能手动触发）。它在 `ubuntu-latest` 上用 `resolve-ref.mjs` 把 `base`、`head` 解析成唯一的完整 SHA（短名只按完整
命名空间查 `refs/remotes/origin/<名>`、`refs/tags/<名>` 与 SHA 前缀，多于一个提交即报歧义；`refs/...` 按原样查，本地没有时从
origin 抓取，如 `refs/pull/<n>/head`；只允许字母、数字和 `. _ / -`，须以字母或数字开头，
有歧义或解析不出完整 SHA 时失败），再用 `bundle-measure.mjs` 各构建一次并比较。可选输入 `budgets` 是与
`bundle-measure.mjs` 相同的预算参数（空格分隔，见“预算参数”），只经 `env:` 读入，整串作为 `--budget-input` 的一个参数
交给脚本，不经 shell 拆词；脚本只接受 `--first-screen`、`--first-screen-raw`、`--route`、`--chunk`、`--d454`、`--moved-off-first-screen`，键只能用 `A-Z a-z 0-9 . _ / @ -`
且不以 `-` 开头，同一项写两次或有其他记号都是用法错误（退出码 2），在建 worktree 之前失败。
检出不保留凭据（`persist-credentials: false`），所选版本的 npm 脚本与构建运行时拿不到仓库令牌。
完整报告作为工件 `bundle-measure-<base SHA>-<head SHA>` 上传，比较部分同时写进作业摘要；摘要还写出
`budgets: <原样输入>`（不带预算时为 `budgets: (none; exit 1 is evidence only)`）与报告的 `RESULT` 行。

```powershell
gh workflow run bundle-measure.yml --ref main -f base=<合并基> -f head=refs/pull/<PR 号>/head
gh workflow run bundle-measure.yml --ref main -f base=<合并基> -f head=refs/pull/<PR 号>/head `
  -f budgets="--first-screen +130 --route src/X.tsx=+20480 --chunk src/X.tsx=+20480"
gh run list --workflow bundle-measure.yml --limit 1   # 取 run 链接
gh run download <run id>                               # 下载工件
```

`±N` 可写成不带符号的 `N`（含义相同），这样终端里不必输入非 ASCII 字符。

| `budgets`                                         | 脚本退出码 | 作业                    |
| ------------------------------------------------- | ---------- | ----------------------- |
| 空，或只有空格、制表、换行、回车                  | 0 或 1     | 成功（退出 1 只是证据） |
| 去掉上述四个字符后非空（U+FEFF、U+00A0 不算空白） | 0          | 成功                    |
| 去掉上述四个字符后非空                            | 1          | 失败                    |
| 任意                                              | 2 或 3     | 失败                    |

不带预算时，任一项不是 ±0 都会使脚本退出 1，是否放行由 PR 按预算或决定判断；带预算时退出 1 表示有项超预算或未列项有变化。
2 是用法错误，3 是来源问题（如两侧 lockfile 不同、`npm ci` 或构建失败）。作业失败时工件与摘要照常输出。

### 预算参数

| 参数                             | 含义                                                                                                               |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `--first-screen <limit>`         | 首屏屏蔽哈希后的 gzip-9 总字节                                                                                     |
| `--first-screen-raw <limit>`     | D1324：首屏的原始总字节，作为单独一项 `first-screen-raw` 判定；只在写了本参数时才有这一项                          |
| `--d454`                         | 首屏只有预加载顺序不同、且满足 D454 四条时，首屏 gzip 一项视同 ±0；不豁免 `first-screen-raw`                       |
| `--route <key>=<limit>`          | 某路由的“路由新增”字节，`key` 是 manifest 键，如 `src/TradeOrders.tsx`                                             |
| `--chunk <key>=<limit>`          | 某个首屏以外 JS chunk 的字节（如 `src/TradeOrders.tsx`、`_useQuery.js`），或某个 CSS 文件（如 `assets/index.css`） |
| `--moved-off-first-screen <key>` | D1276 ⑤：head 把白名单里的这一个共用 chunk 移出了首屏，按下文“移出首屏”判定路由与 JS chunk                         |

`limit` 写法：`+N` 表示最多增加 N 字节，减少不限；`±N` 或 `N` 表示变化的绝对值不超过 N。
没有列出的项一律须 ±0。预算里写了却不存在的键算用法错误（退出码 2），以防键名拼错后预算悄悄失效。

## 口径

预算一律按**屏蔽哈希后**的 gzip-9（`zlib` level 9）字节判定；报告里每项同时列出原始字节，仅供参考。屏蔽规则：文本中 `名字-8位哈希.js|css`
一律换成 `名字-HASH.js|css`（与 #288 相同），这样只因哈希不同而变化的引用不会算作体积变化。

- **首屏原始字节（D1324）**：只在加 `--first-screen-raw` 时，预算表在 `first-screen` 之后多一行 `first-screen-raw`。
  它与 `first-screen` 是同一个首屏闭包，只是按原始字节判定（原始增量不随压缩上下文漂移）；该行的 gzip 两列也填原始字节，
  表前另有一句说明。`--d454` 不豁免这一项（D454 本身要求原始 ±0）。不加本参数时报告与以前逐字相同。

- **首屏（D432、D454）**：`index.html` 里入口 `<script src>` 与 `<link rel="modulepreload">` 引用的
  `assets/*.js`，加上它们在 manifest 中的静态 `imports` 闭包。`<link rel="prefetch">` 等其他链接和动态导入
  （`dynamicImports`）都不算首屏。
- **路由新增（D432）**：某路由懒加载入口（manifest 的 `isDynamicEntry`）的静态导入闭包，减去首屏闭包。
  几个路由共用的 chunk 在每个路由里都算一次；首屏里已有的 chunk 不算进任何路由。
- **路由 CSS**：路由闭包里各 chunk 的 `css` 列表，逐个文件列出“原始/gzip-9”字节，仅供核对。
- **路由合计（D812、D817）**：每个懒加载路由的“首屏 + 路由”，即首屏闭包与该路由静态闭包的并集字节，
  base、head 与 Δ 各列一行。仅供核对，不是预算项，不影响退出码。
- **移出首屏（D1276 ⑤）**：只在加 `--moved-off-first-screen <key>` 时启用。判定路由新增时把该 chunk 视同首屏的一部分，
  即逐个路由改判“首屏 + 路由”合计（`route-total`，含只在一侧存在的路由，另一侧按该侧首屏计），并把首屏以外各 JS chunk
  改判为全部 JS chunk 的字节总和（`chunk-total`）；两者各自增长都不得超过 +64 B，不能用 `--route` 或 JS 的 `--chunk`
  放宽（写了即“预算键不存在”的用法错误）。首屏与 CSS 照常逐项判定。
  - **白名单只有一项**：`_shell.js`（zod 与 `contracts/shell`，常量 `MOVED_OFF_WHITELIST`）。其他键是用法错误（退出码 2）；
    扩充须新的 TL 裁定，不得用作绕过预算的通道。
  - 该 chunk 须在 head 里、不在 head 首屏、且 base 里没有（即确是这次移出的那一个），否则是用法错误。
  - 报告另列“Moved off the first screen”：该 chunk 的字节与静态闭包含它的路由数，写进 PR。
  - 两条守卫（TL 对 D1276 ⑤ (a) 的裁定），任一 FAIL 计入失败、退出码 1：动态导入该 chunk 的 web 入口
    （`_shell.js` 对应 `src/shell-contract-entry.ts`）只静态导入该 chunk、原始字节 ≤ 128 B，即只做转出、不带 zod 或契约代码；
    首屏没有 `_rolldown-runtime` chunk（直接动态导入共用 chunk 会让 Rolldown 把运行时拆出、进首屏并扰动约 150 个 chunk）。
  - 只用于移出的那个 PR；此后首屏增长仍按各任务原有的逐项预算判定（D1276 ⑤ (e)）。
- **首屏预加载顺序（D454）**：首屏只有预加载顺序不同时，同时满足以下四条即视同 ±0：
  ① 预加载集合相同（首屏闭包与 `m.f` 表的集合都相同）；② 原始字节 ±0；
  ③ 把 `m.f` 表与每个 `__vite__mapDeps` 列表各自排序后，base 与 head 的文本完全相同；
  ④ 屏蔽哈希后的 gzip-9 差 ≤ ±10 B。只有加了 `--d454` 才启用；四条逐条打印。
- **构建来源（D460、D487）**：基线必须取自确切 SHA 上新建的分离 worktree。两侧分别打印
  `git rev-parse HEAD`、`git status --porcelain`（`npm ci` 前、后和构建后都须为空）、`node -v`、`npm -v`、OS、
  `git rev-parse <sha>:package-lock.json`、完整命令行，以及逐资产 SHA-256（不截断）。整段可直接贴进 PR 的
  “构建来源”。两侧 lockfile blob 不同时直接退出 3，不比较。

## 退出码

| 码  | 含义                                                                                                                  |
| --- | --------------------------------------------------------------------------------------------------------------------- |
| 0   | 全部项在预算内（未列出的项 ±0）                                                                                       |
| 1   | 有项超出预算，或未列出的项有变化                                                                                      |
| 2   | 用法错误：参数缺失或未知、预算写法不对、预算键不存在；单独运行 `bundle-compare.mjs` 时 `dist` 读不了（如缺 manifest） |
| 3   | 来源问题：SHA 不是 40 位、worktree 不干净、`HEAD` 与 SHA 不符、lockfile 不同、`npm ci` 或构建失败                     |

## 示例输出

同一份构建与自身比较（节选，完整输出 172 行）：

```text
## First screen (D432 / D454)
JS base: index.html
JS head: index.html
D454 ① preload set equal: true
D454 ② raw ±0: true
D454 ③ text equal after sorting m.f and __vite__mapDeps: true
D454 ④ masked gzip-9 |Δ| ≤ 10 B: true

## Route CSS (raw B / masked gzip-9 B, base → head)
src/TradeOrders.tsx: assets/TradeOrders.css 2977/881, assets/components.css 12422/2564, … → …

## Budgets (decided on masked gzip-9 B; raw B for reference)
| kind | key | raw base | raw head | gzip base | gzip head | Δ gzip | limit | result |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| first-screen | first-screen | 530726 | 530726 | 160942 | 160942 | 0 | ±0 | PASS |
| route | src/Accounts.tsx | 37034 | 37034 | 12545 | 12545 | 0 | ±0 | PASS |
…

## Asset SHA-256 (base: …)
5c6854ab256c463b3e19d4570a41cd8fcb0971f4b59fdd404c80c37860147e2f  index.html
…

RESULT: PASS
```

`bundle-measure.mjs` 在这之前为每一侧打印 `## Build provenance: base|head` 一节（上面列出的全部来源字段）。

## 清理

脚本**从不删除**任何目录。结束时打印清理命令，确认不再需要后自己执行：

```powershell
git -C "<repo>" worktree remove --force "<work>\base"
git -C "<repo>" worktree remove --force "<work>\head"
Remove-Item -Recurse -Force "<work>"   # or: rm -rf "<work>"
```

## 测试

`packages/infra/test/tooling/bundle-compare.test.ts` 用测试内构造的小型假 `dist` 覆盖上述口径，不跑真实构建：

```powershell
npx vitest run packages/infra/test/tooling/bundle-compare.test.ts
```
