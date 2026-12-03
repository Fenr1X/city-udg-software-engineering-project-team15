# 初期估点原件（2026-12-01找回）

两份 Markdown 从桌面旧项目 `Software Engineering  Project/Document/` 原字节复制，未修改正文。来源绝对路径与 SHA-256 见[核算清单](../../04-process/burndown/story-point-recovery-2026-12-01.json)。本次归档日期不等于原件写作日期，文件修改时间也不作为会议/冻结证据。

| 原件 | 逐项核算 | 范围 |
| --- | --- | --- |
| [需求分析与Scrum计划](original-requirements-scrum-plan.md) | 21条，共66点 | 四个两周Sprint的第一版需求总表 |
| [Sprint1-Backlog](original-four-sprint-backlog.md) | S1=27，S2=26，S3=26，S4=26，共105点 | 重新估点、新增故事、技术任务、测试与缓冲；S2–4原文标明预排，须在Planning细化 |

**12/1用户确认正式沿用第一版21条/66点及原分工；105点仅归档，不用于现行基线。** 三周期15/27/24为本次回溯归组，见[现行说明](../../04-process/burndown/README.md)。这两版估点不能相加。最初 Git `74bbb17` 已有27点的S1计划；后来课程采用三个Sprint（W2–5、W6–9、W10–13），目前没有找回105点转三周期的重新分配和范围审批记录。E个人故事将US-110列在S1，团队四周期预排列在S2，保留这一归属差异；TECH-103的2点已在S1的27点中，不重复累加。

原件的 `1点≈0.5人天` 是当时的容量假设，不是实际工时。计划中关于既有功能、完成情况、会议信息或DoD的描述也不是本次独立验证结果。当前实现与真实测试见[本轮证据](../../05-evaluation/evidence/2026-12-01-submission/README.md)。

执行 `python scripts/build-story-point-evidence.py` 可重算两表并重建[四周期计划图](../../04-process/burndown/original-four-sprint-plan.png)。图上只画计划边界105→78→52→26→0，没有推算实际完成点数。
