package com.example.collabdoc.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.example.collabdoc.common.BusinessException;
import com.example.collabdoc.common.ErrorCode;
import com.example.collabdoc.domain.DocDocument;
import com.example.collabdoc.domain.DocMember;
import com.example.collabdoc.domain.User;
import com.example.collabdoc.dto.DocCreateRequest;
import com.example.collabdoc.dto.DocDTO;
import com.example.collabdoc.dto.MemberAddRequest;
import com.example.collabdoc.dto.MemberDTO;
import com.example.collabdoc.dto.PageResult;
import com.example.collabdoc.dto.PermissionChangedEvent;
import com.example.collabdoc.mapper.DocDocumentMapper;
import com.example.collabdoc.mapper.DocMemberMapper;
import com.example.collabdoc.mapper.UserMapper;
import com.example.collabdoc.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * 文档与成员服务:文档 CRUD(US-201)+ 成员管理(US-203)。
 *
 * <p>角色规则:owner 唯一且由创建者持有;成员只允许 editor / viewer。
 * 文档主键对外使用业务键 {@code docId},内部权限表使用自增主键。
 */
@Service
@RequiredArgsConstructor
public class DocumentService {

  private static final String ROLE_OWNER = "owner";
  private static final String ROLE_EDITOR = "editor";
  private static final String ROLE_VIEWER = "viewer";

  private final DocDocumentMapper docDocumentMapper;
  private final DocMemberMapper docMemberMapper;
  private final com.example.collabdoc.mapper.DocTaskMapper docTaskMapper;
  private final UserMapper userMapper;
  /** 权限变更实时事件(US-403):前端 SSE + 协同服务通知 */
  private final PermissionEventService permissionEventService;
  private final CollabNotifyService collabNotifyService;

  /** 创建文档:创建者自动成为 owner(US-201) */
  @Transactional
  public DocDTO create(Long userId, DocCreateRequest req) {
    String docType = normalizeDocType(req.getDocType());

    DocDocument doc = new DocDocument();
    doc.setDocId("doc-" + UUID.randomUUID().toString().replace("-", ""));
    doc.setTitle(req.getTitle().trim());
    doc.setDocType(docType);
    doc.setOwnerId(userId);
    docDocumentMapper.insert(doc);

    DocMember owner = new DocMember();
    owner.setDocId(doc.getId());
    owner.setUserId(userId);
    owner.setRole(ROLE_OWNER);
    docMemberMapper.insert(owner);

    return docDocumentMapper.selectDocDetail(doc.getDocId(), userId);
  }

  /** 我的 + 分享给我的文档列表,按更新时间倒序(US-201) */
  public PageResult<DocDTO> list(Long userId, String docType, long page, long size) {
    String type = (docType == null || docType.isBlank()) ? null : normalizeDocType(docType);
    long current = Math.max(page, 1);
    long pageSize = Math.min(Math.max(size, 1), 100);
    IPage<DocDTO> result = docDocumentMapper.selectDocsByUserId(
        new Page<>(current, pageSize), userId, type);
    return PageResult.of(result);
  }

  /** 文档详情 */
  public DocDTO detail(String docId, Long userId) {
    DocDTO dto = docDocumentMapper.selectDocDetail(docId, userId);
    if (dto == null) {
      throw new BusinessException(ErrorCode.NOT_FOUND, "文档不存在或无权访问");
    }
    return dto;
  }

  /** 重命名文档(仅 owner,权限由 @RequireRole 校验) */
  public DocDTO rename(String docId, String title) {
    DocDocument doc = resolveDoc(docId);
    docDocumentMapper.update(null, new LambdaUpdateWrapper<DocDocument>()
        .eq(DocDocument::getId, doc.getId())
        .set(DocDocument::getTitle, title.trim()));
    return docDocumentMapper.selectDocDetail(docId, doc.getOwnerId());
  }

  /** 删除文档及其成员关系(仅 owner) */
  @Transactional
  public void delete(String docId) {
    DocDocument doc = resolveDoc(docId);
    List<Long> memberIds = docMemberMapper.selectList(
            new LambdaQueryWrapper<DocMember>().eq(DocMember::getDocId, doc.getId()))
        .stream()
        .map(DocMember::getUserId)
        .toList();
    docMemberMapper.delete(new LambdaQueryWrapper<DocMember>().eq(DocMember::getDocId, doc.getId()));
    docTaskMapper.delete(new LambdaQueryWrapper<com.example.collabdoc.domain.DocTask>()
        .eq(com.example.collabdoc.domain.DocTask::getDocId, doc.getId()));
    docDocumentMapper.deleteById(doc.getId());
    // 文档已删除:通知所有原成员,前端据此关闭编辑器/离开协同房间(US-403)
    for (Long memberId : memberIds) {
      publishPermissionChange("DOC_DELETED", doc, memberId, null);
    }
  }

  /** 最近协作文档(用户中心历史入口,按更新时间倒序) */
  public List<DocDTO> recent(Long userId, int limit) {
    int size = Math.min(Math.max(limit, 1), 50);
    return docDocumentMapper.selectDocsByUserId(new Page<>(1, size), userId, null).getRecords();
  }

  /** 成员列表(任意成员可见) */
  public List<MemberDTO> listMembers(String docId) {
    DocDocument doc = resolveDoc(docId);
    List<DocMember> members = docMemberMapper.selectList(
        new LambdaQueryWrapper<DocMember>().eq(DocMember::getDocId, doc.getId()));
    if (members.isEmpty()) {
      return List.of();
    }
    Map<Long, User> users = userMapper
        .selectBatchIds(members.stream().map(DocMember::getUserId).toList())
        .stream()
        .collect(Collectors.toMap(User::getId, u -> u));
    return members.stream()
        .map(m -> {
          User user = users.get(m.getUserId());
          return new MemberDTO(
              m.getUserId(),
              user != null ? user.getUsername() : null,
              user != null ? user.getNickname() : null,
              m.getRole());
        })
        .sorted(Comparator.comparingInt(m -> roleOrder(m.getRole())))
        .toList();
  }

  /** 添加成员(仅 owner) */
  public MemberDTO addMember(String docId, MemberAddRequest req) {
    DocDocument doc = resolveDoc(docId);
    boolean byId = req.getUserId() != null;
    if (byId == (req.getUsername() != null && !req.getUsername().isBlank())
        || (byId && req.getUserId() <= 0)) {
      throw new BusinessException(ErrorCode.BAD_REQUEST, "提供 userId 或 username 其中一项");
    }
    User user = byId ? userMapper.selectById(req.getUserId()) : userMapper.selectOne(
        new LambdaQueryWrapper<User>().eq(User::getUsername, req.getUsername().trim()));
    if (user == null) {
      throw new BusinessException(ErrorCode.NOT_FOUND, "用户不存在");
    }
    String role = normalizeMemberRole(req.getRole());
    Long exists = docMemberMapper.selectCount(new LambdaQueryWrapper<DocMember>()
        .eq(DocMember::getDocId, doc.getId())
        .eq(DocMember::getUserId, user.getId()));
    if (exists != null && exists > 0) {
      if (!byId) throw new BusinessException(ErrorCode.BAD_REQUEST, "该用户已是文档成员");
      updateMemberRole(docId, user.getId(), role);
      return new MemberDTO(user.getId(), user.getUsername(), user.getNickname(), role);
    }

    DocMember member = new DocMember();
    member.setDocId(doc.getId());
    member.setUserId(user.getId());
    member.setRole(role);
    docMemberMapper.insert(member);
    publishPermissionChange("GRANTED", doc, user.getId(), role);
    return new MemberDTO(user.getId(), user.getUsername(), user.getNickname(), role);
  }

  /** 修改成员角色(仅 owner;不能修改 owner 自身) */
  public void updateMemberRole(String docId, Long userId, String role) {
    DocDocument doc = resolveDoc(docId);
    DocMember member = requireMember(doc.getId(), userId);
    if (ROLE_OWNER.equals(member.getRole())) {
      throw new BusinessException(ErrorCode.ROLE_INSUFFICIENT, "不能修改 owner 的角色");
    }
    String newRole = normalizeMemberRole(role);
    docMemberMapper.update(null, new LambdaUpdateWrapper<DocMember>()
        .eq(DocMember::getId, member.getId())
        .set(DocMember::getRole, newRole));
    publishPermissionChange("UPDATED", doc, userId, newRole);
  }

  /** 移除成员(仅 owner;不能移除 owner) */
  public void removeMember(String docId, Long userId) {
    DocDocument doc = resolveDoc(docId);
    DocMember member = requireMember(doc.getId(), userId);
    if (ROLE_OWNER.equals(member.getRole())) {
      throw new BusinessException(ErrorCode.ROLE_INSUFFICIENT, "不能移除文档所有者");
    }
    docMemberMapper.deleteById(member.getId());
    publishPermissionChange("REVOKED", doc, userId, null);
  }

  public DocDocument getByDocIdOrThrow(String docId) { return resolveDoc(docId); }

  private DocDocument resolveDoc(String docId) {
    DocDocument doc = docDocumentMapper.selectOne(
        new LambdaQueryWrapper<DocDocument>().eq(DocDocument::getDocId, docId));
    if (doc == null) {
      throw new BusinessException(ErrorCode.NOT_FOUND, "文档不存在");
    }
    return doc;
  }

  private DocMember requireMember(Long docPrimaryId, Long userId) {
    DocMember member = docMemberMapper.selectOne(new LambdaQueryWrapper<DocMember>()
        .eq(DocMember::getDocId, docPrimaryId)
        .eq(DocMember::getUserId, userId));
    if (member == null) {
      throw new BusinessException(ErrorCode.NOT_FOUND, "成员不存在");
    }
    return member;
  }

  private String normalizeDocType(String raw) {
    if (raw == null || raw.isBlank()) {
      return "doc";
    }
    String value = raw.trim().toLowerCase();
    if (!"doc".equals(value) && !"board".equals(value)) {
      throw new BusinessException(ErrorCode.BAD_REQUEST, "文档类型只能是 doc 或 board");
    }
    return value;
  }

  private String normalizeMemberRole(String raw) {
    if (raw == null || raw.isBlank()) {
      return ROLE_VIEWER;
    }
    String value = raw.trim().toLowerCase();
    if (!ROLE_EDITOR.equals(value) && !ROLE_VIEWER.equals(value)) {
      throw new BusinessException(ErrorCode.BAD_REQUEST, "成员角色只能是 editor 或 viewer");
    }
    return value;
  }

  /**
   * 发布一次权限变更(US-403):推给被变更用户的前端 SSE,并异步通知协同服务刷新连接权限。
   *
   * <p>只在业务成功后调用,且推送失败不影响主流程——权限已经改成功,通知只是"尽力而为"。
   */
  private void publishPermissionChange(String type, DocDocument doc, Long userId, String role) {
    PermissionChangedEvent event = new PermissionChangedEvent(
        type, doc.getDocId(), role, userId, currentOperatorId(), LocalDateTime.now());
    permissionEventService.publish(userId, event);
    collabNotifyService.notifyPermissionChanged(event);
  }

  /** 当前操作人;内部调用(无 SecurityContext)时为 null */
  private Long currentOperatorId() {
    Authentication auth = SecurityContextHolder.getContext().getAuthentication();
    if (auth != null && auth.getPrincipal() instanceof CurrentUser currentUser) {
      return currentUser.getUserId();
    }
    return null;
  }

  private int roleOrder(String role) {
    return switch (role == null ? "" : role) {
      case ROLE_OWNER -> 0;
      case ROLE_EDITOR -> 1;
      default -> 2;
    };
  }
}
