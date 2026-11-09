package com.example.collabdoc.dto;

import lombok.Data;

import java.time.LocalDateTime;

/**
 * 文档详情(US-201)。额外返回协同接入信息 wsUrl / room,前端据此建立 WebSocket 连接。
 */
@Data
public class DocDetailVO {

  private Long id;
  private String docId;
  private String title;
  private String docType;
  private Long ownerId;
  /** 协同服务地址,来自 collab.ws-url */
  private String wsUrl;
  /** 协同房间号,与 docId 一致 */
  private String room;
  private String myRole;
  private LocalDateTime createdAt;
  private LocalDateTime updatedAt;
}
