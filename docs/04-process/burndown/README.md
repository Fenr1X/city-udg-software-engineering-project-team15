# 故事点与燃尽依据（2026-12-01）

**正式采用最初21条用户故事、合计66点，原故事点和负责人不变。** 用户于12/1明确确认“直接套用旧的66，我们确实也是这么分的”。原始总表已找回并原字节归档，不需要重新编一套估点。来源、SHA及核算见[原件说明](../../02-requirements/archive/README.md)、[原始66点CSV](original-requirements-66-points.csv)和[核算JSON](story-point-recovery-2026-12-01.json)。

## 当前周燃尽图

![六人工作记录回溯的周燃尽图](weekly-burndown.png)

[完整说明与周表](weekly-burndown-notes.md) · [PDF](weekly-burndown.pdf) · [分Sprint图](weekly-sprint-burndown.png) · [周数据CSV](weekly-burndown-estimates.csv) · [逐故事分解CSV](weekly-story-estimates.csv) · [方法JSON](weekly-burndown-method.json)。

包含[A/B/D/E的9个原ZIP与63份不同原文](../archive/member-weekly-2026-12-01/README.md)、[C此前14份记录](../weekly-records/README.md)、[F已归档汇总](../archive/member-f-2026-11-30/team-weeks-01-12.md)，并与Git和测试证据交叉整理。69个ZIP条目中6个为字节重复；同周不同稿与C的跨周/单日补充保留，但相同工作不重复计点。B明确未执行的计划不计完成。

**实线是12/1回溯估计，记录未提供精确剩余点；不能称同期实测或正式故事验收。** 采用用户回忆的近似边界：S1至10/5、S2至11/2、S3至11/24；11/25—12/1为收尾。常规约每七天一个节点，11/24额外标记阶段结束。最终剩余US-503的1点是owner真实审阅和成员贡献确认待做，不是平台上传。每个故事只在原66点范围内扣一次，不能从本图推个人贡献率。

## 三周期归组

| 周期 | 故事范围 | 点数 | 内容 |
| --- | --- | ---: | --- |
| S1 W2–5 | US-101/102、201–205、301 | 15 | 账号、资源、基础协作权限及看板类型入口 |
| S2 W6–9 | US-302–307、401/402 | 27 | 看板维护/拖拽/同步/持久化、AI辅助和流式预览 |
| S3 W10–13 | US-403/404、501–503 | 24 | AI指令/任务、测试部署与流程交付 |
| 总计 | 原21条故事，不增项、不重估 | 66 | 同一故事多人协作只计一次 |

这张表是12/1依据原始范围和三个阶段成果作的**回溯归组**，不冒充当时冻结的三周期Planning记录，也不表示故事已全部验收。测试、部署和流程贯穿各期，表中归属是主交付阶段。上图采用用户回忆的近似自然日，课程周与日期的官方映射仍未取得。原额外US-206/207/208/110等ID仅作技术追踪，不另加到66点。

[本次选用故事表](selected-66-point-backlog.csv)保留每条原负责人和点数，accepted_points空白表示未取得正式验收扣点记录；空白不是0分。原件中的1点≈0.5人天是早期容量假设，不能据此换算真实工时或个人贡献率。

## 保留的计划图与同期观测缺口

![原66点范围的三周期计划参考，15/27/24为本次回溯归组；无实际观测曲线](selected-66-point-plan.png)

[PNG](selected-66-point-plan.png) / [PDF](selected-66-point-plan.pdf) / [SVG](selected-66-point-plan.svg) / [计划CSV](selected-66-point-plan.csv)。整项目边界计划为66→51→24→0；三个周期的小图均为四个相对周的理想线。**图上没有真实实际线，也不表示实际剩余为0。**

计划基线已经恢复，上方另有据周记整理的估计曲线；同期剩余点观测、范围变化和正式验收扣点仍未恢复。[实际观测空模板](actual-observations-template.csv)仍为零条观测。课程要求周站会、使用燃尽图及整项目燃尽，未明确要求每日采样；这里按周整理。不能从提交数、测试数、演示卡片数倒推出测量值或完成率。

## 历史估点版本

另一本后续预排表为27/26/26/26，共105点，含重估、新故事、技术/测试/缓冲；S2–4原文还注明需Planning。依用户决定，**105点不用于本次报告/现行燃尽基线，也不与66点相加**。其[原件](../../02-requirements/archive/original-four-sprint-backlog.md)、[CSV](original-four-sprint-105-points.csv)、[四期计划图](original-four-sprint-plan.png)仅归档供追溯。原[27点S1理想图](ideal-plan.png)也只对应这一历史版本。

## 交付证据与过程回顾

[三阶段回溯摘要](../meeting-minutes/retrospective-index-2026-12-01.md)按真实提交整理问题、依赖和改进，不补造开会、发言、出席或批准。[11/30交付时间线](delivery-timeline.png)、[24项里程碑](milestones.csv)、[历史Git导出](git-history.csv)、[检查点](checkpoints.csv)按原日期保留。11/30的[燃尽状态图](burndown-data-status.png)描述当时只找回27点的状态，已由本次66点基线说明补充。

12/1全回归：后端67、Node21、peer3及辅助断言、启动器7、看板35、编辑器/API/模拟AI40、权限20、资源/标签会话9及双端收敛通过；[原始证据](../../05-evaluation/evidence/2026-12-01-submission/README.md)。这些是本地功能验证，不是正式故事Done或性能复测。当前发布结果见[12/1交付记录](../../06-deliverables/delivery-2026-12-01.md)。

后续固定每周时点保留日期、Sprint、初始范围、增减范围、已验收故事及证据、剩余点数和记录人；缺检查点记为缺失。正式燃尽计算为原范围+累计新增−累计移除−累计正式验收点数，本次剩余工作估计独立保存，不能补成历史实测。
