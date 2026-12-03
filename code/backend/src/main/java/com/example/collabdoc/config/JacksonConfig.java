package com.example.collabdoc.config;

import com.fasterxml.jackson.datatype.jsr310.deser.LocalDateTimeDeserializer;
import com.fasterxml.jackson.datatype.jsr310.ser.LocalDateTimeSerializer;
import org.springframework.boot.autoconfigure.jackson.Jackson2ObjectMapperBuilderCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.format.DateTimeFormatter;

/**
 * Jackson 配置:统一 LocalDateTime 的 JSON 格式,与 API 文档约定的
 * {@code yyyy-MM-dd HH:mm:ss} 保持一致(spring.jackson.date-format 只作用于 java.util.Date)。
 */
@Configuration
public class JacksonConfig {

  private static final DateTimeFormatter DATE_TIME =
      DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

  @Bean
  public Jackson2ObjectMapperBuilderCustomizer localDateTimeCustomizer() {
    return builder -> {
      builder.serializers(new LocalDateTimeSerializer(DATE_TIME));
      builder.deserializers(new LocalDateTimeDeserializer(DATE_TIME));
    };
  }
}
