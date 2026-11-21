package com.example.collabdoc.controller;

import com.example.collabdoc.annotation.CurrentUser;
import com.example.collabdoc.common.ApiResponse;
import com.example.collabdoc.common.BusinessException;
import com.example.collabdoc.common.ErrorCode;
import com.example.collabdoc.domain.DocDocument;
import com.example.collabdoc.dto.AddMemberRequest;
import com.example.collabdoc.dto.CreateDocRequest;
import com.example.collabdoc.dto.DocDetailVO;
import com.example.collabdoc.dto.DocMemberVO;
import com.example.collabdoc.dto.DocVO;
import com.example.collabdoc.dto.UpdateDocRequest;
import com.example.collabdoc.service.DocMemberService;
import com.example.collabdoc.service.DocumentService;
import com.example.collabdoc.service.PermissionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/**
 * 文档与看板接口(US-201 创建与列表 / US-203 成员管理),主责 D。
 *
 * <p>统一约定:
 * <ul>
 *   <li>路径参数 {@code docId} 一律是业务键(doc_document.doc_id),不是自增主键;</li>
 *   <li>返回值统一 {@link ApiResponse} 包装;</li>
 *   <li>权限判定统一调 {@link PermissionService},不在 Controller 里手写角色字符串比较。</li>
 * </ul>
 */
@RestController
@RequestMapping("/api/docs")
@RequiredArgsConstructor
public class DocController {

  private final DocumentService documentService;
  private final DocMemberService docMemberService;
  private final PermissionService permissionService;

  @Value("${collab.ws-url:ws://127.0.0.1:1234}")
  private String collabWsUrl;

  /** 创建文档/看板,创建者自动成为 owner */
  @PostMapping
  public ApiResponse<DocVO> create(@Valid @RequestBody CreateDocRequest req,
                                   @CurrentUser com.example.collabdoc.security.CurrentUser currentUser) {
    DocDocument doc = documentService.create(currentUser.getUserId(), req.getTitle(), req.getDocType());
    docMemberService.addOwner(doc.getId(), currentUser.getUserId());
    return ApiResponse.ok(toVO(doc, "owner"));
  }

  /** 我参与的文档列表(owner / editor / viewer),可按类型过滤 */
  @GetMapping
  public ApiResponse<List<DocVO>> list(@RequestParam(value = "type", required = false) String type,
                                       @CurrentUser com.example.collabdoc.security.CurrentUser currentUser) {
    Long userId = currentUser.getUserId();
    Map<Long, String> roleByDocId = docMemberService.rolesOfUser(userId);

    List<DocVO> docs = documentService.listMine(userId, type).stream()
        .map(doc -> toVO(doc, roleByDocId.get(doc.getId())))
        .toList();
    return ApiResponse.ok(docs);
  }

  /** 文档详情,附带协同接入信息 */
  @GetMapping("/{docId}")
  public ApiResponse<DocDetailVO> get(@PathVariable("docId") String docId,
                                      @CurrentUser com.example.collabdoc.security.CurrentUser currentUser) {
    DocDocument doc = documentService.getByDocIdOrThrow(docId);
    String role = requireMember(doc, currentUser.getUserId());

    DocDetailVO vo = new DocDetailVO();
    vo.setId(doc.getId());
    vo.setDocId(doc.getDocId());
    vo.setTitle(doc.getTitle());
    vo.setDocType(doc.getDocType());
    vo.setOwnerId(doc.getOwnerId());
    vo.setWsUrl(collabWsUrl);
    vo.setRoom(doc.getDocId());
    vo.setMyRole(role);
    vo.setCreatedAt(doc.getCreatedAt());
    vo.setUpdatedAt(doc.getUpdatedAt());
    return ApiResponse.ok(vo);
  }

  /** 重命名 / 调整类型,owner 与 editor 可操作 */
  @PatchMapping("/{docId}")
  public ApiResponse<DocVO> update(@PathVariable("docId") String docId,
                                   @Valid @RequestBody UpdateDocRequest req,
                                   @CurrentUser com.example.collabdoc.security.CurrentUser currentUser) {
    DocDocument doc = documentService.getByDocIdOrThrow(docId);
    requireAtLeast(doc, currentUser.getUserId(), "editor", "只有 owner 或 editor 可以修改文档");
    DocDocument updated = documentService.updateMeta(doc, req.getTitle(), req.getDocType());
    return ApiResponse.ok(toVO(updated, permissionService.getRole(doc.getId(), currentUser.getUserId())));
  }

  /** 删除文档,仅 owner;级联清理成员记录 */
  @DeleteMapping("/{docId}")
  public ApiResponse<Void> delete(@PathVariable("docId") String docId,
                                  @CurrentUser com.example.collabdoc.security.CurrentUser currentUser) {
    DocDocument doc = documentService.getByDocIdOrThrow(docId);
    requireAtLeast(doc, currentUser.getUserId(), "owner", "只有 owner 可以删除文档");
    documentService.deleteCascade(doc);
    return ApiResponse.ok();
  }

  /** 邀请成员 / 变更角色,仅 owner */
  @PostMapping("/{docId}/members")
  public ApiResponse<Void> addMember(@PathVariable("docId") String docId,
                                     @Valid @RequestBody AddMemberRequest req,
                                     @CurrentUser com.example.collabdoc.security.CurrentUser currentUser) {
    DocDocument doc = documentService.getByDocIdOrThrow(docId);
    requireAtLeast(doc, currentUser.getUserId(), "owner", "只有 owner 可以邀请成员或变更角色");
    docMemberService.upsertMember(doc.getId(), req.getUserId(), req.getRole());
    return ApiResponse.ok();
  }

  /** 成员列表,文档成员均可查看 */
  @GetMapping("/{docId}/members")
  public ApiResponse<List<DocMemberVO>> members(@PathVariable("docId") String docId,
                                                @CurrentUser com.example.collabdoc.security.CurrentUser currentUser) {
    DocDocument doc = documentService.getByDocIdOrThrow(docId);
    requireMember(doc, currentUser.getUserId());
    return ApiResponse.ok(docMemberService.listMembers(doc.getId()));
  }

  /** 移除成员,仅 owner; 不允许移除所有者 */
  @DeleteMapping("/{docId}/members/{userId}")
  public ApiResponse<Void> removeMember(@PathVariable("docId") String docId,
                                        @PathVariable("userId") Long userId,
                                        @CurrentUser com.example.collabdoc.security.CurrentUser currentUser) {
    DocDocument doc = documentService.getByDocIdOrThrow(docId);
    requireAtLeast(doc, currentUser.getUserId(), "owner", "只有 owner 可以移除成员");
    docMemberService.removeMember(doc.getId(), userId);
    return ApiResponse.ok();
  }
  // ---------- 权限辅助 ----------
  /** 要求是文档成员,返回其角色 */
  private String requireMember(DocDocument doc, Long userId) {
    String role = permissionService.getRole(doc.getId(), userId);
    if (role == null) {
      throw new BusinessException(ErrorCode.NOT_DOC_MEMBER);
    }
    return role;
  }

  /** 要求角色不低于 minRole(owner > editor > viewer) */
  private void requireAtLeast(DocDocument doc, Long userId, String minRole, String message) {
    if (permissionService.hasRoleOrHigher(doc.getId(), userId, minRole)) {
      return;
    }
    if (permissionService.getRole(doc.getId(), userId) == null) {
      throw new BusinessException(ErrorCode.NOT_DOC_MEMBER);
    }
    throw new BusinessException(ErrorCode.ROLE_INSUFFICIENT, message);
  }

  private DocVO toVO(DocDocument doc, String myRole) {
    DocVO vo = new DocVO();
    vo.setId(doc.getId());
    vo.setDocId(doc.getDocId());
    vo.setTitle(doc.getTitle());
    vo.setDocType(doc.getDocType());
    vo.setOwnerId(doc.getOwnerId());
    vo.setMyRole(myRole);
    vo.setCreatedAt(doc.getCreatedAt());
    vo.setUpdatedAt(doc.getUpdatedAt());
    return vo;
  }
}
