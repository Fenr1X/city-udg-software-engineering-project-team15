-- V1__init.sql
-- 负责人:B+D (TECH-102) | 数据库初始化:用户、会话、文档、成员四张表
-- 看板列/卡片存于 CRDT 文档(SQLite 持久化),不在关系库建表

CREATE TABLE IF NOT EXISTS `sys_user` (
  `id`            BIGINT       NOT NULL AUTO_INCREMENT COMMENT '主键',
  `username`      VARCHAR(64)  NOT NULL                COMMENT '登录名,唯一',
  `password`      VARCHAR(100) NOT NULL                COMMENT 'BCrypt 密码哈希',
  `email`         VARCHAR(128) DEFAULT NULL            COMMENT '邮箱',
  `nickname`      VARCHAR(64)  DEFAULT NULL            COMMENT '昵称',
  `avatar`        VARCHAR(512) DEFAULT NULL            COMMENT '头像 URL',
  `created_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_username` (`username`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT ='用户表';

CREATE TABLE IF NOT EXISTS `doc_document` (
  `id`          BIGINT       NOT NULL AUTO_INCREMENT,
  `doc_id`      VARCHAR(64)  NOT NULL                COMMENT '文档唯一 ID(协同使用)',
  `title`       VARCHAR(255) NOT NULL                COMMENT '标题',
  `doc_type`    VARCHAR(16)  NOT NULL DEFAULT 'doc'  COMMENT '类型:doc / board',
  `owner_id`    BIGINT       NOT NULL                COMMENT '所有者用户 ID',
  `created_at`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_doc_id` (`doc_id`),
  KEY `idx_owner` (`owner_id`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT ='文档元数据表';

CREATE TABLE IF NOT EXISTS `doc_member` (
  `id`        BIGINT      NOT NULL AUTO_INCREMENT,
  `doc_id`    BIGINT      NOT NULL                COMMENT '文档主键 ID',
  `user_id`   BIGINT      NOT NULL                COMMENT '用户 ID',
  `role`      VARCHAR(16) NOT NULL DEFAULT 'viewer' COMMENT '角色:owner / editor / viewer',
  `created_at` DATETIME   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_doc_user` (`doc_id`, `user_id`),
  KEY `idx_user` (`user_id`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT ='文档成员与权限表';
