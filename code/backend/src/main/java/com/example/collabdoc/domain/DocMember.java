package com.example.collabdoc.domain;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 文档成员与权限实体。
 */
@Data
@TableName("doc_member")
public class DocMember {

  @TableId(type = IdType.AUTO)
  private Long id;

  private Long docId;
  private Long userId;
  /** owner / editor / viewer */
  private String role;
  private LocalDateTime createdAt;
}
