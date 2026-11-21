# 实现数据模型与一致性边界

更新：2026-11-21。依据实际 Flyway、实体和 Yjs 代码。早期 `sys_session/token_hash/软删除` 是草案，当前没有这些表或完整能力。

| 存储 | 实体及字段 | 约束/用途 |
| --- | --- | --- |
| H2/MySQL | sys_user：id、username、password、email/nickname/avatar、时间戳 | id 数字主键，username 唯一，password 为 BCrypt 哈希 |
| H2/MySQL | doc_document：id、doc_id、title、doc_type、owner_id、时间戳 | doc_id 唯一业务 ID/WS 房间；doc_type 为 doc/board；关系主键为 id |
| H2/MySQL | doc_member：id、doc_id、user_id、role、created_at | 此 doc_id 是 doc_document.id；(doc_id,user_id) 唯一；owner/editor/viewer |
| Java 进程内 | token 黑名单及过期时间 | 登出时撤销、定期清理；不是持久化会话表，进程重启后的黑名单保留未保证 |
| SQLite | Hocuspocus 按房间存 Y.Doc 二进制状态 | 富文本 fragment 或看板共享类型；不是每张卡片一行关系记录 |

JWT 自包含身份及期限，后端验证签名/到期/黑名单。浏览器用户名 `userId` 和数字 `accountId` 分开；邀请以数字 ID 请求。业务 API 把路径 UUID 解析为关系主键再查成员。owner 不允许经普通成员接口降权或移除；移除不存在成员返回 404。

看板模型由 E 的[共享数据文档](board-yjs-data-model.md)和 `src/collab/boardYjs.ts` 定义，列、卡片均有稳定 ID。标题、描述、负责人文本、截止日期、当前列及排序引用属于共享内容；来源字段仅为模型预留，尚无纪要提取链路。初始化以共享标记避免双端重复种子；删除到零列/零卡片后不会重新填演示数据。

并发移动可能保留旧引用；展示选择当前归属并消重。删除卡片清理所有列引用；删除列只级联当前归属的卡片。数据层测试覆盖并发移动/删除的指定交错，不宣称穷举所有状态。真实账户分配、通知、审计日志与任务审批不在现有模型中。

资源删除清理关系成员，但 SQLite 快照没有关系外键；跨库垃圾回收、备份原子性与事故恢复待补。`updated_at` 属于业务元数据，不能直接视作正文最后保存时间。MySQL 的 `V2` 演示种子不用于 standalone；本地需自行注册，不假设 alice 等账号必然存在。
