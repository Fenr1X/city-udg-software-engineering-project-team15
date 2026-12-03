package com.example.collabdoc.service;

import com.example.collabdoc.domain.User;
import com.example.collabdoc.dto.LoginRequest;
import com.example.collabdoc.dto.RegisterRequest;
import com.example.collabdoc.dto.TokenResponse;
import com.example.collabdoc.security.JwtTokenProvider;
import com.example.collabdoc.security.TokenService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * 认证服务:注册、登录(签发 JWT)、登出撤销。
 */
@Service
@RequiredArgsConstructor
public class AuthService {

  private final UserService userService;
  private final JwtTokenProvider jwtProvider;
  private final TokenService tokenService;

  /** 注册并签发 Token(注册即登录) */
  public TokenResponse register(RegisterRequest req) {
    User user = userService.register(req);
    return issueToken(user);
  }

  /** 登录 */
  public TokenResponse login(LoginRequest req) {
    User user = userService.login(req.getUsername(), req.getPassword());
    return issueToken(user);
  }

  private TokenResponse issueToken(User user) {
    String token = jwtProvider.generateToken(user.getId(), user.getUsername());
    return new TokenResponse(token, jwtProvider.getExpireSeconds());
  }

  /** 登出:撤销 Token(加入黑名单) */
  public void logout(String token) {
    tokenService.revoke(token);
  }
}
