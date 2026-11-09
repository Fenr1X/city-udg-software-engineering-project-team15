package com.example.collabdoc.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.UUID;

/**
 * JWT 工具类:单令牌方案(7 天有效,对应 FR-01 会话 7 天)。
 *
 * <p>登出时通过 jti 加入黑名单实现撤销(NFR-04)。
 */
@Component
public class JwtTokenProvider {

  @Value("${collab.jwt.secret}")
  private String secret;

  @Value("${collab.jwt.expire-days}")
  private long expireDays;

  private SecretKey key;

  @PostConstruct
  void init() {
    byte[] keyBytes = secret.getBytes(StandardCharsets.UTF_8);
    this.key = Keys.hmacShaKeyFor(keyBytes);
  }

  /** 生成 Token,有效期 7 天 */
  public String generateToken(Long userId, String username) {
    long now = System.currentTimeMillis();
    long ttl = expireDays * 24 * 60 * 60 * 1000;
    return Jwts.builder()
        .subject(String.valueOf(userId))
        .claim("username", username)
        .id(UUID.randomUUID().toString())
        .issuedAt(new Date(now))
        .expiration(new Date(now + ttl))
        .signWith(key)
        .compact();
  }

  /** 解析并校验 Token */
  public Claims parse(String token) {
    try {
      return Jwts.parser()
          .verifyWith(key)
          .build()
          .parseSignedClaims(token)
          .getPayload();
    } catch (ExpiredJwtException e) {
      throw new JwtTokenException(JwtTokenException.Error.TOKEN_EXPIRED);
    } catch (JwtException | IllegalArgumentException e) {
      throw new JwtTokenException(JwtTokenException.Error.TOKEN_INVALID);
    }
  }

  public Long getUserId(Claims claims) {
    return Long.parseLong(claims.getSubject());
  }

  public String getUsername(Claims claims) {
    return claims.get("username", String.class);
  }

  public String getJti(Claims claims) {
    return claims.getId();
  }

  public long getExpireSeconds() {
    return expireDays * 24 * 60 * 60;
  }
}
