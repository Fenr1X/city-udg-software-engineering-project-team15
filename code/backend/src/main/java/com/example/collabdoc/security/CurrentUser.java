package com.example.collabdoc.security;

import lombok.AllArgsConstructor;
import lombok.Data;

/**
 * 当前登录用户的安全上下文(由 JwtAuthFilter 注入 SecurityContext)。
 */
@Data
@AllArgsConstructor
public class CurrentUser {
  private Long userId;
  private String username;
}
