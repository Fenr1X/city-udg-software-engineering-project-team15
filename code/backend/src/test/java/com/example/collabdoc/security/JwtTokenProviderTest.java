package com.example.collabdoc.security;

import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * JWT 令牌单元测试(Sprint 4 / NFR-04)。
 *
 * <p>安全测试的核心不是"正常令牌能解析",而是:"篡改过的、格式错误的、过期的令牌必须被拒绝"。
 */
class JwtTokenProviderTest {

  private static final String SECRET = "unit-test-secret-key-at-least-32-chars-long-1234567890";

  private JwtTokenProvider provider;

  @BeforeEach
  void setUp() {
    provider = new JwtTokenProvider();
    ReflectionTestUtils.setField(provider, "secret", SECRET);
    ReflectionTestUtils.setField(provider, "expireDays", 7L);
    provider.init();
  }

  @Test
  @DisplayName("正常令牌能取回 userId 与 username")
  void roundTripWorks() {
    String token = provider.generateToken(42L, "alice");

    Claims claims = provider.parse(token);

    assertThat(provider.getUserId(claims)).isEqualTo(42L);
    assertThat(provider.getUsername(claims)).isEqualTo("alice");
    assertThat(provider.getJti(claims)).isNotBlank();
  }

  @Test
  @DisplayName("签名被篡改的令牌必须拒绝(TOKEN_INVALID)")
  void tamperedTokenIsRejected() {
    String token = provider.generateToken(42L, "alice");
    String tampered = token.substring(0, token.length() - 2)
        + (token.endsWith("aa") ? "bb" : "aa");

    assertThatThrownBy(() -> provider.parse(tampered))
        .isInstanceOf(JwtTokenException.class)
        .satisfies(e -> assertThat(((JwtTokenException) e).getError())
            .isEqualTo(JwtTokenException.Error.TOKEN_INVALID));
  }

  @Test
  @DisplayName("非 JWT 格式的字符串必须拒绝")
  void garbageTokenIsRejected() {
    assertThatThrownBy(() -> provider.parse("not-a-jwt"))
        .isInstanceOf(JwtTokenException.class)
        .satisfies(e -> assertThat(((JwtTokenException) e).getError())
            .isEqualTo(JwtTokenException.Error.TOKEN_INVALID));
  }

  @Test
  @DisplayName("空令牌必须拒绝,不能当成匿名用户放行")
  void emptyTokenIsRejected() {
    assertThatThrownBy(() -> provider.parse(""))
        .isInstanceOf(JwtTokenException.class);
  }

  @Test
  @DisplayName("已过期令牌必须拒绝(TOKEN_EXPIRED)")
  void expiredTokenIsRejected() {
    // 有效期设为负数:签出来的令牌一生成就已过期
    ReflectionTestUtils.setField(provider, "expireDays", -1L);
    String expired = provider.generateToken(42L, "alice");

    assertThatThrownBy(() -> provider.parse(expired))
        .isInstanceOf(JwtTokenException.class)
        .satisfies(e -> assertThat(((JwtTokenException) e).getError())
            .isEqualTo(JwtTokenException.Error.TOKEN_EXPIRED));
  }
}
