package com.example.collabdoc.controller;

import com.example.collabdoc.annotation.CurrentUser;
import com.example.collabdoc.common.ApiResponse;
import com.example.collabdoc.dto.AgentRequest;
import com.example.collabdoc.dto.AgentResultVO;
import com.example.collabdoc.service.AgentService;
import com.example.collabdoc.service.DocumentService;
import com.example.collabdoc.service.PermissionService;
import com.example.collabdoc.common.BusinessException;
import com.example.collabdoc.common.ErrorCode;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/**
 * AI 虚拟队友接口(ADR-0003)。
 *
 * <p>JWT 过滤器验证会话，此处验证来源文档成员与操作角色；AI 只生成预览，不直接写文档。
 */
@RestController
@RequestMapping("/api/agent")
@RequiredArgsConstructor
public class AgentController {

  private final AgentService agentService;
  private final DocumentService documentService;
  private final PermissionService permissionService;
  private static final java.util.Set<String> OWNER_ACTIONS = java.util.Set.of("instruction", "tasks");

  private void authorize(AgentRequest req, Long userId) {
    var doc = documentService.getByDocIdOrThrow(req.getDocId());
    if (permissionService.getRole(doc.getId(), userId) == null) {
      throw new BusinessException(ErrorCode.NOT_DOC_MEMBER);
    }
    String role = OWNER_ACTIONS.contains(req.getAction()) ? "owner" : "editor";
    if (!permissionService.hasRoleOrHigher(doc.getId(), userId, role)) {
      throw new BusinessException(ErrorCode.ROLE_INSUFFICIENT, "当前角色不可执行此 AI 操作");
    }
    if (!"doc".equals(doc.getDocType())) {
      throw new BusinessException(ErrorCode.BAD_REQUEST, "AI 操作需要来源文档");
    }
  }

  /** 非流式:一次性返回完整处理结果 */
  @PostMapping("/run")
  public ApiResponse<AgentResultVO> run(
      @Valid @RequestBody AgentRequest req,
      @CurrentUser com.example.collabdoc.security.CurrentUser currentUser) {
    authorize(req, currentUser.getUserId());
    String result = agentService.run(req.getAction(), req.getText(), req.getTargetLang(), req.getInstruction());
    return ApiResponse.ok(new AgentResultVO(req.getAction(), result));
  }

  /** 流式:SSE 逐段推送 delta,结束推送 done */
  @PostMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
  public SseEmitter stream(
      @Valid @RequestBody AgentRequest req,
      @CurrentUser com.example.collabdoc.security.CurrentUser currentUser) {
    authorize(req, currentUser.getUserId());
    return agentService.stream(req.getAction(), req.getText(), req.getTargetLang(), req.getInstruction());
  }
}
