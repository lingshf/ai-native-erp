# S76 ①a：MA 计算器页面骨架的共享 helper（Backlog 24）

- **来源**：[S76](S76.md) 有序 Backlog ①a（D1297），即 Backlog 24（[S75](S75.md#s75-期间新增的-backlog-项d1286)，#1133 评审 N2，#1140 评审 N2 扩大范围）。设计决定 **D1298**。
- **排期**：S76 位 2 第一项；**① MA-32 企业价值评估（[FAMA-73](FAMA-73-enterprise-valuation.md)）在本项合并后开工**，直接用本项的两个 helper。
- **基线**：main `85b04d4`。凡描述现有代码的句子都附 `85b04d4` 上核对过的 `path:line`（规则 18）；**开工与 rebase 时在实际 base 上重核**，不符时停下报 PO。
- **PR 正文第一行**（开工前写好）：“任务书：`design/tasks/S76-ma-calculator-skeleton.md` @ `<main 上的提交>`”（规则 22）。
- **适用规则**：规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并)，含 D1223 ②③④、D1230、D1231。D1253 ①（窄屏）与真实 Chrome 自查不适用：本项不改任何渲染结果，理由见“验收”第 6 行。
- **只重构**：用户可见的文字、✦ 行为、深链行为、Tab 顺序、样式与计算都不变。

## 来由

新 MA 计算器页几乎逐行照抄上一页（#1140 的 `StockValuation.tsx` 与 `BondValuation.tsx` 换名后只差 13 行，#1140 评审 N2）。其中两段与页面无关、只差前缀与类型：

1. **`firstFieldReason`**（D1280 ②：✦ 被阻断时点名 Tab 顺序中第一个标红字段，否则第一个空字段），4 份：

   | 页面 | 位置（`packages/web/src/`） | 前缀 |
   | --- | --- | --- |
   | FA-36 会计政策变更 | `accounting-policy-change/AccountingPolicyChange.tsx:75`–`:83` | `apc.` |
   | FA-32 外币报表折算 | `fx-statement-translation/FxStatementTranslation.tsx:75`–`:83` | `fst.` |
   | MA-30 债券估值 | `bond-valuation/BondValuation.tsx:61`–`:66` | `bv.` |
   | MA-31 股票估值 | `stock-valuation/StockValuation.tsx:63`–`:68`（注释 `:60`–`:61` 已写“The fourth copy … Backlog 24 extracts it”） | `sv.` |

   四份正文相同（以 `sv.` 为例，`StockValuation.tsx:64`–`:67`）：

   ```ts
   const [marked] = issues.keys();
   if (marked) return t("sv.fixField", { field: t(`sv.${marked}`) });
   const [missing] = codes.keys();
   return t("sv.missingField", { field: t(`sv.${missing}`) });
   ```

   `codes` 与 `issues` 都是按 Tab 顺序插入的 `ReadonlyMap<字段, 代码>`（如 `stock-valuation/stock-valuation-form.ts` 的 `FieldCodes`）。

2. **样例深链**（FAMA-09 / D880、FLAKE-15 / D951：`?sample=<样例号>` 作首个状态，随即以 `replace` 删去），同样 4 份：

   | 钩子（`packages/web/src/`） | `SAMPLE` | `useSearchParams` | `useState` | `params.delete` | `setParams` | 样例表单 |
   | --- | --- | --- | --- | --- | --- | --- |
   | `accounting-policy-change/use-accounting-policy-change.ts` | `:6` `"FA-36"` | `:16` | `:18` | `:21` | `:22` | `fa36Form` |
   | `fx-statement-translation/use-fx-statement-translation.ts` | `:6` `"FA-32"` | `:15` | `:17` | `:20` | `:21` | `fa32Form` |
   | `bond-valuation/use-bond-valuation.ts` | `:6` `"MA-30"` | `:15` | `:17` | `:20` | `:21` | `ma30Form` |
   | `stock-valuation/use-stock-valuation.ts` | `:6` `"MA-31"` | `:16` | `:18` | `:21` | `:22` | `ma31Form` |

   正文（`use-stock-valuation.ts:16`–`:23`）：

   ```ts
   const [params, setParams] = useSearchParams();
   const [form, setForm] = useState(() => (params.get("sample") === SAMPLE ? ma31Form : emptyForm));
   useEffect(() => {
     if (params.get("sample") !== SAMPLE) return;
     params.delete("sample");
     setParams(params, { replace: true });
   }, [params, setParams]);
   ```

`blockedReason` 与 `answeredKey` **不抽**：前者各页的分支不同（股票页 `StockValuation.tsx:54` 多一条 `sv.outOfScope`），后者要按页比对 `scope.kind` 并把 `scope.input` 收窄为本页契约（`:71`–`:77`），抽成泛型须引入新的类型断言，可读性反而变差（见“不在范围”）。

## 设计

### 模块

新文件 **`packages/web/src/management/calculator-page.ts`**，与同目录的 `management/page-text.ts`（`PageText<K>` 在 `:8`）放在一起：两者都是“MA / FA 计算器页共用的页面件”，4 个页面的 labels 已从 `page-text.ts` 导入。文件头注释写明出处（Backlog 24、D1298）与“新计算器页直接用这两个，不再照抄”。

导出且只导出两个函数：

```ts
/** D1280 ②: the first marked field in Tab order, else the first empty one. */
export function firstFieldReason<P extends string, F extends string>(
  state: { codes: ReadonlyMap<F, unknown>; issues: ReadonlyMap<F, unknown> },
  t: PageText<`${P}.${F}` | `${P}.fixField` | `${P}.missingField`>,
  prefix: P,
): string;

/** FAMA-09 (D880), FLAKE-15 (D951): `?sample=<id>` is the first state, then leaves the URL. */
export function useSampleDeepLink<T>(
  sample: string,
  sampleForm: T,
  emptyForm: T,
): [T, Dispatch<SetStateAction<T>>];
```

- 签名是建议，开发可调整，但须满足：**不新增 `as`、`any`、`!` 非空断言或 `@ts-` 注释**；页面调用处不加类型参数也能推断（如 `firstFieldReason(state, t, "sv")`）。
- `firstFieldReason` 的正文与现有 4 份逐句对应（先 `issues` 后 `codes`，参数名 `field`）。“没有结果时 `codes` 一定非空”的前提照抄现注释（`StockValuation.tsx:59`–`:61`）。
- `useSampleDeepLink` 的正文与现有 4 份逐句对应：`useState` 的惰性初值、`useEffect` 依赖 `[params, setParams]`、`replace: true`。返回 `useState` 的二元组，钩子其余部分（`issuesByField`、`set`、`loadSample`）不动。

### 迁移（恰好 4 页、8 个文件）

| 文件 | 改动 |
| --- | --- |
| 上表 4 个页面组件 | 删去本页 `firstFieldReason`；`blockedReason` 中的调用改为 `firstFieldReason(state, t, "<前缀>")`；加 `import { firstFieldReason } from "../management/calculator-page.ts";` |
| 上表 4 个钩子 | 删去 `useSearchParams` / `useEffect` 两段与对应 import；`const [form, setForm] = useSampleDeepLink(SAMPLE, <样例表单>, emptyForm);`；`SAMPLE` 常量与它上面的 FAMA-09 / FLAKE-15 注释保留（注释移到调用行） |

其余 53 页的深链与阻断理由**不迁移**：它们的形状各异（多表单、按钮触发、带额外分支），逐页判断超出本项；以后改到某页时可顺带改用（不另立规则）。

### 打包（CHUNK-01 / D974）

4 个路由都导入新模块时，Rollup 默认会为它单开一个共享块，每条路由多一次请求、多几十字节，并进入入口的预载清单——D974 已实测这种做法对小型共享钩子不划算。因此：

- 把 `src/management/calculator-page.ts` 加入 `packages/web/vite.config.ts:13` 的 `copyPerImporter([...])` 列表（与 `src/ui/use-focus-after-change.ts` 并列），构建时每个路由块各打入一份；开发服务器与测试仍加载同一个源文件。
- 期望：**不出现新 chunk**；4 条路由各自小幅增减（删掉的本页副本换成同样大小的复制件）。

## 测试

**不改任何现有测试文件**：4 页已有的 `*-state`、`*-fields`、`*-loading`、`*-races`、`*-claims`、主 `.test.tsx` 与 `*-support.tsx`（如 `packages/web/test/stock-valuation-*.test.tsx` 6 个与 `stock-valuation-support.tsx`）已覆盖阻断理由与 `?sample=`，它们原样通过即“行为不变”的证据。PR 正文写 `git diff --stat <base> -- packages/web/test packages/infra/test` 只含下面一个新文件。

新增 **`packages/web/test/calculator-page.test.tsx`**，并在 `scripts/test-shard-weights.json` 加同名键（权重按同类 `use-focus-after-change.test.ts` 的 30 起估，以 CI 实测为准；`node scripts/ci.ts weights-check` 通过）。用例写法照 `packages/web/test/use-focus-after-change.test.ts:22`–`:38`：

| # | 用例 | base 上 |
| --- | --- | --- |
| s1 | 源码守卫：`packages/web/src` 下只有 `management/calculator-page.ts` 定义 `firstFieldReason` 与 `useSampleDeepLink`（正则同 `use-focus-after-change.test.ts:25` 的写法） | 失败（4 份副本） |
| s2 | 上表 4 个页面组件各含 `firstFieldReason` 的 import 行，4 个钩子各含 `useSampleDeepLink` 的 import 行，且这 4 个钩子不再含 `params.delete("sample")` | 失败 |
| s3 | `copyPerImporter` 的列表含 `src/management/calculator-page.ts`（读 `vite.config.ts` 文本，或把列表导出为常量后断言，开发选其一） | 失败 |
| u1 | `firstFieldReason`：`issues` 非空时取第一个键，即使 `codes` 中更前面有空字段；`issues` 为空时取 `codes` 第一个键；`field` 参数是 `<前缀>.<字段>` 的文字 | 失败（模块不存在） |
| u2 | `useSampleDeepLink`：`MemoryRouter` 初始 `?sample=<样例号>&x=1` → 首个状态是样例表单，渲染后地址只剩 `?x=1`，历史长度不变（`replace`）；`?sample=别的` → 空表单且参数保留；无参数 → 空表单 | 失败 |

Web 测试 `isolate: false`（`vitest.config.ts:113`），不得 `vi.mock` web 模块；u2 用真实 `MemoryRouter`。

## 计数（命令在 `packages/web/src` 下运行）

| 检索 | `85b04d4` | 合并后 |
| --- | --- | --- |
| `git grep -l -E '^function firstFieldReason\b'` | 4 个文件 | 0 |
| `git grep -l -E '^export function firstFieldReason\b'` | 0 | 1（`management/calculator-page.ts`） |
| `git grep -l 'params.delete("sample")'` | 60 个文件 | 57（4 个钩子移出，helper 进 1 个） |
| `git grep -l -E '^function blockedReason\('` | 57 个文件 | 57（不迁移） |
| `git grep -l 'answeredKey'` | 31 个文件 | 31（不迁移） |

PR 正文贴这 5 条命令在 head 上的输出。

## AI 能力在界面上的体现

本项不新增 AI 能力，也不改 ✦ 的可见性与阻断文案：4 页的 ✦ 按钮、被阻断时点名字段的理由（D1280 ②）与回答面板与 base 逐字一致，由现有测试守护。它的价值在于 **MA-32 及以后的新计算器页不再复制这段 ✦ 阻断逻辑**，点名字段的规则只有一处，改一次即全站一致。

## 可读性

| 项 | 要求 | 验收方式 |
| --- | --- | --- |
| 单一来源 | `firstFieldReason`、`useSampleDeepLink` 各只定义一次 | s1 |
| 文件长度 | `calculator-page.ts` ≤ 60 行（含注释）；4 个页面组件、4 个钩子行数都只减不增 | PR 正文 `wc -l` 前后对照 |
| 函数长度 | 两个导出函数各 ≤ 12 行正文 | 评审 |
| 命名 | 名字说用途而非实现：`firstFieldReason` 沿用现名；`useSampleDeepLink` 说明它处理的是样例深链 | 评审 |
| 类型 | 不新增 `as` / `any` / `!` / `@ts-` | `git diff` 检索，PR 正文贴命令与 0 行输出 |
| 注释 | helper 写一处来源注释；页面与钩子删去“第四份副本”之类过时注释，保留 FAMA-09 / FLAKE-15 / D1280 ② 的出处 | 评审 |

## 冲突域

- **改**：上表 8 个文件；新文件 `management/calculator-page.ts`；`packages/web/vite.config.ts` 一行；新测试文件；`scripts/test-shard-weights.json` 一键。
- **不改**：各页 labels、CSS、结果与输入组件、`ai-interpret/**`、core 与 infra、`docs/**`、现有测试文件。
- 与 S76 其他项：① MA-32 在本项合并后开工（串行）；位 1 的 Backlog 23 / 25 与 FA-37 不碰这 8 个文件，只共用 `test-shard-weights.json`（后合并者 rebase）。版本管理的 Backlog 26 改 `scripts/ci.ts` 与 workflow，不相交。
- 不加迁移（仍为 039）。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 两个 helper 只定义在 `management/calculator-page.ts`，4 页与 4 个钩子都改用它们 | s1、s2；“计数”表的 head 输出 |
| 2 | 现有测试文件 0 改动且全部通过 | `git diff --stat`；CI |
| 3 | 新测试 s1–s3、u1、u2 在 base 上失败、head 上通过 | PR 正文写 base 上运行的失败摘要（CI run 或开发本地，非 Demo 窗口） |
| 4 | `copyPerImporter` 含新模块；Bundle measure 无新 chunk，首屏 ±0 | s3；Bundle measure run |
| 5 | 可读性表各项满足 | PR 正文 |
| 6 | 用户可见行为不变：阻断文案、深链、Tab 顺序、样式。无渲染改动，所以不要求截图；评审对照 4 页的现有 GUI 测试通过即可 | CI |
| 7 | 请求评审前最终 head 的 CI 与手动 Full 全绿，或写明仍在跑的项（D1223 ④）；Affected tests 超时按 D1291 | run 链接 |

## 性能·预算

本项不加页面，所以不适用 D1287 的“共享入口 + 页面”；预算只允许 4 条路由小幅变化：

```text
--first-screen 0 --route src/accounting-policy-change/AccountingPolicyChange.tsx=+128 --chunk src/accounting-policy-change/AccountingPolicyChange.tsx=+128 --route src/fx-statement-translation/FxStatementTranslation.tsx=+128 --chunk src/fx-statement-translation/FxStatementTranslation.tsx=+128 --route src/bond-valuation/BondValuation.tsx=+128 --chunk src/bond-valuation/BondValuation.tsx=+128 --route src/stock-valuation/StockValuation.tsx=+128 --chunk src/stock-valuation/StockValuation.tsx=+128
```

- 写法按 `scripts/measure/README.md:76`–`:87`：`+N` 即最多增 N、减少不限；未列出的项须 ±0，所以**任何新 chunk 或别的路由变化都会让作业失败**，这正是要守住的。
- `+128` 是上限不是期望：复制件与删掉的副本同样大小，期望每条路由在 ±64 B 内。实测超过 +128 即停下报 PO，不放宽。
- 首屏 ±0：新模块只被懒加载路由导入；`react` 与 `react-router` 已在首屏。

## 不在范围

- `blockedReason` 与 `answeredKey` 的抽取（理由见“来由”末段）；
- 其余 53 页的深链与阻断理由；
- 任何文案、样式与 ✦ 行为的改动；
- 把 `copyPerImporter` 改为自动发现，或改动 `vite-copy-per-importer.ts` 本身。

## 决定

| 编号 | 决定 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1298 | S76 ①a MA 计算器骨架 helper（TL 已批准）：<br>① 新模块 `packages/web/src/management/calculator-page.ts`，只导出 `firstFieldReason(state, t, prefix)` 与 `useSampleDeepLink(sample, sampleForm, emptyForm)`；不新增类型断言；<br>② 恰好迁移 FA-36、FA-32、MA-30、MA-31 四页的页面组件与钩子（8 个文件），其余 53 页不迁移，`blockedReason`、`answeredKey` 不抽（“不抽”一句与这 53 页中 BL-45 所列 15 页“不迁移”的部分，已由 D1346 ③ 取代，S85）；<br>③ 打包照 CHUNK-01（D974）：新模块加入 `copyPerImporter`，不得出现新 chunk；首屏 ±0，4 条路由各 ≤ +128 B；<br>④ 行为不变的证据是现有测试文件 0 改动且全部通过；新增一个测试文件（源码守卫 + 两个 helper 的单元用例）及其分片权重键；<br>⑤ ① MA-32 在本项合并后开工，直接用这两个 helper | 维护、可读性 | 本文；S75 Backlog 24；#1133、#1140 评审 N2；D974；D1280 ②；D880；D951 |
