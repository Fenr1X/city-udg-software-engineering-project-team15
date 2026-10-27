# 系统架构(Architecture Overview)

> Sprint 1 结束时补齐图表;本文件为概要设计说明书的底稿。

## 组件视图

```
浏览器(Vue3 + Tiptap + Yjs)
   │ HTTP REST(Bearer token)          WebSocket(ws://…:1234,传输 Yjs 增量)
   ▼                                   ▼
Spring Boot 3 业务后端(:8080)  ←回调鉴权─  Node 协同服务(:1234,Hocuspocus)
注册/登录/文档/成员/AI 网关                onAuthenticate 回调后端校验成员资格
   │                                   │
   ▼                                   ▼
 MySQL(用户/文档/成员/任务元数据)         SQLite(CRDT 文档快照)
```

## 关键设计决策(详见 ADR)

- 实时协同采用 CRDT(Yjs)而非 OT → ADR-0001
- 权限集中校验:协同服务回调业务后端,单一事实来源 → ADR-0002
- AI 调用走业务后端网关(LLM Key 不出后端),前端用 SSE 流式接收 → ADR-0003

## 模块职责(6 人分工矩阵见 README / contributions)

| 模块 | 负责人 | 说明 |
|------|--------|------|
| 前端框架与页面骨架 | A | 路由、列表、错误页 |
| 认证与安全 | B | 注册/登录/会话、越权防护 |
| 富文本编辑器与 AI 交互 | C | Tiptap 封装、选区菜单、SSE 渲染 |
| 业务后端与 AI 网关 | D | 文档/成员 API、LLM 调用 |
| 实时协同引擎(CRDT) | zhumendi（Developer） | Hocuspocus、看板数据结构、虚拟协作者 |
| 看板 UI 与测试/DevOps | F | 拖拽交互、CI、测试报告 |

## 部署视图

Docker Compose 一键拉起 MySQL + 协同服务;业务后端与前端开发期本地运行(README Quick Start)。
