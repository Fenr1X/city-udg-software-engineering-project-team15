# 2026-11-30 资源删除与标签页会话：已有结果归档

整理日期：2026-11-30。本目录从本机 `code/frontend/test-results/` 按原字节复制已有结果，**本次整理没有重跑产品测试，也没有调用真实模型**。不改写11/21、11/22、11/27、11/29的结果或 manifest。

## 结果与时间

| 原始文件 | 已有结果 | 文件内时间（北京时间 UTC+8） | 说明 |
| --- | --- | --- | --- |
| [resources-session.json](resources-session.json) | 9 PASS，errors为空 | 11/30 19:21:06–19:22:00 | 普通标签页三账号隔离、刷新身份、协作角色及只读、删除权限、取消/失败重试、整文档/看板删除、登出/401仅影响本页、无未捕获异常 |
| [editor-ai.json](editor-ai.json) | 32 PASS，errors为空 | 11/30 19:22:11–19:22:35 | 编辑器、API和模拟AI；结果内声明 HEAD `28ebe4b` 加工作树 |
| [kanban.json](kanban.json) | 35 PASS，errors为空 | 11/30 19:25:35（文件记录时间） | 看板回归；结果内声明 HEAD `28ebe4b` 加工作树 |

这些测试类别可能重叠，不把9+32+35称为独立实验样本总数。结果均来自同机自动浏览器，不代表三位真人或多台设备验收。此处没有补造 Maven/单测/构建的新原始输出。

## 版本与证据边界

- 归档时本地 HEAD 为 `28ebe4b67fe70750f1dc40a9286bc094399b81e4`，删除/会话功能仍在未提交工作树中，不能归为此提交单独运行的结果。
- 资源/会话 JSON 自身没有记录提交号；其时间、测试入口和归档来源可核查，但缺完整执行时源码 manifest。编辑器和看板 JSON 有版本字段。
- [manifest.json](manifest.json)记录三份结果的原字节 SHA-256，以及**归档时**观察到的前端源码/测试哈希；后者不是追补的“测试执行时快照”。
- 本批没有新增性能、跨浏览器、实体中文输入法、生产部署或模型效果结论。账号删除、资源跨库快照清理也不由这三份结果证明。

## 以后复验

项目根目录按[根README](../../../../README.md)启动后，可执行：

```powershell
npm --prefix code/frontend run test:resources
npm --prefix code/frontend run test:editor
npm --prefix code/frontend run test:e2e
```

先核对 `package.json` 中的入口以及测试所需本地服务。测试会创建专用账号和资源；此处只提供命令，没有在材料整理期间执行。新的复验应另存时间和版本，不覆盖本目录。

[过程证据整理](../../../04-process/burndown/recovery-2026-11-30.md) · [提交入口](../../../06-deliverables/SUBMISSION-README.md)
