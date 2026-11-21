-- V2__demo_seed.sql
-- 负责人:B | 第 10 周:演示环境冻结,灌入种子账号与示例文档
-- 说明:演示统一密码 Demo@123456(BCrypt);重复执行安全(ON DUPLICATE KEY UPDATE)。
-- 账号与角色:alice=owner / bob=editor / carol=viewer / dave=非成员

INSERT INTO `sys_user` (`username`, `password`, `email`, `nickname`) VALUES
  ('alice', '$2a$10$IupA8neuQMlJ5AJuShm56.Emt.jKKtkaahOSnFCZwwDCqrTSBNX16', 'alice@demo.local', 'Alice'),
  ('bob',   '$2a$10$IupA8neuQMlJ5AJuShm56.Emt.jKKtkaahOSnFCZwwDCqrTSBNX16', 'bob@demo.local',   'Bob'),
  ('carol', '$2a$10$IupA8neuQMlJ5AJuShm56.Emt.jKKtkaahOSnFCZwwDCqrTSBNX16', 'carol@demo.local', 'Carol'),
  ('dave',  '$2a$10$IupA8neuQMlJ5AJuShm56.Emt.jKKtkaahOSnFCZwwDCqrTSBNX16', 'dave@demo.local',  'Dave')
ON DUPLICATE KEY UPDATE
  `password` = VALUES(`password`),
  `email`    = VALUES(`email`),
  `nickname` = VALUES(`nickname`);

INSERT INTO `doc_document` (`doc_id`, `title`, `doc_type`, `owner_id`) VALUES
  ('doc-demo-001', '演示文档:周会纪要', 'doc',
   (SELECT `id` FROM `sys_user` WHERE `username` = 'alice'))
ON DUPLICATE KEY UPDATE
  `title` = VALUES(`title`);

INSERT INTO `doc_member` (`doc_id`, `user_id`, `role`) VALUES
  ((SELECT `id` FROM `doc_document` WHERE `doc_id` = 'doc-demo-001'),
   (SELECT `id` FROM `sys_user` WHERE `username` = 'alice'), 'owner'),
  ((SELECT `id` FROM `doc_document` WHERE `doc_id` = 'doc-demo-001'),
   (SELECT `id` FROM `sys_user` WHERE `username` = 'bob'), 'editor'),
  ((SELECT `id` FROM `doc_document` WHERE `doc_id` = 'doc-demo-001'),
   (SELECT `id` FROM `sys_user` WHERE `username` = 'carol'), 'viewer')
ON DUPLICATE KEY UPDATE
  `role` = VALUES(`role`);
