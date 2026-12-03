package com.example.collabdoc.service;

import com.example.collabdoc.common.BusinessException;
import com.example.collabdoc.common.ErrorCode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.HashMap;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * AI 虚拟队友:润色 polish / 翻译 translate / 总结 summarize / 续写 continue。
 *
 * <p>职责:action 校验 → Prompt 组装 → 调用 {@link LlmService} → 同步返回或 SSE 流式推送。
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AgentService {

  public static final Set<String> ACTIONS = Set.of("polish", "translate", "summarize", "continue", "instruction", "tasks");

  private final LlmService llmService;
  private final PromptTemplateService promptTemplateService;

  /** SSE 推送线程池;每个请求一条流,用完即回收 */
  private final ExecutorService streamExecutor = Executors.newCachedThreadPool();

  /** 非流式:一次性返回完整结果 */
  public String run(String action, String text, String targetLang, String instruction) {
    validate(action, text, instruction);
    return llmService.chat(systemFor(action), userFor(action, text, targetLang, instruction));
  }

  /** 流式:返回 SseEmitter,逐段推送 delta,结束推送 done */
  public SseEmitter stream(String action, String text, String targetLang, String instruction) {
    validate(action, text, instruction);
    // 建立 SSE 之前先同步校验,未配置 Key 时直接抛错,避免先返回 200 再发 error 事件
    llmService.checkConfigured();

    String system = systemFor(action);
    String user = userFor(action, text, targetLang, instruction);

    SseEmitter emitter = new SseEmitter(120_000L);
    AtomicBoolean active = new AtomicBoolean(true);
    emitter.onCompletion(() -> active.set(false));
    emitter.onTimeout(() -> active.set(false));
    emitter.onError(error -> active.set(false));
    streamExecutor.submit(() -> {
      try {
        llmService.chatStream(system, user, delta -> {
          if (!active.get()) throw new IllegalStateException("客户端已关闭预览");
          safeSend(emitter, "delta", delta);
        }, () -> !active.get());
        safeSend(emitter, "done", "");
        emitter.complete();
      } catch (Exception e) {
        log.warn("AI 流式处理失败: {}", e.getMessage());
        try {
          if (active.get()) safeSend(emitter, "error", e.getMessage() == null ? "处理失败" : e.getMessage());
          emitter.complete();
        } catch (Exception ignored) {
          // 客户端可能已断开
        }
      }
    });
    return emitter;
  }

  private void validate(String action, String text, String instruction) {
    if (action == null || !ACTIONS.contains(action)) {
      throw new BusinessException(ErrorCode.BAD_REQUEST,
          "不支持的 action：" + action + ",可选值：" + ACTIONS);
    }
    if ("instruction".equals(action) && (instruction == null || instruction.isBlank())) {
      throw new BusinessException(ErrorCode.BAD_REQUEST, "请输入 AI 指令");
    }
    if (!"instruction".equals(action) && (text == null || text.isBlank())) {
      throw new BusinessException(ErrorCode.BAD_REQUEST, "请先输入正文，再使用 AI");
    }
  }

  private void safeSend(SseEmitter emitter, String name, Object data) {
    try {
      emitter.send(SseEmitter.event().name(name).data(data));
    } catch (Exception error) {
      // Stop consuming upstream output when the preview has disconnected.
      throw new IllegalStateException("AI 预览连接已关闭", error);
    }
  }

  private String systemFor(String action) {
    return switch (action) {
      case "translate" -> "你是一名专业翻译,忠于原文,输出准确、流畅的译文。";
      case "summarize" -> "你是一名善于提炼要点的助手。";
      case "continue" -> "你是一名文字功底扎实的作者。";
      case "tasks" -> "你是一名项目计划助手。只生成供人审核的任务候选 JSON，不执行任务，不编造负责人或日期。";
      case "instruction" -> "你是一名文档助手。根据用户指令生成供人审核的正文，不声称已执行外部操作。";
      default -> "你是一名专业的中文技术文档编辑。";
    };
  }

  private String userFor(String action, String text, String targetLang, String instruction) {
    Map<String, String> vars = new HashMap<>();
    vars.put("text", text == null ? "" : text);
    vars.put("lang", (targetLang == null || targetLang.isBlank()) ? "英文" : targetLang);
    vars.put("instruction", instruction == null ? "" : instruction);
    return promptTemplateService.render(action, vars);
  }

  @jakarta.annotation.PreDestroy
  public void close() {
    streamExecutor.shutdownNow();
  }
}
