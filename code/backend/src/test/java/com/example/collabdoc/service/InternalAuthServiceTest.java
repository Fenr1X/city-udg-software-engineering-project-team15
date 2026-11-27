package com.example.collabdoc.service;

import com.example.collabdoc.common.BusinessException;
import com.example.collabdoc.common.ErrorCode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * 服务间内部鉴权单元测试(Sprint 4 / US-403)。
 *
 * <p>内部接口一旦被外部直接调用,等于绕过了用户权限;这里钉死四种情况:
 * 正确密钥放行、错误密钥拒绝、缺密钥拒绝、未配置密钥时全部拒绝(fail-closed)。
 */
class InternalAuthServiceTest {

  @Test
  @DisplayName("密钥正确时放行")
  void correctKeyPasses() {
    InternalAuthService service = new InternalAuthService("dev-internal-key");

    assertThatCode(() -> service.verify("dev-internal-key")).doesNotThrowAnyException();
  }

  @Test
  @DisplayName("密钥错误时 403,且不泄露期望值")
  void wrongKeyIsForbidden() {
    InternalAuthService service = new InternalAuthService("dev-internal-key");

    assertThatThrownBy(() -> service.verify("guess-key"))
        .isInstanceOf(BusinessException.class)
        .satisfies(e -> assertThat(((BusinessException) e).getCode())
            .isEqualTo(ErrorCode.FORBIDDEN.getCode()))
        .hasMessageNotContaining("dev-internal-key");
  }

  @Test
  @DisplayName("缺少请求头时 403,而不是当成匿名放行")
  void missingKeyIsForbidden() {
    InternalAuthService service = new InternalAuthService("dev-internal-key");

    assertThatThrownBy(() -> service.verify(null))
        .isInstanceOf(BusinessException.class);
    assertThatThrownBy(() -> service.verify("  "))
        .isInstanceOf(BusinessException.class);
  }

  @Test
  @DisplayName("服务端未配置密钥时拒绝所有内部调用(fail-closed)")
  void unconfiguredKeyDeniesEverything() {
    InternalAuthService service = new InternalAuthService("");

    assertThatThrownBy(() -> service.verify(""))
        .isInstanceOf(BusinessException.class);
    assertThatThrownBy(() -> service.verify("anything"))
        .isInstanceOf(BusinessException.class);
  }
}
