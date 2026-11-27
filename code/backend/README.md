# backend — Spring Boot 业务后端

Java 17 / Spring Boot 3.3 / Spring Security / MyBatis-Plus / Flyway。B 提交认证、权限、回调和部署基础；D 提交资源/成员 API 与 AI 网关；本轮集成补成员移除、owner 保护与本地运行配置。归属见[团队台账](../../docs/04-process/team-work-log.md)。

## 本地运行（已验证）

推荐仓库根目录运行 `scripts/start-local.ps1`。手动方式，在本目录：

```bash
mvn package
java -jar target/collab-doc-backend-0.1.0-SNAPSHOT.jar --spring.profiles.active=standalone
```

standalone 监听 127.0.0.1:8080，使用 H2 文件库与 `db/standalone` 迁移。手动启动数据在工作目录 `data/collab_doc.mv.db`，根脚本固定为 `.local-run/backend`。没有内置演示账号，需注册。账号 3–32 位、密码 6–64 位。已合入 D 的 JUnit、待办提取与权限事件实现；2026-11-27 的集成验证见团队统筹记录。原 11/22 基线的“无 JUnit”描述仅适用于该历史版本。

## 其他部署配置（本轮未运行）

默认 dev/prod 为 MySQL，迁移位于 `db/migration`。根目录 `docker compose up -d` 的配置包含 MySQL/后端/协同，不能把配置存在等同部署验收。MySQL 的 V2 演示种子才有 alice/bob/carol/dave 和 doc-demo-001；它们不适用于 standalone。

部署配置项包含 `DB_URL`、`DB_USERNAME`、`DB_PASSWORD`、`JWT_SECRET`、`COLLAB_INTERNAL_KEY`。内部 key 必须与协同服务一致，正式部署自行设置。Flyway 校验失败应检查迁移历史和差异，再按备份/迁移方案处理；不要直接清除数据卷。

## 接口

| 方法/路径 | 权限 | 行为 |
| --- | --- | --- |
| POST /api/auth/register、/api/auth/login | 公开 | BCrypt 注册、JWT 登录 |
| POST /api/auth/logout | 已登录 | 当前 token 加入内存黑名单 |
| GET /api/users/me | 已登录 | 当前账号，含数字 ID |
| POST /api/docs | 已登录 | 创建 doc/board，创建者自动成为 owner |
| GET /api/docs?type=doc 或 board | 已登录 | 当前用户参与的资源列表 |
| GET /api/docs/{docId} | 成员 | 详情、wsUrl/room/myRole |
| PATCH /api/docs/{docId} | owner/editor | 元数据修改 |
| DELETE /api/docs/{docId} | owner | 删除元数据及成员关系 |
| GET /api/docs/{docId}/members | 成员 | 成员列表和用户名 |
| POST /api/docs/{docId}/members | owner | 按数字账号 ID 邀请/更改 editor、viewer |
| DELETE /api/docs/{docId}/members/{userId} | owner | 移除其他成员；不存在 404、owner 403 |
| GET /api/collab/authorize?docId=... | 服务身份和用户 token | 返回当前成员/只读事实 |
| POST /api/agent/run | 来源 doc 的 editor/owner；instruction/tasks 仅 owner | 六类动作，非流式结果 |
| POST /api/agent/stream | 同上，viewer/非成员拒绝 | SSE delta/done/error；本轮使用本地模型桩 |

`docId` 是业务键，成员 `userId` 是账号数字 ID；不是用户名或文档数据库自增主键。权限来自 `doc_member`，由 PermissionService/权限切面执行。资源 REST 删除没有跨 SQLite 存储的原子清理协议，这仍是生命周期技术债。

## AI 与会话边界

LLM 配置使用 `LLM_BASE_URL`、`LLM_API_KEY`、`LLM_MODEL`、`LLM_TIMEOUT_SECONDS`。未配置返回业务错误 1201；失败映射为 1202。11 月 22 日已连接前端预览/确认/取消、所有者指令和任务候选；受限自主虚拟协作者仍未实现。用户暂缓密钥，未发起外部模型请求。

请求包含必填 `docId`（最多 64 字符）、`action`、`text`（1–20000 字符），可选 `targetLang`（≤40）、`instruction`（≤2000；instruction 动作必填）。来源必须是当前可编辑 doc，不能是 board。四类文本动作为 polish/translate/summarize/continue；instruction/tasks 需要 owner。run/stream 在调用模型前做同样授权，返回结果本身不修改 CRDT；正文和卡片写入经过用户确认及原有 WS 授权。

流式上游必须以 `[DONE]` 完成，非法 JSON 和提前 EOF 报错。客户端中止后丢弃迟到结果；服务端在下一次发送/回调时识别断开，不能保证立即打断上游阻塞读取。接口与权衡见 [ADR-0003](../../docs/03-design/adr/ADR-0003-ai-streaming.md)。

JWT 默认 7 天；登出黑名单为内存实现并清理过期项，后端重启后的撤销保持未验证/未提供持久化保证。协同服务逐消息与空闲重查该后端，具体语义见[ADR-0002](../../docs/03-design/adr/ADR-0002-authorization-model.md)。

## 检查

本轮权限专项覆盖 20 个断言（含合法正对照、原始 WS、活跃撤权/失效/后端中断），浏览器覆盖 34 个场景。复现环境及测试密钥隔离方式见[评估结果](../../docs/05-evaluation/results.md)。旧 `scripts/security-tests.ps1` 为 MySQL 演示种子场景，不可直接用于 standalone。`.github/workflows/ci.yml` 是待远程执行的 GitHub Actions 配置，Gitee 不自动执行。
