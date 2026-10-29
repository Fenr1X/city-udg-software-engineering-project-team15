package com.example.collabdoc.common;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * 统一 API 返回结构(NFR-06:所有接口异常返回统一 JSON)。
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ApiResponse<T> {

  private int code;
  private String message;
  private T data;
  private String path;
  private LocalDateTime timestamp;

  public static <T> ApiResponse<T> ok(T data) {
    return new ApiResponse<>(0, "success", data, null, LocalDateTime.now());
  }

  public static <T> ApiResponse<T> ok() {
    return ok(null);
  }

  public static <T> ApiResponse<T> fail(int code, String message, String path) {
    return new ApiResponse<>(code, message, null, path, LocalDateTime.now());
  }
}
