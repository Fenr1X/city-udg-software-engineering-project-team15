package com.example.collabdoc.security;

import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

/**
 * JWT 鉴权过滤器:解析请求头中的 Bearer Token,
 * 校验通过后将 CurrentUser 注入 SecurityContext。
 *
 * <p>已撤销(黑名单)的 Token 直接拒绝;过期 Token 返回 401。
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class JwtAuthFilter extends OncePerRequestFilter {

  public static final String ATTR_CURRENT_USER = "currentUser";

  private final JwtTokenProvider jwtProvider;
  private final TokenService tokenService;

  @Override
  protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                  FilterChain chain) throws ServletException, IOException {
    String token = extractToken(request);
    if (token != null) {
      try {
        Claims claims = jwtProvider.parse(token);
        String jti = jwtProvider.getJti(claims);
        if (tokenService.isBlacklisted(jti)) {
          throw new JwtTokenException(JwtTokenException.Error.TOKEN_INVALID);
        }
        Long userId = jwtProvider.getUserId(claims);
        String username = jwtProvider.getUsername(claims);
        CurrentUser currentUser = new CurrentUser(userId, username);

        UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
            currentUser, null, List.of(new SimpleGrantedAuthority("ROLE_USER")));
        SecurityContextHolder.getContext().setAuthentication(auth);
        request.setAttribute(ATTR_CURRENT_USER, currentUser);
      } catch (JwtTokenException e) {
        // 不直接抛异常,留到需要鉴权的接口由 Security 链返回 401
        log.debug("JWT 校验失败: {} - {}", e.getError(), request.getRequestURI());
        SecurityContextHolder.clearContext();
      }
    }
    chain.doFilter(request, response);
  }

  private String extractToken(HttpServletRequest request) {
    String header = request.getHeader("Authorization");
    if (header != null && header.startsWith("Bearer ")) {
      return header.substring(7);
    }
    return null;
  }
}
