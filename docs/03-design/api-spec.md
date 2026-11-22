# API Spec 最终核对版（后端）

> 负责人：B ｜ 第 11 周接口文档核对产出
> 核对基准：`feat/member-b` 分支当前代码（Controller / DTO / ErrorCode 逐项比对）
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
| 协同鉴权回调 | 成功时直接返回 `CollabAuthResponse`，**不包** `ApiResponse` 外壳 |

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

## 2. 已实现接口（5 个）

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

### 2.5 协同服务鉴权回调（内部接口）

- `GET /api/collab/authorize?docId=doc-demo-001`
- 认证：
  - `X-Collab-Internal-Key: <COLLAB_INTERNAL_KEY>`（必须）
  - `Authorization: Bearer <用户 JWT>`（必须）
- 调用方：仅 `collab-server` 的 `onAuthenticate`；不对浏览器公开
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

## 3. 未实现接口（不得在 Apifox 标为已实现）

| 接口 | 来源 | 状态 |
|------|------|------|
| `POST /api/auth/refresh` | 早期周报的双令牌方案 | 未实现；当前为单令牌 7 天，无刷新接口 |
| `PUT /api/users/me` | 第 7 周周报“用户中心 API” | 未实现；`UserController` 只有 `GET /me` |
| `GET /api/users/me/history` | 第 7 周周报“协同历史” | 未实现；属停车场条目 |
| `/api/docs/**` 文档创建/列表/写接口 | US-201，组员 D | 未实现；越权用例 6/7/8 因此只能 SKIP |

## 4. 核对结论

1. **以代码为准收敛为 5 个已实现接口**：注册、登录、登出、当前用户、协同鉴权回调。Apifox 的 Auth 分组不应再有第 6 个接口，用户中心只有 `GET /me`。
2. **统一响应结构核对通过**：除协同鉴权回调外，所有 Controller 返回 `ApiResponse<T>`；异常统一经 `GlobalExceptionHandler`。
3. **错误码核对通过**：`ErrorCode` 与 `GlobalExceptionHandler.mapStatus` 一一对应；1007 为预留码，无接口使用。
4. **字段核对通过**：`TokenResponse` 为 `token / expiresIn / tokenType`；`UserInfoDTO` 不含密码字段；`CollabAuthResponse` 为 6 字段。
5. **发现并关闭的文档差异**：
   - 早期周报声称“双令牌 + Redis + Bucket4j 限流”，实际代码为单令牌 + 进程内黑名单，无刷新与限流。已按实际实现修正本文件与最终报告章节。
   - 早期周报声称 `PUT /api/users/me` 与 `/history` 已实现，实际未实现，已列入“未实现接口”。
6. **同步动作（Apifox 侧，需人工执行）**：按本文件重建 Auth / User / Collab 三个分组；删除 refresh、PUT me、history 三个“假接口”；环境变量使用 `{{baseUrl}}` 与 `{{token}}`。

## 5. 复现核对命令

```powershell
# 登录获取 Token
curl.exe -s -X POST http://localhost:8080/api/auth/login `
  -H "Content-Type: application/json" `
  -d "{\"username\":\"alice\",\"password\":\"Demo@123456\"}"

# 当前用户
curl.exe -s http://localhost:8080/api/users/me -H "Authorization: Bearer <token>"

# 协同鉴权（内部接口）
curl.exe -s "http://localhost:8080/api/collab/authorize?docId=doc-demo-001" `
  -H "Authorization: Bearer <token>" `
  -H "X-Collab-Internal-Key: dev-internal-key-change-me"
```
