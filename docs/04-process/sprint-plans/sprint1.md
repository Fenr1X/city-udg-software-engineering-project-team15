# Sprint 1(Weeks 2–5)Sprint Plan & Backlog

> 内容迁自《Sprint1-Backlog.md》并按课程日历(4 周)重排;Planning 会(Week 2 首日)冻结本文件后不再变更需求,只更新状态。

## Sprint Goal

> 两名用户可以注册登录、创建文档,并在同一文档中实时协同编辑——内容自动合并、光标互见。

## Sprint Backlog(Week 2 Planning 会确认估点与认领)

| ID | 条目 | 负责人 | 点数 | 状态 |
|----|------|--------|------|------|
| TECH-101 | 前端工程骨架(Vue3+Vite+TS+Pinia+Router) | A | 2 | To Do |
| TECH-102 | 后端工程骨架(Spring Boot 3+MyBatis-Plus+Flyway,四张表含 doc_type) | B+D | 3 | To Do |
| TECH-103 | 协同服务骨架(Node+Hocuspocus+SQLite 持久化) | zhumendi | 2 | To Do |
| TECH-105 | Docker Compose 一键环境 + README 三步启动 | B+F | 1 | To Do |
| US-101 | 用户注册 | B/A | 2 | To Do |
| US-102 | 登录登出与会话 | B/A | 3 | To Do |
| US-201 | 文档创建与列表(含类型) | D/A | 5 | To Do |
| US-206 | 富文本编辑器(基础) | C/zhumendi | 5 | To Do |
| US-202 | 多人实时协同编辑 | zhumendi/C | 4 | To Do |
| | **合计** | | **27** | 容量:4 周 × 6 人,留爬坡余量 |

## 周计划

| 周 | 重点 | 周末检查点 |
|----|------|-----------|
| W2 | 三骨架合入;接口契约冻结(认证/文档/协同接入) | CI 绿;契约评审通过 |
| W3 | 登录链路端到端;文档创建列表 | 单人可登录建文档 |
| W4 | 编辑器 + 协同链路(WS+CRDT) | 双人同步内部演示 |
| W5 | 打磨、场景自测、**Sprint Review + Retro**、燃尽图归档 | 演示通过验收标准 |

## Technical Debt 登记处(Sprint 1 起维护)

| ID | 债务 | 引入原因 | 偿还计划 |
|----|------|----------|----------|
| TD-01 | 协同房间准入为简化策略(有效 token 即入) | 为保 S1 端到端演示 | S2 US-208 完成成员校验后销账 |

## Review 记录(Week 5 填写)

- 演示:
- 验收标准达成:
- 未完成项与去向:
- Retro 行动项:
