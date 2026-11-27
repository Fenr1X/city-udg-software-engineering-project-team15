package com.example.collabdoc.exception;

import com.example.collabdoc.common.ApiResponse;
import com.example.collabdoc.common.BusinessException;
import com.example.collabdoc.common.ErrorCode;
import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/**
 * 全局异常处理器:所有异常统一返回规范 JSON(NFR-06)。
 */
@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

  @ExceptionHandler(BusinessException.class)
  public ResponseEntity<ApiResponse<Void>> handleBusiness(BusinessException e, HttpServletRequest req) {
    ApiResponse<Void> body = ApiResponse.fail(e.getCode(), e.getMessage(), req.getRequestURI());
    return ResponseEntity.status(mapStatus(e.getCode())).body(body);
  }

  @ExceptionHandler(MethodArgumentNotValidException.class)
  public ResponseEntity<ApiResponse<Void>> handleValidation(MethodArgumentNotValidException e, HttpServletRequest req) {
    FieldError fe = e.getBindingResult().getFieldError();
    String msg = fe != null ? fe.getField() + ": " + fe.getDefaultMessage() : ErrorCode.BAD_REQUEST.getMessage();
    return ResponseEntity.status(HttpStatus.BAD_REQUEST)
        .body(ApiResponse.fail(ErrorCode.BAD_REQUEST.getCode(), msg, req.getRequestURI()));
  }

  @ExceptionHandler(AuthenticationException.class)
  public ResponseEntity<ApiResponse<Void>> handleAuth(AuthenticationException e, HttpServletRequest req) {
    return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
        .body(ApiResponse.fail(ErrorCode.UNAUTHORIZED.getCode(), e.getMessage(), req.getRequestURI()));
  }

  @ExceptionHandler(AccessDeniedException.class)
  public ResponseEntity<ApiResponse<Void>> handleAccessDenied(AccessDeniedException e, HttpServletRequest req) {
    return ResponseEntity.status(HttpStatus.FORBIDDEN)
        .body(ApiResponse.fail(ErrorCode.FORBIDDEN.getCode(), ErrorCode.FORBIDDEN.getMessage(), req.getRequestURI()));
  }

  @ExceptionHandler(Exception.class)
  public ResponseEntity<ApiResponse<Void>> handleOther(Exception e, HttpServletRequest req) {
    log.error("未处理异常: {}", req.getRequestURI(), e);
    // 对外只返回通用错误信息,避免泄露堆栈或内部实现细节
    return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
        .body(ApiResponse.fail(ErrorCode.INTERNAL_ERROR.getCode(),
            ErrorCode.INTERNAL_ERROR.getMessage(), req.getRequestURI()));
  }

  private HttpStatus mapStatus(int code) {
    return switch (code) {
      // 认证:未登录 / Token 无效 / 过期 / 已撤销
      case 401, 1002, 1004, 1005, 1006 -> HttpStatus.UNAUTHORIZED;
      // 权限:非成员 / 角色不足
      case 403, 1101, 1102 -> HttpStatus.FORBIDDEN;
      case 404, 1301 -> HttpStatus.NOT_FOUND;
      case 409, 1001 -> HttpStatus.CONFLICT;
      case 429 -> HttpStatus.TOO_MANY_REQUESTS;
      case 500 -> HttpStatus.INTERNAL_SERVER_ERROR;
      default -> HttpStatus.BAD_REQUEST;
    };
  }
}
