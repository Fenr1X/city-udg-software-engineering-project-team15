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

## 待实现(D 负责)

- [ ] 文档创建与列表(US-201)
- [ ] 成员管理(US-203)
- [ ] AI 网关 SSE(US-401)

## 约定

- 包结构:`controller / service / domain / mapper / dto / config / security / annotation / aop`;
- 所有异常经 [GlobalExceptionHandler](src/main/java/com/example/collabdoc/exception/GlobalExceptionHandler.java) 返回统一 JSON(`code/message/data/path/timestamp`);
- 数据库变更走 Flyway 迁移脚本(`src/main/resources/db/migration/V1__xxx.sql`);
- 接口需文档权限校验时加 `@RequireRole({"owner","editor"})` 注解。
