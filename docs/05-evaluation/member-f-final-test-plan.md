# F 期末测试计划与人工验收

F 从团队集成提交 `70bee79` 开始验收。测试和 CI 代码已放到 Gitee 独立分支 `codex/member-f-ci-20261125`，提交 `26a875f`。肖人元确定正式候选后，记录候选 SHA 和受影响用例，再复跑关键路径。已有测试结果按各自执行版本引用。

## 环境与入口

使用独立的本地 H2／SQLite 数据和三个独立登录会话。用不同浏览器、不同浏览器配置文件或普通窗口加独立配置文件分隔账号。同一配置文件里的普通标签页会共享登录状态。先按根目录 [README](../../README.md) 准备 Node.js、JDK 17 和 Maven，再从仓库根目录启动：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start-local.ps1 -SkipBuild
```

打开 `http://127.0.0.1:5173`。分享看板实际的 `/workspace/<docId>` 地址。手动验证结束后，可用 `scripts/stop-local.ps1` 停止本次服务。脚本保留运行数据，后续重跑可建新测试看板。

## 验收步骤

### F-01 · Viewer 看得见，不能拖动

1. 注册三个独立测试账号。Owner 从首页点「新建」，类型选「看板」。在 `In Progress` 列新增一张容易辨认的卡片，保持 `To Do` 为空。
2. Editor 和 Viewer 分别登录，各自新建一个临时资源，从「成员」查看「我的账号 ID」。Owner 在共享看板打开「成员」，按 ID 加入两位用户，分别保存为「可编辑」和「只读」。三个会话打开同一个看板地址。
3. 等 Viewer 显示「已同步 · 只读」。找到卡片左侧的拖拽手柄，尝试将卡片拖入空的 `To Do` 列。确认 Viewer 刷新后仍在原列，同时 Owner 与 Editor 页面保持原位置。
4. 由 Editor 将同一张卡片拖入空列；Owner 与 Viewer 都应看到它出现在 `To Do`，且只出现一次。Editor 再拖回原列，确认三端恢复一致。

通过条件覆盖负向动作、观察端和合法动作对照。记录提交号、三个角色、初始列、尝试后的列、成功移动后的列及实际截图。保留失败现象或差异。

看板回归还检查列内上下、跨列双向及拖入空列。三条向左落入非空列下方空白区的回归为 Done → In Progress、Done → To Do 和 In Progress → To Do。每条都检查发起端和另一端的完整卡片顺序。

### F-02 · 两端同时修改同一个对象

- 看板：两个可编辑会话同时对同一卡片发起不同移动。等待同步后，各端只显示一个该卡片，落在同一列及同一顺序，刷新后保持一致。赢家以实际合并结果记，不在测试中指定哪个会话必须赢。
- 文档：两个可编辑会话各输入一个可辨识的标记，安排在同一轮发起。确认双方内容都保留，两个会话的正文及一次刷新后的正文相同。保留操作时间或屏障记录，确保用例确实包含同一轮的操作。
- 比较正常同步、实际并发和刷新后的状态。已有 Yjs 数据层测试继续保留，浏览器用例补上正式入口和真实会话。

### F-03 · 六会话编辑与拖拽

在同机独立浏览器会话中分别测文档编辑和看板移动，固定版本、测试内容、操作模式和网络条件。按 [EVAL-02](evaluation-contract.md) 记录每类操作的样本数、P50、P95、最大值、超时及各端最终状态。使用测试控制进程的单调时钟，按发起 UI 操作至另一端可见更新计时，保留原始数据。选定观察端、预热、轮次、样本数及超时条件后再跑。P95 <500 ms 和最终收敛分别报告，超时单列。

五会话同时写入场景使用五个可编辑会话和一个只读观察者。五个会话同批输入不同标记，或在同一看板上拖动不同卡片。每轮预热 2 批、测 40 批，每批 5 个操作，各三轮。文档从发出输入命令开始计时，看板从发出鼠标释放命令开始，到其他五端均可见为止。核对六端最终正文、卡片唯一性与完整顺序，以及刷新后的一致性。[五会话压力测试报告](evidence/2026-11-26-member-f-parallel-load/README.md)

### F-04 · CI 与提交版本回归

`.github/workflows/ci.yml` 在原集成步骤后执行双端回归，并保留 `member-f-browser-concurrency.json`。这个入口只启动两个浏览器会话，检查同卡唯一、同文档双方输入和刷新后的一致性。六会话测量单独运行。11 月 25 日双端入口在本地隔离服务上通过。Gitee 已核对分支 SHA，远程 CI 等实际运行记录。

## 自动复跑

从 code/frontend 运行以下命令。先确认本地独立后端可用，运行过程会创建合成测试资源。

~~~powershell
$env:BACKEND_URL='http://127.0.0.1:8080'
npm.cmd run test:e2e
node tests/member-f-browser.e2e.mjs --concurrency-only
npm.cmd run test:editor
~~~

运行 `node tests/member-f-browser.e2e.mjs` 可完整执行六会话测量。每类三轮，每轮预热 10 次，记录 200 次，输出 `test-results/member-f-browser-replay.json`。Y.Map 回调测试可独立运行 `node tests/collab.evaluation.mjs`。两种浏览器模式依次运行，共用端口 5178 和 1238。

运行 `node tests/member-f-parallel-load.e2e.mjs` 测五会话同批操作，生成 `test-results/member-f-parallel-load.json`。`--smoke` 启动小样本自检。脚本另用端口 5179 和 1239，`BACKEND_URL` 指向本机隔离后端。


后端可用后，从仓库根目录运行：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify-local.ps1
Push-Location code/frontend
npm.cmd run test:e2e
Pop-Location
```

`test:e2e` 默认连接本地 8080 后端，自管 5175 和 1235 的前端／协同测试进程。会创建合成测试账号、独立协同数据库和临时资源，只在本地测试环境运行。结果写入 `code/frontend/test-results/kanban.json`，Viewer 画面写入同目录 `viewer-board.png`。查找 `viewer drag leaves the shared board unchanged and editor drag still synchronizes`。

| ID | 本批交付 | 期末提交前检查 |
| --- | --- | --- |
| F-01 | 三端手动验收通过，35 项看板回归通过 | 在待交版本保留双向、空列、非空列下方和跨端顺序用例 |
| F-02 | 同卡唯一、同文档双标记保留，各自刷新后一致 | 合并影响协同状态时复跑 |
| F-03 | 六会话两类 UI 测量各 600 条，均低于本地 P95 目标 | 合并影响 UI 或同步性能时重测 |
| F-04 | 沿用类型检查、19 项 Node 测试、构建和 25 项编辑器复测。11 月 25 日双端 CI 入口在本地通过 | 待正式候选及其远程 CI 结果 |

[11 月 24 日测试报告与原始数据](evidence/2026-11-24-member-f/README.md) · [11 月 25 日双端回归 JSON](evidence/2026-11-25-member-f/member-f-browser-concurrency.json)
