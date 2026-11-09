# frontend —— Vue 3 + Vite 前端

> 负责人:A(框架/页面)、C(编辑器/AI 交互)、F(看板 UI)| 骨架任务:TECH-101

Vue 3 + Vite + TypeScript + Pinia + Vue Router。当前已迁移 Sprint 1 的 Tiptap 富文本编辑器核心：StarterKit 提供标题、列表、引用、加粗、斜体、撤销/重做，以及 Markdown 风格输入规则和快捷键。

## 运行

```bash
npm i
npm run dev        # http://localhost:5173
npm run build
```

开发环境由 vite 代理把 `/api` 转发到 `http://localhost:8080`(见 `vite.config.js`),联调需先启动后端;需要直连其他地址时用环境变量 `VITE_API_BASE` 覆盖。

## 后端未就绪时的本地 Mock

`src/api/mock.ts` 按后端契约实现了认证与文档接口,可在后端(US-101/102/201)就绪前走通「注册 → 登录 → 列表 → 新建 → 打开编辑器」完整流程:

```bash
npm run dev
# 浏览器控制台执行一次(然后刷新页面):
localStorage.setItem('USE_MOCK_API', '1')
```

- 内置演示账号 `demo` / `123456`,也可直接注册新账号;
- 恢复真实接口:`localStorage.removeItem('USE_MOCK_API')` 后刷新;
- Mock 数据保存在 `localStorage.MOCK_DB`(删除即重置并重新生成示例数据);
- 接口契约见 `src/api/mock.ts` 头部注释,与后端实现保持一致,后端就绪后关闭 Mock 即可无缝切换。

## 目录约定

```
src/
├── api/        # axios 封装与接口层(统一出口,token 注入,全局异常/401/403/网络重试)
├── pages/      # Login(登录/注册)、DocsList(文档和看板列表)、WorkspaceView(统一外壳)、TiptapEditor(编辑器面板)
├── router/     # 路由与守卫(meta.requiresAuth 需登录 / meta.bare 隐藏全局头部)
├── services/   # feedback 全局提示/网络状态、appBridge 拦截器与路由解耦
├── stores/     # Pinia(auth 认证状态 / workspace 多标签状态)
├── utils/      # 通用工具(安全回跳地址)
└── components/ # 复用组件(AppHeader、workspace/ 外壳工具栏与标签栏、feedback/ 全局提示层)
```

路由:`/login` 登录注册、`/` 文档和看板列表、`/workspace/:docId` 统一外壳(文档与看板共用,按 `docType` 渲染编辑器或看板面板)。旧路径 `/docs/:docId` 会重定向到 `/workspace/:docId`。

## 统一外壳(Sprint 2)

- **多 tab 切换**:打开过的文档/看板以标签形式并列展示,支持点击、键盘左右方向键切换、单个关闭(含中键)与一键关闭全部;标签状态写入 `localStorage.WORKSPACE_TABS`,刷新后恢复;
- **顶部工具栏**:显示资源类型、标题、当前用户角色与更新时间,并提供返回列表、刷新元数据、关闭当前标签/全部标签;
- **资源面板**:文档渲染 Tiptap 编辑器,看板渲染三列骨架(卡片与拖拽同步由 US-304/305 接入);
- 登出或会话失效时同步清理标签页,避免账号间串数据;
- 列表页的看板卡片现在也可直接点开,与文档共用统一外壳。

## 全局异常与网络状态(Sprint 3)

- **401**:清除会话/标签页,右上角提示“登录已过期”,跳转登录页并携带 `redirect`,登录成功后回到原页面(仅允许站内路径);
- **403**:全局提示“无权限执行该操作”;后端以 HTTP 200 + 业务码 `403/1101/1102` 返回的权限错误同样识别;
- **限流/服务异常**:HTTP 429、5xx 统一全局提示;
- **断网/后端不可达**:底部持续横幅提示;`GET/HEAD/OPTIONS` 请求按 1.2s、3s 退避自动重试(最多 2 次),恢复联网立即重试;
- **网络恢复**:提示“网络已恢复”,列表页与统一外壳会自动重新加载此前失败的数据;
- **未捕获异常**:Vue 组件异常、路由懒加载失败、`unhandledrejection`、`window error` 统一兜底为全局提示。

## TODO(按 Sprint 认领实现)

- [ ] TECH-101(A):
目录规范 ✔
axios 封装 ✔
路由与守卫 ✔
全局 UI 规范 ✔
前端工程骨架：Vue 3 + Vite + TypeScript + Pinia + Vue Router ✔
响应式布局 ✔
- [ ]| US-101 | 用户注册 | B/A | 2 | To Do |✔
- [ ]| US-102 | 登录登出与会话 | B/A | 3 | To Do |✔
- [ ]| US-201 | 文档和看板创建与列表页(含类型，支持按类型筛选、创建弹窗与排序徽标) | D/A | 5 | To Do |✔
- [ ] Sprint 2(A): 协同编辑器/看板统一外壳(多 tab + 顶部工具栏)、列表页可打开看板 | ✔(重命名/删除/元数据 API 联调待后续)
- [ ] Sprint 3(A): 全局异常拦截提示(403/401/网络断连重连) | ✔
- [x] Sprint 1: Tiptap 编辑器核心、基础 Markdown 输入语法与快捷键
- [ ] US-304/305(F):看板页与拖拽(依赖 US-110 数据结构)
- [ ] US-401/402(C):选区 AI 菜单、SSE 流式渲染