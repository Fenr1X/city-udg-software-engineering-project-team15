> 最新导出复核见[11/29结果](submission-2026-11-29.json)与[提交入口](../SUBMISSION-README.md)。下文保留11/21历史结论；10058词/16页不可用于当前稿。当前词数见[新JSON](../word-count.json)。

11/29当前稿：报告17页、正文11,122词、摘要150词；首页已补实际GitHub链接，正式队名待确认。[公开访问/分支证据](github-publication-2026-11-29.json)与[9851e7b远程CI](github-actions-2026-11-29.json)单独记录。PPTX/PDF为10页，10页均含中英文备注，主流程300秒。文件链接、JSON、PowerShell语法、PDF文字和幻灯片边界由脚本检查。代理已目视两份总览，无明显裁切；真人逐页通读与计时彩排待完成。[材料校验脚本](../../../scripts/validate-deliverables.py)和[打包脚本](../../../scripts/package-submission.py)在有Git及本地编译/语法检查产物的维护者工作区执行；解压包可按根README运行产品及功能回归，演示和回归脚本的版本号会改读包内清单。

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
