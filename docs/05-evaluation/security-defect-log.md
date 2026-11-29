# 安全模块缺陷台账与闭环记录

> 负责人：B。条目中的周次沿用原个人工作阶段。安全修复、文档和接口增量分别于 11 月 17、22、23 日提交（课程 W11）。团队整合结果见[11 月 27 日验证](evidence/2026-11-27-team-integration/README.md)。
> 说明：仓库当前未启用 Gitee Issue 跟踪，本表为安全模块唯一缺陷台账；若后续迁移到 Issue，按缺陷 ID 一对一同步。
> 状态口径：**Closed** = 代码或文档已修改且经过验证；**Mitigated** = 有明确限制与后续方案，但不阻塞答辩；**Open** = 未解决。

## 1. 缺陷清单

| ID | 缺陷描述 | 严重级 | 根因 | 修复方案 | 证据 | 状态 |
|----|----------|--------|------|----------|------|------|
| SEC-001 | `@RequireRole` 解析不到 docId 时静默放行，鉴权形同虚设 | 高 | 切面在 `docId == null` 时直接 `proceed()` | 改为 fail-closed，抛 403 并记录 error 日志 | [RequireRoleAspect.java](../../code/backend/src/main/java/com/example/collabdoc/aop/RequireRoleAspect.java) L42–46 | Closed |
| SEC-002 | 业务异常一律返回 HTTP 200，前端无法按状态码处理 | 高 | `GlobalExceptionHandler` 未按业务码映射状态 | 增加 `mapStatus`：认证类→401、权限类→403、1001→409、429→429、500→500 | [GlobalExceptionHandler.java](../../code/backend/src/main/java/com/example/collabdoc/exception/GlobalExceptionHandler.java) L57–69 | Closed |
| SEC-003 | 登出黑名单条目只增不减，长时间运行内存无界增长 | 中 | 仅写入、不清理 | 写入时调用 `pruneExpired()`，查询时对单条惰性删除 | [TokenService.java](../../code/backend/src/main/java/com/example/collabdoc/security/TokenService.java) L44–63 | Closed |
| SEC-004 | 协同服务依赖版本为 `^2.15.x`，构建结果不可复现 | 中 | `package.json` 使用浮动版本 | 锁定 `@hocuspocus/server` 与 `extension-sqlite` 为 `2.15.3` | [package.json](../../code/collab-server/package.json) L9–12 | Closed |
| SEC-005 | pom 注释残留“双令牌”描述，与单令牌实现不符 | 低 | 方案调整后未清理注释 | 注释统一为“单令牌 7 天 + 黑名单撤销” | [pom.xml](../../code/backend/pom.xml) L57 | Closed |
| SEC-006 | 本机 JDK 24 与 lombok 1.18.34 不兼容，`mvn compile` 失败 | 高（构建阻断） | lombok 旧版本不支持 JDK 24 | 升级 lombok 至 1.18.42，`mvn compile` 通过 | [pom.xml](../../code/backend/pom.xml) L16 | Closed |
| SEC-007 | 早期周报声称“双令牌 + Redis + Bucket4j 限流”，代码实际为单令牌 + 进程内黑名单，无限流 | 中（文档失真） | 方案迭代后周报未回改 | 以代码为准修正最终报告与 API Spec；限流/刷新列入后续工作 | [final-report-section-security.md](../06-deliverables/final-report-section-security.md)、[api-spec.md](../03-design/api-spec.md) | Closed |
| SEC-008 | 早期周报声称 `PUT /api/users/me`、`GET /api/users/me/history` 已实现，实际不存在 | 中（文档失真） | 同上 | 第 12 周补齐两个接口，API Spec 同步更新 | [api-spec.md](../03-design/api-spec.md) 2.5 / 2.6 节 | Closed |
| SEC-009 | Apifox 与实际接口无单一核对源，存在第 6 个 Auth 接口的误记 | 中 | 无接口清单文件 | 新建 API Spec 作为同步源，按代码收敛接口清单（第 12 周补齐后 16 个） | [api-spec.md](../03-design/api-spec.md) | Closed |
| SEC-010 | `mvn package` 产出的是不可执行 thin jar，Dockerfile `java -jar app.jar` 会在容器内启动失败 | 高（部署阻断） | 未使用 `spring-boot-starter-parent`，`repackage` 目标未绑定生命周期 | pom 显式绑定 `spring-boot-maven-plugin:repackage`，产出可执行 fat jar | [pom.xml](../../code/backend/pom.xml) | Closed |
| SEC-011 | 全局 500 异常把 `e.getMessage()` 原样返回，可能泄露内部实现细节 | 中 | 异常处理器直接透传异常消息 | 500 统一返回通用错误信息，堆栈只写日志 | [GlobalExceptionHandler.java](../../code/backend/src/main/java/com/example/collabdoc/exception/GlobalExceptionHandler.java) | Closed |
| SEC-012 | API 约定时间格式为 `yyyy-MM-dd HH:mm:ss`，但 `LocalDateTime` 默认序列化为 ISO；401/403 处理器各自 `new ObjectMapper()` 导致格式不一致 | 低（接口契约） | 缺少全局 JSR-310 序列化配置 | 新增 `JacksonConfig` 统一格式，安全处理器改为注入容器 `ObjectMapper` | [JacksonConfig.java](../../code/backend/src/main/java/com/example/collabdoc/config/JacksonConfig.java) | Closed |

## 2. 第 11 周验证记录

| 验证项 | 方法 | 结果 |
|--------|------|------|
| 编译 | `mvn -q -DskipTests compile`（JDK 24 + lombok 1.18.42） | 通过 |
| 安全模块静态扫描 | 检索 `TODO / FIXME / XXX / HACK` | 后端安全代码 0 处；仅前端与协同 README 存在 Sprint 待认领 TODO，与安全模块无关 |
| 权限切面参数名 | 检查 `maven-compiler-plugin` 是否开启 `-parameters` | 已开启（[pom.xml](../../code/backend/pom.xml) L120–122），切面可解析真实参数名 |
| 内部密钥一致性 | 比对 `docker-compose.yml` 与两端默认值 | 一致：`change-this-internal-key`（生产需替换） |
| 错误码映射 | 逐项比对 `ErrorCode` 与 `mapStatus` | 一致；1007 为预留码，无接口使用 |
| 接口清单 | Controller / DTO 与 API Spec 逐项比对 | 第 12 周补齐后 16 个已实现；仅 refresh 与 AI 网关未实现 |
| 构建 | `mvn -q -DskipTests package`（第 12 周补齐接口后） | 通过；jar 为 36MB 可执行包（修复 SEC-010 后） |
| 启动冒烟 | `java -jar` 连接本机 MySQL | 未完成：本机 MySQL 凭据与 `application-dev.yml` 不一致，启动停在 Flyway；改用 Docker 环境验证 |
| 越权用例执行 | 需 Docker 全链路 | **未执行**，执行记录仍为“待执行”，第 12 周答辩前补齐 |

## 3. 未关闭项与限制（不阻塞第 11 周交付）

| ID | 项 | 影响 | 处理计划 |
|----|----|------|----------|
| LIM-01 | 撤销黑名单存于进程内存，重启后失效 | NFR-04 在重启窗口内不成立 | 迁移 Redis，TTL 与 Token 一致；列入后续工作 |
| LIM-02 | 多实例部署黑名单不共享 | 水平扩展时撤销不一致 | 同 LIM-01，外部共享存储 |
| LIM-03 | CORS `allowedOriginPattern("*")` + 允许凭证 | 生产环境过宽 | 收敛为域名白名单，按环境变量注入 |
| LIM-04 | 未实现限流与刷新令牌 | 暴力破解防护、长会话续期缺失 | 后续引入 Bucket4j 与 Refresh Token |
| LIM-05 | 文档正文写接口未就绪 | 越权用例 6/7/8 只能 SKIP | `/api/docs` 元数据 CRUD 已就绪；正文经 CRDT 同步，REST 无正文写接口，如后续新增则用 `-DocWriteApi` 执行 |
| LIM-06 | 12 条用例无真实执行数据 | 评估证据不完整 | Docker 环境执行脚本并回填 [security-test-cases.md](security-test-cases.md) |

## 4. 结论

安全模块已知代码缺陷全部关闭（SEC-001 ~ SEC-012）；剩余事项均属于环境依赖或后续增强，已登记为 LIM 项并在最终报告“负结果与限制”中如实披露。第 12 周补齐 11 个文档/成员/用户接口，并以“缺陷闭环 + 文档与实现一致 + 构建可部署”作为交付口径。
