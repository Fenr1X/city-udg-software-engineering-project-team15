package com.example.collabdoc.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/**
 * 添加文档成员请求(US-203,仅 owner)。
 */
@Data
public class MemberAddRequest {

  @NotBlank(message = "用户名不能为空")
  private String username;

  /** editor / viewer,缺省为 viewer */
  private String role;
}
