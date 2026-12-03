package com.example.collabdoc.domain;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * 文档待办实体(US-402):从文档正文抽取出来的任务项。
 *
 * <p>{@code docId} 存的是 {@code doc_document.id}(自增主键),不是业务键 {@code doc_id} 字符串;
 * 对外返回时由 Service 换回业务键,保持与文档接口的路径参数一致。
 */
@Data
@TableName("doc_task")
public class DocTask {

  @TableId(type = IdType.AUTO)
  private Long id;

  private Long docId;
  private String title;
  private String assignee;
  private LocalDate dueDate;
  private String status;
  private String source;
  private Long createdBy;
  private LocalDateTime createdAt;
  private LocalDateTime updatedAt;
}
