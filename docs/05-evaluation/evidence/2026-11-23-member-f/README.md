# F 看板验收记录 · 2026-11-23

- 基线：`70bee7971ff9560588bc5f5b0e099648aa1658a8`。复测含本分支的浏览器测试改动，应用源码与基线一致。测试脚本的 Git blob 为 `2520cfb8e9884500d41200d62e67c293012a3eff`。
- 环境：Windows 11，Node.js 24.21.0，Edge 158.0.4370.33，JDK 17.0.8，Maven 3.9.9。使用独立 H2／SQLite 和合成测试账号。套件通过真实工作区入口测试，运行时未配置外部模型。
- 操作入口：[F 期末测试计划与人工验收](../../member-f-final-test-plan.md)。

| 检查 | 结果 |
| --- | --- |
| 后端 | `mvn -B -ntp package` 成功，项目当前没有 JUnit 用例。 |
| 前端 | `scripts/verify-local.ps1` 完成类型检查、19 项 Node 测试及生产构建。构建仍报告工作区包大于 500 kB。 |
| 浏览器首次执行 | 14 PASS，列内向下移动用例达到超时，后续用例未运行。1440×1000 的视口未完整显示目标卡片，原辅助函数直接计算落点。 |
| 浏览器复测 | 拖拽辅助函数先将放置目标滚入视口，再计算坐标。套件 **35 PASS、0 FAIL、0 页面 JavaScript 错误**，包括新增的 F-01。 |

## F-01 观察结果

| 动作 | Owner | Editor | Viewer |
| --- | --- | --- | --- |
| Viewer 尝试把「确认看板验收标准」拖入空列，再刷新 | In Progress | In Progress | In Progress |
| Editor 实际拖入空列 | To Do | 发起移动 | To Do |
| Editor 拖回原列 | In Progress | In Progress | In Progress |

Viewer 显示「已同步 · 只读」。用例还检查三个会话的完整卡片顺序，移动和恢复后均无重复卡片。

## 报告可用摘要

On the local integrated DevCollab build, a Viewer attempted to drag a card into an empty column. The Owner and Editor still saw the card in its original column, and refreshing the Viewer session showed the same position. The Editor then moved the card successfully, and both observing sessions received the update. The Kanban browser suite passed 35 checks with zero page JavaScript errors. These results cover the tested Windows and Edge setup. Browser-level concurrent edits, six-session workload measurements, and hosted CI remain open.

## 原始证据

- [首次运行 JSON](kanban-before-scroll-fix.json)
- [复测 JSON](kanban.json)
- [Viewer 拖拽尝试并刷新后的画面](viewer-board.png)
