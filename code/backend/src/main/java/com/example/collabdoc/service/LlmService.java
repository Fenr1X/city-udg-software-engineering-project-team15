package com.example.collabdoc.service;

import com.example.collabdoc.common.BusinessException;
import com.example.collabdoc.common.ErrorCode;
import com.example.collabdoc.config.LlmProperties;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Consumer;

/**
 * 大模型网关(ADR-0003):OpenAI 兼容 /v1/chat/completions,支持普通与 SSE 流式两种返回。
 *
 * <p>用 JDK 内置 HttpClient,不额外引入 WebClient,减少依赖面。
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class LlmService {

  private final LlmProperties props;
  private final ObjectMapper objectMapper;

  private HttpClient httpClient;

  @PostConstruct
  void init() {
    this.httpClient = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(10))
        .build();
  }

  /** 非流式补全,返回完整文本 */
  public String chat(String systemPrompt, String userPrompt) {
    ensureConfigured();
    String body = toJson(buildBody(systemPrompt, userPrompt, false));
    HttpResponse<String> resp = send(request("/chat/completions", body),
        HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
    if (resp.statusCode() >= 400) {
      throw new BusinessException(ErrorCode.LLM_CALL_FAILED,
          "大模型返回错误(" + resp.statusCode() + "): " + truncate(resp.body()));
    }
    return extractContent(resp.body());
  }

  /** 流式补全,逐段回调增量文本 */
  public void chatStream(String systemPrompt, String userPrompt, Consumer<String> onDelta) {
    ensureConfigured();
    String body = toJson(buildBody(systemPrompt, userPrompt, true));
    HttpResponse<InputStream> resp = send(request("/chat/completions", body),
        HttpResponse.BodyHandlers.ofInputStream());
    if (resp.statusCode() >= 400) {
      throw new BusinessException(ErrorCode.LLM_CALL_FAILED,
          "大模型返回错误(" + resp.statusCode() + "): " + truncate(readAll(resp.body())));
    }
    try (BufferedReader reader = new BufferedReader(
        new InputStreamReader(resp.body(), StandardCharsets.UTF_8))) {
      String line;
      boolean completed = false;
      while ((line = reader.readLine()) != null) {
        if (line.isBlank() || !line.startsWith("data:")) {
          continue;
        }
        String data = line.substring(5).trim();
        if ("[DONE]".equals(data)) {
          completed = true;
          break;
        }
        String delta = extractDelta(data);
        if (delta != null && !delta.isEmpty()) {
          onDelta.accept(delta);
        }
      }
      if (!completed) throw new BusinessException(ErrorCode.LLM_CALL_FAILED, "大模型响应中断，未收到结束标记");
    } catch (BusinessException e) {
      throw e;
    } catch (Exception e) {
      throw new BusinessException(ErrorCode.LLM_CALL_FAILED, "读取大模型流式响应失败：" + e.getMessage());
    }
  }

  /** 供流式接口在建立 SSE 之前做同步校验,未配置时直接抛错,避免先 200 再报错 */
  public void checkConfigured() {
    ensureConfigured();
  }

  /** 是否已配置 API Key(调用方据此判断走 LLM 还是本地规则兜底) */
  public boolean hasApiKey() {
    return props.getApiKey() != null && !props.getApiKey().isBlank();
  }

  private void ensureConfigured() {
    if (!hasApiKey()) {
      throw new BusinessException(ErrorCode.LLM_NOT_CONFIGURED,
          "未配置 LLM_API_KEY 环境变量,大模型功能暂不可用");
    }
    if (props.getBaseUrl() == null || props.getBaseUrl().isBlank()) {
      throw new BusinessException(ErrorCode.LLM_NOT_CONFIGURED,
          "未配置 LLM_BASE_URL,大模型功能暂不可用");
    }
  }

  private <T> HttpResponse<T> send(HttpRequest req, HttpResponse.BodyHandler<T> handler) {
    try {
      return httpClient.send(req, handler);
    } catch (InterruptedException e) {
      Thread.currentThread().interrupt();
      throw new BusinessException(ErrorCode.LLM_CALL_FAILED, "调用大模型被中断");
    } catch (Exception e) {
      throw new BusinessException(ErrorCode.LLM_CALL_FAILED, "调用大模型失败：" + e.getMessage());
    }
  }

  private HttpRequest request(String path, String jsonBody) {
    return HttpRequest.newBuilder()
        .uri(URI.create(trimTrailingSlash(props.getBaseUrl()) + path))
        .timeout(Duration.ofSeconds(props.getTimeoutSeconds()))
        .header("Content-Type", "application/json")
        .header("Authorization", "Bearer " + props.getApiKey())
        .POST(HttpRequest.BodyPublishers.ofString(jsonBody, StandardCharsets.UTF_8))
        .build();
  }

  private Map<String, Object> buildBody(String system, String user, boolean stream) {
    Map<String, Object> body = new LinkedHashMap<>();
    body.put("model", props.getModel());
    body.put("messages", List.of(
        Map.of("role", "system", "content", system),
        Map.of("role", "user", "content", user)
    ));
    body.put("stream", stream);
    body.put("temperature", 0.7);
    return body;
  }

  private String extractContent(String json) {
    try {
      JsonNode root = objectMapper.readTree(json);
      return root.path("choices").path(0).path("message").path("content").asText("");
    } catch (Exception e) {
      log.warn("解析大模型响应失败: {}", e.getMessage());
      return "";
    }
  }

  private String extractDelta(String json) {
    try {
      JsonNode root = objectMapper.readTree(json);
      JsonNode delta = root.path("choices").path(0).path("delta").path("content");
      return delta.isMissingNode() ? "" : delta.asText("");
    } catch (Exception e) {
      throw new BusinessException(ErrorCode.LLM_CALL_FAILED, "大模型流式响应格式错误");
    }
  }

  private String toJson(Object obj) {
    try {
      return objectMapper.writeValueAsString(obj);
    } catch (Exception e) {
      throw new BusinessException(ErrorCode.INTERNAL_ERROR, "序列化请求体失败：" + e.getMessage());
    }
  }

  private String readAll(InputStream in) {
    try (BufferedReader r = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))) {
      StringBuilder sb = new StringBuilder();
      String line;
      while ((line = r.readLine()) != null) {
        sb.append(line).append('\n');
      }
      return sb.toString();
    } catch (Exception e) {
      return "";
    }
  }

  private static String trimTrailingSlash(String s) {
    if (s == null) {
      return "";
    }
    return s.endsWith("/") ? s.substring(0, s.length() - 1) : s;
  }

  private static String truncate(String s) {
    if (s == null) {
      return "";
    }
    return s.length() > 500 ? s.substring(0, 500) + "..." : s;
  }
}
