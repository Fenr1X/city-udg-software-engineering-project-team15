package com.example.collabdoc.domain;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 文档元数据实体(主责 D,B 用于用户中心列表与权限校验)。
 */
@Data
@TableName("doc_document")
public class DocDocument {

  @TableId(type = IdType.AUTO)
  private Long id;

  private String docId;
  private String title;
  private String docType;
  private Long ownerId;
  private LocalDateTime createdAt;
  private LocalDateTime updatedAt;
}
