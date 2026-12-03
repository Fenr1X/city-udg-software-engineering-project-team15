# CS5351 小组成员每周工作记录

## 第 4 周（9 月 29 日—10 月 5 日）

- **姓名：** 孙瑞延（后端业务逻辑与大模型 Agent 架构师）
- **周次 / 日期：** 第 4 周，9 月 29 日—10 月 5 日
- **本周原本打算做什么：** Sprint 1 收尾：把文档主链路走通，配合前端联调，整理 Review 和 Sprint 2 计划。
- **本周实际做了什么：**
    - 用 Postman 把「注册 → 登录 → 建文档（doc/board 两种类型）→ 列表 → 重命名 → 邀请 viewer → viewer 越权被拒」这条链路手工走了一遍，修了两个字段返回不一致的问题；
    - 和 A 对了一遍列表接口的 `docType` 字段和 `?type=` 参数，A 那边开始按类型筛选；
    - 整理 Sprint 1 自己这部分的完成项：V1 建表脚本（与 B 结对）、权限校验接入、文档 CRUD、成员权限；
    - 参加 Sprint 1 Review，认领 Sprint 2 的「大模型调用服务 + Agent SSE 接口」，先定 LLM 走 OpenAI 兼容接口。
- **现在做到哪一步：** 已完成 Sprint 1 自己负责的部分；文档类型和权限都通了，AI 相关还没开始。
- **怎么确认或找到成果：** `code/backend/.../controller/DocController.java`、`service/PermissionService.java`、`db/migration/V1__init.sql`；Sprint 1 走查记录（小组群）；没有自动化测试，只有手工走查。
- **遇到的问题 / 需要哪个组员帮忙：** 需要 B 在 Docker 环境跑通 V1 迁移，确认 `doc_type` 默认值对老数据没问题；Sprint 2 需要确认用哪家大模型的兼容网关、Key 由谁提供。
- **下周准备做什么：** Sprint 2 开工：加 LLM 配置（环境变量注入 Key），封装 `LlmService`，先把非流式的 `chat` 打通。
- **本周投入时间〔选填〕：** 未记录
