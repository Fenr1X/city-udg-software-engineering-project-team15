package com.example.collabdoc.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/**
 * 修改成员角色请求(US-203,仅 owner)。
 */
@Data
public class MemberRoleRequest {

  @NotBlank(message = "角色不能为空")
  private String role;
}
