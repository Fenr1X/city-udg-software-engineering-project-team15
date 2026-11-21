# 修复后原始证据（2026-11-21）

测试基线为 `b44112cf07439d3149e0931d907315c0fcaa8eae` 加当时的工作树改动，**不是声称该基线提交单独通过这些测试**。`manifest.json` 保存源码及证据 SHA-256；最终发布分支包含这些改动。JSON 的时间为 UTC，北京时间加 8 小时。

| 文件 | 内容 |
| --- | --- |
| [kanban.json](kanban.json) | 34 项真实浏览器/REST 联调，全部 PASS，浏览器错误 0 |
| [security.json](security.json) | 20 项 REST/原始 WS 权限检查，全部 PASS；包含正对照和有限观察窗口 |
| [latency.json](latency.json) / [latency.csv](latency.csv) | 2/6 客户端各三轮、每轮 200 次测量，共 1,200 次，无超时 |
| [manifest.json](manifest.json) | 环境关联说明、证据/源码哈希 |
| desktop.png / mobile.png | 实际看板及 375px 布局 |
| editor.png | 实际富文本界面 |
| card-create.png / card-edit-mobile.png | 实际卡片增改界面 |
| members-mobile.png | 实际成员管理窄屏界面 |

上一层 `kanban.json` 和 `permission-probe.json` 是修复前快照，保留其失败结果。当前结果与方法见[测试结果](../../../results.md)。没有归档账号数据库、JWT、内部密钥或模型凭据。安全报告中的过期时间是隔离测试令牌的时间值，不包含令牌。
