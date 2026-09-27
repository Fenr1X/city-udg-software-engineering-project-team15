# 数据模型(Data Model)

> Sprint 1 数据库评审后补 ER 图(可用 dbdiagram.io 截图入库)。以下为初版表清单(以 Flyway 迁移脚本为准)。

## 表清单

| 表 | 字段(要点) | 说明 |
|----|--------------|------|
| `sys_user` | id, user_id(唯一), password_hash, created_at | 用户 |
| `sys_session` | token(唯一), user_id, expired_at, revoked | 会话,可撤销 |
| `doc_document` | doc_id(唯一), title, **doc_type(doc/board)**, owner_id, created/updated_at | 文档元数据;类型自初版即建模 |
| `doc_member` | doc_id + user_id(唯一), role(owner/editor/viewer) | 成员与权限 |
| 看板数据 | 列/卡片存于 CRDT 文档(Y.Map/Y.Array),SQLite 持久化快照 | 结构定义见 [board-yjs-data-model.md](./board-yjs-data-model.md) |

## 设计要点

- 文档类型在 v1 即入模型(避免后续 ALTER + 回填);
- 看板属于结构化高频变更数据,走 CRDT 管道而非关系库,理由见 NFR-1 论证;
- 会话表支持撤销(revoked),支撑"登出即失效"。
