# DevCollab 成果与验收状态

更新至 2026 年 11 月 27 日，文件名保留历史日期。最新[整合统筹](../06-deliverables/team-integration-2026-11-27.md)及[证据](evidence/2026-11-27-team-integration/README.md)已补。历史行的“已验收”为对应归档或成员自述的称谓，不作为本轮人工批准。

| 范围与版本 | 当前结果 | 依据和边界 |
| --- | --- | --- |
| 团队审阅 `codex/team-integration-20261127` · `7d291a8` | **本地自动化通过，人工评审待完成。** B/D、E、F均已合入；A无新增。 | Maven43、前端19、peer状态3、编辑器/API/AI32、看板35、权限20及双端检查通过；模拟模型，无新性能样本。独立AI身份、生成中撤权/409、异常恢复、真人/IME、远程CI未验。[本轮证据](evidence/2026-11-27-team-integration/README.md) |
| 团队集成 `586293c` | **集成基线已验收。** 工作区、文档与看板、成员权限及正常重启恢复的已测路径可复现。 | 11 月 21 日归档有 34 项浏览器/REST 与 20 项权限检查通过。A 的工作区前端 `9e24835` 和 E 的看板 CRDT `c649b0e` 已在这条集成历史中。 [集成测试原始记录](evidence/2026-11-21/after-fix/README.md) |
| C `codex/member-c-editor-ai-20261122` · `70bee79` | **个人分支已验收。** 远端光标、富文本、AI 预览与确认、候选任务导入等已测路径通过。 | C 批次 25 项编辑器检查、34 项既有浏览器检查和 20 项权限检查通过。AI 使用本地模拟服务。 [C 验收记录](evidence/2026-11-22/README.md) |
| B `feat/member-b` · `72dc74b` | 分支可核对。该提交包含新增接口、构建与契约修复。 | 旧权限路径引用 11 月 21 日团队测试。B 最新代码已进入 D 分支，相关检查按 D 的实际覆盖范围引用。 [B 提交](https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15/commit/72dc74bdc07678438eb47db6dba8bfae76856e96) |
| D `feat/member-d` · `759c02b` | **个人分支的后端测试已验收。** | 提交说明和 D 周记录均记录 Maven 43 项通过、打包成功。覆盖任务提取、权限和通知等已列用例。最终整合浏览器联调待验证。 [D 提交与自测说明](https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15/commit/759c02bc0ab7ff3a662fab3d3d6fc46bf84e9714) |
| E `member_E` · `42eed22` | **个人分支的虚拟协作者文本辅助测试通过。** | 11 月 25 日以该提交的两个原始测试文件复核，Node 24.21.0 运行 `virtual-peer.test.cjs` 输出 `virtual-peer text helpers OK`。使用 Yjs 13.6.33 与 Hocuspocus Provider 2.15.3。范围为 Yjs 文本写入与读取辅助函数，真实模型和跨分支端到端联调待验证。 [E 提交](https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15/commit/42eed22fd2a0ce2f123fe0fe3a042ba5b50de42f) |
| F `codex/member-f-ci-20261125` · `26a875f` | **个人分支已验收。** 11 月 24 日本地看板 35 项、编辑器断言修正后 25 项通过。11 月 25 日双端 CI 入口通过。 | 11 月 24 日两批六会话浏览器测量各 1,200 个有效样本、零超时。输入／拖拽 P95 分别为 42.91／88.98 ms 和 23.32／142.30 ms。Y.Map 回调单列。双端入口只检查同卡与同文档，远程 CI 待验证。 [F Test Report](evidence/2026-11-24-member-f/README.md) · [11 月 25 日 JSON](evidence/2026-11-25-member-f/member-f-browser-concurrency.json) |

11/27 已核对纳入分支并完成关键合并回归；各历史行仍描述原版本。定版仍需 owner 通读、真实组员批准、真人与课堂演示验证。模型效果、用户节时、跨设备性能及远程 CI 状态，以对应版本的实测或运行记录为准。
