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

### 方式一：本地独立运行（无需 MySQL）

推荐从仓库根目录运行 `scripts/start-local.ps1`，一次启动三个服务。也可在 `code/backend` 手动执行：

```bash
mvn package
java -jar target/collab-doc-backend-0.1.0-SNAPSHOT.jar --spring.profiles.active=standalone
```

依赖 JDK 17、Maven 3.9。`standalone` 监听 `127.0.0.1:8080`，使用 H2 文件数据库，数据保存在启动工作目录下的 `data/collab_doc.mv.db`；根目录脚本固定工作目录为 `.local-run/backend`。Flyway 使用 `db/standalone`，与 MySQL 的 `db/migration` 分开。停机后保留文件即可保留账号、资源及成员关系。

本次已验证打包、迁移和真实 API 联调；后端当前没有 JUnit 用例，不能把 Maven 成功解释为后端单元测试通过。

### 方式二:Docker Compose（已有配置，本次未验证）

```bash
# 在仓库根目录执行
docker compose up -d
```

服务:MySQL 8 + 后端(:8080)+ 协同服务(:1234)。

### 方式三:本地 MySQL

前置:本地 3306 有 MySQL,创建 `collab_doc` 库。

```bash
cd code/backend
mvn spring-boot:run
```

## 已实现(B 负责)

- [x] V1 迁移脚本:sys_user / doc_document / doc_member
- [x] 统一异常 JSON + CORS
- [x] 注册 `/api/auth/register`(用户名唯一、密码≥6位、BCrypt)
- [x] 登录 `/api/auth/login`(返回 JWT,7 天有效)
- [x] 登出 `/api/auth/logout`(Token 加入黑名单,NFR-04)
- [x] 当前用户信息 `GET /api/users/me`
- [x] `@RequireRole` 权限切面(非成员 403、viewer 只读,NFR-03)
- [x] 协同鉴权回调 `GET /api/collab/authorize`(WS 成员校验,ADR-0002)
- [x] Docker Compose 一键部署(US-502)

## 已实现(D 负责,基于 B 的框架)

- [x] 文档创建与列表 `US-201`
- [x] 成员管理 `US-203`
- [x] AI 网关 SSE `US-401`

### 接口清单

| 模块 | 方法与路径 | 权限 | 说明 |
|------|-----------|------|------|
| 文档 US-201 | `POST /api/docs` | 登录 | 创建文档/看板,创建者自动成为 owner;`docType` 取 `doc`/`board` |
| | `GET /api/docs?type=doc\|board` | 登录 | 我参与的文档(owner+editor+viewer),`type` 可选过滤 |
| | `GET /api/docs/{docId}` | 成员 | 详情,附 `wsUrl` / `room` / `myRole` |
| | `PATCH /api/docs/{docId}` | owner/editor | 重命名、调整 `docType` |
| | `DELETE /api/docs/{docId}` | owner | 删除文档,同事务级联清理成员记录 |
| 成员 US-203 | `POST /api/docs/{docId}/members` | owner | 邀请成员或改角色,`role` 仅 `editor`/`viewer`,幂等 upsert |
| | `GET /api/docs/{docId}/members` | 成员 | 成员列表,`username` 由 `sys_user` 补全 |
| AI 网关 US-401 | `POST /api/agent/run` | 登录 | 非流式,`action`: `polish`/`translate`/`summarize`/`continue` |
| | `POST /api/agent/stream` | 登录 | SSE,逐段 `delta`,结束 `done` |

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

- [ ] 待办提取:文档 → 看板任务(US-402,依赖 AI 网关)
- [ ] 权限变更实时事件推送

## 约定

- 包结构:`controller / service / domain / mapper / dto / config / security / annotation / aop`;
- 所有异常经 [GlobalExceptionHandler](src/main/java/com/example/collabdoc/exception/GlobalExceptionHandler.java) 返回统一 JSON(`code/message/data/path/timestamp`);
- 数据库变更走 Flyway 迁移脚本(`src/main/resources/db/migration/V1__xxx.sql`);
- 接口需文档权限校验时加 `@RequireRole({"owner","editor"})` 注解。
