package com.example.collabdoc.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.example.collabdoc.domain.DocDocument;
import com.example.collabdoc.mapper.DocDocumentMapper;
import com.example.collabdoc.mapper.DocMemberMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * 权限服务:查询用户在文档中的角色(owner / editor / viewer / 非成员)。
 * 权限数据唯一事实来源(NFR-02 / ADR-0002)。
 */
@Service
@RequiredArgsConstructor
public class PermissionService {

  private final DocMemberMapper docMemberMapper;
  private final DocDocumentMapper docDocumentMapper;

  /**
   * 查询用户在指定文档的角色。
   *
   * @param docId 文档主键 ID(doc_document.id)
   * @return owner / editor / viewer;非成员返回 null
   */
  public String getRole(Long docId, Long userId) {
    if (docId == null || userId == null) {
      return null;
    }
    return docMemberMapper.selectRoleByDocAndUser(docId, userId);
  }

  /** 根据 docId(业务唯一键)查文档主键,供协同鉴权回调使用 */
  public DocDocument getByDocId(String docId) {
    return docDocumentMapper.selectOne(
        new LambdaQueryWrapper<DocDocument>().eq(DocDocument::getDocId, docId));
  }

  /** 判断用户是否拥有至少指定层级的角色(owner > editor > viewer) */
  public boolean hasRoleOrHigher(Long docId, Long userId, String requiredRole) {
    String role = getRole(docId, userId);
    if (role == null) {
      return false;
    }
    int userLevel = roleLevel(role);
    int requiredLevel = roleLevel(requiredRole);
    return userLevel >= requiredLevel;
  }

  private int roleLevel(String role) {
    return switch (role) {
      case "owner" -> 3;
      case "editor" -> 2;
      case "viewer" -> 1;
      default -> 0;
    };
  }
}
