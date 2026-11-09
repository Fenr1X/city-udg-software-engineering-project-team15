# 团队已提交工作台账

> 核查日期：2026-10-13。依据远程全部分支的 Git 记录、代码差异与已提交测试材料；时间为 +08:00。`wly` 的实名吴凌云由用户确认；本轮只汇总已有提交的成员。

## 同步与分支边界

已执行 `git fetch origin` 与 `git pull --ff-only origin main`；main 返回 Already up to date。远程有 3 个分支，无标签。工作树仍在 main，成员分支仅拉取为远程跟踪引用，未合并应用代码。

| 分支 | 当前提交 | 关系与内容 |
| --- | --- | --- |
| main | `018a5f7fc2bce53264dfe5aee81ce6bc03ab1d3b` | 初始骨架与肖人元编辑器 |
| sprint1前端骨架 | `cbc4f81979b9604019bb37af70369b114c3d2d70` | 继承 main，再增加吴凌云前端框架；尚未合并 main |
| feat/member-f-sprint1-kanban-testing-plan | `2be8f18b41dccade1e090507c19a580e1df1cbb0` | 从 `74bbb17` 分叉；温尔轩看板与测试，未含后续编辑器/框架，尚未合并 main |

```text
74bbb17 肖人元：初始骨架
├─ 018a5f7 肖人元：基础编辑器（main）
│  └─ cbc4f81 吴凌云：前端框架（sprint1前端骨架）
└─ 00cb80d 温尔轩：三列看板
   └─ 2be8f18 温尔轩：测试材料（F 分支）
```

## 五次提交与归属

| 提交时间 | 作者 | 提交证据 | 工作内容 | 验证与边界 |
| --- | --- | --- | --- | --- |
| 2026-09-10 20:24:56 | 肖人元 | [74bbb17](https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15/commit/74bbb173dd59e6db701b6923e3c9bb7ede23e2c2) | 文档、前后端/协同工程及贡献、AI 契约、CI 模板 | 骨架不等于完整业务 |
| 2026-09-28 19:34:26 | 肖人元 | [018a5f7：提交sprint1，前端](https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15/commit/018a5f7fc2bce53264dfe5aee81ce6bc03ab1d3b) | Tiptap、路由、依赖与说明，共 5 个前端文件 | 有历史构建/浏览器摘要；US-206 前端部分完成 |
| 2026-09-29 11:04:09 | 吴凌云（wly） | [cbc4f81：前端骨架](https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15/commit/cbc4f81979b9604019bb37af70369b114c3d2d70) | 登录注册、API、Pinia、守卫、列表、新建、Mock；18 条路径 | 静态核查，独立运行与后端联调待验证 |
| 2026-09-30 00:03:04 | 温尔轩 | [00cb80d：三列看板](https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15/commit/00cb80d412095e32cc796fd39086745ec3268df7) | 看板、列/卡片组件、路由与锁文件，共 5 文件 | 示例 UI，无拖拽、CRUD、同步和持久化 |
| 2026-09-30 00:03:22 | 温尔轩 | [2be8f18：测试计划与记录](https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15/commit/2be8f18b41dccade1e090507c19a580e1df1cbb0) | 团队测试方法与 9 月 29 日看板观察，共 2 文档 | 看板 5 项 PASS；骨架加未提交改动的历史记录 |

## 文件与测试证据

main 源码可在本地查看。成员分支文件使用固定提交链接，避免把尚未合并的文件写作当前工作树交付：

- 吴凌云：[Login.vue](https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15/blob/cbc4f81979b9604019bb37af70369b114c3d2d70/code/frontend/src/pages/Login.vue)、[DocsList.vue](https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15/blob/cbc4f81979b9604019bb37af70369b114c3d2d70/code/frontend/src/pages/DocsList.vue)、[client.ts](https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15/blob/cbc4f81979b9604019bb37af70369b114c3d2d70/code/frontend/src/api/client.ts)、[mock.ts](https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15/blob/cbc4f81979b9604019bb37af70369b114c3d2d70/code/frontend/src/api/mock.ts)。
- 温尔轩：[KanbanBoard.vue](https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15/blob/00cb80d412095e32cc796fd39086745ec3268df7/code/frontend/src/pages/KanbanBoard.vue)、[原测试计划](https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15/blob/2be8f18b41dccade1e090507c19a580e1df1cbb0/docs/05-evaluation/test-plan.md)、[原测试记录](https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15/blob/2be8f18b41dccade1e090507c19a580e1df1cbb0/docs/05-evaluation/test-run-2026-09-29.md)。本地已[归档测试原文](../05-evaluation/test-run-2026-09-29.md)并添加来源说明。

## 需求与集成交接

吴凌云提供 TECH-101、US-101/102/201 的前端子范围；肖人元提供 US-206 的编辑子范围；温尔轩提供看板 UI 探索及 US-501 的测试材料子范围。原 S1 27 点不变，未按子范围折算 Done。

集成需统一 main 的 `/editor`、框架分支的 `/docs/:docId` 和看板分支的 `/board/demo`；框架看板列表项尚不能进入看板页面。合并时保留编辑器依赖、核对锁文件、接入 docId 正文，再验证实际业务。三种路由尚未在同一集成版本中通过验证。

## 时间与证据规则

肖人元三份个人记录继续覆盖 9 月 8–28 日，具体安排除 Git 节点外为回顾估计。吴凌云和温尔轩按 9 月 29–30 日实际提交登记；看板测试日期为原记录注明的 9 月 29 日，提交为 9 月 30 日，不混写或倒填。

本轮未重跑应用测试，没有合并代码或推送新文档。工时、会议、评审签字及实际燃尽无记录时不补造。详见[贡献](contributions.md)与[验证结果](../05-evaluation/results.md)。
