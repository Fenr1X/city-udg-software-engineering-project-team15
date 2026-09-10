# 燃尽图(Burndown Chart)

> 课程硬性要求:Use burndown chart。每个 Sprint 结束归档一张到本目录,命名 `sprint1-burndown.png`,期末报告 Software Process 章节直接引用。

## 产出方式(二选一)

1. **GitHub Projects 自动**:Projects 内置 insight 图,Sprint 末截图;
2. **手工表**:维护 `sprint1.csv`(date, remaining_points),用任意工具画折线图导出。

```csv
date,remaining
2026-09-14,27
2026-09-15,25
...
```

## 要求

- X 轴:工作日;Y 轴:剩余故事点;理想线 + 实际线;
- Sprint 中途需求变更(增/减点数)要在图旁注明,否则燃尽线会"说谎"。
