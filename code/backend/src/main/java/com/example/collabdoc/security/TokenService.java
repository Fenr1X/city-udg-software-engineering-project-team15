package com.example.collabdoc.security;

import io.jsonwebtoken.Claims;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.concurrent.ConcurrentHashMap;

/**
 * Token 服务:登出撤销通过内存黑名单实现(NFR-04)。
 *
 * <p>单实例演示环境:jti -> 过期时间戳,访问时惰性清理过期项。
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class TokenService {

  private final JwtTokenProvider jwtProvider;

  /** Access Token 黑名单:jti -> 过期时间戳(毫秒) */
  private final ConcurrentHashMap<String, Long> blacklist = new ConcurrentHashMap<>();

  /**
   * 登出:将 Token 的 jti 加入黑名单。
   */
  public void revoke(String token) {
    if (token == null) {
      return;
    }
    try {
      Claims claims = jwtProvider.parse(token);
      long expireMs = claims.getExpiration().getTime();
      if (expireMs > System.currentTimeMillis()) {
        blacklist.put(jwtProvider.getJti(claims), expireMs);
      }
      pruneExpired();
    } catch (JwtTokenException ignored) {
      // 已过期无需拉黑
    }
  }

  /** 清理已过期的黑名单条目,避免条目随登出次数无界增长 */
  private void pruneExpired() {
    long now = System.currentTimeMillis();
    blacklist.entrySet().removeIf(e -> e.getValue() < now);
  }

  /**
   * 检查 Token 是否已被撤销(惰性清理过期项)。
   */
  public boolean isBlacklisted(String jti) {
    Long expireMs = blacklist.get(jti);
    if (expireMs == null) {
      return false;
    }
    if (expireMs < System.currentTimeMillis()) {
      blacklist.remove(jti);
      return false;
    }
    return true;
  }
}
