# Final Report 大纲(IEEE ToSE 格式,约 10000 词)

> 格式:IEEE Transactions on Software Engineering 模板(Word/LaTeX,从 IEEE Template Selector 下载),W10 起写作,W13 提交。各章字数为课程建议,图/表/自反思/参考文献不计入总词数。
>
> 模块草稿:安全部分见 [final-report-section-security.md](final-report-section-security.md)(B,第 11 周),汇总时并入第 4 章 Solution 与第 6 章 Evaluation。

- [ ] **Title**:信息量完整的标题(避免"XX 系统的设计与实现"式空题)
- [ ] **Team & Authors**:团队名在前,成员姓名+学号(`CHAN Tai Man 54321987` 格式)
- [ ] **Abstract**(150 词):解决什么问题、怎么解决、评估结果
- [ ] **1 Introduction**(1–1.5 页):背景 → 问题 → 现有工具的做法 → 为何不足 → 我们的想法与方案 → 评估概述
- [ ] **2 Related Work**(1 页):现有协同文档/看板/SE 工具的事实调研(Notion/飞书/Jira/GitHub Projects 等,以及 CRDT 相关论文),落到"为何仍不满足有界问题定义中的痛点"
- [ ] **3 Preliminaries**(1–2 页):CRDT 基础、Hocuspocus/Yjs、SSE、BCrypt 会话等读者必需的技术背景
- [ ] **4 Solution**(2–3 页):架构、ADR 关键决策(冲突机制/授权模型/AI 集成)、算法与代码节选、示例走查;**与 CS5351 课程知识点对应**(需求、架构、Agile、测试…)
- [ ] **5 Software Process**(每个 Sprint 2 页 × N):各 Sprint 目标/活动/产出/技术债处理;**整项目燃尽图**;过程改进点(Review 要求 Demo 时讲)
- [ ] **6 Evaluation**(2–5 页):按 evaluation-contract.md 执行的三个评估,含 baseline→change→measure 对比与负结果/限制
- [ ] **7 Conclusion**(1 页):成果回顾(过程/技术/交付物/最佳实践)与未来工作
- [ ] **Student Bio**:每人简介 + 对自身工作的 **self-reflection** + 贡献声明
- [ ] **Relative Contribution**:按 contributions.md 呈现(缺省视为均等)
- [ ] **References**:GB/T 或 IEEE 风格,不得虚构
