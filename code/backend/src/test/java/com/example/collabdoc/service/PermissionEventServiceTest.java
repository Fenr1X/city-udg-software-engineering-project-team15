package com.example.collabdoc.service;

import com.example.collabdoc.dto.PermissionChangedEvent;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;

/**
 * 权限事件订阅与推送单元测试(Sprint 4 / US-403)。
 */
class PermissionEventServiceTest {

  private static final Long USER_ID = 7L;

  private PermissionEventService service;

  @BeforeEach
  void setUp() {
    service = new PermissionEventService();
  }

  @Test
  @DisplayName("订阅后连接被登记,可按用户统计")
  void subscribeRegistersConnection() {
    SseEmitter emitter = service.subscribe(USER_ID);

    assertThat(emitter).isNotNull();
    assertThat(service.connectionCount(USER_ID)).isEqualTo(1);
    assertThat(service.subscriberCount()).isEqualTo(1);
  }

  @Test
  @DisplayName("同一用户多个标签页各占一条连接")
  void multipleTabsAreTrackedSeparately() {
    service.subscribe(USER_ID);
    service.subscribe(USER_ID);

    assertThat(service.connectionCount(USER_ID)).isEqualTo(2);
    assertThat(service.subscriberCount()).isEqualTo(1);
  }

  @Test
  @DisplayName("给不在线的用户推送不抛异常(静默跳过)")
  void publishToOfflineUserIsNoop() {
    assertThatCode(() -> service.publish(99L, event("UPDATED", "editor")))
        .doesNotThrowAnyException();
    assertThat(service.subscriberCount()).isZero();
  }

  @Test
  @DisplayName("在线用户能收到推送,连接保持有效")
  void publishToOnlineUserKeepsConnection() {
    service.subscribe(USER_ID);

    service.publish(USER_ID, event("REVOKED", null));

    assertThat(service.connectionCount(USER_ID)).isEqualTo(1);
  }

  @Test
  @DisplayName("userId 为空时直接返回,不写脏数据")
  void publishWithNullUserIsIgnored() {
    assertThatCode(() -> service.publish(null, event("UPDATED", "viewer")))
        .doesNotThrowAnyException();
    assertThat(service.subscriberCount()).isZero();
  }

  @Test
  @DisplayName("未订阅用户的连接数为 0")
  void unknownUserHasNoConnection() {
    assertThat(service.connectionCount(123L)).isZero();
  }

  private PermissionChangedEvent event(String type, String role) {
    return new PermissionChangedEvent(type, "doc-abc123", role, USER_ID, 1L, LocalDateTime.now());
  }
}
