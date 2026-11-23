package com.example.collabdoc.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * 创建文档请求(US-201):类型支持富文本文档 doc 与看板 board。
 */
@Data
public class DocCreateRequest {

  @NotBlank(message = "标题不能为空")
  @Size(max = 255, message = "标题最长 255 字符")
  private String title;

  /** doc / board,缺省为 doc */
  private String docType;
}
