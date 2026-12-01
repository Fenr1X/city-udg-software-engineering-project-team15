# CS5351 小组成员每周工作记录

## 第 10 周（11 月 10 日—11 月 16 日）

- **姓名：** 孙瑞延（后端业务逻辑与大模型 Agent 架构师）
- **周次 / 日期：** 第 10 周，11 月 10 日—11 月 16 日
- **本周原本打算做什么：** 补齐待办提取的 REST 接口与权限，然后把权限变更的实时推送打通。
- **本周实际做了什么：**
    - 写 `TodoController`，四个接口：`POST /api/docs/{docId}/todos/extract`（提取）、`GET /api/docs/{docId}/todos`（列表）、`PUT /api/docs/{docId}/todos/{taskId}`（改状态）、`DELETE /api/docs/{docId}/todos/{taskId}`（删除）；路径刻意挂在 `/api/docs/{docId}/todos` 下面，这样 B 的 `@RequireRole` 切面能直接从参数里解析 `docId`，不用在 Controller 里手写角色判断；
    - 权限按"谁能改文档"来划：提取、改状态、删除限 owner/editor；列表任意成员都能看（viewer 只读，和协同端 viewer 只读的规则保持一致）；跨文档传别人的 `taskId` 时按 404 处理（新增错误码 1301），避免用 `taskId` 探测别人文档里有什么；
    - 落库去重逻辑补完：先查同文档已有标题，重复的跳过并计入 `skipped`；模型返回找不到 JSON 数组或解析失败时 catch 住回退规则匹配，返回体里的 `mode` 明确写 `llm` 还是 `rule`，前端可以提示"这条是规则识别的，建议人工确认"；
    - 权限变更事件做了 `PermissionEventService`：按 `userId` 分桶存 `SseEmitter`，一个桶里可以挂多条连接（用户开多个标签页很常见）；连接 30 分钟超时、完成/超时/出错都从桶里摘掉，订阅成功先发一帧 `connected` 让前端确认，也避免中间代理在等首字节时把连接掐了；
    - 加了 SSE 端点 `GET /api/events/permissions`。这里踩到一个浏览器限制：原生 `EventSource` 不能自定义请求头，带不了 `Authorization`，所以接口额外支持 `?token=`；用 fetch 读流（能带头）时走 `SecurityContext`。两条路的令牌校验逻辑一致——验签 + 查黑名单，登出后的令牌不能订阅；
    - `SecurityConfig` 放行 `/api/events/**`，鉴权改在接口内自己做（因为要支持 query 传 token），放行的范围只到这一个前缀，其他接口仍然 `anyRequest().authenticated()`；
    - 说明：本周没有把事件接到成员变更的地方，也没有写自动化测试。
- **现在做到哪一步：** 做了一部分；待办接口和权限事件订阅端点已完成，成员变更时的推送触发点、协同服务内部接口尚未开始。
- **怎么确认或找到成果：** `controller/TodoController.java`、`controller/PermissionEventController.java`、`service/PermissionEventService.java`、`common/ErrorCode.java`（新增 1301/1302）、`config/SecurityConfig.java`。
- **遇到的问题 / 需要哪个组员帮忙：** `EventSource` 不能带头这件事让前端要么走 fetch 流、要么把 token 放 URL（URL 会进日志和代理记录，安全性差一点）；要和 C、A 确认前端用哪种方式，最好统一走 fetch。另外 SSE 在 Nginx 下要关 `proxy_buffering`，部署文档里得写一句（找 B 补）。
- **下周准备做什么：** 在成员增删改的地方埋点触发事件；做协同服务的内部鉴权接口与权限快照；合并 B 的最新后端分支。
- **本周投入时间〔选填〕：** 未记录
