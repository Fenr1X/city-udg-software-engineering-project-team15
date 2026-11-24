package com.example.collabdoc.aop;

import com.example.collabdoc.annotation.RequireRole;
import com.example.collabdoc.common.BusinessException;
import com.example.collabdoc.common.ErrorCode;
import com.example.collabdoc.domain.DocDocument;
import com.example.collabdoc.security.CurrentUser;
import com.example.collabdoc.service.PermissionService;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.reflect.MethodSignature;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * 权限切面越权测试(Sprint 4 / NFR-03)。
 *
 * <p>直接驱动切面,不启动 Spring 上下文:切面是"越权"的唯一入口,
 * 只要它在下述场景都能拒绝,业务方法就不会被越权调用到。
 *
 * <p>重点覆盖 fail-closed:解析不出 docId 时必须拒绝,不能放行。
 */
@ExtendWith(MockitoExtension.class)
class RequireRoleAspectTest {

  private static final Long USER_ID = 7L;
  private static final String DOC_KEY = "doc-abc123";

  @Mock
  private PermissionService permissionService;

  @Mock
  private ProceedingJoinPoint pjp;

  @Mock
  private MethodSignature signature;

  private RequireRoleAspect aspect;

  @BeforeEach
  void setUp() {
    aspect = new RequireRoleAspect(permissionService);
    loginAs(USER_ID);
    lenient().when(pjp.getSignature()).thenReturn(signature);
    lenient().when(signature.getParameterNames()).thenReturn(new String[] {"docId"});
    lenient().when(pjp.getArgs()).thenReturn(new Object[] {DOC_KEY});
  }

  @AfterEach
  void tearDown() {
    SecurityContextHolder.clearContext();
  }

  @Test
  @DisplayName("viewer 调用 owner 专属接口被拒绝,业务方法不被执行")
  void viewerCannotCallOwnerOnlyEndpoint() throws Throwable {
    mockDocExists();
    when(permissionService.getRole(1L, USER_ID)).thenReturn("viewer");

    assertThatThrownBy(() -> aspect.checkRole(pjp, requireRole("owner")))
        .isInstanceOf(BusinessException.class)
        .satisfies(e -> assertThat(((BusinessException) e).getCode())
            .isEqualTo(ErrorCode.ROLE_INSUFFICIENT.getCode()));

    verify(pjp, never()).proceed();
  }

  @Test
  @DisplayName("非成员访问他人文档被拒绝(NOT_DOC_MEMBER)")
  void nonMemberIsRejected() throws Throwable {
    mockDocExists();
    when(permissionService.getRole(1L, USER_ID)).thenReturn(null);

    assertThatThrownBy(() -> aspect.checkRole(pjp, requireRole()))
        .isInstanceOf(BusinessException.class)
        .satisfies(e -> assertThat(((BusinessException) e).getCode())
            .isEqualTo(ErrorCode.NOT_DOC_MEMBER.getCode()));

    verify(pjp, never()).proceed();
  }

  @Test
  @DisplayName("owner 调用 owner 专属接口放行")
  void ownerIsAllowed() throws Throwable {
    mockDocExists();
    when(permissionService.getRole(1L, USER_ID)).thenReturn("owner");
    when(pjp.proceed()).thenReturn("ok");

    Object result = aspect.checkRole(pjp, requireRole("owner"));

    assertThat(result).isEqualTo("ok");
    verify(pjp).proceed();
  }

  @Test
  @DisplayName("@RequireRole 不限角色时,任意成员(含 viewer)放行")
  void anyMemberIsAllowedWhenNoRoleSpecified() throws Throwable {
    mockDocExists();
    when(permissionService.getRole(1L, USER_ID)).thenReturn("viewer");
    when(pjp.proceed()).thenReturn("ok");

    assertThat(aspect.checkRole(pjp, requireRole())).isEqualTo("ok");
  }

  @Test
  @DisplayName("文档不存在时按拒绝处理(fail-closed),不能静默放行")
  void unknownDocumentIsRejected() throws Throwable {
    when(permissionService.getByDocId(DOC_KEY)).thenReturn(null);

    assertThatThrownBy(() -> aspect.checkRole(pjp, requireRole()))
        .isInstanceOf(BusinessException.class)
        .satisfies(e -> assertThat(((BusinessException) e).getCode())
            .isEqualTo(ErrorCode.FORBIDDEN.getCode()));

    verify(pjp, never()).proceed();
  }

  @Test
  @DisplayName("未登录时拒绝(UNAUTHORIZED),不影响其他校验")
  void unauthenticatedIsRejected() {
    SecurityContextHolder.clearContext();

    assertThatThrownBy(() -> aspect.checkRole(pjp, requireRole("owner")))
        .isInstanceOf(BusinessException.class)
        .satisfies(e -> assertThat(((BusinessException) e).getCode())
            .isEqualTo(ErrorCode.UNAUTHORIZED.getCode()));
  }

  @Test
  @DisplayName("docId 为空白字符串时拒绝,不能退化成放行")
  void blankDocIdIsRejected() throws Throwable {
    when(pjp.getArgs()).thenReturn(new Object[] {"   "});

    assertThatThrownBy(() -> aspect.checkRole(pjp, requireRole()))
        .isInstanceOf(BusinessException.class)
        .satisfies(e -> assertThat(((BusinessException) e).getCode())
            .isEqualTo(ErrorCode.FORBIDDEN.getCode()));

    verify(pjp, never()).proceed();
  }

  // ---------------------------------------------------------------- helpers

  private void mockDocExists() {
    DocDocument doc = new DocDocument();
    doc.setId(1L);
    doc.setDocId(DOC_KEY);
    when(permissionService.getByDocId(DOC_KEY)).thenReturn(doc);
  }

  private RequireRole requireRole(String... roles) {
    RequireRole annotation = mock(RequireRole.class);
    lenient().when(annotation.value()).thenReturn(roles);
    lenient().when(annotation.docIdParam()).thenReturn("docId");
    return annotation;
  }

  private void loginAs(Long userId) {
    CurrentUser principal = new CurrentUser(userId, "tester");
    SecurityContextHolder.getContext().setAuthentication(
        new UsernamePasswordAuthenticationToken(principal, null, List.of()));
  }
}
