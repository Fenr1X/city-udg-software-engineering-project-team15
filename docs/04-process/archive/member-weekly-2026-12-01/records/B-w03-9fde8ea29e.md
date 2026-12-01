# 第 3 周工作记录（Sprint 1 收尾）

> 组员 B · 后端安全方向，兼任 SM
> 状态：已完成

编写数据库初始化脚本 `V1__init.sql`，创建 users 表（id、username、password、email、created_at、updated_at），密码字段采用 BCrypt 加密存储。

实现 AuthController 三个基础接口：注册、登录、登出。登录成功返回 JWT Access Token；登出暂由前端清除 token，后端撤销机制待 JWT 重构时补充。

完成 UserMapper 与 UserService 基础 CRUD 方法，配合组员 D 的权限表预留 owner/editor/viewer 角色字段。

Sprint 1 后端安全基石完成，代码合入主分支，自测通过。
