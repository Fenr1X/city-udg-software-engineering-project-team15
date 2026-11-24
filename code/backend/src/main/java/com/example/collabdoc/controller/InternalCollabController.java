package com.example.collabdoc.controller;

import com.example.collabdoc.common.ApiResponse;
import com.example.collabdoc.common.BusinessException;
import com.example.collabdoc.common.ErrorCode;
import com.example.collabdoc.domain.DocDocument;
import com.example.collabdoc.dto.DocPermissionSnapshot;
import com.example.collabdoc.dto.MemberDTO;
import com.example.collabdoc.service.DocumentService;
import com.example.collabdoc.service.InternalAuthService;
import com.example.collabdoc.service.PermissionEventService;
import com.example.collabdoc.service.PermissionService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 协同服务内部接口(US-403):只服务间调用,不走用户令牌。
 *
 * <p>用途:协同服务在成员角色变化后拉取一次文档权限快照,刷新房间内在线连接的读写权限
 * (viewer 被降权 / 成员被移除时立即生效,而不是等下次握手)。
 *
 * <p>安全:全部接口要求 {@code X-Collab-Internal-Key} 请求头,缺失或错误一律 403。
 */
@RestController
@RequestMapping("/api/internal/collab")
@RequiredArgsConstructor
public class InternalCollabController {

  private final InternalAuthService internalAuthService;
  private final PermissionService permissionService;
  private final DocumentService documentService;
  private final PermissionEventService permissionEventService;

  /** 文档权限快照:docId → [{userId, role}] */
  @GetMapping("/permissions")
  public ApiResponse<DocPermissionSnapshot> permissions(
      @RequestParam("docId") String docId,
      @RequestHeader(value = InternalAuthService.INTERNAL_KEY_HEADER, required = false)
      String internalKey) {
    internalAuthService.verify(internalKey);

    DocDocument doc = permissionService.getByDocId(docId);
    if (doc == null) {
      throw new BusinessException(ErrorCode.NOT_FOUND, "文档不存在");
    }
    List<MemberDTO> members = documentService.listMembers(docId);
    List<DocPermissionSnapshot.Item> items = members.stream()
        .map(m -> new DocPermissionSnapshot.Item(m.getUserId(), m.getRole()))
        .toList();
    return ApiResponse.ok(
        new DocPermissionSnapshot(docId, doc.getId(), items, LocalDateTime.now()));
  }

  /** 内部健康检查:确认密钥有效,并返回当前权限事件订阅数,便于联调排查 */
  @GetMapping("/health")
  public ApiResponse<Map<String, Object>> health(
      @RequestHeader(value = InternalAuthService.INTERNAL_KEY_HEADER, required = false)
      String internalKey) {
    internalAuthService.verify(internalKey);
    Map<String, Object> body = new LinkedHashMap<>();
    body.put("status", "up");
    body.put("sseSubscribers", permissionEventService.subscriberCount());
    body.put("time", LocalDateTime.now());
    return ApiResponse.ok(body);
  }
}
