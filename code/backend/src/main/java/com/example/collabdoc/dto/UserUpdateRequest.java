package com.example.collabdoc.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * 更新当前用户资料请求;字段为 null 表示不修改。
 */
@Data
public class UserUpdateRequest {

  @Size(max = 64, message = "昵称最长 64 字符")
  private String nickname;

  @Email(message = "邮箱格式不正确")
  @Size(max = 128, message = "邮箱最长 128 字符")
  private String email;

  @Size(max = 512, message = "头像 URL 最长 512 字符")
  private String avatar;
}
