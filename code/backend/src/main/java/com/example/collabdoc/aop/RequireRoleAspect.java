package com.example.collabdoc.aop;

import com.example.collabdoc.annotation.RequireRole;
import com.example.collabdoc.common.BusinessException;
import com.example.collabdoc.common.ErrorCode;
import com.example.collabdoc.domain.DocDocument;
import com.example.collabdoc.security.CurrentUser;
import com.example.collabdoc.service.PermissionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.reflect.MethodSignature;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.List;

/**
 * 权限切面:拦截带 @RequireRole 的方法,校验当前用户对目标文档的角色。
 *
 * <p>流程:取当前登录用户 → 从方法参数中定位 docId → 查角色 → 不满足抛 403。
 */
@Slf4j
@Aspect
@Component
@RequiredArgsConstructor
public class RequireRoleAspect {

  private final PermissionService permissionService;

  @Around("@annotation(requireRole)")
  public Object checkRole(ProceedingJoinPoint pjp, RequireRole requireRole) throws Throwable {
    Authentication auth = SecurityContextHolder.getContext().getAuthentication();
    if (auth == null || !(auth.getPrincipal() instanceof CurrentUser currentUser)) {
      throw new BusinessException(ErrorCode.UNAUTHORIZED);
    }

    Long docId = resolveDocId(pjp, requireRole.docIdParam());
    if (docId == null) {
      // 无法定位文档 ID 时拒绝访问(fail-closed),避免鉴权被静默跳过
      log.error("@RequireRole 无法解析文档 ID,拒绝访问: {}", pjp.getSignature());
      throw new BusinessException(ErrorCode.FORBIDDEN, "无法确定目标文档");
    }

    String role = permissionService.getRole(docId, currentUser.getUserId());
    if (role == null) {
      throw new BusinessException(ErrorCode.NOT_DOC_MEMBER);
    }

    List<String> allowed = Arrays.asList(requireRole.value());
    if (!allowed.isEmpty() && !allowed.contains(role)) {
      throw new BusinessException(ErrorCode.ROLE_INSUFFICIENT);
    }

    return pjp.proceed();
  }

  private Long resolveDocId(ProceedingJoinPoint pjp, String paramName) {
    MethodSignature sig = (MethodSignature) pjp.getSignature();
    String[] names = sig.getParameterNames();
    Object[] args = pjp.getArgs();
    if (names == null) {
      return null;
    }
    for (int i = 0; i < names.length; i++) {
      if (paramName.equals(names[i])) {
        Object v = args[i];
        if (v instanceof Long l) {
          return l;
        }
        if (v instanceof String s) {
          if (s.isBlank()) {
            return null;
          }
          try {
            return Long.parseLong(s);
          } catch (NumberFormatException ignored) {
            // 非数字时按业务键 doc_document.doc_id 解析(如 doc-demo-001)
            DocDocument doc = permissionService.getByDocId(s);
            return doc != null ? doc.getId() : null;
          }
        }
      }
    }
    return null;
  }
}
