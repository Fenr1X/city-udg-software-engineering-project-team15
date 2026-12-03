# F 测试报告 · 2026-11-24 本地集成验收

原始验收基线为 `9a8532f488713ba7b6a6b13d8f1677a71f771a3a`。下列文件从 11 月 24 日测试输出归档，保留各次运行结果。F‑01 的三会话人工操作依据验收交接，浏览器回归有独立原始记录。编辑器失败报告的堆栈路径已改为仓库相对路径，未修改原始本地备份。

| 项目 | 本批结果 | 证据 |
| --- | --- | --- |
| F‑01 Viewer | 人工验收通过。Viewer 尝试移动并刷新后三端仍在 In Progress。Editor 拖入 To Do 后另两端自动更新，拖回后三端各有一张。 | [看板回归 35 PASS](kanban.json)、[Viewer 截图](viewer-board.png) |
| F‑02 双端同轮操作 | 同卡移动只保留一张，本轮落在 To Do，刷新后位置一致。同文档两方标记均保留，刷新后正文一致。 | [原始并发与浏览器测量](member-f-browser-concurrency-performance.json) |
| F‑03 六会话 UI | 各 600 个有效样本，共 1,200 个，零超时，文档和看板均最终收敛。两类各三轮，每轮预热 10 次并记录 200 次。 | [每轮与逐条计时](member-f-browser-concurrency-performance.json) |
| F‑04 回归 | 交接记录中前端类型检查、19 项 Node 测试与构建通过。编辑器首次归档为 11 PASS 后 1 FAIL。正式提交版与远程 CI 待核验。 | [修正前编辑器 JSON](editor-ai.json)、[失败画面](editor-ai-failure.png) |

看板 35 项中包含列内上下移动、跨列双向、空列和跨端顺序。三条向左拖入非空列下方空白区分别是 Done → In Progress、Done → To Do、In Progress → To Do。每条用例都核对两个会话的完整卡片顺序。

同轮调度差约为看板 0.253 ms、文档 0.299 ms，来自测试控制端的发起时钟。接收次序由服务和各客户端的实际调度决定。测试接受任一目的列，只要全端收敛且卡片唯一。

## 六会话浏览器 UI

各类指标按 600 条原始成功样本排序后取最近秩百分位，单位为 ms。

| 操作 | 有效数 | P50 | P95 | 最大值 |
| --- | ---: | ---: | ---: | ---: |
| 文档输入 | 600 | 40.72 | 42.91 | 44.60 |
| 看板实际指针拖拽 | 600 | 59.02 | 88.98 | 97.07 |

两类 P95 都低于 500 ms。条件为同机 Edge 158、六个独立浏览器上下文、本地服务和合成任务。浏览器、控制进程及回环网络都影响测量。最终提交版应报告其自身运行结果。

## 独立 Y.Map 结果

[Y.Map 复跑摘要](latency.json)及 [CSV](latency.csv)覆盖 2 和 6 个客户端各 600 个顺序标记。共 1,200 次，零超时，两个场景均收敛，每轮 P95 在 1.48–2.09 ms 范围。计时终点是其它客户端的 Y.Map 应用回调，这组数据单独报告。

## 编辑器断言定位

本地探针分别检查续写打开前、点击追加前和追加后。三个快照各有一个 `img.ProseMirror-separator`，均无 `src` 或事件处理属性。ProseMirror 文档模型三次均为零个图片节点。追加后的正文保留模拟模型输出的字面文本。根因是原断言统计了 ProseMirror 的光标辅助 DOM。

测试修正只排除带空 `alt` 且属性恰为 `class` 与 `alt` 的占位元素，仍检查其它图片元素和续写字面文本。C 负责的编辑器产品代码保持原样。F 提供用例和证据，C 可在合入时核对编辑器相关断言。

## 复跑入口

在验收环境的 `code/frontend` 下运行：

```powershell
$env:BACKEND_URL='http://127.0.0.1:8080'
node tests/member-f-browser.e2e.mjs --concurrency-only
node tests/member-f-browser.e2e.mjs
npm.cmd run test:editor
```

第一个命令仅跑双端并发回归并生成 `test-results/member-f-browser-concurrency.json`。第二个命令包含同一双端检查和完整的六会话测量。每种操作由测试控制进程计时，从发起浏览器动作到其他五个会话看到结果。逐次数据、预热标识、轮次摘要、刷新结果和最终状态写入 `test-results/member-f-browser-replay.json`。原始临时脚本数据继续按其批次独立归档。

## Suggested text for the evaluation section

In the 24 November local acceptance worktree based on `9a8532f`, the Kanban browser suite passed 35 checks. These included moving from Done to In Progress, Done to To Do, and In Progress to To Do, landing below existing cards and comparing the full card order in both sessions. When two editable sessions moved the same card in the same round, one card remained and its position agreed after refresh. Both edits to a shared document were retained. Two runs with six isolated Edge sessions on one machine each collected 1,200 valid measurements with no timeouts. The original run measured P95 values of 42.91 ms for document input and 88.98 ms for pointer drag. The repository-runner replay measured 23.32 and 142.30 ms respectively. The separate Y.Map experiment ends its timing at the receiving clients’ callbacks. On 25 November, the two-session CI entry point passed with local services and no timed samples. The submission candidate and remote CI results remain pending.

中文审阅对应段落。11 月 24 日在以 `9a8532f` 为基线的本地工作树上，看板回归通过 35 项，包括三条向左拖到非空列底部的路径，两端全列顺序一致。双端同轮移动一张卡后只保留一张，刷新后位置一致。双端文档编辑各保留一个标记。两轮同机六会话 Edge 各有 1,200 个有效样本，零超时。原始输入／拖拽 P95 为 42.91／88.98 ms，仓库脚本复跑为 23.32／142.30 ms。另一次 Y.Map 试验以接收端回调作为计时终点。11 月 25 日本地双端 CI 入口通过，未采集延迟样本。正式候选和远程 CI 结果仍待确认。

## 本仓库脚本复跑

两端刷新后一致，六端文档和看板收敛。下表按成功复跑的原始数据计算，单位为 ms。原始临时脚本与本次仓库脚本各自保留记录。

| 操作 | 有效数 | P50 | P95 | 最大值 |
| --- | ---: | ---: | ---: | ---: |
| 文档输入 | 600 | 18.17 | 23.32 | 54.82 |
| 看板实际拖拽 | 600 | 135.66 | 142.30 | 171.44 |

[仓库脚本复跑 JSON](member-f-browser-replay.json)

修正后的编辑器套件 25 项全过。合法图片插入、同步和刷新用例仍通过。[编辑器复测 JSON](editor-ai-after-assertion-fix.json)

## 11 月 25 日双端 CI 入口复核

使用 `node tests/member-f-browser.e2e.mjs --concurrency-only` 在分开的本地测试后端运行。两个 Edge 会话均保留同一张卡及相同的双标记正文，刷新后保持一致。JSON 记录了两个会话、零计时样本和零错误。此次脚本和 workflow 已纳入 Gitee F 独立分支 `codex/member-f-ci-20261125` 的 `26a875f`。原始 JSON 在本地测试时记录的基线是 `9a8532f`，之后已逐个核对发布提交的四个文件与经审查的本地文件一致。远程 CI 与正式候选回归待实际运行。 [双端复核 JSON](../2026-11-25-member-f/member-f-browser-concurrency.json)
