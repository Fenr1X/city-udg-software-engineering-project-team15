package com.example.collabdoc.dto;

import lombok.Data;

import java.time.LocalDateTime;

/**
 * 文档列表项。带上当前用户在该文档的角色,前端据此决定按钮是否可点。
 */
@Data
public class DocVO {

  /** 数据库主键(doc_document.id) */
  private Long id;
  /** 业务唯一键,协同房间号 / 前端路由都用它 */
  private String docId;
  private String title;
  /** doc / board */
  private String docType;
  private Long ownerId;
  /** 当前用户在该文档的角色:owner / editor / viewer */
  private String myRole;
  private LocalDateTime createdAt;
  private LocalDateTime updatedAt;
}
