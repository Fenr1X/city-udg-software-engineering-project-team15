package com.example.collabdoc.controller;

import com.example.collabdoc.annotation.CurrentUser;
import com.example.collabdoc.common.ApiResponse;
import com.example.collabdoc.domain.User;
import com.example.collabdoc.dto.DocDTO;
import com.example.collabdoc.dto.UserInfoDTO;
import com.example.collabdoc.dto.UserUpdateRequest;
import com.example.collabdoc.service.DocumentService;
import com.example.collabdoc.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * 用户中心:当前用户信息、资料更新、最近协作文档。
 */
@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

  private final UserService userService;
  private final DocumentService documentService;

  /** 当前用户基本信息 */
  @GetMapping("/me")
  public ApiResponse<UserInfoDTO> me(
      @CurrentUser com.example.collabdoc.security.CurrentUser currentUser) {
    User user = userService.getById(currentUser.getUserId());
    return ApiResponse.ok(toDTO(user));
  }

  /** 更新当前用户资料(昵称 / 邮箱 / 头像) */
  @PutMapping("/me")
  public ApiResponse<UserInfoDTO> update(
      @CurrentUser com.example.collabdoc.security.CurrentUser currentUser,
      @Valid @RequestBody UserUpdateRequest request) {
    User user = userService.updateProfile(currentUser.getUserId(), request);
    return ApiResponse.ok(toDTO(user));
  }

  /** 最近协作文档(按更新时间倒序) */
  @GetMapping("/me/history")
  public ApiResponse<List<DocDTO>> history(
      @CurrentUser com.example.collabdoc.security.CurrentUser currentUser,
      @RequestParam(defaultValue = "10") int limit) {
    return ApiResponse.ok(documentService.recent(currentUser.getUserId(), limit));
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
