# 最终提交通知核对（2026-11-29）

依据用户提供的教师邮件截图 `Screenshot_20261129_155356_com_tencent_wework_Ma.jpg`（署名 Guanxing Chen），并核对本机 `week1-cs5351-project.pdf` 第17–20页。截图没有可提取的 Canvas 作业 URL。以下为要求核对，不表示已上传或取得教师批准。

## 正式提交方式

- 截止：**2026-12-01（周二）23:59，北京时间 UTC+8**。
- **每组一名成员，在 Canvas 上传一份 PDF**。
- 作业名称：**Mini-project Report and Source Code**。需登录本人课程 Canvas 查找，未编造 URL。
- 报告首页须包含组号、团队名称、项目标题、全体姓名和学号、GitHub 仓库链接。
- 教学团队必须能打开仓库并查看源码和每周开发历史。不能以不含 `.git` 的源码 ZIP 代替可访问的远程历史。
- 本邮件没有要求把源码 ZIP、PPT、录像作为额外 Canvas 附件；这些材料按课程其他实际通知处理。此前“Canvas或邮箱”的暂定说明以本次 Canvas 通知更新。

## 当前首页与仓库差距

| 要求 | 本地情况 | 完成动作 |
| --- | --- | --- |
| 组号 | Team / Group 15 已有 | 最终人工核对 |
| 团队名称，在成员名单前 | 尚未找到独立正式队名；首页明确为 Pending team confirmation | 提供团队正式名称；不能未经确认把产品名 DevCollab 当队名 |
| 项目标题 | DevCollab: Engineering an Authorized Collaborative Workspace for Small Software Teams | 已放首页 |
| 六人姓名和学号 | 中文姓名及六个学号已齐，首页并列拼音 | 本人确认拼音是否为正式英文署名 |
| GitHub 链接 | 未提供；`origin` 只有 Gitee，首页明确为 Pending GitHub repository URL | 提供 GitHub 目的仓库；若要继续用 Gitee，需获得教师明确允许 |
| 源码和每周开发历史可访问 | 当前集成/API/报告修改仍在本地工作树；main 仍是 S1；未验证教学团队访问权限 | 将最终审阅版本和相关已有分支历史发布到确定的仓库，保留作者和真实日期，核对教师权限及 PDF 链接 |

GitHub 迁移应保留实际提交历史；不压成一个 ZIP 上传替代历史，不倒签或补造每周提交。现有历史本身也不保证覆盖每周，缺失的过程记录需如实说明。公开或私有仓库均应以教师能实际访问为完成条件，不能只检查自己的登录状态。

## Week 1 第17–20页核对

| 报告要求 | 当前材料与差距 |
| --- | --- |
| 约10,000词，排除图表、反思和引用；摘要150词 | 正文11,075词、摘要150词；词数方法见[word-count.json](word-count.json) |
| IEEE Transactions on Software Engineering 格式 | 已导出 IEEEtran Computer Society journal 双栏 PDF；仍需最终人工核对 |
| 引言1–1.5页、Related Work 1页、Preliminaries 1–2页、Solution 2–3页、Evaluation 2–5页、Conclusion 1页 | 相应章节已有；当前生成器会将表格浮动，不能以总页数声称每节页数已符合，需按最终PDF检查 |
| 每个 Sprint 约2页过程说明（共2×N页）；全项目燃尽图 | 三个Sprint叙述已有，尚未证实按每周期2页满足；仅有计划参考图和事件检查点，缺实际剩余量，不能声称已有真实全项目燃尽图 |
| 每人简介、本人反思、贡献声明及理由 | 六人身份齐，C/F有草稿；尚未收齐六人真实材料与确认 |
| Relative Contribution | 需说明及理由；第20页写明缺失时默认全员均等，不能自行编造比例或宣称全员已同意 |
| 技术内容、图表、示例、评估及现有工具比较 | 已有架构、示例、本地功能/历史测量与工具能力比较；没有真实模型质量/节时对照实验，应保留限制 |

因此，能本地运行和能导出PDF尚不足以认定课程材料全部齐全。优先补齐正式队名、GitHub及访问/历史、六人真实个人材料和现有过程原件；没有的原始数据保持缺失。

## 上传操作清单

1. 一名组员确认 Canvas 作业入口，检查是否有文件名/大小等额外限制。
2. 六人核对姓名、学号、贡献和本人材料；Owner通读对应版本。
3. 发布并核对最终仓库源码、历史、默认展示分支及教师可访问权限；更新报告首页实际链接。
4. 重新导出PDF，逐项检查首页和链接，复核正文与过程材料。新版应重新打包并核验，不沿用旧哈希。
5. 12月1日23:59（UTC+8）前上传**一份最终PDF**，打开已上传文件核对，保存 Canvas 时间戳和回执。

[当前提交入口](SUBMISSION-README.md) · [完整剩余事项](submission-readiness-2026-11-29.md) · [报告源稿](final-report.md) · [PDF](final-report.pdf)
