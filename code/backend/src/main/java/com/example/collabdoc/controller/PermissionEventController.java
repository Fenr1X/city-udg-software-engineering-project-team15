package com.example.collabdoc.controller;

import com.example.collabdoc.common.BusinessException;
import com.example.collabdoc.common.ErrorCode;
import com.example.collabdoc.security.CurrentUser;
import com.example.collabdoc.security.JwtTokenException;
import com.example.collabdoc.security.JwtTokenProvider;
import com.example.collabdoc.security.TokenService;
import com.example.collabdoc.service.PermissionEventService;
import io.jsonwebtoken.Claims;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/**
 * 权限变更事件订阅接口(US-403)。
 *
 * <p>浏览器原生 {@code EventSource} 不能自定义请求头,所以这里额外支持 {@code ?token=}
 * 传令牌;用 fetch 读流(能带 Authorization 头)时走 SecurityContext,两条路都支持。
 * 令牌校验逻辑与 JwtAuthFilter 保持一致:验签 → 查黑名单(登出即失效)。
 */
@Slf4j
@RestController
@RequestMapping("/api/events")
@RequiredArgsConstructor
public class PermissionEventController {

  private final PermissionEventService permissionEventService;
  private final JwtTokenProvider jwtTokenProvider;
  private final TokenService tokenService;

  /** 订阅"我的权限变了"事件:SSE,事件名 permission-changed */
  @GetMapping(value = "/permissions", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
  public SseEmitter subscribe(@RequestParam(value = "token", required = false) String token) {
    Long userId = resolveUserId(token);
    log.debug("订阅权限事件: userId={}", userId);
    return permissionEventService.subscribe(userId);
  }

  private Long resolveUserId(String token) {
    Authentication auth = SecurityContextHolder.getContext().getAuthentication();
    if (auth != null && auth.getPrincipal() instanceof CurrentUser currentUser) {
      return currentUser.getUserId();
    }
    if (token == null || token.isBlank()) {
      throw new BusinessException(ErrorCode.UNAUTHORIZED);
    }
    try {
      Claims claims = jwtTokenProvider.parse(token);
      if (tokenService.isBlacklisted(jwtTokenProvider.getJti(claims))) {
        throw new BusinessException(ErrorCode.TOKEN_REVOKED);
      }
      return jwtTokenProvider.getUserId(claims);
    } catch (JwtTokenException e) {
      throw new BusinessException(e.getError().getCode(), e.getMessage());
    }
  }
}
