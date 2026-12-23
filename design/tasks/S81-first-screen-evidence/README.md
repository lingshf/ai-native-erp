# S81 ④ 首屏逐页增长调查：报告（D1324）

- 任务书：[`S81-first-screen-investigation.md`](../S81-first-screen-investigation.md)。
- 实际 base：main `3441c61`（`3441c61132c649c1f1e09fb93a6e7d66f3cd7bf9`）。`git diff 034e6464 3441c611 -- packages` 为空，所以页面代码与任务书的基线 `034e646` 相同。S81 ①② 都还没合并，测量不受 S81 新页面影响。
- 做法：**逐项撤回后重新构建**（任务书“归因表”的第一种做法）。没有用 source map 归因。
- 脚本：[`first-screen-delta.mjs`](first-screen-delta.mjs)，一个文件，不依赖仓库外的包。首屏闭包和字节都直接调用 `scripts/measure/bundle-graph.mjs` 的 `firstScreenClosure` 和 `bytesOf`，所以口径与 Bundle measure 完全相同：原始字节，以及屏蔽哈希后的 gzip-9（D432）。
- 输出：[`first-screen-delta.3441c61.out.txt`](first-screen-delta.3441c61.out.txt)。

## 结论

1. **一个新页面在首屏加 +380 B 原始、+150 B gzip-9，全部来自外壳的 a–e 五处；f 是 0。** 把 MA-38 的六处全部撤回后，与 base 的差正好是 −380 / −150，与 Bundle measure run [51212956663](https://github.com/lingshf/ai-native-erp/actions/runs/51212956663) 的 +380 / +150 一致。base 的 gzip 133,401 B 也与 CI 相同。
2. **f 项不在首屏。** `interpret-labels-calculators.ts` 要经过两次动态导入才会被加载，页面的 ✦ 解读文案只落在两个懒加载 chunk 里（见“f 项”）。
3. **原始字节可以逐项相加，gzip 不能。** a + (b+d) + c + e 的原始字节之和正好是 380；gzip 之和是 145，比一起撤回的 150 少 5 B。差额来自压缩上下文：相邻条目共用匹配。这就是 Backlog 35 说的 gzip 漂移，也支持 D1324 用原始字节判定。
4. **没有一种做法能让每页 gzip 增量 ≤ +60 B 而没有用户可见代价。建议维持 D1324 口径**，理由见“建议”。

## 逐项归因表

数字取自输出文件。“贡献”等于 base 减去撤回该项后的构建。

| # | 位置 | 新增内容 | 首屏？ | 贡献原始 B | 贡献 gzip-9 B |
| --- | --- | --- | --- | ---: | ---: |
| a | `app/icons.tsx`（`navIcons`） | 一条 SVG 路径（入口中 88 字符） | 是 | 88 | 39 |
| b+d | `app/lazy-pages.ts` + `app/routes.ts` | `lazy(() => import(...))`（入口中 88 字符）、`__vite__mapDeps` 里该页 CSS 的一项（36 字符）、路由表一行（34 字符） | 是 | 153 | 67 |
| c | `app/navigation.ts` | `{ to: "/management/portfolio-risk" }` | 是 | 34 | 3 |
| e | `ui/labels.ts` | `shell.portfolioRisk` 中、英各一条 | 是 | 105 | 36 |
| f | `ai-interpret/interpret-labels-calculators.ts` | 导入并登记 ✦ 解读文案 | **否** | 0 | 0 |
| | 各项之和 | | | **380** | **145** |
| | 一起撤回（`no-all`） | | | **380** | **150** |
| | Bundle measure（run 51212956663） | | | +380 | +150 |

这张表说明：每页的增长都在外壳的导航、路由和标签里，其中 b+d（懒加载入口加路由）最大，占 67 B gzip。

关于各行的口径：

- **b 和 d 只能成对撤回。** 输出里单撤 b 得 115 / 49，单撤 d 得 28 / 26，但这两个变体各留下了残余，不能直接当作单项贡献：
  - 单撤 b：路由表变成 `[path, void 0]`，路由那一行还在。
  - 单撤 d：`lazy()` 调用没有赋值，但仍然留在入口。它没有被 tree-shake 掉，路由用不到它也一样。

  所以只有成对撤回的 153 / 67 是这两项真正的贡献。输出文件末行“单项贡献之和：原始 370 B，gzip-9 153 B”是用单撤 b（115 / 49）和单撤 d（28 / 26）相加得到的，含上述残余；上表“各项之和”的 380 / 145 用的是成对撤回的 b+d（153 / 67），两者口径不同，以上表为准。表中入口里的字符数是在 base 的入口 chunk 里量的。它们加起来是 158，比 153 多 5 B，差额来自压缩器给标识符重新命名。
- **c 的 gzip 只有 3 B。** 同一路径字符串已经出现在 a 的键和 d 的路由里，gzip 用回指就能表示它。这说明“合并三处重复的路径”在 gzip 上几乎省不了什么。
- **哈希不影响上表。** 字节按 D432 先屏蔽哈希再压缩；本地构建没有加 `--sourcemap`，也就没有 `sourceMappingURL` 注释。

## f 项：不在首屏

脚本在 base 的构建里找 f 新文件独有的一句文案（“发送给 AI：发送两种证券的预期报酬率与标准差”），它只出现在两个 chunk 里：

| chunk | 首屏？ |
| --- | --- |
| `assets/interpret-panel-*.js` | 否 |
| `assets/PortfolioRisk-*.js` | 否 |

导入链如下，是从 `src/main.tsx` 出发、动态导入跳数最少的一条。脚本解析的是源码的相对导入，不计 `import type`：

```text
main.tsx
→ App.tsx
→ app/WorkspaceBody.tsx
→ app/Overview.tsx
→ import(…) 动态 → home-insights/insights-card.tsx
→ ai-interpret/interpret-button.tsx
→ import(…) 动态 → ai-interpret/interpret-panel.tsx
→ ai-interpret/interpret-labels.ts
→ ai-interpret/interpret-labels-zh.ts
→ ai-interpret/interpret-labels-calculators.ts
```

这条链说明 f 至少隔着两次动态导入，所以撤回 f 后首屏是 0 / 0。f 的文案只在打开 ✦ 面板或进入该页时才下载。

## 每项能否移出首屏

格式参照 S74 乙段。“能省”取自上面的归因表，是每页的数字；b、d 两行的原始字节标“≈”，因为 124（88 + 36）和 34 是入口里的字符数，不是单独实测的字节（b、d 只能成对实测，见上）；“改动文件”是估计数，不含测试。

| # | 做法 | 能省（每页，原始 / gzip-9） | 用户可见代价 | 改动文件 |
| --- | --- | ---: | --- | ---: |
| a | 把默认折叠的组（管理、专题、设置）的图标拆进一个懒 chunk，展开这些组时再加载 | 88 / 39（只对这些组里的页） | **有。** 收藏组默认展开，而收藏里可以放任何组的页面；深链到这些组的页面时，该组会自动展开（`Sidebar.tsx:30`）。这两种情况下图标都会先空着、晚一帧出现 | 3（`icons.tsx`、`Sidebar.tsx`、新文件） |
| b | 把懒加载入口表移出入口 chunk，第一次需要路由时再加载 | ≈124 / ≈49 | **有。** 深链和第一次切换页面时，要先多一次串行请求，下完入口表才能开始下载页面 chunk，页面出现得更晚。另一种做法是去掉 `__vite__mapDeps` 里的 CSS 预加载项（36 B），代价是切页时 CSS 晚于 JS 到达，样式会闪一下 | 2–3（`lazy-pages.ts`、`routes.ts`、`vite.config.ts`） |
| c | 不移；它就是侧栏的那一项 | 34 / 3 | 移出就要懒加载侧栏本身，菜单会晚出现；能省的只有 3 B | — |
| d | 与 b 相同，只能跟 b 一起移 | ≈34 / ≈18 | 同 b：深链的路由匹配要等多一次请求 | 同 b |
| e | 把默认折叠的组的 `shell.<page>` 标签拆进懒 chunk | 105 / 36 | **有。** 收藏和深链展开的组里，菜单文字会晚出现，原因同 a。侧栏搜索不受影响：搜索结果本来就是懒加载（`Sidebar.tsx` 的 `<Suspense>` 包着 `NavSearchResults`），这些标签可以跟它放进同一个 chunk，`nav-match.ts:19` 拿到的仍是中英两种。和 S74 Backlog 18（文案字典拆分）是同一类问题 | 3+（`labels.ts`、`nav-match.ts`、`Sidebar.tsx`…） |
| f | 不需要，已经不在首屏 | 0 / 0 | 无。依据是上面的导入链和文案位置：f 只在懒 chunk 里 | 0 |

这张表说明：能省出字节的三项（a、b+d、e）都有用户看得见的代价；没有代价的 c 和 f，一个只省 3 B，一个本来就是 0。

## 建议：维持 D1324 口径

- **够不到“≤ +60 B 且无代价”。** 每页 gzip 要从 150 B 降到 60 B 以下，至少得省 90 B，只有同时移走 a、b+d、e 中的两项以上才做得到，而这几项都有上表的用户可见代价。即使把 a 和 e 合进同一个懒 chunk（每页约省 75 B），每页仍有约 75 B，而且收藏和深链展开的组都会有可见代价。
- **合并重复的路径省不了多少。** a、c、d 三处重复的是同一个路径字符串，c 只占 3 B gzip，说明 gzip 已经把重复压掉了。把三处合并成一份“页面登记”，原始字节能省一些，但 gzip 只省个位数，还要改外壳的 4–5 个文件和路由基线测试。
- **原始字节更适合做每页的判定。** 原始字节可以逐项相加（a+b+d+c+e = 380），gzip 随压缩上下文漂移（逐项之和 145，一起撤回 150；不同页面间是 +98～+150）。D1324 已经按原始字节自动判定首屏增长：`--first-screen-raw`，S81 ③（#1197）。本报告的数字支持这个口径。
- 本报告不建议放宽首屏硬上限或 D1076 ④。若 PO 仍想回收首屏，最大的一块仍是 S74 甲段列出的文案字典（S74 Backlog 18），那需要另立任务书。

## 重现

在仓库根目录、`npm ci` 之后运行，并且 `packages/web` 不能有未提交的改动。脚本依次构建 9 个变体：base、撤回 a–f 中的每一项、b+d、全部撤回。它把 `034e6464` 中对应文件的 diff 反向应用到工作区，构建完再恢复，不会提交任何东西。

```powershell
git switch --detach 3441c61132c649c1f1e09fb93a6e7d66f3cd7bf9
node design/tasks/S81-first-screen-evidence/first-screen-delta.mjs $env:TEMP\s81fs
```

- 构建用的是与 Bundle measure 相同的 `vite build --manifest`。脚本直接调用 `node_modules/vite/bin/vite.js`，不经过 shell。
- base 行应为 425,724 / 133,401，与 Bundle measure 在 `3441c61` 上的 base 相同（S81 ③ run [51224427322](https://github.com/lingshf/ai-native-erp/actions/runs/51224427322)）。
- 本报告的输出在本地跑了两遍，两遍逐字相同。
