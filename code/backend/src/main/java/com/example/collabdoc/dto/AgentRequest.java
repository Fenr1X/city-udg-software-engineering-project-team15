package com.example.collabdoc.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * AI 处理请求(ADR-0003)。
 */
@Data
public class AgentRequest {

  @NotBlank(message = "docId 不能为空")
  @Size(max = 64)
  private String docId;

  /** polish / translate / summarize / continue / instruction / tasks */
  @NotBlank(message = "action 不能为空")
  private String action;

  /** 自由指令可从空文档生成；其余 action 的非空要求由 AgentService 校验。 */
  @Size(max = 20000, message = "文本最多 20000 字符")
  private String text;

  /** 仅 translate 使用,留空默认英文 */
  @Size(max = 40)
  private String targetLang;

  @Size(max = 2000)
  private String instruction;
}
