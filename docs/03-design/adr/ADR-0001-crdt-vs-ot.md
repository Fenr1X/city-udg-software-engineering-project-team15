# ADR-0001 实时协同机制:CRDT vs OT vs 操作锁定

- **状态**:Proposed(Week 2 Planning 评审)
- **日期**:2026-09-10
- **决策人**:E(主笔)、D、B

## 背景

Sprint 目标要求多人实时协同编辑且内容收敛一致(NFR-1)。需要选定冲突解决机制,它决定协同服务的整体架构。

## 备选方案

- A. 操作锁定:编辑前锁定区域,实现最简,协作体验最差;
- B. OT(Operational Transformation):服务端对并发操作做变换,Google Docs 路线,服务端变换函数正确性验证成本高;
- C. CRDT(Yjs + Hocuspocus):数据结构层自动合并,增量经 WebSocket 广播,支持离线,开源成熟。

## 决策与理由

采用 C。6 人团队 12 周内无法承担 OT 变换函数的形式化验证;CRDT 将正确性下沉到经过大规模验证的库(Yjs),Hocuspocus 提供 WebSocket 管道与鉴权钩子,与团队 Java/Node 技术栈兼容。

## 后果

- 正:协作与离线能力"免费"获得;看板(结构化数据)复用同一管道;
- 负:文档状态为二进制 CRDT 快照,不能直接 SQL 查询内容(快照存 SQLite,元数据存 MySQL);
- 验证:双端并发编辑同一处的收敛性测试,Sprint 1 评审演示。
