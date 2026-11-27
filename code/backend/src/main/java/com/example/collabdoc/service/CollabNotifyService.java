package com.example.collabdoc.service;

import com.example.collabdoc.dto.PermissionChangedEvent;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

/**
 * 权限变更通知协同服务(US-403)。
 *
 * <p>成员角色变化后,除了给前端推 SSE,还要让协同服务知道——它需要刷新房间内在线连接的
 * 读写权限(即时撤权)。这里用"尽力而为"的异步 POST:超时 2 秒、失败只记 debug 日志,
 * 绝不因为协同服务没启动就把"改权限"这个业务请求搞失败。
 *
 * <p>协同端接口约定:{@code POST {collab.internal-url}/internal/permission-changed},
 * 请求头带 {@code X-Collab-Internal-Key},body 为 {@link PermissionChangedEvent}。
 * 协同端尚未实现时返回 404,这里静默忽略。
 */
@Slf4j
@Service
public class CollabNotifyService {

  private final ObjectMapper objectMapper;
  private final ExecutorService executor = Executors.newSingleThreadExecutor(r -> {
    Thread t = new Thread(r, "collab-permission-notify");
    t.setDaemon(true);
    return t;
  });
  private final HttpClient httpClient = HttpClient.newBuilder()
      .connectTimeout(Duration.ofSeconds(2))
      .build();

  @Value("${collab.internal-url:http://127.0.0.1:1234}")
  private String internalUrl;

  @Value("${collab.internal-key:}")
  private String internalKey;

  @Value("${collab.notify-enabled:true}")
  private boolean notifyEnabled;

  public CollabNotifyService(ObjectMapper objectMapper) {
    this.objectMapper = objectMapper;
  }

  /** 异步通知协同服务:某个成员的权限变了 */
  public void notifyPermissionChanged(PermissionChangedEvent event) {
    if (!notifyEnabled || event == null) {
      return;
    }
    executor.submit(() -> {
      String url = trimTrailingSlash(internalUrl) + "/internal/permission-changed";
      try {
        String body = objectMapper.writeValueAsString(event);
        HttpRequest request = HttpRequest.newBuilder()
            .uri(URI.create(url))
            .timeout(Duration.ofSeconds(2))
            .header("Content-Type", "application/json")
            .header(InternalAuthService.INTERNAL_KEY_HEADER, internalKey == null ? "" : internalKey)
            .POST(HttpRequest.BodyPublishers.ofString(body))
            .build();
        HttpResponse<Void> response = httpClient.send(request, HttpResponse.BodyHandlers.discarding());
        if (response.statusCode() >= 400) {
          log.debug("协同服务未接受权限通知(HTTP {}): {}", response.statusCode(), url);
        } else {
          log.debug("已通知协同服务权限变更: docId={}, userId={}", event.getDocId(), event.getUserId());
        }
      } catch (InterruptedException e) {
        Thread.currentThread().interrupt();
      } catch (Exception e) {
        // 协同服务没启动/未实现该接口都属于正常情况,不影响业务
        log.debug("通知协同服务失败(已忽略): {}", e.getMessage());
      }
    });
  }

  @PreDestroy
  void shutdown() {
    executor.shutdownNow();
    try {
      executor.awaitTermination(1, TimeUnit.SECONDS);
    } catch (InterruptedException e) {
      Thread.currentThread().interrupt();
    }
  }

  private static String trimTrailingSlash(String s) {
    if (s == null || s.isBlank()) {
      return "http://127.0.0.1:1234";
    }
    return s.endsWith("/") ? s.substring(0, s.length() - 1) : s;
  }
}
