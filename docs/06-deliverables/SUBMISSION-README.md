# team15 最新提交入口（2026-12-01）

> **2026-12-02状态更新：** [未完成事项、建议分工与完成条件](remaining-work-2026-12-02.md) · [六人个人材料/确认模板](member-final-confirmation-template.md)。原通知截止已过；组员是否已自行上传、是否需要/允许补交待实际回执核实，不能由助手未上传推断团队未交。

原通知截止：**2026-12-01 23:59，北京时间UTC+8；每组一人向Canvas的Mini-project Report and Source Code上传一份PDF。** 首页已列组号15、team15、项目标题、六人姓名学号、公开GitHub和Gitee，注明开发提交主要记录在Gitee。助手未代为上传Canvas，成员批准仍待真实记录。

| 材料 | 文件与说明 |
| --- | --- |
| 最终报告 | [PDF](final-report.pdf)、[源稿](final-report.md)、[HTML](final-report.html)、[词数](word-count.json)；IEEEtran双栏，摘要150词，正文约1.24万词；六人贡献和原66点基线已更新 |
| 最终带声演示PPT | **[Group_15.pptx](Group_15.pptx)**；第3页89.514秒H.264/AAC录屏、声音启用、点击播放；第5页介绍三Sprint。保留用户当前打开版本，教室电脑与人耳听音仍需实际检查 |
| 讲稿/备用版 | [英文操作脚本](demo-script-en-2026-12-01.md)、[双语讲稿](presentation-2026-12-01.md)、[大字提词](presenter-cues-2026-12-01.html)、[演示流程](demo-runbook-2026-12-01.md)；presentation-2026-12-01.pptx/PDF为无视频备用版，不能替代最终带声PPT |
| 本地运行与源码 | [README](../../README.md)、[启动脚本](../../scripts/start-local.ps1)；新机需Node/JDK17/Maven，读取本机Codex配置另需Python3.11+；依赖/账号/数据/密钥不随包分发 |
| 最新产品验证 | [12/1真实日志和JSON](../05-evaluation/evidence/2026-12-01-submission/README.md)：后端67、前端21、peer3及辅助、启动器7、看板35、编辑器/API/模拟AI40、权限20、资源/标签会话9及双端并发通过；0真实模型调用，无性能复测 |
| 故事点与过程 | [六人周燃尽图与说明](../04-process/burndown/weekly-burndown-notes.md)、[周图PDF](../04-process/burndown/weekly-burndown.pdf)、[群内9包/63份原文](../04-process/archive/member-weekly-2026-12-01/README.md)、[C的14份记录](../04-process/weekly-records/README.md)、[F归档](../04-process/archive/member-f-2026-11-30/README.md)、[三阶段摘要](../04-process/meeting-minutes/retrospective-index-2026-12-01.md)；原21条/66点与负责人不变，15/27/24为回溯归组。周曲线为估计，非同期实测或正式验收 |
| 六人贡献 | [证据说明](../04-process/contributions.md)、报告附录A；保留模块原作者，C集成与代理辅助单列；本人反思/认可与未经确认的百分比不代填 |
| 发布与检查 | [12/1记录](delivery-2026-12-01.md)、[草稿PR #1](https://github.com/Fenr1X/city-udg-software-engineering-project-team15/pull/1)；实际SHA/远端/CI按执行结果登记，不把历史CI当本轮结果 |

GitHub：[公开代码与最新交付](https://github.com/Fenr1X/city-udg-software-engineering-project-team15)。Gitee：[原始开发历史](https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15)。默认集成分支codex/team-integration-20261127，main为S1历史快照；两个远端tip可以不同，不能把“记录在Gitee”理解为新文件已双向同步。

## 人工收尾

**当前可执行待办：** [12/2未完成清单](remaining-work-2026-12-02.md)，含优先级、所需输入、建议接手与完成条件。[12/1快速检查](submission-final-audit-2026-12-01.md)保留核查依据。两项核心NFR已写明并与PPT一致；仍需注意每Sprint约2页的过程篇幅、个人简介/本人反思及以下实际确认工作。

1. 六人核对贡献、补真实个人反思；owner读diff并在现有PR记录实际评审，不代签。
2. 六人周记已按周回溯整理，S1约10/5、S2约11/2、S3至11/24，11/25—12/1另列收尾；相同工作不重复计点。课程未明确要求每日采样。原始会议、同期点数观测/范围变化/正式故事验收仍缺，保留来源限制；最终1流程点为真人审阅/贡献确认待做。
3. 在接收电脑打开Group_15.pptx，实际播放第三页并听声音；按所选功能做五分钟彩排。
4. 核对实际上传成员的Canvas回执、时间戳和文件版本；如需补交，先确认平台/教师实际安排。助手没有向邮箱或课程平台发送材料。

桌面11/29候选是旧快照。最新12/1候选在本轮打包后生成，以其中manifest与SHA为准。ZIP不含.git，历史从远程仓库查阅；不含本机密钥、数据库、依赖或工具。

成员：吴凌云72610720（A）、韩文健72611010（B）、肖人元72610884（C）、孙瑞延72610534（D）、朱门第72610208（E，Capybaza仓库自我署名）、温尔轩72610048（F）。
