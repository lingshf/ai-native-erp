# v0.26.0 Demo 复跑脚本（run / capture）

- `run-v0.26.0.ps1`：由 v0.25.0 的 runner 复制并扩展；参数 `-Shots <dir> -Port <n> [-SkipCapture]`，cwd = app 工作树。`AI_PROVIDER=demo`，断言 `ai-status provider=demo`。**所有写入都在 runner 内**：`prepare`、`seed-trade`，以及税 seed（建科目 2199“税款结算（演示）”：LIABILITY / taxLiabilities / CREDIT / 控制科目 / TAX，保存税设置）。每次写入前断言本次进程是端口的唯一监听者，不容忍 409，并读回科目与设置。结束时只停本次进程并删临时账套；日志不打印本机路径。
- `capture-v0.26.0.mjs`：只读（仅一处 GET 检查设置；教学样例的生成是界面操作）。6 个场景 × zh/red、en/green，共 12 张图：
  1. 教学样例目录（断言 7 行，AI 面板打开，目录在视口内）；
  2. 样例讲解（等到回答）；
  3. “提交盘点”：正向断言“本版只支持…”与“AI 不代办”，无候选，不跳转；
  4. 税结算页：税期不完整时“AI 解读”置灰并提示（对照：默认税期下可用），AI 面板打开；
  5. 税结算页：选定税期后生成演示解读；
  6. 教学关闭：同页面关前后 `aside.teaching-tip` 数对比（1 → 0），本地偏好 `teaching=false`。
  每张图截图前断言：宽度、语言、主题、教学开关、视口内有“演示 AI / Demo AI”标识、页面无“正在加载 / Loading”；失败时保存 `FAILED-<场景>-<组合>.png`。

**验证状态**：冻结版本（head `d17d8ac`）在 `b2fd1b1` 的 app 树上经过非时段真实环境预验证、`-SkipCapture` 彩排，并在 D442 时段内做了一次正式 capture，证据见 `../run-through.md`。

**已知限制**：runner 的 finally 清理在服务刚停时可能因 sqlite 句柄未释放而删除失败（本次正式跑发生过，见 run-through §7）；下个版本改为短重试。

**未覆盖（无 seed，下个 Demo 补跑）**：盘点候选与填入、外币已实现损益分列、汇率重估解读、赊销发票、首页“需要关注”；录像。
