# 最终报告 · 安全模块章节（供组员 A 汇总）

> 负责人：B ｜ 第 11 周产出 ｜ 结构：需求 → 设计 → 实现 → 测试 → 总结
> 对应最终报告位置：第 4 章 Solution 的安全设计小节 + 第 6 章 Evaluation 的 Eval-3 小节。
> 写作约定：只写已落地实现；未执行或未实现的项明确标注，不把“计划”写成“结果”。

## 1. 需求（Requirement）

本模块承接《需求分析与 Scrum 计划》中的 FR-01 与两条非功能需求：

| 编号 | 需求 | 本模块的验收口径 |
|------|------|------------------|
| FR-01 | 用户注册 / 登录 / 登出，密码 BCrypt 加密，会话 7 天有效 | 注册即登录；登录返回 JWT；登出后原 Token 立即失效 |
| NFR-03 | 非 member 无法通过 API 与 WebSocket 获取文档内容 | 同一份成员关系同时约束 REST 与 WS 两条通道 |
| NFR-04 | 密码不明文存储；token 可撤销（登出即失效） | 库中只存 BCrypt 哈希；服务端维护撤销名单 |

角色模型为 `owner > editor > viewer`：owner 拥有全部权限并可管理成员，editor 可写，viewer 只读，非成员无任何访问权。需求阶段刻意把“谁是成员、是什么角色”收敛为唯一事实来源，避免 HTTP 与 WS 各自维护一套判断而漂移。

## 2. 设计（Design）

### 2.1 会话与撤销：单令牌 + 服务端黑名单

课程周期内采用**单 Access Token（7 天）+ jti 黑名单**方案，而不是双令牌：

- Token 使用 jjwt 0.12.6 签发，HMAC-SHA 签名，载荷含 `sub`（用户 ID）、`username`、`jti`、`iat`、`exp`；
- 登出时解析出 `jti` 与过期时间，写入黑名单，键为 jti、值为 Token 到期时间戳；
- 每次请求校验签名与过期时间后，再查黑名单；黑名单采用惰性清理，登出时顺带清理已过期条目，避免条目随登出次数无界增长；
- 选择理由：7 天会话下刷新频率低，双令牌 + Redis 会引入额外中间件与前端无感刷新复杂度；课程周期内以“可撤销”这一安全目标优先，刷新机制列入后续工作。

### 2.2 授权：集中式成员校验 + 注解切面

授权遵循 [ADR-0002](../03-design/adr/ADR-0002-authorization-model.md) 的**集中式鉴权回调**方案，而非各服务自查或网关统一鉴权：

- `PermissionService` 是角色判定的唯一入口，按 `doc_member(doc_id, user_id)` 查询角色；
- 业务接口通过 `@RequireRole({"owner","editor"})` 声明所需角色，`RequireRoleAspect` 在方法执行前解析 `docId` 参数、查角色并拦截；
- 切面采用 **fail-closed**：解析不到文档 ID 时直接 403，而不是放行；
- WebSocket 侧不在 Node 协同服务里复制权限逻辑，而是由 `onAuthenticate` 携带用户 Token 回调后端 `GET /api/collab/authorize`，后端返回 `allowed / role / readOnly`，协同服务据此拒绝连接或设置 `connection.readOnly`。

备选方案对比：协同服务直连 MySQL 自查会形成两套权限代码，漂移即漏洞；API Gateway 对 6 人团队过重，且 WS 回调仍需业务校验。集中式回调以一次低频内部 HTTP 调用换取“权限规则只写一次”，是本项目规模下的合理取舍。代价是业务后端成为协同链路的可用性依赖，已在风险登记册 R-02 记录。

### 2.3 内部调用的信任边界

协同鉴权回调只允许协同服务调用，请求必须携带 `X-Collab-Internal-Key`；密钥通过环境变量注入，后端与协同服务两侧必须一致。缺失或错误密钥一律返回 403，防止外部直接伪造回调、绕过成员校验。该密钥与用户 Token 是两条独立的信任凭证：前者证明“调用方是协同服务”，后者证明“用户是谁”。

### 2.4 统一错误响应

所有业务异常经 `GlobalExceptionHandler` 转换为统一结构 `{code, message, data, path, timestamp}`，并按错误码映射 HTTP 状态：认证类（401/1002/1004/1005/1006）→ 401，权限类（403/1101/1102）→ 403，用户名冲突（1001）→ 409。这样前端可以稳定地区分“未登录、Token 失效、非成员、角色不足”，而不是依赖字符串匹配。

## 3. 实现（Implementation）

### 3.1 数据与迁移

Flyway 管理表结构，安全模块涉及两张表：

- `sys_user`：`username` 唯一索引，`password` 存 BCrypt 哈希（长度 100），含 `email / nickname / avatar / created_at / updated_at`；
- `doc_member`：`(doc_id, user_id)` 唯一索引，`role` 取 `owner / editor / viewer`；
- `doc_document`：`doc_id` 业务唯一键，供协同房间名与权限查询使用。

`V2__demo_seed.sql` 冻结演示环境：alice（owner）、bob（editor）、carol（viewer）、dave（非成员），统一密码 `Demo@123456`（BCrypt），并建立 `doc-demo-001` 的成员关系；脚本使用 `ON DUPLICATE KEY UPDATE`，可重复执行。

### 3.2 认证链路

| 端点 | 方法 | 说明 |
|------|------|------|
| `/api/auth/register` | POST | 用户名 3–32 位唯一校验，密码 6–64 位，BCrypt 入库，注册即签发 Token |
| `/api/auth/login` | POST | 校验用户名与 BCrypt 密码，失败返回 1002 |
| `/api/auth/logout` | POST | 解析 Bearer Token，将 jti 写入黑名单 |
| `/api/users/me` | GET | 从 SecurityContext 取当前用户，返回脱敏资料（不含密码） |

`JwtAuthFilter` 继承 `OncePerRequestFilter`，解析 `Authorization: Bearer <token>`，校验通过后把 `CurrentUser(userId, username)` 注入 `SecurityContext` 与请求属性；无效或已撤销 Token 清空上下文，由 Spring Security 的 `AuthenticationEntryPoint` 统一返回 401 JSON。

### 3.3 权限切面

`@RequireRole` 注解声明允许角色与 `docId` 参数名；切面从方法签名与实参中定位文档主键，调用 `PermissionService.getRole`：

- 角色为空 → `1101 NOT_DOC_MEMBER`（403）；
- 角色不在允许集合 → `1102 ROLE_INSUFFICIENT`（403）；
- 定位不到 docId → 403 fail-closed。

编译期开启 `-parameters`，保证运行时能拿到真实参数名；这一点是切面可靠工作的前提。

### 3.4 协同鉴权回调

`GET /api/collab/authorize?docId=...` 的处理顺序为：

1. 校验 `X-Collab-Internal-Key`，失败 403；
2. 解析并校验用户 Access Token，检查黑名单；
3. 按业务 `docId` 查文档主键与用户角色；
4. 返回 `CollabAuthResponse{userId, username, role, docId, allowed, readOnly}`。

协同服务 `onAuthenticate` 在 `allowed=false` 时拒绝握手；viewer 连接建立但 `connection.readOnly=true`，写操作由 Hocuspocus 协议层拒绝。角色变更在下次连接时生效，无需重启服务。

## 4. 测试（Testing & Evaluation）

### 4.1 用例设计

围绕 NFR-03 / NFR-04 设计 12 个越权场景，覆盖三条攻击面：

- **HTTP 通道**：未登录、伪造 Token、过期 Token、登出撤销、重复登出幂等、非成员写、viewer 写、editor 正常写；
- **WebSocket 通道**：非成员连接被拒、viewer 只读；
- **信任边界**：伪造 `X-Role` 请求头被忽略、内部密钥缺失或错误被拒。

用例、前置条件、预期状态码与关联 NFR 见 [security-test-cases.md](../05-evaluation/security-test-cases.md)。

### 4.2 自动化

`scripts/security-tests.ps1` 将其中 10 个场景脚本化（用例 3 需手工传入过期 Token；用例 6/7/8 需要文档正文写接口，当前正文经协同服务 CRDT 同步、REST 未提供该接口），输出 PASS / FAIL / SKIP 汇总，存在 FAIL 时退出码为 1，可直接作为答辩演示脚本。

### 4.3 执行状态（如实记录）

截至第 11 周末：脚本已通过 PowerShell 语法校验，后端 `mvn compile` 通过；但**本机没有 Docker 环境，12 条用例尚未产生真实执行结果**，执行记录表仍为“待执行”。

因此本章不把“越权成功率 0”写成已证实结论，只陈述可验证的事实：用例设计完成、脚本就绪、静态代码审查通过。真实结果需在 `docker compose up -d` 拉起 MySQL、后端与协同服务后回填 `security-test-cases.md` 的执行记录表。这是第 12 周答辩前必须补齐的证据。

### 4.4 缺陷修复

第 10–11 周对认证、撤销、协同鉴权三条链路做静态复核并组织双人交叉评审，关闭 5 个缺陷：权限切面解析不到 docId 时静默放行（改为 fail-closed）、业务错误码一律返回 HTTP 200（补齐状态映射）、登出黑名单无界增长（增加过期清理）、协同服务依赖版本不可复现（锁定 2.15.3）、pom 注释残留双令牌描述。另修复本机 JDK 24 与 lombok 1.18.34 不兼容导致的编译失败（升级至 1.18.42）。第 12 周补齐文档/成员/用户接口时，又发现并关闭 3 个构建与契约缺陷：`mvn package` 产出不可执行 thin jar 导致 Docker 启动失败、500 异常透传内部消息、`LocalDateTime` 序列化格式与文档不一致。闭环记录见 [security-defect-log.md](../05-evaluation/security-defect-log.md)。

### 4.5 负结果与限制

- **撤销状态不持久**：黑名单在进程内存中，后端重启后登出过的 Token 在剩余有效期内重新可用；单实例演示可接受，生产需迁移到 Redis 并设置与 Token 一致的 TTL。
- **多实例不一致**：多副本部署时各实例黑名单不共享，需外部存储。
- **CORS 策略偏宽**：当前 `allowedOriginPattern("*")` 且允许携带凭证，便于课程演示，生产应收敛为白名单。
- **限流未落地**：当前代码未接入 Bucket4j；早期周报中的“双令牌 / Redis / 限流”描述与最终实现不一致，报告与答辩统一以本章的单令牌实现为准。
- **文档正文写接口缺失**：用例 6/7/8 需要 REST 正文写接口；当前正文经 CRDT 同步，US-201 只提供文档元数据 CRUD，因此三条用例仍只能记为 SKIP。

## 5. 总结（Conclusion）

安全模块交付了一条可解释、可验证的最小闭环：BCrypt 存储 + 7 天 JWT + 服务端撤销，解决“会话是什么、如何失效”；`@RequireRole` 切面 + 集中式 WS 鉴权回调，解决“同一套权限如何同时约束 HTTP 与 WebSocket”；统一错误码解决“前端如何稳定识别拒绝原因”。设计上的关键取舍是把权限判定收敛为单一事实来源，并用内部密钥划清服务间信任边界。

局限同样明确：撤销名单是进程内状态，限流与刷新机制未实现，越权用例尚缺真实执行数据。这些不回避、不包装，作为第 12 周补齐项与后续工作列出。对团队而言，本模块的价值不只是几个接口，而是把“认证、授权、双通道一致性、可测试性”串成了一条能被 Review 和答辩追问的链路。

## 6. 与课程知识点对应

| 课程知识点 | 本模块体现 |
|------------|------------|
| 非功能需求 → 架构选项 → rationale | NFR-03/04 → ADR-0002 集中式鉴权 → 取舍理由与代价 |
| 设计可测试性 | 12 个越权场景 + 可一键执行的脚本 + 明确的预期状态码 |
| 敏捷过程 | 缺陷登记与闭环、风险 R-02、按 Sprint 增量交付 |
| 工程规范 | Flyway 迁移、统一异常结构、环境变量注入密钥、可复现依赖版本 |
