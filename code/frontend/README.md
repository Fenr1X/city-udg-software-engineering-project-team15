# frontend —— Vue 3 + Vite 前端

已整合 A 的登录/列表/多标签外壳、肖人元的 Tiptap 编辑器、F 的看板界面与 E 的 Yjs 数据层。通过真实后端 JWT 和成员授权连接 Hocuspocus。

## 启动

Windows 推荐在仓库根目录执行 `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start-local.ps1`。手动运行前端时，先启动业务后端（8080）和协同服务（1234），再在本目录执行：

```bash
npm ci
npm run dev -- --host 127.0.0.1
```

打开 http://127.0.0.1:5173 注册账号，创建文档或看板。真实后端没有内置 demo 账号。账号 3–32 位，密码 6–64 位。

- `/login`：登录注册；`/`：文档与看板列表。
- `/workspace/:docId`：多标签外壳，按资源类型加载编辑器或看板。
- `/docs/:docId`、`/board/:docId`：兼容入口，重定向到统一外壳；资源必须已在后端创建且当前用户具有成员权限。
- 开发代理将 `/api` 转发到 `http://127.0.0.1:8080`，可用 `BACKEND_URL` 覆盖。`VITE_API_BASE` 可指定独立 API 地址。
- `/collab` 开发代理转发到 peer HTTP 1235（`VIRTUAL_PEER_URL` 可覆盖），浏览器调用 `/collab/virtual-peer`。生产构建需要网关转发该路径，或设置 `VITE_VIRTUAL_PEER_URL` 为完整端点；Vite 开发代理不随静态构建发布。
- 协同地址优先使用 `VITE_COLLAB_URL`，其次为后端详情中的 `wsUrl`；默认本地 1234 端口。协同令牌来自登录状态 `AUTH_TOKEN`。

## 已接通的功能

登录/注册、未登录回跳、资源类型筛选、创建文档与看板、多标签切换和全局错误提示。登录与工作区使用 `sessionStorage`，同一浏览器的普通标签页可以分别登录不同账号；刷新保留会话，关闭标签页后可能需重新登录，后端账号与数据仍保留。更新前的旧页面需刷新并重登。HTTP 成功响应的 `code/message/data` 在接口层统一解包，`myRole` 映射为前端 `role`。

owner 可在列表卡片或工作区顶部点击“删除文档 / 删除看板”，二次确认后删除整个资源并关闭对应工作区标签。删除失败保留资源并可重试；editor/viewer 不显示删除入口，后端也会拒绝其删除请求。资源删除后，已连接的协作者会失去编辑和访问权限。

富文本编辑器使用 StarterKit 与 Collaboration，支持标题、列表、引用、加粗、斜体、Markdown 风格输入、撤销/重做；内容通过 Yjs 同步到成员会话并保存到协同服务 SQLite。初次同步前、断线时及 viewer 身份下禁止编辑。

看板支持列新增/重命名/删除、卡片新增/编辑/删除、列内排序、跨列拖拽和“移动”菜单，使用同一份 Yjs 数据层。新看板由可编辑成员初始化三个空列；已有看板和卡片保留，旧的示例卡片仍标注“示例任务”。

- 点击列底部“新增卡片”，填写标题、描述、负责人、截止日期和所属列。标题必填，不能全为空白；其余详情可留空，负责人为自由文本标记。
- 点击卡片“编辑”修改详情或所属列；“取消”或 Escape 关闭弹窗且不提交。保存仅更新本次改动的字段，保留其他成员对未改字段和位置的更新。
- 点击“删除”后需再次确认，操作同步给所有成员。已被别人删除的卡片无法通过旧弹窗重新保存。
- viewer、初次同步前及断线期间禁用新增、编辑、删除和移动。断线时打开的弹窗保留草稿，恢复连接后可继续提交。

工作区工具栏的“成员”打开管理弹窗，显示当前登录用户的数字账号 ID（与用户名区分）。owner 可按数字 ID 邀请 editor/viewer、改角色及二次确认移除；owner 受保护，非 owner 只能查看列表。移除接口为 `DELETE /api/docs/{docId}/members/{userId}`。

“新增列”和列标题旁的重命名/删除按钮支持列管理。标题去空白后必填、最长 80 字符；非空列删除前需勾选确认，卡片数变化会重置确认。远端删除或权限丢失时旧弹窗不能继续提交；删除所有列后不会自动重新播种。

已有协同连接会在角色变化、登出、成员移除或会话失效后被服务端关闭，页面锁定并提示刷新/重登。断线重连与已撤权锁定是不同状态；同步事件不能解除撤权锁定。

11 月 22 日新增：在线用户名、颜色、远端光标及选区；docId；表格插入/行列维护/列宽调整和 HTTP(S) 图片链接插入（无文件上传）。撤销/重做使用协作历史，已验证撤销自己的操作时保留其他成员修改。

选中文本可使用浮动菜单或工具栏“润色/翻译/总结/续写”。流式结果先预览，人工选择替换、追加或取消；生成期间文档发生任何变化会禁用原位置替换。失败、不完整响应和停止生成不能写入。owner 可使用自定义 AI 指令及全文生成任务；候选可修改/勾选，选择已有或新建看板后还需确认导入目标列。卡片保留来源文档链接，同一批次重复导入不会重复新增或复活已删除卡片。

前端不持有模型密钥；普通本地启动未配置密钥时显示后端错误。自动测试仅模拟外部模型，真实 Spring/成员权限/Hocuspocus/Yjs 链路参与测试。11/27 已合入 E 的独立 Provider：owner 可发指令并将结果直接追加到同一文档，使用本地模型桩联调。11/30 起，AI 预览、确认写入和直接写入均解析 Markdown，自动排版标题、列表、加粗、引用、表格及代码块；HTML 保留为文字。旧纯文本记录可在刷新页面后点击工具栏“转换 Markdown”，支持撤销、同步与刷新保留；已有富文本结构时禁用全文转换。Provider 复用触发 owner token，独立受限 AI 身份尚缺；server SyncStatus ACK 不代表 SQLite flush，写入后取消不保证回滚。生成中撤权、真实并发 409 和异常恢复待测。D 的 REST 待办与 Yjs 看板分开存储，未自动互通。

## 验证

在本目录执行：

```bash
npm run typecheck
npm test
npm run build
npm run test:e2e
# 先 mvn package；自动启动独立后端/协同/前端及本地模型桩
npm run test:editor
# 本地前端/后端/协同服务已启动时，验证整个资源删除和普通标签页账号隔离
npm run test:resources
```

看板端到端测试要求业务后端已运行、协同服务 npm 依赖已安装，5175（Vite）、1236（WS）和 11236（peer）端口空闲。`BACKEND_URL` 可指定测试后端。脚本自动启动和停止测试专用前端/协同服务，使用真实注册、登录和成员 API。测试会在指定后端留下 `e2e_` 开头的账号与对应测试资源，请使用本地测试数据库。资源/会话专项默认使用本地 5173/8080/1234 服务，结果写入 `test-results/resources-session.json`，结束时清理其测试资源。

Windows 默认使用已安装的 Edge；其他系统默认使用 Playwright Chromium，首次运行需 `npx playwright install chromium`。`BROWSER_CHANNEL` 可覆盖浏览器选择；看板、编辑器和资源专项也支持 `BROWSER_EXECUTABLE_PATH` 指定可执行文件。

测试涵盖注册/创建、登录回跳、成员权限、双会话富文本与看板同步、卡片增删改、表单校验与取消、并发编辑保留未改字段、远程删除拦截旧弹窗、拖拽、只读、房间隔离、刷新、375px 布局、断线保留草稿及重连、关闭旧客户端后的 SQLite 重启恢复和登出撤销。报告、截图、独立 SQLite 文件在忽略的 `test-results/` 中；筛选后的公开证据已归档至 [11 月 21 日证据](../../docs/05-evaluation/evidence/2026-11-21/after-fix/README.md)。11/27 整合版完整看板浏览器/REST 为 35 PASS（包括 viewer 拒绝拖拽、列和成员管理），权限专项 `node tests/security.e2e.mjs` 为 20 PASS；专项需隔离后端/测试签名密钥，具体见[结果](../../docs/05-evaluation/results.md)。性能脚本为 `node tests/collab.evaluation.mjs`。卡片功能的实际结果见 [验证记录](../../docs/05-evaluation/kanban-card-crud-2026-11-09.md)。

`test:editor` 需要 18082（后端）/1237（WS）/11237（peer）/5177（Vite）/18765（模型桩）端口空闲及已打包的后端 JAR。使用随机测试 JWT、独立 H2/SQLite，结束清理子进程，不调用外部模型。PowerShell 设置 `$env:EDITOR_FULL_REGRESSION='1'` 后运行，可在该独立后端上追加 35 项看板浏览器/REST、20 项权限及 F 双端回归。11/27 编辑器/API/AI 联调 32 PASS，覆盖选区浮动菜单、协作撤销、流式确认/取消/错误、权限、任务导入/来源和基础表格图片。物理输入法和多浏览器仍需人工验证，见[11/27 整合证据](../../docs/05-evaluation/evidence/2026-11-27-team-integration/README.md)。前端 Node runner 19 PASS；peer 状态 3 PASS（`npm test --prefix ../collab-server`），文本 helper assert 另列通过。

11/30 Markdown 修复增量：前端 Node 测试 21 PASS、编辑器/API/模拟 AI 联调 40 PASS、peer 状态 3 PASS及辅助断言通过，类型检查和构建通过；无新增真实模型调用。[本轮证据与复现](../../docs/05-evaluation/evidence/2026-11-30-ai-markdown/README.md)。上文各日期结果保留其历史范围。

## Mock 模式

Mock 仅供登录和列表的独立演示：开发环境设置 `localStorage.setItem('USE_MOCK_API', '1')` 后刷新，内置账号 `demo / 123456`。数据存在 `localStorage.MOCK_DB`。也支持 `VITE_USE_MOCK=1`。

Mock 令牌无法通过真实协同服务认证。联调编辑器/看板时删除 `USE_MOCK_API`、移除 `VITE_USE_MOCK=1`，重新启动前端并使用真实账号登录。

## 目录

- `src/api/`：接口适配、JWT 注入、异常处理与 Mock。
- `src/pages/`：登录、列表、工作区、富文本与看板。
- `src/collab/`：Yjs 看板数据模型与测试。
- `src/components/`：全局头部、多标签工具栏、反馈组件。
- `src/stores/`、`src/router/`、`src/services/`：状态、访问守卫和全局反馈。
- `tests/kanban.e2e.mjs`：完整应用联调测试（沿用原看板测试文件名）。
