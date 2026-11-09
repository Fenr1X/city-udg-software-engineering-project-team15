package com.example.collabdoc.controller;

import com.example.collabdoc.common.ApiResponse;
import com.example.collabdoc.dto.LoginRequest;
import com.example.collabdoc.dto.RegisterRequest;
import com.example.collabdoc.dto.TokenResponse;
import com.example.collabdoc.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 认证控制器:注册、登录、登出。
 *
 * <p>路径前缀 /api/auth,在 SecurityConfig 中放行。
 */
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

  private final AuthService authService;

  /** 注册(US-101) */
  @PostMapping("/register")
  public ApiResponse<TokenResponse> register(@Valid @RequestBody RegisterRequest request) {
    return ApiResponse.ok(authService.register(request));
  }

  /** 登录(US-102) */
  @PostMapping("/login")
  public ApiResponse<TokenResponse> login(@Valid @RequestBody LoginRequest request) {
    return ApiResponse.ok(authService.login(request));
  }

  /** 登出(US-102):撤销当前 Token */
  @PostMapping("/logout")
  public ApiResponse<Void> logout(HttpServletRequest request) {
    authService.logout(extractBearer(request));
    return ApiResponse.ok();
  }

  private String extractBearer(HttpServletRequest request) {
    String header = request.getHeader("Authorization");
    if (header != null && header.startsWith("Bearer ")) {
      return header.substring(7);
    }
    return null;
  }
}
