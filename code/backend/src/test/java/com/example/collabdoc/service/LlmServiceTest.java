package com.example.collabdoc.service;

import com.example.collabdoc.common.BusinessException;
import com.example.collabdoc.config.LlmProperties;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.time.Duration;

import static org.assertj.core.api.Assertions.*;

class LlmServiceTest {
  private final ObjectMapper mapper = new ObjectMapper();
  private HttpServer server;
  private LlmProperties props;
  private LlmService service;
  private volatile String reply;
  private volatile int status;
  private volatile String path;
  private volatile String requestUri;
  private volatile String authorization;
  private volatile String extraHeader;
  private volatile JsonNode requestBody;
  private volatile boolean stall;
  private final CountDownLatch release = new CountDownLatch(1);
  private final CountDownLatch headers = new CountDownLatch(1);

  @BeforeEach
  void start() throws Exception {
    status = 200;
    server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
    server.createContext("/", exchange -> {
      path = exchange.getRequestURI().getPath();
      requestUri = exchange.getRequestURI().toString();
      authorization = exchange.getRequestHeaders().getFirst("Authorization");
      extraHeader = exchange.getRequestHeaders().getFirst("X-Test-Actor");
      requestBody = mapper.readTree(exchange.getRequestBody());
      byte[] bytes = reply.getBytes(StandardCharsets.UTF_8);
      exchange.getResponseHeaders().set("Content-Type", "text/event-stream; charset=utf-8");
      exchange.sendResponseHeaders(status, stall ? 0 : bytes.length);
      headers.countDown();
      try (var out = exchange.getResponseBody()) {
        out.write(bytes); out.flush();
        if (stall) try { release.await(5, TimeUnit.SECONDS); }
        catch (InterruptedException e) { Thread.currentThread().interrupt(); }
      }
    });
    server.start();
    props = new LlmProperties();
    props.setBaseUrl("http://127.0.0.1:" + server.getAddress().getPort() + "/");
    props.setApiKey("test-secret-never-return");
    props.setModel("test-model");
    service = new LlmService(props, mapper);
    service.init();
  }

  @AfterEach
  void stop() { release.countDown(); server.stop(0); service.close(); }

  private String event(String json) { return "data: " + json + "\n\n"; }
  private String done() {
    return event("{\"type\":\"response.completed\",\"response\":{\"status\":\"completed\"}}");
  }
  private String delta(String text) {
    return event("{\"type\":\"response.output_text.delta\",\"delta\":\"" + text + "\"}");
  }

  @Test
  void responsesStreamsOnlyOutputAndPreservesProviderContract() {
    props.setWireApi("responses");
    props.setReasoningEffort("high");
    props.setHttpHeadersJson("{\"X-Test-Actor\":\"local-test\"}");
    reply = ": keepalive\n\nevent: response.created\n" + event("{\"type\":\"response.created\"}")
        + event("{\"type\":\"response.reasoning_text.delta\",\"delta\":\"private\"}")
        + delta("你好") + delta("世界") + done();
    List<String> deltas = new ArrayList<>();
    service.chatStream("system prompt", "user input", deltas::add);
    assertThat(deltas).containsExactly("你好", "世界");
    assertThat(path).isEqualTo("/responses");
    assertThat(authorization).isEqualTo("Bearer test-secret-never-return");
    assertThat(extraHeader).isEqualTo("local-test");
    assertThat(requestBody.path("model").asText()).isEqualTo("test-model");
    assertThat(requestBody.path("input").asText()).isEqualTo("user input");
    assertThat(requestBody.path("instructions").asText()).isEqualTo("system prompt");
    assertThat(requestBody.path("reasoning").path("effort").asText()).isEqualTo("high");
    assertThat(requestBody.path("stream").asBoolean()).isTrue();
    assertThat(requestBody.path("store").asBoolean(true)).isFalse();
    assertThat(requestBody.has("temperature")).isFalse();
    assertThat(requestBody.has("messages")).isFalse();
  }

  @Test
  void responsesChatAggregatesStreamForNonStreamingCallers() {
    props.setWireApi("responses");
    reply = delta("first") + delta("second") + done();
    assertThat(service.chat("s", "u")).isEqualTo("firstsecond");
    assertThat(requestBody.path("stream").asBoolean()).isTrue();
    assertThat(requestBody.has("reasoning")).isFalse();
  }

  @Test
  void parsesMultilineSseDataAndFinalEventWithoutBlankLine() {
    props.setWireApi("responses");
    reply = "data: {\"type\":\"response.output_text.delta\",\n"
        + "data: \"delta\":\"ok\"}\n\n" + done().stripTrailing();
    assertThat(service.chat("s", "u")).isEqualTo("ok");
  }

  @ParameterizedTest
  @ValueSource(strings = {"response.failed", "response.incomplete", "error"})
  void responsesFailureAfterPartialOutputCannotBecomeSuccess(String type) {
    props.setWireApi("responses");
    reply = delta("partial") + event("{\"type\":\"" + type + "\",\"message\":\"test-secret-never-return\"}");
    assertThatThrownBy(() -> service.chat("s", "u"))
        .isInstanceOf(BusinessException.class).hasMessageNotContaining("test-secret-never-return");
  }

  @ParameterizedTest
  @ValueSource(strings = {"", "data: [DONE]\n\n", "data: broken\n\n",
      "data: {\"type\":\"response.completed\",\"response\":{\"status\":\"incomplete\"}}\n\n"})
  void responsesRejectsTruncatedOrInvalidCompletion(String suffix) {
    props.setWireApi("responses");
    reply = delta("partial") + suffix;
    assertThatThrownBy(() -> service.chat("s", "u")).isInstanceOf(BusinessException.class);
  }

  @Test
  void chatCompletionsNonStreamingCompatibility() {
    props.setBaseUrl(props.getBaseUrl() + "v1");
    reply = "{\"choices\":[{\"message\":{\"content\":\"旧接口正常\"}}]}";
    assertThat(service.chat("system", "user")).isEqualTo("旧接口正常");
    assertThat(path).isEqualTo("/v1/chat/completions");
    assertThat(requestBody.path("messages").path(0).path("role").asText()).isEqualTo("system");
    assertThat(requestBody.path("stream").asBoolean()).isFalse();
  }

  @Test
  void chatCompletionsStreamingCompatibility() {
    reply = event("{\"choices\":[{\"delta\":{\"content\":\"ok\"}}]}") + event("[DONE]");
    StringBuilder text = new StringBuilder();
    service.chatStream("s", "u", text::append);
    assertThat(text.toString()).isEqualTo("ok");
  }

  @Test
  void chatCompletionsRequiresCompletionMarker() {
    reply = event("{\"choices\":[{\"delta\":{\"content\":\"partial\"}}]}");
    assertThatThrownBy(() -> service.chatStream("s", "u", value -> {})).isInstanceOf(BusinessException.class);
  }

  @Test
  void upstreamHttpErrorsDoNotExposeEchoedCredentials() {
    status = 401;
    reply = "test-secret-never-return";
    assertThatThrownBy(() -> service.chat("s", "u")).hasMessageContaining("HTTP 401")
        .hasMessageNotContaining("test-secret-never-return");
    props.setWireApi("responses");
    assertThatThrownBy(() -> service.chat("s", "u")).hasMessageContaining("HTTP 401")
        .hasMessageNotContaining("test-secret-never-return");
  }

  @Test
  void usesConfiguredProxyWithoutResolvingTheUpstreamHost() {
    props.setProxyUrl(props.getBaseUrl());
    props.setBaseUrl("http://upstream.invalid/v1");
    service.init();
    reply = "{\"choices\":[{\"message\":{\"content\":\"via proxy\"}}]}";
    assertThat(service.chat("s", "u")).isEqualTo("via proxy");
    assertThat(requestUri).isEqualTo("http://upstream.invalid/v1/chat/completions");
  }

  @Test
  void rejectsProxyCredentialsWithoutEchoingThem() {
    props.setProxyUrl("http://user:proxy-secret@127.0.0.1:80");
    assertThatThrownBy(service::init).isInstanceOf(BusinessException.class)
        .hasMessageNotContaining("proxy-secret");
  }

  @Test
  void reservedHeaderCannotOverrideAuthorization() {
    props.setHttpHeadersJson("{\"Authorization\":\"other-secret\"}");
    assertThatThrownBy(() -> service.chat("s", "u")).isInstanceOf(BusinessException.class)
        .hasMessageNotContaining("other-secret");
    assertThat(path).isNull();
  }

  @ParameterizedTest
  @ValueSource(strings = {"", "data: {\"type\":\"response.output_text.delta\",\"delta\":\"partial\"}\n\n"})
  void stalledBodyIsBoundedAfterHeadersAndNeverReturnsPartialSuccess(String partial) {
    props.setWireApi("responses");
    props.setTimeoutSeconds(1);
    stall = true; reply = partial;
    org.junit.jupiter.api.Assertions.assertTimeoutPreemptively(Duration.ofSeconds(4), () ->
        assertThatThrownBy(() -> service.chat("s", "u"))
            .isInstanceOf(BusinessException.class).hasMessageContaining("超时"));
  }

  @Test
  void cancellationClosesIdleUpstreamWithoutWaitingForDelta() throws Exception {
    props.setWireApi("responses");
    props.setTimeoutSeconds(30);
    stall = true; reply = "";
    AtomicBoolean cancelled = new AtomicBoolean();
    Thread cancel = new Thread(() -> {
      try { headers.await(2, TimeUnit.SECONDS); cancelled.set(true); }
      catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    });
    cancel.start();
    org.junit.jupiter.api.Assertions.assertTimeoutPreemptively(Duration.ofSeconds(4), () ->
        assertThatThrownBy(() -> service.chatStream("s", "u", value -> fail("unexpected delta"), cancelled::get))
            .isInstanceOf(BusinessException.class).hasMessageContaining("取消"));
    cancel.join(3000);
  }
}
