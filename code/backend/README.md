# backend —— Java Spring Boot 3 业务后端

> 负责人:B(框架/认证安全)、D(业务逻辑/AI 网关)

Java 17 + Spring Boot 3.3 + MyBatis-Plus + Flyway + MySQL。
B 负责:认证与会话(US-101/102)、权限中间件(NFR-03)、协同鉴权回调(ADR-0002)、部署脚本。

## 技术栈

| 组件 | 说明 |
|------|------|
| Spring Boot 3.3 | Web 框架 |
| Spring Security | 认证鉴权(无状态 JWT) |
| MyBatis-Plus | ORM |
| Flyway | 数据库迁移 |
| MySQL | 数据存储 |
| jjwt 0.12 | JWT 令牌(7 天有效) |

## 快速启动

### 方式一:Docker Compose(推荐)

```bash
# 在仓库根目录执行
docker compose up -d
```

服务:MySQL 8 + 后端(:8080)+ 协同服务(:1234)。

### 方式二:本地运行

前置:本地 3306 有 MySQL,创建 `collab_doc` 库。

```bash
cd code/backend
mvn spring-boot:run
```

## 部署说明(第 9 周)

### 服务与端口

| 服务 | 容器名 | 端口 | 说明 |
|------|--------|------|------|
| MySQL 8 | `collab-mysql` | 3306 | 库 `collab_doc`,Flyway 启动时自动建表并灌入演示数据 |
| 后端 | `collab-backend` | 8080 | REST `/api/**` |
| 协同服务 | `collab-server` | 1234 | WebSocket(Hocuspocus) |

镜像构建:后端 [Dockerfile](Dockerfile) 为多阶段构建(Maven 构建层 + `eclipse-temurin:17-jre` 运行层),依赖层单独缓存。

### 环境变量

| 变量 | compose 默认值 | 说明 |
|------|----------------|------|
| `SPRING_PROFILES_ACTIVE` | `prod` | 生效 `application-prod.yml` |
| `DB_URL` | `jdbc:mysql://mysql:3306/collab_doc...` | 数据源地址 |
| `DB_USERNAME` / `DB_PASSWORD` | `root` / `root` | 数据源账号 |
| `JWT_SECRET` | `prod-jwt-secret-...` | **演示前替换为随机长串** |
| `COLLAB_INTERNAL_KEY` | `change-this-internal-key` | 后端与协同服务共享密钥,两侧必须一致 |

### 演示账号(第 10 周环境冻结)

由 `V2__demo_seed.sql` 灌入,统一密码 `Demo@123456`;演示文档 `doc-demo-001`。

| 账号 | 角色 |
|------|------|
| `alice` | owner |
| `bob` | editor |
| `carol` | viewer |
| `dave` | 非成员(用于越权验证) |

### 越权测试脚本

后端启动后执行(脚本为 12 个场景,定义见 [security-test-cases.md](../../docs/05-evaluation/security-test-cases.md)):

```powershell
powershell -ExecutionPolicy Bypass -File scripts/security-tests.ps1 -InternalKey change-this-internal-key
```

用例 3(过期 Token)需 `-ExpiredToken`;用例 6/7/8 针对“文档正文写接口”,当前正文经协同服务(CRDT)同步、REST 无正文写接口,未提供 `-DocWriteApi` 时记为 SKIP。

### 常见问题

| 现象 | 原因 | 处理 |
|------|------|------|
| 启动报 Flyway validate 失败 | V1/V2 已执行后脚本又被改动 | `docker compose down -v` 清卷后重启 |
| 8080 或 3306 端口被占用 | 本机已有同名服务 | 修改 `docker-compose.yml` 的 `ports` 左侧端口 |
| 协同服务握手 403 | 两侧 `COLLAB_INTERNAL_KEY` 不一致 | 统一密钥后重启两个服务 |
| 登录返回 1002 | 演示账号未灌入 | 查 `flyway_schema_history` 确认 V2 已执行 |

> 说明:Compose 全链路(`up -d` → 登录 → 协同 → 越权测试)需在装有 Docker 的机器上执行,当前仓库只做静态校验,验证结论记录在 `docs/05-evaluation/security-test-cases.md`。

## 已实现(B 负责)

- [x] V1 迁移脚本:sys_user / doc_document / doc_member
- [x] V2 演示种子数据:alice / bob / carol / dave + `doc-demo-001`
- [x] 统一异常 JSON + CORS
- [x] 注册 `/api/auth/register`(用户名唯一、密码≥6位、BCrypt)
- [x] 登录 `/api/auth/login`(返回 JWT,7 天有效)
- [x] 登出 `/api/auth/logout`(Token 加入黑名单,NFR-04)
- [x] 当前用户信息 `GET /api/users/me`
- [x] `@RequireRole` 权限切面(非成员 403、viewer 只读,NFR-03)
- [x] 协同鉴权回调 `GET /api/collab/authorize`(WS 成员校验,ADR-0002)
- [x] 文档创建/列表/详情/重命名/删除 `/api/docs`(US-201,本轮补齐,待 D 复核)
- [x] 文档成员管理 `/api/docs/{docId}/members`(US-203,本轮补齐,待 D 复核)
- [x] 用户资料更新 `PUT /api/users/me`、最近协作 `GET /api/users/me/history`
- [x] Docker Compose 一键部署(US-502)
- [x] 越权测试脚本 `scripts/security-tests.ps1`(12 场景)

## 已实现(D 负责,基于 B 的框架)

- [x] 文档创建与列表 `US-201`(实现已并入 B 的 `DocumentController`,本分支复核)
- [x] 成员管理 `US-203`(实现已并入 B 的 `DocMemberController`,本分支复核)
- [x] AI 网关 SSE `US-401`

### 接口清单

| 模块 | 方法与路径 | 权限 | 说明 |
|------|-----------|------|------|
| 文档 US-201 | `POST /api/docs` | 登录 | 创建文档/看板,创建者自动成为 owner;`docType` 取 `doc`/`board` |
| | `GET /api/docs?type=doc\|board&page=1&size=20` | 登录 | 我参与的文档分页列表,`type` 可选过滤 |
| | `GET /api/docs/{docId}` | 成员 | 详情,附 `wsUrl` / `room` / `myRole` |
| | `PUT /api/docs/{docId}` | owner | 重命名 |
| | `DELETE /api/docs/{docId}` | owner | 删除文档,同事务级联清理成员记录 |
| 成员 US-203 | `GET /api/docs/{docId}/members` | 成员 | 成员列表,`username` 由 `sys_user` 补全 |
| | `POST /api/docs/{docId}/members` | owner | 邀请成员,`role` 仅 `editor`/`viewer` |
| | `PUT /api/docs/{docId}/members/{userId}` | owner | 修改成员角色 |
| | `DELETE /api/docs/{docId}/members/{userId}` | owner | 移除成员 |
| AI 网关 US-401 | `POST /api/agent/run` | 登录 | 非流式,`action`: `polish`/`translate`/`summarize`/`continue` |
| | `POST /api/agent/stream` | 登录 | SSE,逐段 `delta`,结束 `done` |
| 待办 US-402 | `POST /api/docs/{docId}/todos/extract` | owner/editor | 从正文抽取待办,模型优先、失败回退规则匹配,重复标题跳过 |
| | `GET /api/docs/{docId}/todos` | 成员 | 待办列表(viewer 只读可见) |
| | `PUT /api/docs/{docId}/todos/{taskId}` | owner/editor | 改状态 `todo`/`doing`/`done` |
| | `DELETE /api/docs/{docId}/todos/{taskId}` | owner/editor | 删除待办 |
| 权限事件 US-403 | `GET /api/events/permissions?token=` | 登录 | SSE,推 `permission-changed`(EventSource 不能带头,故支持 `?token=`) |
| 内部接口 US-403 | `GET /api/internal/collab/permissions?docId=` | 内部密钥 | 权限快照,供协同服务刷新在线连接读写权限 |
| | `GET /api/internal/collab/health` | 内部密钥 | 密钥/订阅数自检 |

### 设计说明

- 路径参数 `docId` 一律是**业务键**(`doc_document.doc_id`),不是自增主键;涉及权限时内部再换成 `id` 调 `PermissionService`;
- 权限统一走 `PermissionService.getRole` / `hasRoleOrHigher`(owner > editor > viewer),不在 Controller 里手写角色字符串比较;
- 返回值统一 `ApiResponse`,异常统一抛 `BusinessException`,由 `GlobalExceptionHandler` 转成 `code/message/data/path/timestamp`;
- 新增错误码:`1201` 大模型未配置、`1202` 调用大模型失败;
- `doc_member.role` 是权限唯一事实来源,`sys_role` 全局角色表不再引入(与 `docs/03-design/data-model.md` 一致)。

### 大模型配置

密钥全部走环境变量,不硬编码、不入库:

```bash
export LLM_BASE_URL=https://api.openai.com/v1   # 兼容 OpenAI 协议的任意网关
export LLM_API_KEY=sk-xxx
export LLM_MODEL=gpt-4o-mini
export LLM_TIMEOUT_SECONDS=60
```

未设置 `LLM_API_KEY` 时,`/api/agent/*` 返回错误码 `1201`(HTTP 200 + 业务码,与其他业务错误一致),不会建立 SSE 后再报错。

## 后续计划(D)

- [x] 待办提取:文档 → 看板任务(US-402,依赖 AI 网关)
- [x] 权限变更实时事件推送(US-403)
- [x] 协同服务内部鉴权与权限通知(US-403)
- [x] Swagger 接口文档 + 单元/越权测试(Sprint 4)

### 接口文档

后端启动后访问 http://localhost:8080/swagger-ui.html,OpenAPI JSON 在 `/v3/api-docs`。
点击右上角 Authorize 填登录返回的 token,后续请求自动带 `Authorization`。

### 测试

```bash
mvn test          # 43 个用例,纯单元测试,不需要数据库
```

覆盖:权限越权(`RequireRoleAspectTest`)、角色偏序(`PermissionServiceTest`)、令牌篡改/过期
(`JwtTokenProviderTest`)、待办规则回退与幂等(`TodoExtractServiceTest`)、内部密钥鉴权
(`InternalAuthServiceTest`)、SSE 订阅(`PermissionEventServiceTest`)、API 校验与统一响应
(`TodoControllerTest`)。

## 约定

- 包结构:`controller / service / domain / mapper / dto / config / security / annotation / aop`;
- 所有异常经 [GlobalExceptionHandler](src/main/java/com/example/collabdoc/exception/GlobalExceptionHandler.java) 返回统一 JSON(`code/message/data/path/timestamp`);
- 数据库变更走 Flyway 迁移脚本(`src/main/resources/db/migration/V1__xxx.sql`);
- 接口需文档权限校验时加 `@RequireRole({"owner","editor"})` 注解。
