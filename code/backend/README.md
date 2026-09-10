# backend —— Java Spring Boot 3 业务后端

> 负责人:B(框架/认证安全)、D(业务逻辑/AI 网关)| 骨架任务:TECH-102

Java 17 + Spring Boot 3.3 + MyBatis-Plus + Flyway + MySQL。负责:认证与会话(US-101/102)、文档与成员(US-201/203)、协同鉴权回调(ADR-0002)、AI 网关(SSE,ADR-0003)。

## 运行

```bash
# 前置:本地 3306 有 MySQL(docker compose 由 TECH-105 提供,合入后此处补一键命令)
mvn spring-boot:run
```

## 约定

- 包结构:`controller / service / domain / mapper / dto / config`;
- 所有异常经统一异常处理返回统一 JSON(`code/error/message/path/timestamp`);
- 数据库变更一律走 Flyway 迁移脚本(`src/main/resources/db/migration/V1__xxx.sql`),禁止手工改库;
- 表设计含 `doc_type`(doc/board),见 `docs/03-design/data-model.md`。

## TODO(按 Sprint 认领实现)

- [ ] TECH-102:V1 迁移脚本(用户/会话/文档/成员四张表,文档表含 doc_type)、CORS、统一异常 JSON
- [ ] US-101/102:注册/登录/登出 + 会话校验
- [ ] US-201:文档创建与列表
- [ ] US-208:协同鉴权回调 `/api/collab/authorize`
