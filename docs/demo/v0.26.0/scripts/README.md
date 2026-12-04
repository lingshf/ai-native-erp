# v0.26.0 Demo 复跑脚本（run / capture）

- `run-v0.26.0.ps1`：由 v0.25.0 的 runner 复制，只改名；参数 `-Shots <dir> -Port <n> [-SkipCapture]`，cwd = app 工作树；`AI_PROVIDER=demo`，断言 `ai-status provider=demo`，结束时只停本次进程并删临时账套。
- `capture-v0.26.0.mjs`：5 个截图点 × zh/red、en/green，共 10 张：
  1. 教学样例目录（点“一键生成教学样例公司”，断言 7 行）；
  2. 样例讲解（演示 AI）；
  3. “提交盘点”返回不支持且不跳转；
  4. 税结算页：税期未填完整时“AI 解读”置灰并提示；
  5. 税结算页：选定税期后“AI 解读”→“生成演示解读”，出现演示 AI 标识与解读文字。
  每个场景先等目标元素出现，截图前断言宽度、语言、主题、教学开关，并断言页面不含“正在加载 / Loading”（v0.25.0 截图 02 的教训）；失败时保存 `FAILED-<场景>-<组合>.png`。

**税场景的 seed**：DEFAULT 公司没有税设置，且每个 TAX 负债科目都已被税码占用，故脚本通过 `POST /api/v1/accounts` 新建科目 2199“税款结算（演示）”（LIABILITY / taxLiabilities / CREDIT / 控制科目 / TAX，409 视为已存在），取首个启用的现金/一般科目（1000）作为支付科目，再 `POST /api/v1/tax-settlements/settings`。只写演示账套。

**验证状态（见 `../run-through.md`）**：在 `b2fd1b1` 的 app 树上用真实环境验证。第 1–8 次是边跑边修脚本的迭代（选择器、等待顺序、税 seed），第 9 次全部场景 × 2 组合通过，exit 0，端口释放，临时账套已删。这些迭代不是正式的单次无重试时段运行，已在 run-through 中披露。

**未覆盖（无 seed，下个 Demo 补跑）**：盘点候选与填入、外币已实现损益分列、汇率重估解读、赊销发票、首页“需要关注”。seed 须从各 PR 的夹具取，且需带库存商品、外币设置与汇率。
