# frontend —— Vue 3 + Vite 前端

> 负责人:A(框架/页面)、C(编辑器/AI 交互)、F(看板 UI)| 骨架任务:TECH-101

Vue 3 + Vite + TypeScript + Pinia + Vue Router。看板使用 Yjs、Hocuspocus Provider 和 SortableJS；编辑器相关依赖由对应模块接入。

## 运行

```bash
npm i
npm run dev        # http://localhost:5173
npm run build
```

## F：协同看板演示

建议使用 Node.js 24.x、npm 11.x。首次下载仓库后，在仓库根目录打开两个终端：

```bash
# 终端 1：保留协同服务运行
cd code/collab-server
npm ci
npm run dev
```

```bash
# 终端 2：保留前端开发服务运行
cd code/frontend
npm ci
npm run dev
```

访问前端终端显示的地址下的 `/board/demo`。两个独立浏览器会话打开相同地址即可操作同一看板。`/board/<docId>` 使用 `docId` 作为协同房间名，不同房间的数据隔离；新房间使用三张示例任务，不代表团队真实进度。终端关闭会停止对应服务。

- 拖动卡片右上角手柄，进行列内排序或跨列移动；“移动”菜单提供上移、下移和跨列操作。
- 页面通过 Yjs 深层监听更新，并复用 E 的 `moveCard` 数据接口；未连接或尚未同步时禁用移动。
- 默认协同服务为当前主机的 `ws://<hostname>:1234`。可在本地 `.env` 设置 `VITE_COLLAB_URL`、`VITE_COLLAB_TOKEN`。目前沿用协同骨架的开发令牌准入；此演示未接入真实文档成员鉴权与列表入口。
- SQLite 沿用协同服务配置保存状态；部署前需由相应负责人接入正式鉴权。
- 安装时需要网络。两处 `package-lock.json` 均应随代码提交；不要提交 `node_modules`、`.env` 或生成的 SQLite 文件。SQLite 的 Node 原生依赖必须安装成功；如安装失败，先检查终端错误和本机 Node 版本。

在 `code/frontend` 执行：

```bash
npm ci
npm test
npm run typecheck
npm run build
npm run test:e2e
```

浏览器检查需要先安装 `code/collab-server` 的依赖。Windows 默认使用已安装的 Edge，其他系统使用 Playwright Chromium（首次执行 `npx playwright install chromium`）。可用环境变量 `BROWSER_CHANNEL` 选择浏览器。检查会自行启动端口 5175、1235 的服务，并在结束时关闭；这两个端口需空闲。截图、JSON 和独立测试数据库保存在忽略的 `test-results/` 目录。

## 目录约定

```
src/
├── api/        # axios 封装与接口层(统一出口,token 注入)
├── pages/      # Login / DocsList / DocEditor / BoardEditor
├── router/     # 路由与守卫
├── stores/     # Pinia(认证状态)
└── components/ # 复用组件
```

## TODO(按 Sprint 认领实现)

- [ ] TECH-101(A):目录规范、axios 封装、路由与守卫、全局 UI 规范
- [ ] US-206(C):Tiptap 编辑器 + Collaboration/CollaborationCaret 接入 ydoc
- [x] US-304/305(F):独立看板演示的排序、跨列拖拽和 Yjs 同步（依赖 E 的 US-110；团队页面整合待完成）
- [ ] US-401/402(C):选区 AI 菜单、SSE 流式渲染
