package com.example.collabdoc.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/**
 * 添加文档成员请求(US-203,仅 owner)。
 */
@Data
public class MemberAddRequest {

  private String username;
  /** 已发布 API 兼容：用 userId 添加或更新普通成员；与 username 二选一。 */
  private Long userId;

  /** editor / viewer,缺省为 viewer */
  private String role;
}
