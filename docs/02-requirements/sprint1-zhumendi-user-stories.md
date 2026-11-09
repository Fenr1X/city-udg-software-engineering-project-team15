# Sprint 1 个人开发用户故事（zhumendi）

> 成员：zhumendi，Scrum 角色：Developer。  
> 本文档只记录 zhumendi 本人在 Sprint 1 承担的开发内容，不包含小组其他成员的任务记录或团队汇总。

## US-110 看板 CRDT 数据结构与验证 Demo

### 用户故事

作为开发人员，我想要设计并验证看板的 Y.Map / Y.Array CRDT 数据结构，以便看板多人操作能够自动合并冲突。

### 验收标准

- [ ] 看板 `Y.Doc` 初始化后默认生成三列。
- [ ] 列使用 `Y.Array` 描述，卡片使用 `Y.Map` 描述。
- [ ] 新增、编辑、删除列和卡片均通过 `transact` 完成。
- [ ] 卡片支持列内排序和跨列移动。
- [ ] 两个浏览器窗口使用同一 `docId` 时，看板数据保持一致。
- [ ] 并发新增卡片时，双方数据均能保留。

### 故事点与负责人

- 估点：3
- 负责人：zhumendi

### 依赖

- Node.js + Hocuspocus 协同服务。
- Yjs 前端依赖。

## TECH-103 协同服务骨架

### 用户故事

作为开发人员，我想要搭建可运行的 Node.js + Hocuspocus 协同服务骨架，以便统一承载富文本和看板的 CRDT 实时同步。

### 验收标准

- [ ] `npm run dev` 可启动，监听 `ws://127.0.0.1:1234`。
- [ ] 服务端配置 SQLite 扩展。
- [ ] 客户端连接时具备基础鉴权入口。
- [ ] 重启协同服务后 CRDT 文档状态可恢复。

### 故事点与负责人

- 估点：2
- 负责人：zhumendi

### 依赖

- `@hocuspocus/server`
- `@hocuspocus/extension-sqlite`
