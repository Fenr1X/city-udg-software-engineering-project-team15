# 第 4 周工作记录（JWT 方案重构设计）

> 组员 B · 后端安全方向，兼任 SM
> 状态：已完成

梳理现有 JWT 方案存在的问题：单 Access Token 无刷新机制、登出后无法服务端撤销。制定重构方案：采用 Access Token（15min）+ Refresh Token（7d）双令牌架构，Refresh Token 存 Redis，登出时删除即实现撤销。

本地 Docker 启动 Redis 实例，Spring Data Redis 依赖接入，RedisConfig 序列化配置完成。

封装 JwtTokenProvider 工具类，统一处理 Token 生成、解析、验证，支持 Access/Refresh 两种类型，定义 TOKEN_EXPIRED、TOKEN_INVALID 等异常码。

本周完成方案设计与工具类封装，尚未进入拦截器层重构。
