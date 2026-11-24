-- V3__doc_task.sql
-- 负责人:D (US-402) | 文档待办提取:文档正文 → 看板任务
--
-- 说明:看板卡片本体存于 CRDT(Yjs/SQLite),由协同服务负责;
-- 本表只落库"从文档正文抽取出来的待办",用于跨端展示、状态统计与幂等去重。
-- 不建外键:与 V1 保持一致(关联完整性由应用层保证),避免分库/独立运行时的迁移失败。

CREATE TABLE IF NOT EXISTS `doc_task` (
  `id`         BIGINT       NOT NULL AUTO_INCREMENT,
  `doc_id`     BIGINT       NOT NULL                 COMMENT '所属文档主键 doc_document.id',
  `title`      VARCHAR(255) NOT NULL                 COMMENT '待办标题(已去列表符号与首尾空白)',
  `assignee`   VARCHAR(64)  DEFAULT NULL             COMMENT '负责人(文本形式,可空)',
  `due_date`   DATE         DEFAULT NULL             COMMENT '截止日期,解析不到则 NULL',
  `status`     VARCHAR(16)  NOT NULL DEFAULT 'todo'  COMMENT '状态:todo / doing / done',
  `source`     VARCHAR(16)  NOT NULL DEFAULT 'llm'   COMMENT '来源:llm 模型抽取 / rule 规则回退',
  `created_by` BIGINT       DEFAULT NULL             COMMENT '提取发起人用户 ID',
  `created_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  -- 同一文档内标题唯一:重复提取时靠唯一键 + 应用层跳过实现幂等
  UNIQUE KEY `uk_doc_title` (`doc_id`, `title`),
  KEY `idx_doc_status` (`doc_id`, `status`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT ='文档待办(US-402)';
