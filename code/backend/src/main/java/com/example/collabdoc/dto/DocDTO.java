package com.example.collabdoc.dto;

import lombok.Data;

import java.time.LocalDateTime;

/**
 * 文档列表/详情返回体,role 为当前用户在该文档中的角色。
 */
@Data
public class DocDTO {

  private String docId;
  private String title;
  /** doc / board */
  private String docType;
  private Long ownerId;
  /** owner / editor / viewer */
  private String role;
  private LocalDateTime createdAt;
  private LocalDateTime updatedAt;
}
