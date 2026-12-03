package com.example.collabdoc.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * 待办提取结果(US-402)。
 *
 * <p>{@code mode} 说明本次走的是模型抽取还是规则回退:未配置 LLM_API_KEY、
 * 或模型返回无法解析时自动回退到规则,前端可据此提示用户。
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class TodoExtractResultVO {

  private String docId;
  /** llm / rule */
  private String mode;
  /** 本次新增的待办 */
  private List<DocTaskVO> created;
  /** 因标题重复被跳过的条数(重复提取幂等) */
  private int skipped;
  /** 抽取完成后该文档的待办总数 */
  private long total;
}
