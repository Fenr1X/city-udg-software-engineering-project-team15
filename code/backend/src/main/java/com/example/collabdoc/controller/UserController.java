package com.example.collabdoc.controller;

import com.example.collabdoc.annotation.CurrentUser;
import com.example.collabdoc.common.ApiResponse;
import com.example.collabdoc.domain.User;
import com.example.collabdoc.dto.UserInfoDTO;
import com.example.collabdoc.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 用户中心:当前用户基本信息。
 */
@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

  private final UserService userService;

  /** 当前用户基本信息 */
  @GetMapping("/me")
  public ApiResponse<UserInfoDTO> me(@CurrentUser com.example.collabdoc.security.CurrentUser currentUser) {
    User user = userService.getById(currentUser.getUserId());
    return ApiResponse.ok(toDTO(user));
  }

  private UserInfoDTO toDTO(User user) {
    UserInfoDTO dto = new UserInfoDTO();
    dto.setId(user.getId());
    dto.setUsername(user.getUsername());
    dto.setEmail(user.getEmail());
    dto.setNickname(user.getNickname());
    dto.setAvatar(user.getAvatar());
    dto.setCreatedAt(user.getCreatedAt());
    return dto;
  }
}
