package com.example.collabdoc.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.example.collabdoc.common.BusinessException;
import com.example.collabdoc.common.ErrorCode;
import com.example.collabdoc.domain.DocMember;
import com.example.collabdoc.domain.User;
import com.example.collabdoc.dto.DocMemberVO;
import com.example.collabdoc.mapper.DocMemberMapper;
import com.example.collabdoc.mapper.UserMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * 文档成员服务(US-203):邀请、改角色、列成员、级联清理。
 *
 * <p>role 只有 owner / editor / viewer 三种,数据落在 doc_member.role,
 * 权限判定统一交给 {@link PermissionService},本类只负责数据维护。
 */
@Service
@RequiredArgsConstructor
public class DocMemberService {

  /** owner 不通过邀请接口授予,避免一个文档出现多个 owner */
  private static final Set<String> ASSIGNABLE_ROLES = Set.of("editor", "viewer");

  private final DocMemberMapper docMemberMapper;
  private final UserMapper userMapper;

  /** 创建文档时写入 owner 成员记录 */
  public void addOwner(Long docId, Long userId) {
    DocMember member = new DocMember();
    member.setDocId(docId);
    member.setUserId(userId);
    member.setRole("owner");
    member.setCreatedAt(LocalDateTime.now());
    docMemberMapper.insert(member);
  }

  /**
   * 邀请成员或变更已有成员的角色(幂等 upsert)。
   *
   * @param userId 被邀请用户(必须是已注册用户)
   * @param role   editor / viewer
   */
  public void upsertMember(Long docId, Long userId, String role) {
    String normalized = role == null ? "" : role.trim().toLowerCase();
    if (!ASSIGNABLE_ROLES.contains(normalized)) {
      throw new BusinessException(ErrorCode.BAD_REQUEST, "role 只能是 editor 或 viewer");
    }
    if (userMapper.selectById(userId) == null) {
      throw new BusinessException(ErrorCode.NOT_FOUND, "用户不存在,请确认 userId 是否正确");
    }

    DocMember existed = find(docId, userId);
    if (existed == null) {
      DocMember member = new DocMember();
      member.setDocId(docId);
      member.setUserId(userId);
      member.setRole(normalized);
      member.setCreatedAt(LocalDateTime.now());
      docMemberMapper.insert(member);
      return;
    }
    if ("owner".equals(existed.getRole())) {
      throw new BusinessException(ErrorCode.ROLE_INSUFFICIENT, "不能修改文档拥有者的角色");
    }
    existed.setRole(normalized);
    docMemberMapper.updateById(existed);
  }

  /** 查成员记录,非成员返回 null */
  public DocMember find(Long docId, Long userId) {
    return docMemberMapper.selectOne(new LambdaQueryWrapper<DocMember>()
        .eq(DocMember::getDocId, docId)
        .eq(DocMember::getUserId, userId));
  }

  /** 成员列表,补全 username 供前端直接展示 */
  public List<DocMemberVO> listMembers(Long docId) {
    List<DocMember> members = docMemberMapper.selectList(
        new LambdaQueryWrapper<DocMember>().eq(DocMember::getDocId, docId));
    if (members.isEmpty()) {
      return List.of();
    }

    Set<Long> userIds = members.stream().map(DocMember::getUserId).collect(Collectors.toSet());
    Map<Long, String> nameById = userMapper.selectBatchIds(userIds).stream()
        .collect(Collectors.toMap(User::getId, User::getUsername, (a, b) -> a));

    return members.stream().map(m -> {
      DocMemberVO vo = new DocMemberVO();
      vo.setUserId(m.getUserId());
      vo.setUsername(nameById.getOrDefault(m.getUserId(), "已注销用户"));
      vo.setRole(m.getRole());
      vo.setCreatedAt(m.getCreatedAt());
      return vo;
    }).toList();
  }

  /** 移除普通成员；拥有者不能移除。 */
  public void removeMember(Long docId, Long userId) {
    DocMember member = find(docId, userId);
    if (member == null) {
      throw new BusinessException(ErrorCode.NOT_FOUND, "成员不存在");
    }
    if ("owner".equals(member.getRole())) {
      throw new BusinessException(ErrorCode.ROLE_INSUFFICIENT, "不能移除文档拥有者");
    }
    docMemberMapper.deleteById(member.getId());
  }

  /** 删除文档时级联清理成员记录 */
  public void removeAllOfDoc(Long docId) {
    docMemberMapper.delete(new LambdaQueryWrapper<DocMember>().eq(DocMember::getDocId, docId));
  }

  /**
   * 一次性取出某用户在所有文档中的角色,key 为 doc_document.id。
   * 用于列表接口避免逐条查库(N+1)。
   */
  public Map<Long, String> rolesOfUser(Long userId) {
    return docMemberMapper.selectList(
            new LambdaQueryWrapper<DocMember>().eq(DocMember::getUserId, userId))
        .stream()
        .collect(Collectors.toMap(DocMember::getDocId, DocMember::getRole, (a, b) -> a));
  }
}
