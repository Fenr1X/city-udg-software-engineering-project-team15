package com.example.collabdoc.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * 创建文档/看板请求(US-201)。
 */
@Data
public class CreateDocRequest {

  @NotBlank(message = "标题不能为空")
  @Size(max = 255, message = "标题最长 255 字")
  private String title;

  /** doc / board,留空默认 doc */
  private String docType;
}
