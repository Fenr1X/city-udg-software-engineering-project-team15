package com.example.collabdoc.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

/**
 * 待办返回对象(US-402)。
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DocTaskVO {

  private Long id;
  private String title;
  private String assignee;
  private LocalDate dueDate;
  private String status;
  /** llm / rule,便于前端提示"由模型抽取"还是"规则回退" */
  private String source;
}
