package com.example.collabdoc.controller;

import com.example.collabdoc.common.BusinessException;
import com.example.collabdoc.common.ErrorCode;
import com.example.collabdoc.common.ApiResponse;
import com.example.collabdoc.domain.DocDocument;
import com.example.collabdoc.dto.CollabAuthResponse;
import com.example.collabdoc.dto.VirtualPeerRequest;
import com.example.collabdoc.security.JwtTokenException;
import com.example.collabdoc.security.JwtTokenProvider;
import com.example.collabdoc.security.TokenService;
import com.example.collabdoc.service.AgentService;
import com.example.collabdoc.service.PermissionService;
import io.jsonwebtoken.Claims;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * 协同服务鉴权回调(ADR-0002 集中式鉴权方案)。
 *
 * <p>collab-server 在 onAuthenticate 时调用此接口,携带用户 Access Token + 内部密钥,
 * 后端校验 Token 有效性与用户对目标文档的角色,返回 userDoc 上下文。
 *
 * <p>安全约束:必须携带正确的 X-Collab-Internal-Key,否则 403(防外部伪造)。
 */
@Slf4j
@RestController
@RequestMapping("/api/collab")
@RequiredArgsConstructor
public class CollabController {

  public static final String INTERNAL_KEY_HEADER = "X-Collab-Internal-Key";

  private final JwtTokenProvider jwtProvider;
  private final TokenService tokenService;
  private final PermissionService permissionService;
  private final AgentService agentService;

  @Value("${collab.internal-key}")
  private String internalKey;

  @GetMapping("/authorize")
  public CollabAuthResponse authorize(@RequestParam String docId, HttpServletRequest request) {
    // 1. 内部密钥校验
    String key = request.getHeader(INTERNAL_KEY_HEADER);
    if (key == null || !key.equals(internalKey)) {
      log.warn("协同鉴权回调缺少或错误的内部密钥: docId={}", docId);
      throw new BusinessException(ErrorCode.FORBIDDEN, "非法内部调用");
    }

    // 2. 校验用户 Access Token
    String token = extractBearer(request);
    if (token == null) {
      throw new BusinessException(ErrorCode.UNAUTHORIZED);
    }
    Claims claims;
    try {
      claims = jwtProvider.parse(token);
      if (tokenService.isBlacklisted(jwtProvider.getJti(claims))) {
        throw new BusinessException(ErrorCode.TOKEN_REVOKED);
      }
    } catch (JwtTokenException e) {
      throw new BusinessException(e.getError().getCode(), e.getMessage());
    }

    Long userId = jwtProvider.getUserId(claims);
    String username = jwtProvider.getUsername(claims);

    // 3. 查文档主键 + 用户角色
    DocDocument doc = permissionService.getByDocId(docId);
    if (doc == null) {
      return new CollabAuthResponse(userId, username, null, docId, false, true);
    }
    String role = permissionService.getRole(doc.getId(), userId);
    boolean allowed = role != null;
    boolean readOnly = !"owner".equals(role) && !"editor".equals(role);

    return new CollabAuthResponse(userId, username, role, docId, allowed, readOnly);
  }

  /**
   * AI 虚拟协作者入口。由 collab-server 携带用户 token 与内部密钥调用；
   * 后端只生成正文，不直接触碰 Yjs 状态。
   */
  @PostMapping("/virtual-peer/generate")
  public ApiResponse<String> virtualPeerGenerate(
      @Valid @RequestBody VirtualPeerRequest body,
      HttpServletRequest request) {
    String key = request.getHeader(INTERNAL_KEY_HEADER);
    if (key == null || !key.equals(internalKey)) {
      throw new BusinessException(ErrorCode.FORBIDDEN, "非法内部调用");
    }

    String token = extractBearer(request);
    if (token == null) {
      throw new BusinessException(ErrorCode.UNAUTHORIZED);
    }

    Claims claims;
    try {
      claims = jwtProvider.parse(token);
      if (tokenService.isBlacklisted(jwtProvider.getJti(claims))) {
        throw new BusinessException(ErrorCode.TOKEN_REVOKED);
      }
    } catch (JwtTokenException e) {
      throw new BusinessException(e.getError().getCode(), e.getMessage());
    }

    Long userId = jwtProvider.getUserId(claims);
    DocDocument doc = permissionService.getByDocId(body.docId());
    if (doc == null) {
      throw new BusinessException(ErrorCode.NOT_FOUND, "文档不存在");
    }
    String role = permissionService.getRole(doc.getId(), userId);
    if (role == null) {
      throw new BusinessException(ErrorCode.NOT_DOC_MEMBER);
    }
    if (!"owner".equals(role)) {
      throw new BusinessException(ErrorCode.ROLE_INSUFFICIENT, "仅 owner 可触发 AI 虚拟协作者");
    }
    if (!"doc".equals(doc.getDocType())) {
      throw new BusinessException(ErrorCode.BAD_REQUEST, "AI 虚拟协作者需要来源文档");
    }

    String generated = agentService.run("instruction", body.text(), null, body.instruction());
    return ApiResponse.ok(generated);
  }

  private String extractBearer(HttpServletRequest request) {
    String header = request.getHeader("Authorization");
    if (header != null && header.startsWith("Bearer ")) {
      return header.substring(7);
    }
    return null;
  }
}
