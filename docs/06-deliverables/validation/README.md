> **12/2 C反思补充件：** [核查JSON](member-c-reflection-2026-12-02.json)、[英文反思](../member-c-reflection-2026-12-02.md)、[独立PDF](../member-c-reflection-2026-12-02.pdf)。663词、2页；段落完整性、身份及辅助披露、页内文字边界和文件哈希检查通过，两页渲染已目视检查。本次不重导报告或PPT，不重跑产品测试；本人通读确认仍待完成。

> **12/2当前材料核查：** [结果JSON](submission-2026-12-02.json)、[提交入口](../SUBMISSION-README.md)、[修改与发布记录](../delivery-2026-12-02.md)。报告28页、正文15,183词、摘要150词；三期各两页，六人工作简介已补齐。核查原66点、周账本、原ZIP、六人来源、PDF三副本与链接、PPT媒体结构及历史源码/证据哈希。本轮只检文档，不重跑产品或模型；当前性能和功能结论沿用各自原日期证据。

> **12/2公开发布核查：** [结果JSON](github-publication-2026-12-02.json)确认GitHub默认分支指向正文修订提交`d5b23e6`；8个交付文件匿名下载成功，内容与该提交逐字节一致。本次远程CI未检查。

> 以下12/1及更早记录保留历史结果。其页数、词数、发布SHA和CI不应当作本轮版本。

> 12/1材料核查见[当时结果](submission-2026-12-01.json)和[发布记录](../delivery-2026-12-01.md)。历史测试原件及manifest保留其原日期与结论；当前报告词数见[最新JSON](../word-count.json)。

> **12/1验证：** 见[最新交付记录](../delivery-2026-12-01.md)；产品全回归在[证据目录](../../05-evaluation/evidence/2026-12-01-submission/README.md)，材料复核结果为[submission-2026-12-01.json](submission-2026-12-01.json)。旧验证只对应其原日期与版本。

11/30新增材料包括[三周期整理总览](../../04-process/burndown/recovery-2026-11-30.md)、24项里程碑、21个剩余点数为空的检查点、52条本地提交和两张已嵌报告的过程图。三份既有测试按原字节[归档](../../05-evaluation/evidence/2026-11-30-resources-session/README.md)，分别9/32/35项PASS；归档时源码快照不能补作历史执行时manifest。正式队名已按用户确认补为`team15`，核查包括报告源稿及HTML、TeX和PDF首页的一致性。报告首页和附录图已由代理目视；真人完整通读仍待完成。真实燃尽、个人材料/确认和正式审阅/上传的缺口均保留。

**11/29历史导出：** [当时结果](submission-2026-11-29.json)记录报告17页、正文11,122词、摘要150词；首页已补实际GitHub链接，正式队名待确认。[公开访问/分支证据](github-publication-2026-11-29.json)与[9851e7b远程CI](github-actions-2026-11-29.json)单独记录。PPTX/PDF为10页，10页均含中英文备注，主流程300秒。文件链接、JSON、PowerShell语法、PDF文字和幻灯片边界由当时脚本检查。代理已目视当时总览，无明显裁切；真人逐页通读与计时彩排待完成。旧[材料校验脚本](../../../scripts/validate-deliverables.py)和[打包脚本](../../../scripts/package-submission.py)会刷新历史日期输出，本次没有运行；桌面11/29候选包仍为旧快照，打包前还须排除PPT锁文件。

# 本地交付复核（2026-11-21）

本轮面向 `codex/submission-ready-20261121`。完整机器结果见 [release-check.json](release-check.json)，幻灯片导航与打印几何结果见 [browser-export-check.json](browser-export-check.json)，四个 PowerShell 脚本的解析结果见 [powershell-syntax.json](powershell-syntax.json)。此处记录本地自动检查，不代表已经获得 owner、教师或远程 CI 的批准。

- 报告正文 10,058 词、摘要 150 词；历史口径与哈希见[当时复核](release-check.json)，报告 PDF 16 页且各页有可提取文字。
- 演示 PDF 7 页；HTML 在 1280×720 下七页均无横向溢出或导航遮挡，键盘翻页检查通过，打印内容无裁切。视觉抽查包括报告第一页/中间页及演示架构/成员页；尚未真人计时彩排。
- Markdown 本地文件链接、文档 JSON、CI YAML、PowerShell 语法及 `git diff --check` 检查；历史归档只修正迁移后相对链接，不更新其历史结论。
- 修复后原始证据为 34 PASS、20 PASS、1,200 条成功测量/零超时；CSV 每个客户端数和轮次组合 200 条，共六组。此项复核已有结果与文件一致性，没有重复运行功能测试。
- 原始 manifest 的 10 个证据哈希全部匹配。122 个源码条目中仅三个模块 README 在测试后更新说明，准确的新旧 SHA-256 保存在机器结果中；可执行源码与测试快照一致，原 manifest 保持原样。
- 新增文本经私钥/JWT/常见 API token 模式扫描未发现匹配；这是有限模式检查。数据库、依赖、运行日志、环境文件及本机工具均不进入本轮提交。

报告源文件、HTML/PDF、演示源文件、HTML/PDF、视频脚本与词数文件的 SHA-256 记录在机器结果内；PDF 按原始字节、文本按 CRLF 转 LF 后的 UTF-8 字节计算，避免 Git 检出换行差异。原始证据通过 `.gitattributes` 保留字节。原 manifest 的源码哈希保留 Windows 实测时的原始字节口径，机器结果另附 119 个未改动源码的 LF 哈希供跨系统比较；三个更新说明的 README 只记录准确的新旧原始哈希。不对结果文件自身做循环哈希。源码测试基线是 `b44112c` 加当时工作树，不能把这些结果错误归到基线提交单独执行。

仍待完成的项目见[交付状态](../submission-status-2026-11-21.md)：AI 产品闭环、光标、真实用户比较、正式模板与成员声明、真实过程证据、owner 评审/远程 CI、实际录屏与课堂彩排。成员 B/E 学号暂待定，Git 作者 Capybaza 的实名映射尚未确认。
