# 成员贡献与证据

> 远程核查与整理：2026-10-13；提交证据覆盖至 2026-09-30。按用户确认将 Git 作者 `wly` 记为吴凌云；本轮只汇总已有提交的三位成员，未提交成员暂不纳入。工时与贡献比例未核定。

## 已提交成员总览

| 成员 | 对应职责 | 可确认产出 | 提交与位置 | 验证状态 |
| --- | --- | --- | --- | --- |
| 肖人元 | C：编辑器；初始工程整理 | 工程/文档骨架；基础编辑器、路由、依赖和说明 | `74bbb17`、`018a5f7`，main | 有历史构建与浏览器摘要；保存及协同未完成 |
| 吴凌云（wly） | 前端框架与页面，按产出对应 A 职责 | 登录注册、API、Pinia、守卫、资源列表、新建弹窗、Mock、公共页头 | `cbc4f81`，`sprint1前端骨架`，未合并 main | 代码已提交；静态核查，待运行/后端联调验证 |
| 温尔轩 | F：看板与测试 | 三列示例看板、组件、团队测试方法与执行记录 | `00cb80d`、`2be8f18`，F 分支，未合并 main | 9 月 29 日记录 5 项 PASS，9 月 30 日归档；仅覆盖示例 UI |

完整提交时间、分支关系与文件证据见[团队工作台账](team-work-log.md)。代码存在、历史验证和正式验收分别记录，不把继承的代码重复计为新作者贡献。

## 肖人元的可追溯交付

9 月 10 日提交 `74bbb17`，初始化文档、Vue/Vite 前端、Spring Boot 后端、Hocuspocus 协同骨架及贡献、AI 契约和 CI 模板。此项归属指初始骨架提交，不代表实现各角色的完整业务。

提交：[018a5f7 — 提交sprint1，前端](https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15/commit/018a5f7fc2bce53264dfe5aee81ce6bc03ab1d3b)，2026-09-28 19:34:26 +08:00，作者肖人元。

| 文件 | 贡献内容 |
| --- | --- |
| [TiptapEditor.vue](../../code/frontend/src/pages/TiptapEditor.vue) | 编辑器创建、格式工具栏、输入规则接入、字符统计、状态更新和资源释放 |
| [router/index.ts](../../code/frontend/src/router/index.ts) | `/editor` 页面与首页重定向 |
| [package.json](../../code/frontend/package.json) | Tiptap 依赖声明 |
| [package-lock.json](../../code/frontend/package-lock.json) | 配套依赖锁定 |
| [前端 README](../../code/frontend/README.md) | 功能边界与启动/构建说明 |

可确认基础编辑子范围已交付，构建与若干浏览器操作有历史验证摘要。保存和协同不属于该提交成果，不能据此申报整个 US-206 的 5 点或 US-202 的 4 点。

## 吴凌云：前端框架与业务页面

9 月 29 日提交 [cbc4f81 — 前端骨架](https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15/commit/cbc4f81979b9604019bb37af70369b114c3d2d70)，继承 `018a5f7`；编辑器已有能力仍归肖人元。本次改动 18 条路径，其中 17 条在 `code/frontend`（含删除旧 Home 页面），另有根目录锁文件。

| 工作部分 | 具体内容与源码位置 |
| --- | --- |
| 登录与注册 | `pages/Login.vue`：模式切换、空账号和注册密码长度检查、提交状态、错误提示、注册后登录 |
| 会话与公共导航 | `stores/auth.ts`、`components/AppHeader.vue`：Pinia、localStorage token、用户展示、退出及本地清理 |
| 接口层 | `api/client.ts`、`auth.ts`、`docs.ts`、`board.ts`：Axios、Bearer 注入、非登录/注册接口 401 处理、错误归一化、接口封装与看板占位 |
| 路由 | `/login`、`/` 列表、`/docs/:docId`；按 token 是否存在进行导航守卫 |
| 资源列表 | `pages/DocsList.vue`：文档/看板筛选、更新时间排序、自有/分享徽标、新建弹窗、加载/错误/空状态 |
| 开发辅助 | `api/mock.ts`：开发模式本地 Mock；`vite.config.js`：API 代理/基址；入口、样式及说明整理 |
| 编辑器接入 | `TiptapEditor.vue` 新增可选 `docId` 属性，尚未按 ID 加载或保存正文 |

Mock 将演示账号与资源保存在 localStorage，没有真实会话撤销、到期或成员隔离；其明文演示密码和可推导 token 不能作为安全实现。看板列表项不能打开，`board.ts` 仅是接口占位。本轮确认代码内容，未取得独立运行或后端联调通过记录，US-101/102/201 只能记为前端部分完成。

## 温尔轩：看板演示与团队测试

9 月 30 日提交 [00cb80d — 三列看板 UI](https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15/commit/00cb80d412095e32cc796fd39086745ec3268df7) 与 [2be8f18 — 测试计划与记录](https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15/commit/2be8f18b41dccade1e090507c19a580e1df1cbb0)。

| 工作部分 | 可核查内容 |
| --- | --- |
| 页面与组件 | `KanbanBoard.vue`、`components/kanban/KanbanColumn.vue`、`KanbanCard.vue`，列/卡片拆分，窄屏纵排 |
| 演示入口 | `/board/demo`：To Do 2 张、In Progress 1 张、Done 0 张；计数、空状态、“示例数据 · 非真实进度”标识 |
| 工程文件 | 路由及前端锁文件；代码提交共 5 文件 |
| 测试方法 | 正常与关键异常流程；记录版本、环境、步骤、实际结果；区分 PASS/FAIL/Blocked/Not run |
| 执行证据 | [9 月 29 日测试记录](../05-evaluation/test-run-2026-09-29.md)：三列、空列、窄屏、直达刷新、构建共 5 项通过，保留首次构建受限失败和重跑结果 |

看板使用常量示例数据，没有拖拽、增删改、持久化、权限或多人同步。被测对象为 `74bbb17` 加当时未提交的看板等改动，不是本轮对 `2be8f18` 的重测。F 分支未包含后续编辑器，其原记录的“编辑器无入口/Blocked”只适用于当时该分支。

看板探索不在原 S1 27 点清单内，本轮记录产出，不追加点数，也不据此将 S2 的看板业务故事记为 Done。

## 肖人元的三周工作记录

- [9 月 8–14 日](weekly-records/2026-09-08_09-14.md)：需求拆分、阅读骨架与接入准备。
- [9 月 15–21 日](weekly-records/2026-09-15_09-21.md)：基础编辑器、工具栏和交互开发。
- [9 月 22–28 日](weekly-records/2026-09-22_09-28.md)：迁移范围清理、验证、说明与提交。

三份记录按实际成果回顾重建阶段顺序，具体开发日期为估计。前两周没有独立个人提交，不能把最终提交日期反推成逐日开发证据；工时均未记录。

吴凌云 9 月 29 日和温尔轩 9 月 30 日的提交单独列入团队台账，不倒填进 9 月 8–28 日的个人记录。

## 相对贡献计算规则

本轮不填写百分比，也不默认六人均等。后续由成员提交带链接的代码/文档、测试、评审、会议组织和问题解决记录，团队核对重复归属后确定一致的计量口径。若采用验收故事点，先明确协作故事的分配规则，只对完成全部 AC 的故事计分，再用个人已确认份额除以团队已确认总量。分母缺失时不能给出可信比例。

## AI 辅助与人工责任

代码迁移、范围检查和本轮文档整理使用了 AI 辅助。AI 产出仍需成员通读与确认；生成文档不能当作独立测试或实际会议证据。本轮整理时间为 2026-10-13，不计入 9 月个人开发工时。实际 PR 链接、owner 评审意见与接受结论尚未提供，不能填写为已完成。
