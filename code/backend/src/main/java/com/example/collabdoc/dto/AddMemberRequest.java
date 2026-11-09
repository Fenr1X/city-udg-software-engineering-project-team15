package com.example.collabdoc.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * 邀请成员 / 变更成员角色请求(US-203),仅 owner 可调用。
 */
@Data
public class AddMemberRequest {

  @NotNull(message = "userId 不能为空")
  private Long userId;

  /** editor / viewer;owner 不允许通过此接口授予 */
  @NotBlank(message = "role 不能为空")
  private String role;
}
