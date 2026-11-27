package com.example.collabdoc.service;

import com.example.collabdoc.dto.PermissionChangedEvent;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * 权限变更实时事件服务(US-403)。
 *
 * <p>被变更的成员在自己的浏览器里保持一条 SSE 连接;owner 修改他的角色或把他移出文档时,
 * 后端主动推一条 {@code permission-changed},前端据此刷新权限或提示"已被移出"。
 *
 * <p>按 userId 分桶保存连接,一个人可能在多个标签页同时在线,因此一个桶里允许挂多条连接。
 * 推送失败(浏览器已关闭)时从桶里摘掉,避免堆积。
 */
@Slf4j
@Service
public class PermissionEventService {

  /** SSE 连接最长保持 30 分钟,超时由前端重连 */
  private static final long EMITTER_TIMEOUT_MS = 30 * 60 * 1000L;

  private final Map<Long, List<SseEmitter>> subscribers = new ConcurrentHashMap<>();

  /** 订阅当前用户的权限变更事件 */
  public SseEmitter subscribe(Long userId) {
    SseEmitter emitter = new SseEmitter(EMITTER_TIMEOUT_MS);
    List<SseEmitter> bucket = subscribers.computeIfAbsent(userId, k -> new CopyOnWriteArrayList<>());
    bucket.add(emitter);

    Runnable cleanup = () -> remove(userId, emitter);
    emitter.onCompletion(cleanup);
    emitter.onError(e -> cleanup.run());
    emitter.onTimeout(() -> {
      cleanup.run();
      completeQuietly(emitter);
    });

    // 立即发一条 connected,让前端确认订阅成功,同时避免代理在等首字节时超时
    send(emitter, "connected", Map.of("userId", userId));
    log.debug("SSE 权限事件订阅建立: userId={}, 当前连接数={}", userId, bucket.size());
    return emitter;
  }

  /** 推送权限变更事件(给被变更的那个用户) */
  public void publish(Long userId, PermissionChangedEvent event) {
    if (userId == null || event == null) {
      return;
    }
    List<SseEmitter> bucket = subscribers.get(userId);
    if (bucket == null || bucket.isEmpty()) {
      log.debug("权限事件无在线订阅者,跳过推送: userId={}, docId={}", userId, event.getDocId());
      return;
    }
    for (SseEmitter emitter : bucket) {
      if (!send(emitter, "permission-changed", event)) {
        bucket.remove(emitter);
        completeQuietly(emitter);
      }
    }
  }

  /** 当前订阅用户数(供服务间健康检查与测试使用) */
  public int subscriberCount() {
    return subscribers.size();
  }

  /** 某个用户的在线连接数 */
  public int connectionCount(Long userId) {
    List<SseEmitter> bucket = subscribers.get(userId);
    return bucket == null ? 0 : bucket.size();
  }

  private boolean send(SseEmitter emitter, String eventName, Object data) {
    try {
      emitter.send(SseEmitter.event()
          .name(eventName)
          .data(data, MediaType.APPLICATION_JSON));
      return true;
    } catch (Exception e) {
      log.debug("SSE 推送失败,移除该连接: {}", e.getMessage());
      return false;
    }
  }

  private void remove(Long userId, SseEmitter emitter) {
    List<SseEmitter> bucket = subscribers.get(userId);
    if (bucket != null) {
      bucket.remove(emitter);
      if (bucket.isEmpty()) {
        subscribers.remove(userId, bucket);
      }
    }
  }

  private void completeQuietly(SseEmitter emitter) {
    try {
      emitter.complete();
    } catch (Exception ignored) {
      // 连接可能已经结束,重复 complete 会抛异常,忽略即可
    }
  }

  /** 便于单元测试观察内部状态 */
  List<SseEmitter> connectionsOf(Long userId) {
    return new ArrayList<>(subscribers.getOrDefault(userId, List.of()));
  }
}
