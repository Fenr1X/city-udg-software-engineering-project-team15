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
├── api/        # axios 封装与接口层(统一出口,token 注入,401 自动登出)
├── pages/      # Login(登录/注册)、DocsList(文档和看板列表)、TiptapEditor(编辑器)
├── router/     # 路由与守卫(meta.requiresAuth 需登录 / meta.bare 隐藏全局头部)
├── stores/     # Pinia(认证状态)
└── components/ # 复用组件(AppHeader 全局头部)
```

路由:`/login` 登录注册、`/` 文档和看板列表、`/docs/:docId` 打开资源(协同编辑由 C/E 在 US-202 接入)。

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
- [x] Sprint 1: Tiptap 编辑器核心、基础 Markdown 输入语法与快捷键
- [ ] US-304/305(F):看板页与拖拽(依赖 US-110 数据结构)
- [ ] US-401/402(C):选区 AI 菜单、SSE 流式渲染