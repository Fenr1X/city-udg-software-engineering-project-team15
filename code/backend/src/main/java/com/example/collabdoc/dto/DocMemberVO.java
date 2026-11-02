package com.example.collabdoc.dto;

import lombok.Data;

import java.time.LocalDateTime;

/**
 * 文档成员项。username 由 sys_user 补全,便于前端直接展示。
 */
@Data
public class DocMemberVO {

  private Long userId;
  private String username;
  /** owner / editor / viewer */
  private String role;
  private LocalDateTime createdAt;
}
