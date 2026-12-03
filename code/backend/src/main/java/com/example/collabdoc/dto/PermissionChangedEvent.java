package com.example.collabdoc.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * 权限变更事件(US-403):推送给前端 SSE 与协同服务的统一载荷。
 *
 * <p>{@code type} 取值:GRANTED(新增成员)/ UPDATED(角色变化)/ REVOKED(移除成员)。
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class PermissionChangedEvent {

  private String type;
  /** 文档业务键 doc_document.doc_id */
  private String docId;
  /** 变更后的角色;REVOKED 时为 null */
  private String role;
  /** 被变更的用户 */
  private Long userId;
  /** 操作人 */
  private Long operatorId;
  private LocalDateTime changedAt;
}
