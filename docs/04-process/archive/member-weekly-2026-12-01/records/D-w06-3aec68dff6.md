# CS5351 小组成员每周工作记录

## 第 6 周（10 月 13 日—10 月 19 日）

- **姓名：** 孙瑞延（后端业务逻辑与大模型 Agent 架构师）
- **周次 / 日期：** 第 6 周，10 月 13 日—10 月 19 日
- **本周原本打算做什么：** 做 Prompt 模板和 `AgentService`，把润色/翻译/总结/续写四个动作的提示词编排出来。
- **本周实际做了什么：**
    - 写 `PromptTemplateService`：从 `classpath:prompts/*.txt` 加载模板，按 `{{key}}` 占位符渲染；
    - 新增 4 个模板：`polish.txt`（润色）、`translate.txt`（翻译，支持 `{{lang}}`）、`summarize.txt`（总结）、`continue.txt`（续写）；
    - 写 `AgentService`：做 action 白名单校验（polish/translate/summarize/continue），按 action 选 system 提示词并组装 user prompt，暂时只接了非流式 `run`；
    - 补了 `AgentRequest` DTO（action / text / targetLang）。
- **现在做到哪一步：** 做了一部分；提示词和 action 编排写完了，`AgentController` 的接口和 SSE 流式还没接。
- **怎么确认或找到成果：** `code/backend/src/main/java/com/example/collabdoc/service/PromptTemplateService.java`、`service/AgentService.java`、`dto/AgentRequest.java`、`src/main/resources/prompts/`。
- **遇到的问题 / 需要哪个组员帮忙：** 翻译目标语言默认给「英文」，但产品上要不要支持用户自选、默认值是什么，要和 A/C 确认；提示词里让模型「只输出正文」的约束在没真实 Key 前没法验证效果。
- **下周准备做什么：** 完成 `AgentController` 的 `/api/agent/run` 和 `/api/agent/stream`，把 SSE 的流式返回做出来。
- **本周投入时间〔选填〕：** 未记录
