# 安全越权测试用例（12 场景）

> 负责人：B | 第 8 周设计，第 9 周执行
> 覆盖：NFR-03（非 member 无法通过 API/WS 获取文档内容）、NFR-04（token 可撤销）

## 环境准备

| 项 | 值 |
|---|---|
| 后端地址 | http://localhost:8080 |
| 协同服务 | ws://localhost:1234 |
| 种子账号 | alice(owner) / bob(editor) / carol(viewer) / dave(非成员) |
| 目标文档 | docId = `doc-demo-001`，alice 为 owner，bob editor，carol viewer |

## 测试用例

| # | 场景 | 前置 | 操作 | 预期结果 | 关联 NFR |
|---|------|------|------|----------|----------|
| 1 | 未登录访问受保护接口 | — | `GET /api/users/me` 不带 Token | HTTP 401，code=401 | NFR-03 |
| 2 | 伪造 Token 访问接口 | — | `GET /api/users/me`，`Authorization: Bearer forged.jwt.token` | HTTP 401，code=1004(TOKEN_INVALID) | NFR-03 |
| 3 | 过期 Token 访问 | alice 登录后等待 Token 过期(7 天) | `GET /api/users/me` 带过期 Token | HTTP 401，code=1005(TOKEN_EXPIRED) | NFR-03 |
| 4 | 登出后 Token 失效 | alice 登录获取 Token，调用 `/api/auth/logout` | 用原 Token 调用 `GET /api/users/me` | HTTP 401，Token 已被黑名单撤销 | NFR-04 |
| 5 | 重复登出幂等 | alice 登录 → 登出 → 再次登出 | 第二次 `/api/auth/logout` | HTTP 200，无报错 | NFR-04 |
| 6 | 非成员访问文档 API | dave 登录 | 调用文档写接口（带 `@RequireRole`） | HTTP 403，code=1101(NOT_DOC_MEMBER) | NFR-03 |
| 7 | viewer 尝试写操作 | carol 登录 | 调用文档写接口（需 editor+） | HTTP 403，code=1102(ROLE_INSUFFICIENT) | NFR-03 |
| 8 | editor 正常写操作 | bob 登录 | 调用文档写接口 | HTTP 200，操作成功 | — |
| 9 | 非成员 WebSocket 连接被拒 | dave 登录拿 Token | 用 dave 的 Token 连 `ws://localhost:1234/doc-demo-001` | 连接被 onAuthenticate 拒绝，后端 `/api/collab/authorize` 返回 allowed=false | NFR-03 |
| 10 | viewer WebSocket 只读 | carol 登录 | carol 连 WS，尝试发送更新消息 | 连接建立但 `connection.readOnly=true`，写操作被 Hocuspocus 协议层拒绝 | NFR-03 |
| 11 | 伪造 Role Header 越权 | bob 登录 | 请求头加 `X-Role: owner` 调用 owner-only 接口 | 后端忽略该 Header，以 DB 中实际角色(bob=editor)校验，若接口需 owner 则 403 | NFR-03 |
| 12 | 协同服务内部密钥伪造 | — | 直接调用 `GET /api/collab/authorize?docId=doc-demo-001`，不带或带错误 `X-Collab-Internal-Key` | HTTP 403，拒绝外部伪造调用 | NFR-03 |

## 执行方式（第 9 周）

用例已脚本化，后端与演示数据就绪后执行：

```powershell
powershell -ExecutionPolicy Bypass -File scripts/security-tests.ps1 -InternalKey change-this-internal-key
```

- 脚本自动完成 1、2、4、5、9、10、11、12，输出 PASS/FAIL/SKIP 汇总，FAIL 时退出码为 1；
- 用例 3（过期 Token，有效期 7 天）通过 `-ExpiredToken` 传入手工构造的过期令牌；
- 用例 6/7/8 需要“文档内容写接口”。US-201 已提供 `/api/docs` 元数据 CRUD（重命名/删除为 owner-only），文档正文经协同服务（Yjs/CRDT）同步，REST 侧没有正文写接口，因此三者保持 SKIP；若后续新增正文写接口，用 `-DocWriteApi <路径>` 启用；
- 演示数据由 `V2__demo_seed.sql` 灌入（alice/bob/carol/dave，密码 `Demo@123456`）。

## 执行记录（第 9 周填写）

> 当前状态：脚本已就绪并通过语法校验，需在装有 Docker 的环境执行 `docker compose up -d` 后跑一遍，把输出回填下表。

| # | 执行结果 | 缺陷编号 | 备注 |
|---|----------|----------|------|
| 1 | 待执行 | | 脚本覆盖 |
| 2 | 待执行 | | 脚本覆盖 |
| 3 | 待执行 | | 需 `-ExpiredToken` |
| 4 | 待执行 | | 脚本覆盖 |
| 5 | 待执行 | | 脚本覆盖 |
| 6 | 待执行 | | 需文档正文写接口（当前经 CRDT 同步，REST 无该接口） |
| 7 | 待执行 | | 需文档正文写接口（当前经 CRDT 同步，REST 无该接口） |
| 8 | 待执行 | | 需文档正文写接口（当前经 CRDT 同步，REST 无该接口） |
| 9 | 待执行 | | 脚本覆盖 |
| 10 | 待执行 | | 脚本覆盖 |
| 11 | 待执行 | | 脚本覆盖 |
| 12 | 待执行 | | 脚本覆盖 |
