package com.example.collabdoc.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

/**
 * 大模型网关配置(ADR-0003)。
 *
 * <p>密钥一律走环境变量,不硬编码、不入库:
 * {@code LLM_BASE_URL} / {@code LLM_API_KEY} / {@code LLM_MODEL} / {@code LLM_TIMEOUT_SECONDS}。
 *
 * <p>用 {@code @Component} 而非 {@code @ConfigurationPropertiesScan},避免改动启动类。
 */
@Data
@Component
@ConfigurationProperties(prefix = "llm")
public class LlmProperties {

  /** OpenAI 兼容接口的 base url,不带结尾斜杠 */
  private String baseUrl = "https://api.openai.com/v1";
  private String apiKey = "";
  private String model = "gpt-4o-mini";
  private int timeoutSeconds = 60;
}
