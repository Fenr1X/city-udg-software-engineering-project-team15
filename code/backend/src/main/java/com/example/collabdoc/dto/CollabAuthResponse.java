package com.example.collabdoc.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

/**
 * 协同鉴权回调响应(供 collab-server 使用)。
 */
@Data
@AllArgsConstructor
public class CollabAuthResponse {
  private Long userId;
  private String username;
  /** owner / editor / viewer;非成员为 null */
  private String role;
  private String docId;
  private boolean allowed;
  /** viewer 只读时为 true,协同服务据此设置 connection.readOnly */
  private boolean readOnly;
}
