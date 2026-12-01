# 2026-11-22 实现补充（下方初稿保留历史）

当前实际结构以 `code/frontend/src/collab/boardYjs.ts` 为准。根共享类型为 `board: Y.Map`，其内包含 `meta: Y.Map`、`columns: Y.Array<Y.Map>`、`cards: Y.Map<Y.Map>`。下方是早期草案，字段和初始化逻辑需以代码核对。`assignee` 当前为自由文本，非账户 ID。非空列删除经确认后按有效 `columnId` 清理；并发移动按有效归属去重，页面对已初始化的零列看板不重新播种。

新增 `task-imports: Y.Map<boolean>` 保存确认导入回执。卡片可选 `sourceDocId`、`sourceTitle`、`importBatchId`；历史卡片无这些字段仍可使用。AI 卡片 ID 为 `ai-<batchId>-<candidateId>`。在单次本地 Yjs 事务内新增卡片、列引用和回执；同批次重试跳过已有回执，即使卡片后来删除也不复活。此事务是 CRDT 本地操作边界，不是跨客户端数据库串行事务，重复并发导入由稳定 ID/归属投影收敛。

候选草稿仅存 sessionStorage，绑定账号、目标看板和 24 小时期限；前往目标后仍需手动确认。负责人/截止日期保持空。来源链接指向当前文档，不是冻结原文片段；来源权限仍由文档接口校验。同步提示不是磁盘 ACK。自动化覆盖重复/并发导入、保留原卡片及人工修改、删除后重试、非法候选不部分写入；见[本次证据](../05-evaluation/evidence/2026-11-22/README.md)。

# 看板 Yjs 数据层设计文档（初稿）
> 关联用户故事：US-305、US-204、US-307

## 1. 背景与目标

现有 MVP 使用 Yjs + Hocuspocus 支持富文本实时协作。Sprint 1 开始新增看板文档类型，要求多人可实时查看和操作看板列与卡片。

本文档定义看板在前端与协同服务之间使用的 Yjs 数据模型、操作约束、同步方式和持久化边界。

## 2. 范围

本初稿覆盖：

- 看板 Yjs 文档结构
- 列与卡片的数据模型
- 前端读写操作规范
- Hocuspocus 同步与 viewer 只读
- SQLite 持久化边界
- 冲突处理策略
- 测试方案

本初稿不覆盖：AI 虚拟协作者、文档到看板任务生成、后端 REST 数据模型设计。

## 3. 总体架构

```text
BoardEditor.vue
    |
    v
Y.Doc
    |
    v
HocuspocusProvider
    |
    | WebSocket
    v
Hocuspocus server
    |
    | onAuthenticate
    v
Spring Boot /api/collab/authorize
    |
    v
SQLite: hocuspocus.sqlite
```

看板页面把 `Y.Doc` 作为唯一数据源。UI 通过 `observeDeep` 监听变化并重新渲染，不维护第二份业务状态。

## 4. Yjs 数据结构

### 4.1 根文档

每个看板对应一个独立的 `Y.Doc`，WebSocket 房间名使用看板 `docId`。

```ts
const ydoc = new Y.Doc()
const board = ydoc.getMap('board')
```

### 4.2 根字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `board.meta` | `Y.Map` | 看板元数据，如 `title`、`docId` |
| `board.columns` | `Y.Array<Y.Map>` | 列对象数组，数组顺序即列顺序 |
| `board.cards` | `Y.Map<Y.Map>` | 卡片对象映射，键为 `cardId` |

### 4.3 列对象

每个列是一个 `Y.Map`：

```ts
{
  id: string,
  title: string,
  cardIds: Y.Array<string>
}
```

字段说明：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `string` | 列 ID，使用 `crypto.randomUUID()` 生成 |
| `title` | `string` | 列名，例如“待办”“进行中”“已完成” |
| `cardIds` | `Y.Array<string>` | 当前列内卡片 ID 的顺序 |

### 4.4 卡片对象

卡片统一放在 `board.cards` 中：

```ts
{
  id: string,
  columnId: string,
  title: string,
  description: string,
  assignee: string | null,
  dueDate: string | null
}
```

字段说明：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `string` | 卡片 ID |
| `columnId` | `string` | 卡片当前所属列 |
| `title` | `string` | 卡片标题 |
| `description` | `string` | 卡片描述 |
| `assignee` | `string \| null` | 负责人 userId，可为空 |
| `dueDate` | `string \| null` | 截止日期，ISO 字符串，可为空 |

### 4.5 默认看板结构

新建看板时初始化三个默认列：

```ts
columns = [
  { id: 'todo', title: '待办', cardIds: [] },
  { id: 'doing', title: '进行中', cardIds: [] },
  { id: 'done', title: '已完成', cardIds: [] }
]
```

## 5. 读写操作

所有修改必须通过 `ydoc.transact` 完成，保证一次用户操作对应一个原子事务。

### 5.1 新增列

```ts
ydoc.transact(() => {
  columns.push([{
    id: newId(),
    title,
    cardIds: new Y.Array()
  }])
})
```

### 5.2 重命名列

```ts
ydoc.transact(() => {
  column.set('title', newTitle)
})
```

### 5.3 删除列

删除列时，卡片保留在 `board.cards` 中还是同步删除，需在评审时确定。初稿建议：删除列时同步删除该列卡片，减少孤儿数据。

### 5.4 新增卡片

```ts
ydoc.transact(() => {
  const card = new Y.Map({
    id,
    columnId,
    title,
    description: '',
    assignee: null,
    dueDate: null
  })
  board.cards.set(id, card)
  column.get('cardIds').push([id])
})
```

### 5.5 编辑卡片

```ts
ydoc.transact(() => {
  const card = board.cards.get(cardId)
  card.set('title', newTitle)
})
```

### 5.6 移动卡片

卡片移动包含列内排序和跨列移动：

```ts
ydoc.transact(() => {
  sourceColumn.cardIds.delete(sourceIndex, 1)
  targetColumn.cardIds.insert(targetIndex, [cardId])
  card.set('columnId', targetColumnId)
})
```

## 6. 前端集成

前端通过 `observeDeep` 监听根文档：

```ts
const updateView = () => {
  // 根据 columns 和 cards 重新渲染
}

ydoc.getMap('board').observeDeep(updateView)
```

看板页面不把列和卡片复制到 Vue reactive state，而是直接由 Yjs 数据驱动视图。

## 7. 同步与权限

### 7.1 连接

```ts
const provider = new HocuspocusProvider({
  url: 'ws://127.0.0.1:1234',
  name: boardDocId,
  document: ydoc,
  token: sessionStorage.getItem('AUTH_TOKEN')
})
```

### 7.2 鉴权

服务端在 `onAuthenticate` 中调用：

```http
GET /api/collab/authorize?docId=<boardDocId>
Authorization: Bearer <token>
```

返回的 `role` 决定是否只读：

```ts
connection.readOnly = data.role === 'viewer'
```

前端同时设置：

```ts
editable: role !== 'viewer'
```

## 8. 持久化

Hocuspocus 使用 SQLite 扩展保存 Yjs 文档状态：

```ts
createSQLite({
  database: process.env.SQLITE_DB || 'hocuspocus.sqlite'
})
```

看板数据层不额外创建后端 REST 持久化逻辑。刷新页面或重启协同服务后，Hocuspocus 从 SQLite 恢复 Yjs 状态。

## 9. 冲突处理

Yjs 自动处理文本和 Map 字段冲突。看板需要重点关注的是顺序移动：

- 列内排序：使用 `Y.Array` 插入和删除。
- 跨列移动：在同一个 `transact` 内完成删除与插入。
- 两个用户同时移动同一卡片时，Yjs 会合并为两种操作后的状态，可能需要后续策略定义“最后写入优先”还是“保留首次移动”。

初稿建议：MVP 阶段接受 Yjs 自动合并结果；若演示中出现明显异常，降级方案为冲突后重新按卡片 `columnId` 重建列顺序。

## 10. 测试方案

### 10.1 单元测试

使用内存 Yjs 实例验证：

- 默认三列初始化
- 新增、删除、重命名列
- 新增、编辑、删除卡片
- 列内排序
- 跨列移动
- 两个 Y.Doc 合并后状态一致

### 10.2 集成测试

验证：

- 两个 HocuspocusProvider 同步延迟
- viewer 只读
- 断线重连后状态恢复
- SQLite 重启后数据恢复

## 11. 待评审问题

1. 删除列时是否同步删除卡片。
2. 同卡片并发移动的最终一致性策略。
3. 是否需要在根文档增加 `version` 或 `schemaVersion`。
4. 是否保留卡片历史或删除后进入回收站。
5. 看板元数据中的 `updatedAt` 如何维护。
