package com.example.collabdoc.service;

import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Prompt 模板服务:从 {@code classpath:prompts/<name>.txt} 加载模板,替换 {@code {{key}}} 占位符。
 *
 * <p>模板与代码分离,改文案不用重新编译;加载结果缓存在内存,避免每次读盘。
 */
@Service
public class PromptTemplateService {

  private final Map<String, String> cache = new ConcurrentHashMap<>();

  public String render(String templateName, Map<String, String> vars) {
    String template = load(templateName);
    String out = template;
    for (Map.Entry<String, String> e : vars.entrySet()) {
      out = out.replace("{{" + e.getKey() + "}}", e.getValue() == null ? "" : e.getValue());
    }
    return out;
  }

  private String load(String name) {
    return cache.computeIfAbsent(name, n -> {
      ClassPathResource resource = new ClassPathResource("prompts/" + n + ".txt");
      try (InputStream in = resource.getInputStream()) {
        return new String(in.readAllBytes(), StandardCharsets.UTF_8);
      } catch (Exception e) {
        throw new IllegalStateException("无法加载 Prompt 模板: " + n, e);
      }
    });
  }
}
