package com.example.collabdoc.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/**
 * AI 处理请求(ADR-0003)。
 */
@Data
public class AgentRequest {

  /** polish / translate / summarize / continue */
  @NotBlank(message = "action 不能为空")
  private String action;

  @NotBlank(message = "text 不能为空")
  private String text;

  /** 仅 translate 使用,留空默认英文 */
  private String targetLang;
}
