# CS5351 小组成员每周工作记录

## 第 2 周（9 月 15 日—9 月 21 日）

- **姓名：** 孙瑞延
- **周次 / 日期：** 第 2 周，9 月 15 日—9 月 21 日
- **本周原本打算做什么：** 落地 `V3__doc_type_rbac.sql`，把文档 CRUD 和成员分配的权限校验补齐。
- **本周实际做了什么：**
  - 新增 `V3__doc_type_rbac.sql`：给 `doc_document` 加 `doc_type` 字段 + 索引，建 `sys_role` 角色-权限表并预置 owner/editor/viewer 三档权限码；
  - 对应新增 `SysRoleDO` / `SysRoleMapper` / `SysRoleService`，写 `PermissionService` 做 RBAC 权限校验（带 30 秒缓存，DB 不可用时回退到内置默认权限，保证基本行为不挂）；
  - 重构 `DocumentService` / `DocMemberService`，抽出 `findByDocId` / `findMember` / `listMembers` / `removeByDocId` 等可复用的查询方法，方便后续复用和测试；
  - 扩展 `DocController`：创建时支持 `docType`（默认 doc）、列表支持 `?type=` 过滤并返回 `docType`、新增重命名/更新元数据（PATCH）和删除（DELETE）；
  - 成员邀请改用 `PermissionService.hasPermission(role, "member.invite")` 做越权控制，并校验 role 只能是 editor/viewer。
- **现在做到哪一步：** 已完成；文档 CRUD、类型字段和成员 RBAC 都通了，但还没跟前端 A 联调，也还没写自动化测试。
- **怎么确认或找到成果：** `backend/src/main/resources/db/migration/V3__doc_type_rbac.sql`、`backend/src/main/java/com/example/collabdoc/service/PermissionService.java`、`controller/DocController.java`。
- **遇到的问题 / 需要哪个组员帮忙：** 权限表在没跑迁移时后端会走默认权限兜底，逻辑没问题但希望 B 帮忙在 Docker 环境里跑一遍 Flyway 确认脚本能过；前端列表页按 `type` 筛选的交互要和 A 对齐。
- **下周准备做什么：** 进入 Sprint 2，封装统一的大模型调用服务（OpenAI 兼容接口）和 Prompt 模板，为 AI 润色/翻译/总结/续写打底。
- **本周投入时间〔选填〕：** 未记录
