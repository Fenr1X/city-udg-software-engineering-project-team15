package com.example.collabdoc.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class TokenResponse {

  private String token;
  /** Token 过期时间(秒) */
  private long expiresIn;
  private String tokenType;

  public TokenResponse(String token, long expiresIn) {
    this(token, expiresIn, "Bearer");
  }
}
