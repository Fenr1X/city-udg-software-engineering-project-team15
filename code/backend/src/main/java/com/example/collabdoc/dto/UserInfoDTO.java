package com.example.collabdoc.dto;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class UserInfoDTO {
  private Long id;
  private String username;
  private String email;
  private String nickname;
  private String avatar;
  private LocalDateTime createdAt;
}
