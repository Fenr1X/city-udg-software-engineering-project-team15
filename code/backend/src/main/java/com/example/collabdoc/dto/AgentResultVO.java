package com.example.collabdoc.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

/**
 * AI 处理结果(非流式)。
 */
@Data
@AllArgsConstructor
public class AgentResultVO {

  private String action;
  private String result;
}
