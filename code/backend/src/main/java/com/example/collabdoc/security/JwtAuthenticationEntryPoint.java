package com.example.collabdoc.security;

import com.example.collabdoc.common.ApiResponse;
import com.example.collabdoc.common.ErrorCode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;

import java.io.IOException;

/**
 * 未认证入口点:统一返回 JSON(NFR-06),避免 Spring 默认的 HTML 错误页。
 */
@Component
@RequiredArgsConstructor
public class JwtAuthenticationEntryPoint implements AuthenticationEntryPoint {

  private final ObjectMapper objectMapper;

  @Override
  public void commence(HttpServletRequest request, HttpServletResponse response,
                       AuthenticationException authException) throws IOException {
    response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
    response.setContentType(MediaType.APPLICATION_JSON_VALUE);
    response.setCharacterEncoding("UTF-8");
    ApiResponse<Void> body = ApiResponse.fail(
        ErrorCode.UNAUTHORIZED.getCode(),
        authException.getMessage() != null ? authException.getMessage() : ErrorCode.UNAUTHORIZED.getMessage(),
        request.getRequestURI());
    response.getWriter().write(objectMapper.writeValueAsString(body));
  }
}
