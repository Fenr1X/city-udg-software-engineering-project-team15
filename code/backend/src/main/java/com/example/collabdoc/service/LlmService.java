package com.example.collabdoc.service;

import com.example.collabdoc.common.BusinessException;
import com.example.collabdoc.common.ErrorCode;
import com.example.collabdoc.config.LlmProperties;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.URI;
import java.net.InetSocketAddress;
import java.net.ProxySelector;
import java.net.http.HttpClient;
import java.net.http.HttpConnectTimeoutException;
import java.net.http.HttpTimeoutException;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;
import java.util.function.BooleanSupplier;
import java.util.function.Consumer;

/** OpenAI-compatible Chat Completions / Responses gateway (ADR-0003). */
@Service
@RequiredArgsConstructor
public class LlmService {
  private final LlmProperties props;
  private final ObjectMapper objectMapper;
  private HttpClient httpClient;
  private final ScheduledExecutorService streamWatchdog = Executors.newScheduledThreadPool(2, task -> {
    Thread thread = new Thread(task, "llm-stream-watchdog");
    thread.setDaemon(true);
    return thread;
  });

  @PostConstruct
  void init() {
    var builder = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10));
    if (props.getProxyUrl() != null && !props.getProxyUrl().isBlank()) {
      try {
        URI proxy = URI.create(props.getProxyUrl());
        if (!"http".equalsIgnoreCase(proxy.getScheme()) || proxy.getHost() == null
            || proxy.getUserInfo() != null || proxy.getRawQuery() != null || proxy.getRawFragment() != null
            || (proxy.getPath() != null && !proxy.getPath().isEmpty() && !"/".equals(proxy.getPath()))) {
          throw new IllegalArgumentException();
        }
        int port = proxy.getPort() == -1 ? 80 : proxy.getPort();
        if (port < 1 || port > 65535) throw new IllegalArgumentException();
        builder.proxy(ProxySelector.of(new InetSocketAddress(proxy.getHost(), port)));
      } catch (Exception e) {
        throw new BusinessException(ErrorCode.LLM_NOT_CONFIGURED, "LLM_PROXY_URL 需要不含凭据的 HTTP 代理地址");
      }
    }
    httpClient = builder.build();
  }

  public String chat(String systemPrompt, String userPrompt) {
    ensureConfigured();
    // Responses uses the same streaming parser for both public methods. Some
    // Codex gateways require streaming; callers of chat still receive full text.
    if (isResponses()) {
      StringBuilder result = new StringBuilder();
      chatStream(systemPrompt, userPrompt, result::append);
      return result.toString();
    }
    HttpResponse<String> resp = send(request(toJson(buildBody(systemPrompt, userPrompt, false))),
        HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
    checkStatus(resp.statusCode());
    JsonNode root = parse(resp.body());
    JsonNode content = root.path("choices").path(0).path("message").path("content");
    if (!content.isTextual()) throw failed("大模型响应缺少文本内容");
    return content.asText();
  }

  public void chatStream(String systemPrompt, String userPrompt, Consumer<String> onDelta) {
    chatStream(systemPrompt, userPrompt, onDelta, () -> false);
  }

  public void chatStream(String systemPrompt, String userPrompt, Consumer<String> onDelta,
                         BooleanSupplier cancelled) {
    ensureConfigured();
    // HttpRequest.timeout alone does not bound reads after ofInputStream returns.
    // Close the response body at the total deadline, also while readLine is idle.
    HttpRequest req = request(toJson(buildBody(systemPrompt, userPrompt, true)));
    try (StreamGuard guard = new StreamGuard(cancelled)) {
      HttpResponse<InputStream> resp = guard.open(req);
      try (InputStream stream = resp.body();
         BufferedReader reader = new BufferedReader(new InputStreamReader(stream, StandardCharsets.UTF_8))) {
      checkStatus(resp.statusCode());
      StringBuilder data = new StringBuilder();
      String line;
      boolean completed = false;
      while ((line = reader.readLine()) != null) {
        guard.check();
        if (line.isEmpty()) {
          if (!data.isEmpty()) {
            completed = handleEvent(data.toString(), onDelta);
            data.setLength(0);
            if (completed) break;
          }
        } else if (line.startsWith("data:")) {
          if (!data.isEmpty()) data.append('\n');
          String value = line.substring(5);
          data.append(value.startsWith(" ") ? value.substring(1) : value);
        }
      }
      if (!completed && !data.isEmpty()) completed = handleEvent(data.toString(), onDelta);
      guard.check();
      if (!completed) throw failed("大模型响应中断，未收到完成事件");
      } catch (Exception e) {
        guard.check();
        if (e instanceof BusinessException business) throw business;
      // Never return upstream bodies, request headers or exception details: a
      // provider may echo credentials. The app receives a safe error instead.
        throw failed("读取大模型流式响应失败，请重试");
      }
    }
  }

  private final class StreamGuard implements AutoCloseable {
    private final long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(props.getTimeoutSeconds());
    private final BooleanSupplier cancelled;
    private final AtomicBoolean expired = new AtomicBoolean();
    private final AtomicBoolean stopped = new AtomicBoolean();
    private final AtomicReference<InputStream> body = new AtomicReference<>();
    private volatile CompletableFuture<HttpResponse<InputStream>> response;
    private final ScheduledFuture<?> watchdog;

    StreamGuard(BooleanSupplier cancelled) {
      this.cancelled = cancelled;
      watchdog = streamWatchdog.scheduleAtFixedRate(() -> {
        if (System.nanoTime() >= deadline) expired.set(true);
        if (cancelled.getAsBoolean()) stopped.set(true);
        if (expired.get() || stopped.get()) abort();
      }, 0, 100, TimeUnit.MILLISECONDS);
    }

    HttpResponse<InputStream> open(HttpRequest req) {
      check();
      response = httpClient.sendAsync(req, HttpResponse.BodyHandlers.ofInputStream());
      try {
        var result = response.get(props.getTimeoutSeconds(), TimeUnit.SECONDS);
        body.set(result.body());
        check();
        return result;
      } catch (TimeoutException e) {
        expired.set(true);
        throw failed("等待大模型响应超时，请重试");
      } catch (InterruptedException e) {
        Thread.currentThread().interrupt();
        throw failed("调用大模型被中断");
      } catch (ExecutionException | CancellationException e) {
        check();
        if (e.getCause() instanceof HttpTimeoutException) throw failed("等待大模型响应超时，请重试");
        throw failed("调用大模型失败，请检查网络与服务配置");
      }
    }

    void check() {
      if (expired.get() || System.nanoTime() >= deadline) throw failed("等待大模型响应超时，请重试");
      if (stopped.get() || cancelled.getAsBoolean()) throw failed("AI 预览已取消");
    }

    private void abort() {
      if (response != null) response.cancel(true);
      InputStream stream = body.getAndSet(null);
      if (stream != null) try { stream.close(); } catch (Exception ignored) { }
    }

    @Override public void close() { watchdog.cancel(false); abort(); }
  }

  @jakarta.annotation.PreDestroy
  public void close() { streamWatchdog.shutdownNow(); }

  private boolean handleEvent(String data, Consumer<String> onDelta) {
    if (!isResponses() && "[DONE]".equals(data.trim())) return true;
    JsonNode root = parse(data);
    if (root.has("error")) throw failed("大模型返回错误，请检查服务配置后重试");
    if (isResponses()) {
      String type = root.path("type").asText();
      if ("response.completed".equals(type)) {
        if (!"completed".equals(root.path("response").path("status").asText())) {
          throw failed("大模型响应未完成，请重试");
        }
        return true;
      }
      if (List.of("error", "response.failed", "response.incomplete").contains(type)) {
        throw failed("大模型响应未完成，请重试");
      }
      if ("response.output_text.delta".equals(type)) {
        if (!root.path("delta").isTextual()) throw failed("大模型流式响应格式错误");
        String delta = root.path("delta").asText();
        if (!delta.isEmpty()) onDelta.accept(delta);
      }
    } else {
      String delta = root.path("choices").path(0).path("delta").path("content").asText("");
      if (!delta.isEmpty()) onDelta.accept(delta);
    }
    return false;
  }

  public void checkConfigured() { ensureConfigured(); }

  public boolean hasApiKey() {
    return props.getApiKey() != null && !props.getApiKey().isBlank();
  }

  private boolean isResponses() { return "responses".equals(props.getWireApi()); }

  private void ensureConfigured() {
    if (!hasApiKey()) {
      throw new BusinessException(ErrorCode.LLM_NOT_CONFIGURED, "未配置 LLM_API_KEY，大模型功能暂不可用");
    }
    if (props.getBaseUrl() == null || props.getBaseUrl().isBlank()) {
      throw new BusinessException(ErrorCode.LLM_NOT_CONFIGURED, "未配置 LLM_BASE_URL，大模型功能暂不可用");
    }
    if (!List.of("responses", "chat_completions").contains(props.getWireApi())) {
      throw new BusinessException(ErrorCode.LLM_NOT_CONFIGURED, "LLM_WIRE_API 仅支持 responses 或 chat_completions");
    }
  }

  private <T> HttpResponse<T> send(HttpRequest req, HttpResponse.BodyHandler<T> handler) {
    try {
      return httpClient.send(req, handler);
    } catch (InterruptedException e) {
      Thread.currentThread().interrupt();
      throw failed("调用大模型被中断");
    } catch (HttpConnectTimeoutException e) {
      throw failed("连接大模型超时，请检查网络与 LLM 代理配置");
    } catch (HttpTimeoutException e) {
      throw failed("等待大模型响应超时，请重试");
    } catch (Exception e) {
      throw failed("调用大模型失败，请检查网络与服务配置");
    }
  }

  private HttpRequest request(String jsonBody) {
    try {
      String baseUrl = props.getBaseUrl().replaceAll("/+$", "");
      HttpRequest.Builder builder = HttpRequest.newBuilder()
          .uri(URI.create(baseUrl + (isResponses() ? "/responses" : "/chat/completions")))
          .timeout(Duration.ofSeconds(props.getTimeoutSeconds()))
          .header("Content-Type", "application/json")
          .header("Authorization", "Bearer " + props.getApiKey());
      JsonNode headers = parse(props.getHttpHeadersJson());
      if (!headers.isObject()) throw failed("LLM 附加请求头配置无效");
      var fields = headers.fields();
      while (fields.hasNext()) {
        var entry = fields.next();
        if (List.of("authorization", "content-type", "host", "content-length")
            .contains(entry.getKey().toLowerCase(java.util.Locale.ROOT)) || !entry.getValue().isTextual()) {
          throw failed("LLM 附加请求头配置无效");
        }
        builder.header(entry.getKey(), entry.getValue().asText());
      }
      return builder.POST(HttpRequest.BodyPublishers.ofString(jsonBody, StandardCharsets.UTF_8)).build();
    } catch (BusinessException e) {
      throw e;
    } catch (Exception e) {
      throw failed("LLM 请求配置无效");
    }
  }

  private Map<String, Object> buildBody(String system, String user, boolean stream) {
    Map<String, Object> body = new LinkedHashMap<>();
    body.put("model", props.getModel());
    body.put("stream", stream);
    if (isResponses()) {
      body.put("instructions", system);
      body.put("input", user);
      body.put("store", false);
      if (props.getReasoningEffort() != null && !props.getReasoningEffort().isBlank()) {
        body.put("reasoning", Map.of("effort", props.getReasoningEffort()));
      }
    } else {
      body.put("messages", List.of(Map.of("role", "system", "content", system),
          Map.of("role", "user", "content", user)));
      body.put("temperature", 0.7);
    }
    return body;
  }

  private JsonNode parse(String json) {
    try {
      JsonNode root = objectMapper.readTree(json);
      if (root == null || !root.isObject()) throw failed("大模型响应格式错误");
      return root;
    } catch (BusinessException e) {
      throw e;
    } catch (Exception e) {
      throw failed("大模型响应格式错误");
    }
  }

  private String toJson(Object value) {
    try {
      return objectMapper.writeValueAsString(value);
    } catch (Exception e) {
      throw new BusinessException(ErrorCode.INTERNAL_ERROR, "序列化请求体失败");
    }
  }

  private void checkStatus(int status) {
    if (status < 200 || status >= 300) throw failed("大模型返回错误 (HTTP " + status + ")，请检查服务配置");
  }

  private BusinessException failed(String message) {
    return new BusinessException(ErrorCode.LLM_CALL_FAILED, message);
  }
}
