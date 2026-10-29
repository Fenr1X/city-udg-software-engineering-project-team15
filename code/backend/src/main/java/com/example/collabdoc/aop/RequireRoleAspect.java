package com.example.collabdoc.aop;

import com.example.collabdoc.annotation.RequireRole;
import com.example.collabdoc.common.BusinessException;
import com.example.collabdoc.common.ErrorCode;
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
      // 找不到 docId 参数,放行(由业务自行校验)
      log.warn("@RequireRole 方法未找到 docId 参数: {}", pjp.getSignature());
      return pjp.proceed();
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
      if (paramName.equals(names[i]) || "id".equals(names[i])) {
        Object v = args[i];
        if (v instanceof Long l) {
          return l;
        }
        if (v instanceof String s) {
          try {
            return Long.parseLong(s);
          } catch (NumberFormatException ignored) {
          }
        }
      }
    }
    return null;
  }
}
