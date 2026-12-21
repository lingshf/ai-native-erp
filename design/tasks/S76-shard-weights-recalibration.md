# S76 ⑦：分片权重重标（Backlog 29）

- **来源**：TL 在 #1160（FA-37）合并后提出：Full [50764510944](https://github.com/lingshf/ai-native-erp/actions/runs/50764510944) 中有 5 个既有键的实测与登记值相差超过 1 s，需要重标。登记为 **Backlog 29**，设计决定 **D1308**。先例：[WEIGHT-01](WEIGHT-01-shard-weight-calibration.md)，以及 S74 ⑤ 的 Backlog 14。
- **冲突域**：
  - 改：只改 `scripts/test-shard-weights.json` 中下表 5 行的**值**；键不增不减，其他行不动。
  - 不改：测试文件、`vitest.config.ts` 中的分片算法（`:29`–`:58`）、`scripts/ci.ts`、workflow、`docs/demo/**`。
  - 与 S76 其他项：③ Backlog 26（[任务书](S76-affected-tests-timeout.md)）不改权重文件；⑥ Backlog 17（[任务书](S76-companies-css-duplicates.md)）只改 `companies.css`。文件不相交，可以并行。
  - 权重文件是共享文件（D821）。若有其他 PR 先合并并改了同一文件，按 main rebase，**只重写这 5 行**，不提交用 `node scripts/ci.ts weights` 重新生成的整张表。
- **基线**：main `4817efd`。5 行的行号与现值已在 `4817efd` 上核对（下表）；**开工时在实际 base 上重核**，现值不符时停下报 PO（规则 18）。
- **PR 正文第一行**：“任务书：`design/tasks/S76-shard-weights-recalibration.md` @ `<main 上的提交>`”（规则 22）。
- **适用规则**：规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并)。不进 bundle，字节预算不适用。
- **本地测试**：Demo 窗口内不在本地跑任何 Vitest，包括 `node scripts/ci.ts weights-check`（规则 16）。权重守卫由 PR CI 的 verify 跑。
- **独立 QA**：**不需要**（CI 本身是证据）。
- **开工顺序**：S76 位 ⑦，小项。

## 来由

权重是 Vitest 分片的依据（`vitest.config.ts:29`–`:58`）：按登记耗时把文件分到各分片，权重偏差大会让分片耗时不均。

口径：`fileWeights`（`scripts/ci.ts`）对每个文件取 Vitest JSON 报告中 `endTime - startTime` 的样本均值，四舍五入，单位毫秒。数据来自 Full 各分片上传的 `vitest-shard-*` artifact 中的 `vitest.json`。

**实测**：run 50764510944 是 `workflow_dispatch`，日志 “Tested commit `5ec9324404a7fabbb5759a3d0235c701a65a9f81`”，即 #1160 评审通过的 head，结论 success。PO 下载全部 12 个 artifact，用 `fileWeights`（`--root` 为 `/home/runner/work/ai-native-erp/ai-native-erp`）复算，5 个值与 TL 给出的一致：

| 文件 | 行（`4817efd`） | 现值 | 实测 | 差 | artifact |
| --- | --- | --- | --- | --- | --- |
| `packages/infra/test/http/demo-textbook.test.ts` | `scripts/test-shard-weights.json:247` | 10764 | 29221 | +18457 | `vitest-shard-unit-5` |
| `packages/infra/test/scenarios/textbook/generator-all.test.ts` | `:327` | 8898 | 15737 | +6839 | `vitest-shard-unit-2` |
| `packages/infra/test/scenarios/textbook/generator-hosts.test.ts` | `:328` | 18755 | 14268 | −4487 | `vitest-shard-unit-5` |
| `packages/infra/test/http/companies-textbook-gui.slow.test.ts` | `:243` | 9366 | 13381 | +4015 | `vitest-shard-browser-6` |
| `packages/infra/test/http/journal-interpret-gui.slow.test.ts` | `:266` | 18000 | 5938 | −12062 | `vitest-shard-browser-4` |

- 前 4 个是 FA-37（一次 3 → 4 家公司、教材样例 +1）直接影响的测试。`journal-interpret-gui` 的 18000 是 #719（AI-14）登记的整数值，此后没有改过（`git --no-pager log -S'"packages/infra/test/http/journal-interpret-gui.slow.test.ts": 18000' --oneline -- scripts/test-shard-weights.json` 只命中 `6ab87b0`）。
- 这是单次样本。WEIGHT-01 也以单次样本校准，再用合并后的 Full 复测把关（见验收 3）。

**更大范围的偏差（不在本项范围）**：用同一 run、同一算式比较全部 1,119 个键，有 **362 个**偏差超过 1 s（278 个变快、84 个变慢），登记合计 2,701 s，实测 2,054 s。单次样本噪声大，一次性按一个 run 重写整张表风险也大（D821），所以本项只做 TL 指定的 5 个。全表重标是否要做、用几个 run 取均值，登记为待评估（D1308 ④），不排进 S76。

## 要求

1. 把上表 5 行的值改为“实测”列的值。值必须来自 `fileWeights` 口径，**不推算**（不得用分片总时长或 job 墙钟减去其余文件来估）。
2. 键与其他行不变。JSON 格式（两空格缩进、键的顺序、末尾换行）不变。
3. **第二个样本（交叉核对，不改写入值）**：开工时如果 `4817efd` 的 push Full [50809166071](https://github.com/lingshf/ai-native-erp/actions/runs/50809166071) 已经成功完成，按同一算式取这 5 个文件的值附在 PR 正文。任一项与上表“实测”相差超过 25%，停下报 PO，不合并。

## 测试

- 不新增测试，不改测试文件。
- 键集合不变，所以 PR CI 的权重守卫（`packages/infra/test/tooling/ci.test.ts:266` 的 “has a shard weight for exactly the test files Vitest collects”）照常通过。

## 基线命令（PO 已在 `4817efd` 上跑）

```
git --no-pager grep -n -E "(demo-textbook\.test|generator-all\.test|generator-hosts|companies-textbook-gui|journal-interpret-gui)" -- scripts/test-shard-weights.json
```

- 基线输出：`:243` 9366、`:247` 10764、`:266` 18000、`:327` 8898、`:328` 18755。
- 改后同一命令应输出相同的 5 个行号，值依次为 13381、29221、5938、15737、14268。

## 验收

1. 上面的基线命令输出改后的 5 个值。`git --no-pager diff --stat` 只列出 `scripts/test-shard-weights.json`，`1 file changed, 5 insertions(+), 5 deletions(-)`。
2. PR CI 绿，包括 verify 中的权重守卫。
3. **合并后复测**：取合并后第一次成功的 main push Full，按同一算式重取这 5 项，与写入值逐项比较，偏差都在 ±25% 以内即通过。超出时在任务表写明并报 PO，不追加改值。分片 job 的墙钟只作背景附上，不作判定（D13、D15）。
4. PR 正文写明：run 50764510944 与 Tested commit、5 项的 artifact 名，以及 `startTime`、`endTime` 与差值；若做了要求 3，附第二个样本。
5. **用户可见变化**：无。

## AI 能力在界面上的体现

不适用：只改 CI 的分片权重，不进产品、不进 bundle。

## 可读性

不适用于代码：只改 5 个数值。权重文件本身是生成格式，不加注释；来由写在本书与 PR 正文。

## 防止打回

- 不要运行 `node scripts/ci.ts weights` 后提交整张表：它会改写全部 1,119 个键（上文的 362 个偏差都会被带进来），超出本项范围。只抄 5 个值，其余用 `git checkout` 还原。
- 不在 Demo 窗口内本地跑 `weights-check`；以 PR CI 为证。
- 不要用 job 墙钟推算单个文件的耗时。

## 决定

| 号 | 决定 |
| --- | --- |
| D1308 | S76 ⑦ 分片权重重标（Backlog 29，TL 提出）：① 按 Full 50764510944（Tested commit `5ec9324`，#1160 评审通过的 head）的 `fileWeights` 实测，重标 5 个既有键：`demo-textbook` 10764 → 29221、`generator-all` 8898 → 15737、`generator-hosts` 18755 → 14268、`companies-textbook-gui` 9366 → 13381、`journal-interpret-gui` 18000 → 5938；PO 已用同一 run 的 12 个 artifact 复算，5 个值一致；② 只改这 5 行的值，键不增不减，不提交整张重新生成的表（D821）；③ 把关：有第二个样本时与写入值相差不超过 25%；合并后第一次 main push Full 复测，偏差 ±25% 以内（照 WEIGHT-01）；④ 同一 run 中全部 1,119 个键有 362 个偏差超过 1 s（登记合计 2,701 s，实测 2,054 s）。是否全表重标、用几个 run 取均值，登记为待评估，不排进 S76；⑤ 不需要独立 QA，与 ③、⑥ 的文件不相交。 |
