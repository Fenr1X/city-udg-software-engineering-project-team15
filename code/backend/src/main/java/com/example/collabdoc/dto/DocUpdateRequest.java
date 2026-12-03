package com.example.collabdoc.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * 重命名文档请求(FR-16,仅 owner)。
 */
@Data
public class DocUpdateRequest {

  @NotBlank(message = "标题不能为空")
  @Size(max = 255, message = "标题最长 255 字符")
  private String title;
}
