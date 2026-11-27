package com.example.collabdoc.common;

import lombok.Getter;

/**
 * 业务错误码。安全相关错误码使用 1xxx 段。
 */
@Getter
public enum ErrorCode {

  SUCCESS(0, "success"),

  // 通用
  BAD_REQUEST(400, "请求参数错误"),
  UNAUTHORIZED(401, "未登录或登录已过期"),
  FORBIDDEN(403, "无权限访问"),
  NOT_FOUND(404, "资源不存在"),
  TOO_MANY_REQUESTS(429, "请求过于频繁,请稍后再试"),
  INTERNAL_ERROR(500, "服务器内部错误"),

  // 认证与会话 10xx
  USERNAME_EXISTS(1001, "用户名已存在"),
  INVALID_CREDENTIALS(1002, "用户名或密码错误"),
  PASSWORD_TOO_SHORT(1003, "密码至少 6 位"),
  TOKEN_INVALID(1004, "令牌无效"),
  TOKEN_EXPIRED(1005, "令牌已过期"),
  TOKEN_REVOKED(1006, "令牌已撤销"),
  REFRESH_TOKEN_INVALID(1007, "刷新令牌无效或已撤销"),

  // 权限 11xx
  NOT_DOC_MEMBER(1101, "您不是该文档的成员"),
  ROLE_INSUFFICIENT(1102, "角色权限不足"),

  // 大模型网关 12xx(ADR-0003)
  LLM_NOT_CONFIGURED(1201, "大模型服务未配置,请设置 LLM_API_KEY"),
  LLM_CALL_FAILED(1202, "调用大模型失败,请稍后重试"),

  // 看板待办 13xx(US-402)
  TASK_NOT_FOUND(1301, "待办不存在或不属于该文档"),
  TASK_STATUS_INVALID(1302, "待办状态只能是 todo / doing / done");

  private final int code;
  private final String message;

  ErrorCode(int code, String message) {
    this.code = code;
    this.message = message;
  }
}
