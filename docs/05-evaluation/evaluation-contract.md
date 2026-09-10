# Evaluation Contract(评估契约——先冻结,后比较)

> 课程要求(Slide 29):Define task, data, baseline, metric, threshold, and test cases **before** comparison. Report negative results and limitations without changing the goalposts.
> 本文件 W8(采集基线后)冻结;冻结后修改需在 Review 会说明理由并留版本记录。

## Eval-1 任务转录:文档 → 看板任务(AI 提取)

| 项 | 内容 |
|----|------|
| Task | 输入一篇含待办的开发纪要,工具提取任务卡片 |
| Data | 3 篇真实团队纪要(自写,含边界样例:无主待办、歧义表述) |
| Baseline | 现状:人工转录(记录耗时与遗漏数) |
| Metric | 提取准确率(3 名成员独立评判:动作/负责人/期限三元组对错)|
| Threshold | 准确率 ≥ 80%,人工转录耗时下降 ≥ 50% |
| Test cases | 提前写好预期输出,评估时不改 |

## Eval-2 实时协同性能

| 项 | 内容 |
|----|------|
| Task | 双端并发编辑 + 拖拽卡片 |
| Baseline | 单端编辑延迟;现状工具(如飞书文档)主观体验记录 |
| Metric | 端到端同步延迟 P95(本地埋点,发送→对端渲染) |
| Threshold | P95 < 500ms(局域网);双端同改一处最终一致 |
| Test cases | 并发场景脚本(同段落编辑、同时拖同一卡片),F 维护 |

## Eval-3 访问控制(安全)

| 项 | 内容 |
|----|------|
| Task | 非成员经 API / WS 试图读写文档 |
| Metric | 越权成功率(必须为 0);用例覆盖 401/403/WS 拒写 |
| Threshold | 全部越权用例被拒,且给出可操作的错误指引 |

## 结果与负结果记录(不得移动球门)

结果写入 `results.md`(Sprint 3 产出);**负结果与限制如实记录**,例如某场景延迟超标、AI 对某类纪要失效——照写,分析原因。
