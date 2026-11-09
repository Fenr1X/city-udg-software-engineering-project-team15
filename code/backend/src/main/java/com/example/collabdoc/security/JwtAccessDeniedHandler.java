package com.example.collabdoc.security;

import com.example.collabdoc.common.ApiResponse;
import com.example.collabdoc.common.ErrorCode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;

/**
 * 无权限处理器:统一返回 JSON(NFR-06)。
 */
@Component
public class JwtAccessDeniedHandler implements AccessDeniedHandler {

  private final ObjectMapper om = new ObjectMapper().registerModule(new JavaTimeModule());

  @Override
  public void handle(HttpServletRequest request, HttpServletResponse response,
                     AccessDeniedException accessDeniedException) throws IOException {
    response.setStatus(HttpServletResponse.SC_FORBIDDEN);
    response.setContentType(MediaType.APPLICATION_JSON_VALUE);
    response.setCharacterEncoding("UTF-8");
    ApiResponse<Void> body = ApiResponse.fail(
        ErrorCode.FORBIDDEN.getCode(), ErrorCode.FORBIDDEN.getMessage(), request.getRequestURI());
    response.getWriter().write(om.writeValueAsString(body));
  }
}
