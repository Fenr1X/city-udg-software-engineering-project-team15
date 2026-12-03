# CS5351 小组成员每周工作记录

## 第 2 周（9 月 15 日—9 月 21 日）

- **姓名：** zhumendi（组员 E）（Developer）
- **周次 / 日期：** 第 2 周，9 月 15 日—9 月 21 日
- **本周原本打算做什么：** Sprint 1 Planning 后认领 TECH-103，把 Hocuspocus 协同服务骨架搭起来。
- **本周实际做了什么：**
    - 参与 Sprint 1 Planning，确认自己负责 TECH-103、US-202 的协同服务侧工作；
    - 搭建 `code/collab-server/index.cjs`，基于 `@hocuspocus/server` 与 `@hocuspocus/extension-sqlite` 建立 WebSocket 服务；
    - 配置 SQLite 扩展，确定 CRDT 文档快照写入 `hocuspocus.sqlite`；
    - 本地验证 `npm run dev` 可启动，监听 `ws://127.0.0.1:1234`。
- **现在做到哪一步：** 骨架可运行，但鉴权和看板数据层还没做。
- **怎么确认或找到成果：** `code/collab-server/index.cjs`、`code/collab-server/package.json`、`code/collab-server/README.md`。
- **遇到的问题 / 需要哪个组员帮忙：** 需要 B、D 给出 `/api/collab/authorize` 的返回结构，否则后续鉴权回调无法定契约。
- **下周准备做什么：** 开始设计看板 Y.Map / Y.Array 数据结构，并做最小同步验证。
- **本周投入时间〔选填〕：** 未记录
