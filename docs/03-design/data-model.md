# 数据模型与一致性约束

> main 基线：2026-09-28；远程提交核查至 2026-09-30；整理：2026-10-13。下列为目标设计；后端尚无实体、迁移脚本或业务控制器；main 编辑正文仅在内存中，成员分支另有 Mock 元数据和示例卡片，均不是目标数据库实现。

## 关系视图

```mermaid
erDiagram
  SYS_USER ||--o{ SYS_SESSION : holds
  SYS_USER ||--o{ DOC_DOCUMENT : owns
  SYS_USER ||--o{ DOC_MEMBER : joins
  DOC_DOCUMENT ||--o{ DOC_MEMBER : grants
  DOC_DOCUMENT ||--o| COLLAB_STATE : maps
```

`COLLAB_STATE` 表示协同存储中的逻辑记录，不是跨 MySQL/SQLite 建立的物理外键。两侧使用稳定的 `doc_id` 对应，删除、备份和恢复需要应用层协调。

## 业务表（拟定）

| 表 | 字段 | 关键约束 |
| --- | --- | --- |
| sys_user | id、user_id、password_hash、created_at | id 主键；user_id 唯一且非空，需冻结大小写/空格规范；密码仅保存 BCrypt 哈希 |
| sys_session | id、token_hash、user_id、created_at、expired_at、revoked | token_hash 唯一；user_id 外键；过期或 revoked 必须拒绝；为用户会话查询建索引 |
| doc_document | doc_id、title、doc_type、owner_id、created_at、updated_at、deleted_at | doc_id 稳定主键；doc_type 仅 doc/board；title 非空；owner_id 引用用户；软删除后拒绝新访问 |
| doc_member | id、doc_id、user_id、role、created_at、updated_at | 唯一 (doc_id,user_id)；role 仅 owner/editor/viewer；文档与用户引用有效 |

原草案使用明文 `token` 列，本文建议保存不可逆摘要 `token_hash`，原始高熵 token 只在创建会话时返回；这是设计改进，尚未实现。会话过期判断使用服务端时间。字段长度、索引名称和 MySQL 版本兼容性须在第一版 Flyway 迁移中确定。

创建文档和 owner 成员记录在一个业务事务中完成。所有者字段与 owner 成员应一致；普通成员不能删除唯一 owner，转让所有权需要独立受控操作。禁止靠前端隐藏按钮维持约束。

## 协同正文与看板

富文本使用与 Tiptap 协作扩展匹配的 Yjs 文档结构，具体共享字段名在接入时固定。业务数据库只保存目录与权限，不另存一份会与 CRDT 竞争写入的“最新正文”。Hocuspocus SQLite 扩展负责的物理结构以锁定版本实现为准，本文不自造其表定义。

看板建议使用 `Y.Map` 保存列与卡片实体：

```text
board.schemaVersion = 1
board.columns[columnId] = { title, rank }
board.cards[cardId] = {
  title, description, acceptanceCriteria,
  assigneeUserId: null | userId,
  dueDate: null | YYYY-MM-DD,
  placement: { columnId, rank },
  source: null | { docId, excerpt, extractionId }
}
```

每张卡片只在 cards 中存一份；`placement` 作为单个值整体更新，避免列 ID 与排序键分别合并后构成无效组合。渲染时按 columnId 分组，再按 rank 与 cardId 稳定排序。Y.Array 可用于确有序列编辑需要的共享数据，但不在多个列数组中重复维护同一卡片的归属。

并发移动可能覆盖某人的移动意图；收敛不代表自动满足每个用户意图。需要验证同卡跨列移动、移动目标列被删除、同 rank、卡片删除与修改竞争等情况。删除列后指向缺失列的卡片拟进入显式“未归类”视图，由有权用户处理。Yjs 事务仅批量本地变更，不能当作跨客户端互斥锁。

## 生命周期示例

用户 U1 创建文档 D1 → 事务插入文档及 owner 成员 → U2 被邀请为 editor → 两人通过鉴权加入 D1 房间 → 协同更新进入存储 → 确认持久化后才提供相应保存状态。D1 删除时先拒绝新请求并通知活跃连接退出，再按保留策略清理协同状态；清理失败保留重试记录，不恢复已撤销的访问权。

从 D1 提取任务时，先生成候选和 extractionId，人工确认后写入目标看板。重复确认使用同一请求标识去重；来源文档被删除后仍保留必要来源说明，但不得借来源引用绕过访问控制。

## 数据验证与迁移计划

1. D/B 建立 Flyway 初始迁移，验证空库建表、重复执行、唯一约束及事务回滚。
2. E 验证协同存储的正常恢复、重启恢复和失败报告，记录配置与保存窗口。
3. F/D 测试文档删除与快照清理的幂等性、恢复时业务记录和协同状态的对应关系。
4. E/F 用两个客户端并发移动同一卡片，验证最终仅有一个位置、排序确定、无悬空内容消失。

所有示例 ID 仅用于解释设计，不是实际测试数据或生产记录。

## 成员分支中的现有数据

| 来源 | 已有数据结构/保存位置 | 与目标模型的区别 |
| --- | --- | --- |
| 吴凌云 `api/mock.ts` | localStorage `MOCK_DB` 保存演示用户和 doc/board 资源；认证 token 另存本地 | 演示密码明文、token 可推导，未实现安全会话或成员隔离；不能充当 sys_user/sys_session 的真实实现 |
| 吴凌云 `DocsList.vue` / 编辑器 | 资源类型、标题、更新时间与角色展示；docId 传入编辑器 | 目录数据与正文分离，但正文没有加载/保存；资源刷新可见不等于恢复编辑内容 |
| 温尔轩 `KanbanBoard.vue` | 常量列及三张示例卡片，按列显示数量 | 无 Yjs、服务端存储或真实任务写入；刷新重现常量不能证明持久化 |

上述结构可用于页面开发与接口讨论。正式集成仍需冻结文档 ID、owner/成员、正文存储和看板 placement 的契约；不能把两种演示存储直接作为已落地的目标模型。
