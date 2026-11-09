package com.example.collabdoc.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * 更新文档元数据请求(US-201):重命名 / 调整类型。
 */
@Data
public class UpdateDocRequest {

  @NotBlank(message = "标题不能为空")
  @Size(max = 255, message = "标题最长 255 字")
  private String title;

  /** 可选,不传则保持原类型 */
  private String docType;
}
