package com.example.collabdoc.service;

import com.example.collabdoc.mapper.DocDocumentMapper;
import com.example.collabdoc.mapper.DocMemberMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

/**
 * 角色层级校验单元测试(Sprint 4)。
 *
 * <p>权限是"越权"类缺陷的根因,单独把 owner > editor > viewer 的偏序关系钉死:
 * 上层角色能做下层的事,下层不能越级。
 */
@ExtendWith(MockitoExtension.class)
class PermissionServiceTest {

  private static final Long DOC_ID = 100L;
  private static final Long USER_ID = 7L;

  @Mock
  private DocMemberMapper docMemberMapper;

  @Mock
  private DocDocumentMapper docDocumentMapper;

  private PermissionService permissionService;

  @BeforeEach
  void setUp() {
    permissionService = new PermissionService(docMemberMapper, docDocumentMapper);
  }

  @Test
  @DisplayName("owner 满足 owner/editor/viewer 全部层级")
  void ownerPassesEveryLevel() {
    when(docMemberMapper.selectRoleByDocAndUser(DOC_ID, USER_ID)).thenReturn("owner");

    assertThat(permissionService.hasRoleOrHigher(DOC_ID, USER_ID, "viewer")).isTrue();
    assertThat(permissionService.hasRoleOrHigher(DOC_ID, USER_ID, "editor")).isTrue();
    assertThat(permissionService.hasRoleOrHigher(DOC_ID, USER_ID, "owner")).isTrue();
  }

  @Test
  @DisplayName("editor 不能执行 owner 级操作(如删除文档)")
  void editorCannotActAsOwner() {
    when(docMemberMapper.selectRoleByDocAndUser(DOC_ID, USER_ID)).thenReturn("editor");

    assertThat(permissionService.hasRoleOrHigher(DOC_ID, USER_ID, "viewer")).isTrue();
    assertThat(permissionService.hasRoleOrHigher(DOC_ID, USER_ID, "editor")).isTrue();
    assertThat(permissionService.hasRoleOrHigher(DOC_ID, USER_ID, "owner")).isFalse();
  }

  @Test
  @DisplayName("viewer 只读,不能写")
  void viewerCannotWrite() {
    when(docMemberMapper.selectRoleByDocAndUser(DOC_ID, USER_ID)).thenReturn("viewer");

    assertThat(permissionService.hasRoleOrHigher(DOC_ID, USER_ID, "viewer")).isTrue();
    assertThat(permissionService.hasRoleOrHigher(DOC_ID, USER_ID, "editor")).isFalse();
  }

  @Test
  @DisplayName("非成员任何层级都不通过")
  void nonMemberIsDenied() {
    when(docMemberMapper.selectRoleByDocAndUser(DOC_ID, USER_ID)).thenReturn(null);

    assertThat(permissionService.hasRoleOrHigher(DOC_ID, USER_ID, "viewer")).isFalse();
  }

  @Test
  @DisplayName("参数为 null 时按无权限处理,不抛异常")
  void nullArgumentsAreDenied() {
    assertThat(permissionService.hasRoleOrHigher(null, USER_ID, "viewer")).isFalse();
    assertThat(permissionService.hasRoleOrHigher(DOC_ID, null, "viewer")).isFalse();
  }

  @Test
  @DisplayName("未知角色字符串不会意外获得权限")
  void unknownRoleGetsNoPermission() {
    when(docMemberMapper.selectRoleByDocAndUser(DOC_ID, USER_ID)).thenReturn("admin");

    assertThat(permissionService.hasRoleOrHigher(DOC_ID, USER_ID, "viewer")).isFalse();
  }
}
