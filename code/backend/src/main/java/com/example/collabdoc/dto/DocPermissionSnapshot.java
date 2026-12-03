package com.example.collabdoc.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 文档成员权限快照(服务间接口返回体,供协同服务刷新在线连接的读写权限)。
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DocPermissionSnapshot {

  private String docId;
  /** 文档主键,协同服务内部日志用 */
  private Long docPrimaryId;
  private List<Item> members;
  private LocalDateTime generatedAt;

  /** 单个成员的权限项 */
  @Data
  @NoArgsConstructor
  @AllArgsConstructor
  public static class Item {
    private Long userId;
    private String role;
  }
}
