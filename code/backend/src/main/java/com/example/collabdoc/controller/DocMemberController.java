package com.example.collabdoc.controller;

import com.example.collabdoc.annotation.RequireRole;
import com.example.collabdoc.common.ApiResponse;
import com.example.collabdoc.dto.MemberAddRequest;
import com.example.collabdoc.dto.MemberDTO;
import com.example.collabdoc.dto.MemberRoleRequest;
import com.example.collabdoc.service.DocumentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * 文档成员管理(US-203):仅 owner 可增删改,任意成员可查看成员列表。
 */
@RestController
@RequestMapping("/api/docs/{docId}/members")
@RequiredArgsConstructor
public class DocMemberController {

  private final DocumentService documentService;

  /** 成员列表(任意成员) */
  @GetMapping
  @RequireRole
  public ApiResponse<List<MemberDTO>> list(@PathVariable String docId) {
    return ApiResponse.ok(documentService.listMembers(docId));
  }

  /** 添加成员(仅 owner) */
  @PostMapping
  @RequireRole({"owner"})
  public ApiResponse<MemberDTO> add(@PathVariable String docId,
                                    @Valid @RequestBody MemberAddRequest request) {
    return ApiResponse.ok(documentService.addMember(docId, request));
  }

  /** 修改成员角色(仅 owner) */
  @PutMapping("/{userId}")
  @RequireRole({"owner"})
  public ApiResponse<Void> updateRole(@PathVariable String docId,
                                      @PathVariable Long userId,
                                      @Valid @RequestBody MemberRoleRequest request) {
    documentService.updateMemberRole(docId, userId, request.getRole());
    return ApiResponse.ok();
  }

  /** 移除成员(仅 owner) */
  @DeleteMapping("/{userId}")
  @RequireRole({"owner"})
  public ApiResponse<Void> remove(@PathVariable String docId, @PathVariable Long userId) {
    documentService.removeMember(docId, userId);
    return ApiResponse.ok();
  }
}
