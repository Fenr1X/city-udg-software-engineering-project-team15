# API Spec 最终核对版（后端）

> 负责人：B ｜ 第 11 周接口文档核对产出，第 12 周补齐未实现接口后同步
> 第 9—12 周追加：D（AI 网关 / 待办提取 / 权限事件 / 内部接口），见 2.17—2.25
> 历史核对基准：B/D 接口清单；2026-11-27 已按整合代码 `7d291a8` 补 PATCH、兼容成员、peer 及权限通知。各历史测试仅适用于对应版本。
> 用途：作为 Apifox 的同步源；Apifox 中不得出现本文件之外的“已实现”接口。

## 1. 通用约定

| 项 | 约定 |
|----|------|
| Base URL | `http://localhost:8080`（Docker Compose）/ 部署时由网关或环境变量决定 |
| 认证方式 | `Authorization: Bearer <JWT>`，登录/注册接口除外 |
| 内容类型 | `application/json; charset=UTF-8` |
| 成功结构 | `{ "code": 0, "message": "success", "data": ..., "timestamp": "yyyy-MM-dd HH:mm:ss" }` |
| 失败结构 | `{ "code": 1004, "message": "令牌无效", "data": null, "path": "/api/users/me", "timestamp": "..." }` |
| 空字段 | `data` 为空时不输出（`@JsonInclude(NON_NULL)`） |
| 时间格式 | `LocalDateTime` 统一序列化为 `yyyy-MM-dd HH:mm:ss`（`JacksonConfig`） |
| 协同鉴权回调 | 成功时直接返回 `CollabAuthResponse`，**不包** `ApiResponse` 外壳 |
| 文档路径参数 | `{docId}` 为业务唯一键 `doc_document.doc_id`（如 `doc-demo-001`），不是自增主键 |

### 错误码与 HTTP 状态映射

| 业务码 | 含义 | HTTP |
|--------|------|------|
| 0 | 成功 | 200 |
| 400 | 请求参数错误 / 校验失败 | 400 |
| 401 | 未登录或登录已过期 | 401 |
| 403 | 无权限访问 | 403 |
| 404 | 资源不存在 | 404 |
| 429 | 请求过于频繁 | 429 |
| 500 | 服务器内部错误 | 500 |
| 1001 | 用户名已存在 | 409 |
| 1002 | 用户名或密码错误 | 401 |
| 1003 | 密码至少 6 位 | 400（保留码，当前由参数校验返回 400） |
| 1004 | 令牌无效 | 401 |
| 1005 | 令牌已过期 | 401 |
| 1006 | 令牌已撤销 | 401 |
| 1007 | 刷新令牌无效或已撤销 | 400（保留码，当前未使用） |
| 1101 | 您不是该文档的成员 | 403 |
| 1102 | 角色权限不足 | 403 |
| 1201 | 大模型服务未配置（未设置 LLM_API_KEY） | 200（业务码） |
| 1202 | 调用大模型失败 | 200（业务码） |
| 1301 | 待办不存在或不属于该文档 | 404 |
| 1302 | 待办状态非法 | 400 |

## 2. 已实现接口（保留原 2.1—2.25 编号，追加集成接口）

### 2.1 注册

- `POST /api/auth/register`
- 认证：无
- 请求体：

| 字段 | 类型 | 必填 | 约束 |
|------|------|------|------|
| username | string | 是 | 3–32 位，全局唯一 |
| password | string | 是 | 6–64 位，BCrypt 入库 |
| email | string | 否 | 邮箱 |

```json
{ "username": "alice", "password": "Demo@123456", "email": "alice@demo.local" }
```

- 成功 `data`：`{ "token": "<jwt>", "expiresIn": 604800, "tokenType": "Bearer" }`
- 失败：1001（用户名已存在，409）、400（参数校验失败，含密码不足 6 位）

### 2.2 登录

- `POST /api/auth/login`
- 认证：无
- 请求体：`{ "username": "alice", "password": "Demo@123456" }`
- 成功 `data`：`{ "token": "<jwt>", "expiresIn": 604800, "tokenType": "Bearer" }`
- 失败：1002（用户名或密码错误，401）、400（参数缺失）

### 2.3 登出

- `POST /api/auth/logout`
- 认证：`Authorization: Bearer <JWT>`
- 请求体：无
- 行为：将当前 Token 的 `jti` 写入撤销名单；重复登出幂等
- 成功：`{ "code": 0, "message": "success" }`
- 失败：401（未携带或 Token 非法）

### 2.4 当前用户信息

- `GET /api/users/me`
- 认证：`Authorization: Bearer <JWT>`
- 成功 `data`：

```json
{
  "id": 1,
  "username": "alice",
  "email": "alice@demo.local",
  "nickname": "Alice",
  "avatar": null,
  "createdAt": "2026-11-17 15:00:00"
}
```

- 失败：401（未登录 / Token 无效 / 过期 / 已撤销）、404（用户不存在）

### 2.5 更新当前用户资料

- `PUT /api/users/me`
- 认证：`Authorization: Bearer <JWT>`
- 请求体（字段均可选，`null` 表示不修改）：

| 字段 | 类型 | 约束 |
|------|------|------|
| nickname | string | 非空，≤64 |
| email | string | 邮箱格式，≤128 |
| avatar | string | ≤512 |

- 成功 `data`：同 2.4 的用户信息
- 失败：401、400（昵称为空 / 校验失败）

### 2.6 最近协作文档

- `GET /api/users/me/history?limit=10`
- 认证：`Authorization: Bearer <JWT>`
- 参数：`limit` 默认 10，范围 1–50
- 成功 `data`：`DocDTO` 数组（按更新时间倒序），字段见 2.9
- 失败：401

### 2.7 协同服务鉴权回调（内部接口）

- `GET /api/collab/authorize?docId=doc-demo-001`
- 认证：
  - `X-Collab-Internal-Key: <COLLAB_INTERNAL_KEY>`（必须）
  - `Authorization: Bearer <用户 JWT>`（必须）
- 调用方：协同服务握手、逐消息及空闲重验；不向浏览器提供内部 key
- 成功响应（直接返回，无 `ApiResponse` 外壳）：

```json
{
  "userId": 2,
  "username": "bob",
  "role": "editor",
  "docId": "doc-demo-001",
  "allowed": true,
  "readOnly": false
}
```

| 场景 | role | allowed | readOnly |
|------|------|---------|----------|
| owner | owner | true | false |
| editor | editor | true | false |
| viewer | viewer | true | true |
| 非成员 | null | false | true |
| 文档不存在 | null | false | true |

- 失败：403（内部密钥缺失/错误）、401（用户 Token 缺失/无效/过期/已撤销）

### 2.8 创建文档

- `POST /api/docs`
- 认证：`Authorization: Bearer <JWT>`
- 请求体：

| 字段 | 类型 | 必填 | 约束 |
|------|------|------|------|
| title | string | 是 | 1–255 |
| docType | string | 否 | `doc` / `board`，默认 `doc` |

- 行为：创建文档并自动写入 owner 成员关系；`docId` 由服务端生成（`doc-` + UUID）
- 成功 `data`：`DocDTO`，`role` 为 `owner`
- 失败：401、400（标题为空 / 类型非法）

### 2.9 文档列表

- `GET /api/docs?type=doc&page=1&size=20`
- 认证：`Authorization: Bearer <JWT>`
- 参数：`type` 可选（`doc` / `board`）；`page` ≥1；`size` 1–100
- 范围：我创建的 + 分享给我的（`doc_member` 中所有角色）
- 成功 `data`：

```json
{
  "records": [
    {
      "docId": "doc-demo-001",
      "title": "演示文档：周会纪要",
      "docType": "doc",
      "ownerId": 1,
      "role": "editor",
      "createdAt": "2026-11-17 15:00:00",
      "updatedAt": "2026-11-18 09:30:00"
    }
  ],
  "total": 1,
  "page": 1,
  "size": 20
}
```

- 失败：401、400（类型非法）

### 2.10 文档详情

- `GET /api/docs/{docId}`
- 认证：`Authorization: Bearer <JWT>`
- 权限：文档任意成员（owner / editor / viewer）
- 成功 `data`：`DocDTO`（含当前用户 `role`/兼容 `myRole`，以及 wsUrl/room）
- 失败：401、403（1101 非成员；文档不存在时按 fail-closed 返回 403）

### 2.11 重命名文档

- `PUT /api/docs/{docId}`（仅 owner）；兼容 `PATCH /api/docs/{docId}`（owner/editor）
- 认证：`Authorization: Bearer <JWT>`
- 权限：PUT 仅 owner；PATCH 为 owner/editor
- 请求体：`{ "title": "新标题" }`（1–255）
- 成功 `data`：`DocDTO`
- 失败：401、403（1102 角色不足）、400（标题为空）

### 2.12 删除文档

- `DELETE /api/docs/{docId}`
- 认证：`Authorization: Bearer <JWT>`
- 权限：仅 owner；同时删除 `doc_member` 和关系库 `doc_task`，不保证 SQLite 跨库原子清理
- 成功：`{ "code": 0, "message": "success" }`
- 失败：401、403

### 2.13 成员列表

- `GET /api/docs/{docId}/members`
- 认证：`Authorization: Bearer <JWT>`
- 权限：任意成员
- 成功 `data`：

```json
[
  { "userId": 1, "username": "alice", "nickname": "Alice", "role": "owner" },
  { "userId": 2, "username": "bob", "nickname": "Bob", "role": "editor" },
  { "userId": 3, "username": "carol", "nickname": "Carol", "role": "viewer" }
]
```

- 排序：owner → editor → viewer
- 失败：401、403

### 2.14 添加成员

- `POST /api/docs/{docId}/members`
- 认证：`Authorization: Bearer <JWT>`
- 权限：仅 owner
- 请求体：

| 字段 | 类型 | 必填 | 约束 |
|------|------|------|------|
| username | string | 与 userId 二选一 | 已存在用户名；已是成员时报错 |
| userId | long | 与 username 二选一 | 兼容既有前端，添加或更新普通成员角色；owner 受保护 |
| role | string | 否 | `editor` / `viewer`，默认 `viewer` |

- 成功 `data`：`{ "userId": 4, "username": "dave", "nickname": "Dave", "role": "viewer" }`
- 失败：401、403（1102）、404（用户不存在）、400（该用户已是成员 / 角色非法 / 试图授予 owner）

### 2.15 修改成员角色

- `PUT /api/docs/{docId}/members/{userId}`
- 认证：`Authorization: Bearer <JWT>`
- 权限：仅 owner
- 请求体：`{ "role": "editor" }`（`editor` / `viewer`）
- 成功：`{ "code": 0, "message": "success" }`
- 失败：401、403、404（成员不存在）、403（不能修改 owner 角色）、400（角色非法）

### 2.16 移除成员

- `DELETE /api/docs/{docId}/members/{userId}`
- 认证：`Authorization: Bearer <JWT>`
- 权限：仅 owner
- 成功：`{ "code": 0, "message": "success" }`
- 失败：401、403、404（成员不存在）、403（不能移除 owner）

### 2.17 AI 处理（非流式）

- `POST /api/agent/run`
- 认证：`Authorization: Bearer <JWT>`
- 请求体：`{ "docId": "doc-...", "action": "polish|translate|summarize|continue|instruction|tasks", "text": "...", "targetLang": "英文", "instruction": "可选指令" }`
- 权限：来源 doc 的 owner/editor；instruction/tasks 仅 owner。docId 必填≤64，text 为 1–20000 字符，instruction 动作需 1–2000 字符指令。board、viewer 与非成员拒绝。run/stream 只返回内容，原确认写入由浏览器执行。
  （`targetLang` 仅 `translate` 需要，缺省为英文）
- 成功：`{ "code": 0, "data": { "action": "polish", "result": "润色后的文本" } }`
- 失败：400（action 非法 / text 为空）、1201（未配置 `LLM_API_KEY`）、1202（上游调用失败）

### 2.18 AI 处理（SSE 流式）

- `POST /api/agent/stream`
- 认证：`Authorization: Bearer <JWT>`
- 请求体和角色约束同 2.17。
- 响应：`text/event-stream`；事件名 `delta`（增量文本），结束事件 `done`，异常事件 `error`
- 说明：建立流之前先校验配置，未配置 Key 时直接返回 1201，不会出现“已 200 再报错”

### 2.19 从文档正文提取待办

- `POST /api/docs/{docId}/todos/extract`
- 认证：`Authorization: Bearer <JWT>`
- 权限：owner / editor（viewer 只读，不可提取）
- 请求体：`{ "content": "文档正文，≤20000 字" }`
  （正文存在 CRDT 中，关系库无正文列，由前端把当前内容一起提交）
- 成功：`{ "code": 0, "data": { "docId": "...", "mode": "llm|rule", "created": [...], "skipped": 0, "total": 3 } }`
- 说明：配置 `LLM_API_KEY` 时走模型抽取；未配置或模型返回不可解析时自动回退规则匹配（`- [ ]` / `TODO:` / `待办:`），`mode` 标明实际路径
- 幂等：同一文档内标题唯一，重复提取跳过已存在项并在 `skipped` 计数
- 失败：400、403、404、1101/1102

### 2.20 待办列表

- `GET /api/docs/{docId}/todos`
- 认证：`Authorization: Bearer <JWT>`
- 权限：任意成员（含 viewer）
- 成功：`{ "code": 0, "data": [ { "id": 1, "title": "...", "assignee": "alice", "dueDate": "2026-11-30", "status": "todo", "source": "llm" } ] }`

### 2.21 更新待办状态

- `PUT /api/docs/{docId}/todos/{taskId}`
- 认证：`Authorization: Bearer <JWT>`
- 权限：owner / editor
- 请求体：`{ "status": "todo|doing|done" }`
- 成功：`{ "code": 0, "data": { ... } }`
- 失败：400（状态非法）、404（待办不存在或不属于该文档，码 1301）

### 2.22 删除待办

- `DELETE /api/docs/{docId}/todos/{taskId}`
- 认证：`Authorization: Bearer <JWT>`
- 权限：owner / editor
- 成功：`{ "code": 0, "message": "success" }`
- 失败：403、404（码 1301）

### 2.23 权限变更事件订阅（SSE）

- `GET /api/events/permissions?token=<JWT>`
- 认证：浏览器 `EventSource` 不能自定义请求头，故支持 `?token=`；用 fetch 读流时可改用 `Authorization` 头
- 成功：`text/event-stream`
  - 首帧：`event: connected`，`data: {"userId":7}`
  - 变更：`event: permission-changed`，`data: {"type":"GRANTED|UPDATED|REVOKED|DOC_DELETED","docId":"doc-xxx","role":"editor","userId":7,"operatorId":1,"changedAt":"..."}`
- 说明：连接最长 30 分钟，超时由前端重连；同一用户多标签页各占一条连接
- 失败：401（无 token / token 无效）、1006（已登出撤销）

### 2.24 文档权限快照（内部接口）

- `GET /api/internal/collab/permissions?docId={docId}`
- 认证：`X-Collab-Internal-Key: <COLLAB_INTERNAL_KEY>`（**不需要**用户 JWT）
- 用途：协同服务在成员角色变化后刷新房间内在线连接的读写权限
- 成功：`{ "code": 0, "data": { "docId": "...", "docPrimaryId": 1, "members": [ { "userId": 7, "role": "editor" } ], "generatedAt": "..." } }`
- 失败：403（缺密钥 / 密钥错误 / 服务端未配置密钥）、404（文档不存在）

### 2.25 内部健康检查

- `GET /api/internal/collab/health`
- 认证：`X-Collab-Internal-Key`
- 成功：`{ "code": 0, "data": { "status": "up", "sseSubscribers": 0, "time": "..." } }`
- 说明：联调时用来确认密钥配置正确、SSE 订阅数符合预期

### 2.26 AI 虚拟协作者生成（业务后端内部接口）

- `POST /api/collab/virtual-peer/generate`
- 必须同时携带 `X-Collab-Internal-Key` 与来源 doc 的 owner Bearer token；viewer/editor/非成员及 board 拒绝。
- JSON：`{"docId":"doc-...","text":"当前正文（最多20000字符）","instruction":"1–2000字符指令"}`。成功为 `ApiResponse<String>`，只生成正文，不修改 Yjs。

### 2.27 peer HTTP 写入（协同进程，独立端口）

- `POST http://127.0.0.1:1235/virtual-peer`；Vite 开发代理路径 `/collab/virtual-peer`。
- 头：`Authorization: Bearer <owner token>`；JSON：`{"docId":"...","instruction":"..."}`，docId 最长128，指令1–2000，请求体≤64 KiB。
- 独立 Provider 读取默认富文本 fragment，再调用 2.26 并以纯文本段落追加；当前复用触发 owner token。成功原始 JSON `{"generated":"...","length":123}`，不包 ApiResponse。
- 同文档互斥/总并发4，超额409；总任务30秒，超时504，客户端断开取消，finally 清理。成功等待 server SyncStatus ACK；ACK≠SQLite flush，写入后取消不保证回滚。
- 生成中撤权、真实并发409和异常恢复尚未端到端验证；未形成独立受限 AI 身份。

## 3. 未实现接口（不得在 Apifox 标为已实现）

| 接口 | 来源 | 状态 |
|------|------|------|
| `POST /api/auth/refresh` | 早期周报的双令牌方案 | 未实现；当前为单令牌 7 天，无刷新接口（设计选择） |
| 看板列/卡片 REST 读写 | US-301~307 | 不设 REST 接口；看板数据存于 CRDT（Yjs / SQLite），经协同服务同步 |


## 4. 核对结论

1. **历史编号 2.1—2.25 保留**，整合新增 PATCH、peer 生成/写入接口及协同 HTTP 权限通知；不以章节数推导实际路由数。文档与成员接口的 `{docId}` 均为业务键，`@RequireRole` 切面支持数字主键与业务键两种解析。
2. **统一响应结构核对通过**：除协同鉴权回调和流式响应外，普通业务 Controller 返回 `ApiResponse<T>`；异常统一经 `GlobalExceptionHandler`；401/403 由 `JwtAuthenticationEntryPoint` / `JwtAccessDeniedHandler` 输出同结构 JSON。
3. **错误码核对通过**：`ErrorCode` 与 `GlobalExceptionHandler.mapStatus` 一一对应；1007 为预留码，无接口使用。
4. **字段核对通过**：`TokenResponse` 为 `token / expiresIn / tokenType`；`UserInfoDTO` 不含密码字段；`CollabAuthResponse` 为 6 字段；`DocDTO` 保留 `role`/兼容 `myRole`；`PageResult` 为 `records / total / page / size`。
5. **文档差异已关闭**：
   - 早期周报声称“双令牌 + Redis + Bucket4j 限流”，实际代码为单令牌 + 进程内黑名单，无刷新与限流，本文件与最终报告均按实际实现描述。
   - 第 7 周周报声称的 `PUT /api/users/me` 与 `/api/users/me/history` 现已实现；仅 `POST /api/auth/refresh` 保持未实现。
6. **同步动作（Apifox 侧，需人工执行）**：按本文件重建 Auth / User / Collab / Doc / Member 五个分组；删除 refresh“假接口”；环境变量使用 `{{baseUrl}}` 与 `{{token}}`。

## 5. 复现核对命令

```powershell
$api = 'http://localhost:8080/api'
$jsonType = 'application/json; charset=utf-8'

# 使用已注册的测试账号登录；替换示例账号与密码
$login = Invoke-RestMethod -Method Post -Uri "$api/auth/login" `
  -ContentType $jsonType -Body '{"username":"alice","password":"Demo@123456"}'
$token = $login.data.token
$headers = @{ Authorization = "Bearer $token" }

# 当前用户 / 修改资料 / 最近协作
Invoke-RestMethod -Uri "$api/users/me" -Headers $headers
Invoke-RestMethod -Method Put -Uri "$api/users/me" -Headers $headers `
  -ContentType $jsonType -Body '{"nickname":"Alice"}'
Invoke-RestMethod -Uri "$api/users/me/history?limit=10" -Headers $headers

# 创建文档并使用返回的真实 docId
$created = Invoke-RestMethod -Method Post -Uri "$api/docs" -Headers $headers `
  -ContentType $jsonType -Body '{"title":"周会纪要","docType":"doc"}'
$docId = $created.data.docId
Invoke-RestMethod -Uri "$api/docs?page=1&size=20" -Headers $headers
Invoke-RestMethod -Uri "$api/docs/$docId" -Headers $headers
Invoke-RestMethod -Uri "$api/docs/$docId/members" -Headers $headers

# 内部接口：替换为本地实际内部 key
$internalHeaders = @{
  Authorization = "Bearer $token"
  'X-Collab-Internal-Key' = '<local-internal-key>'
}
Invoke-RestMethod -Uri "$api/collab/authorize?docId=$docId" -Headers $internalHeaders

# AI 网关：先配置本地模型桩；未配置 LLM_API_KEY 时返回 1201
$body = @{ docId = $docId; action = 'polish'; text = '这个方案我觉得还行就是有点慢' } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "$api/agent/run" -Headers $headers `
  -ContentType $jsonType -Body $body
$body = @{ docId = $docId; action = 'translate'; text = '协同编辑'; targetLang = '英文' } | ConvertTo-Json
# 此命令在响应结束后显示完整 SSE 文本；前端可逐帧显示
(Invoke-WebRequest -UseBasicParsing -Method Post -Uri "$api/agent/stream" `
  -Headers $headers -ContentType $jsonType -Body $body).Content

# 待办提取 / 列表 / 改状态
$body = @{ content = "- [ ] 完成登录接口 @alice 2026-11-30`nTODO: 补充接口文档" } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "$api/docs/$docId/todos/extract" -Headers $headers `
  -ContentType $jsonType -Body $body
$todos = Invoke-RestMethod -Uri "$api/docs/$docId/todos" -Headers $headers
$todos.data
if ($todos.data.Count -gt 0) {
  $taskId = $todos.data[0].id
  Invoke-RestMethod -Method Put -Uri "$api/docs/$docId/todos/$taskId" -Headers $headers `
    -ContentType $jsonType -Body '{"status":"done"}'
}

Invoke-RestMethod -Uri "$api/internal/collab/permissions?docId=$docId" -Headers $internalHeaders
Invoke-RestMethod -Uri "$api/internal/collab/health" -Headers $internalHeaders
# 持续观察权限 SSE，Ctrl+C 结束；浏览器 EventSource 可使用 ?token=
curl.exe -sN "$api/events/permissions" -H "Authorization: Bearer $token"
```

## 6. 权限变更通知契约（后端 → 协同服务）

后端在成员新增/改角色/移除/文档删除后,除给前端推 SSE 外,还会异步 POST 一次:

- `POST {COLLAB_INTERNAL_URL}/internal/permission-changed`（默认 `http://127.0.0.1:1234`）
- 请求头：`X-Collab-Internal-Key: <COLLAB_INTERNAL_KEY>`、`Content-Type: application/json`
- 请求体：

```json
{
  "type": "GRANTED | UPDATED | REVOKED | DOC_DELETED",
  "docId": "doc-xxx",
  "role": "editor",
  "userId": 7,
  "operatorId": 1,
  "changedAt": "2026-11-24 20:30:00"
}
```

- 11/27 协同端已实现该路径，位于 WS 的 HTTP 端口（默认1234），不是 peer HTTP1235，也不是 `/api/internal/permission-changed`。校验内部 key 后对该房间连接重验；角色改变/撤销后锁定、发送 access-changed 并关闭，要求重连，不直接提升旧连接权限；
- 后端侧"尽力而为":超时 2 秒,失败/404 只记 debug 日志,不影响改权限这次业务请求;
- 通知可能早于后端事务提交，仍有竞态；逐消息与1秒空闲重验兜底，不能宣称瞬时撤权或可靠事务通知。
- 开关:`collab.notify-enabled`（默认 true）,联调排障时可置 false 关掉。

## 7. 自动化测试覆盖（第 12 周）

`mvn test` 共 43 个用例,全部不依赖数据库与 Spring 上下文:

| 测试类 | 用例数 | 覆盖点 |
|--------|--------|--------|
| `RequireRoleAspectTest` | 7 | 越权:viewer 调 owner 接口 403、非成员 403、docId 解析失败 fail-closed、未登录 401 |
| `PermissionServiceTest` | 6 | 角色偏序:owner > editor > viewer;未知角色/空参数一律无权限 |
| `JwtTokenProviderTest` | 5 | 篡改签名、非 JWT 串、空串、过期令牌均拒绝 |
| `TodoExtractServiceTest` | 9 | 规则三种写法、忽略已完成项、模型 JSON 解析、模型失败回退、重复提取幂等 |
| `PermissionEventServiceTest` | 6 | 订阅登记、多标签页、离线推送静默、空 userId 不写脏数据 |
| `InternalAuthServiceTest` | 4 | 密钥正确放行、错误/缺失/未配置一律 403 |
| `TodoControllerTest` | 6 | 统一响应结构、空正文/超长正文/非法状态 400 |

