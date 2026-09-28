# frontend —— Vue 3 + Vite 前端

> 负责人:A(框架/页面)、C(编辑器/AI 交互)、F(看板 UI)| 骨架任务:TECH-101

Vue 3 + Vite + TypeScript + Pinia + Vue Router。当前已迁移 Sprint 1 的 Tiptap 富文本编辑器核心：StarterKit 提供标题、列表、引用、加粗、斜体、撤销/重做，以及 Markdown 风格输入规则和快捷键。

## 运行

```bash
npm i
npm run dev        # http://localhost:5173
npm run build
```

## 目录约定

```
src/
├── api/        # axios 封装与接口层(统一出口,token 注入)
├── pages/      # TiptapEditor
├── router/     # 路由与守卫
├── stores/     # Pinia(认证状态)
└── components/ # 复用组件
```

## TODO(按 Sprint 认领实现)

- [ ] TECH-101(A):目录规范、axios 封装、路由与守卫、全局 UI 规范
- [x] Sprint 1: Tiptap 编辑器核心、基础 Markdown 输入语法与快捷键
- [ ] US-304/305(F):看板页与拖拽(依赖 US-110 数据结构)
- [ ] US-401/402(C):选区 AI 菜单、SSE 流式渲染
