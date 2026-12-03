# 最终提交通知核对（2026-11-29）

> **12/1增补：** 课程通知要求不变；最新材料与发布状态见[交付入口](SUBMISSION-README.md)。正式队名team15、六学号、GitHub/Gitee及Gitee开发历史说明已同步报告；原66点基线已找回并获用户确认。以下11/29、11/30状态为历史，不作为今天缺口清单。

> **11/30材料更新：** 课程通知事实保持如下，下面的11,122词、队名待确认等描述为11/29历史状态。最新[报告PDF](final-report.pdf)为18页、正文11,555词、摘要150词；已补[24项交付里程碑与燃尽缺口说明](../04-process/burndown/recovery-2026-11-30.md)、两张过程图及[9/32/35项已有结果归档](../05-evaluation/evidence/2026-11-30-resources-session/README.md)。这些图不是真实燃尽；用户已确认正式队名为`team15`并同步报告首页，成员本人材料仍缺。最新本地核查见[11/30独立结果](validation/process-evidence-2026-11-30.json)；本轮未重新核验远端、提交/推送或上传Canvas，桌面11/29包仍旧。

依据用户提供的教师邮件截图 `Screenshot_20261129_155356_com_tencent_wework_Ma.jpg`（署名 Guanxing Chen），并核对本机 `week1-cs5351-project.pdf` 第17–20页。截图没有可提取的 Canvas 作业 URL。以下为要求核对，不表示已上传或取得教师批准。

## 正式提交方式

- 截止：**2026-12-01（周二）23:59，北京时间 UTC+8**。
- **每组一名成员，在 Canvas 上传一份 PDF**。
- 作业名称：**Mini-project Report and Source Code**。需登录本人课程 Canvas 查找，未编造 URL。
- 报告首页须包含组号、团队名称、项目标题、全体姓名和学号、GitHub 仓库链接。
- 教学团队必须能打开仓库并查看源码和每周开发历史。不能以不含 `.git` 的源码 ZIP 代替可访问的远程历史。
- 本邮件没有要求把源码 ZIP、PPT、录像作为额外 Canvas 附件；这些材料按课程其他实际通知处理。此前“Canvas或邮箱”的暂定说明以本次 Canvas 通知更新。

## 11/29首页与仓库差距（历史状态，以顶部更新为准）

| 要求 | 本地情况 | 完成动作 |
| --- | --- | --- |
| 组号 | Team / Group 15 已有 | 最终人工核对 |
| 团队名称，在成员名单前 | 尚未找到独立正式队名；首页明确为 Pending team confirmation | 提供团队正式名称；不能未经确认把产品名 DevCollab 当队名 |
| 项目标题 | DevCollab: Engineering an Authorized Collaborative Workspace for Small Software Teams | 已放首页 |
| 六人姓名和学号 | 中文姓名及六个学号已齐，首页并列拼音 | 本人确认拼音是否为正式英文署名 |
| GitHub 链接 | [公开仓库](https://github.com/Fenr1X/city-udg-software-engineering-project-team15)已建立，首页改为实际URL | 重新导出PDF并核对可点击链接；详见[发布记录](github-publication-2026-11-29.md) |
| 源码和每周开发历史可访问 | 13分支及50个已有提交已发布，匿名页面/源码/历史HTTP 200；默认集成分支，main仍是S1 | 已保留真实作者/日期；现有历史不保证覆盖每周。最终版本须核对远端SHA；教师实际查看/接受情况未知 |

GitHub迁移已保留实际提交历史，并通过无认证访问核对；没有压成一个ZIP替代历史、倒签或补造每周提交。现有历史本身不保证覆盖每周，缺失的过程记录仍需如实说明。匿名可访问不同于教师已实际查看或接受。

## Week 1 第17–20页核对

| 报告要求 | 当前材料与差距 |
| --- | --- |
| 约10,000词，排除图表、反思和引用；摘要150词 | 正文11,122词、摘要150词；词数方法见[word-count.json](word-count.json) |
| IEEE Transactions on Software Engineering 格式 | 已导出 IEEEtran Computer Society journal 双栏 PDF；仍需最终人工核对 |
| 引言1–1.5页、Related Work 1页、Preliminaries 1–2页、Solution 2–3页、Evaluation 2–5页、Conclusion 1页 | 相应章节已有；当前生成器会将表格浮动，不能以总页数声称每节页数已符合，需按最终PDF检查 |
| 每个 Sprint 约2页过程说明（共2×N页）；全项目燃尽图 | 三个Sprint叙述已有，尚未证实按每周期2页满足；仅有计划参考图和事件检查点，缺实际剩余量，不能声称已有真实全项目燃尽图 |
| 每人简介、本人反思、贡献声明及理由 | 六人身份齐，C/F有草稿；尚未收齐六人真实材料与确认 |
| Relative Contribution | 需说明及理由；第20页写明缺失时默认全员均等，不能自行编造比例或宣称全员已同意 |
| 技术内容、图表、示例、评估及现有工具比较 | 已有架构、示例、本地功能/历史测量与工具能力比较；没有真实模型质量/节时对照实验，应保留限制 |

因此，能本地运行和能导出PDF尚不足以认定课程材料全部齐全。GitHub发布及匿名访问已完成；优先补齐正式队名、六人真实个人材料和现有过程原件，并完成真人评审；没有的原始数据保持缺失。

## 上传操作清单

1. 一名组员确认 Canvas 作业入口，检查是否有文件名/大小等额外限制。
2. 六人核对姓名、学号、贡献和本人材料；Owner通读对应版本。
3. 已发布公开仓库、历史并更新首页链接；最终核对选定提交的远端SHA、默认分支和对应CI，打开PDF链接复核。
4. 重新导出PDF，逐项检查首页和链接，复核正文与过程材料。新版应重新打包并核验，不沿用旧哈希。
5. 12月1日23:59（UTC+8）前上传**一份最终PDF**，打开已上传文件核对，保存 Canvas 时间戳和回执。

[当前提交入口](SUBMISSION-README.md) · [完整剩余事项](submission-readiness-2026-11-29.md) · [报告源稿](final-report.md) · [PDF](final-report.pdf)
