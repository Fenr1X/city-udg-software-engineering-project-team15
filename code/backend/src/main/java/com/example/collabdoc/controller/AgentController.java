package com.example.collabdoc.controller;

import com.example.collabdoc.annotation.CurrentUser;
import com.example.collabdoc.common.ApiResponse;
import com.example.collabdoc.dto.AgentRequest;
import com.example.collabdoc.dto.AgentResultVO;
import com.example.collabdoc.service.AgentService;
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
 * <p>鉴权由 Spring Security 的 JWT 过滤器统一完成(SecurityConfig 要求 anyRequest 已认证),
 * Controller 里显式声明 {@code @CurrentUser} 是为了让「此接口依赖登录态」在签名上可见。
 */
@RestController
@RequestMapping("/api/agent")
@RequiredArgsConstructor
public class AgentController {

  private final AgentService agentService;

  /** 非流式:一次性返回完整处理结果 */
  @PostMapping("/run")
  public ApiResponse<AgentResultVO> run(
      @Valid @RequestBody AgentRequest req,
      @CurrentUser com.example.collabdoc.security.CurrentUser currentUser) {
    String result = agentService.run(req.getAction(), req.getText(), req.getTargetLang());
    return ApiResponse.ok(new AgentResultVO(req.getAction(), result));
  }

  /** 流式:SSE 逐段推送 delta,结束推送 done */
  @PostMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
  public SseEmitter stream(
      @Valid @RequestBody AgentRequest req,
      @CurrentUser com.example.collabdoc.security.CurrentUser currentUser) {
    return agentService.stream(req.getAction(), req.getText(), req.getTargetLang());
  }
}
