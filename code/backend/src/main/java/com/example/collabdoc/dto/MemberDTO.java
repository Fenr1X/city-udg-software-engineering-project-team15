package com.example.collabdoc.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

/**
 * 文档成员列表项。
 */
@Data
@AllArgsConstructor
public class MemberDTO {

  private Long userId;
  private String username;
  private String nickname;
  /** owner / editor / viewer */
  private String role;
}
