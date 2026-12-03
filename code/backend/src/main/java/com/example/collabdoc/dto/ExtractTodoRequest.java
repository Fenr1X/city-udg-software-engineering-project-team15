package com.example.collabdoc.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * 待办提取请求(US-402)。
 *
 * <p>文档正文存储在 CRDT 里,关系库没有正文列,因此正文由前端把当前编辑器内容一起提交上来,
 * 后端只负责"抽取 + 落库",不反过来读协同服务。
 */
@Data
public class ExtractTodoRequest {

  /** 文档正文(纯文本或 Markdown 均可) */
  @NotBlank(message = "文档正文不能为空")
  @Size(max = 20000, message = "单次提取正文不能超过 20000 字")
  private String content;
}
