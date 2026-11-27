package com.example.collabdoc.controller;

import com.example.collabdoc.annotation.CurrentUser;
import com.example.collabdoc.annotation.RequireRole;
import com.example.collabdoc.common.ApiResponse;
import com.example.collabdoc.dto.DocCreateRequest;
import com.example.collabdoc.dto.DocDTO;
import com.example.collabdoc.dto.DocUpdateRequest;
import com.example.collabdoc.dto.PageResult;
import com.example.collabdoc.service.DocumentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * 文档接口(US-201):创建、列表、详情、重命名、删除。
 *
 * <p>路径中的 {docId} 为业务唯一键(doc_document.doc_id),由 @RequireRole 切面解析为内部主键后校验角色。
 */
@RestController
@RequestMapping("/api/docs")
@RequiredArgsConstructor
public class DocumentController {

  private final DocumentService documentService;

  /** 创建文档,创建者自动成为 owner */
  @PostMapping
  public ApiResponse<DocDTO> create(@CurrentUser com.example.collabdoc.security.CurrentUser currentUser,
                                    @Valid @RequestBody DocCreateRequest request) {
    return ApiResponse.ok(documentService.create(currentUser.getUserId(), request));
  }

  /** 我的 + 分享给我的文档列表;type 可选 doc / board */
  @GetMapping
  public ApiResponse<PageResult<DocDTO>> list(@CurrentUser com.example.collabdoc.security.CurrentUser currentUser,
                                              @RequestParam(required = false) String type,
                                              @RequestParam(defaultValue = "1") long page,
                                              @RequestParam(defaultValue = "20") long size) {
    return ApiResponse.ok(documentService.list(currentUser.getUserId(), type, page, size));
  }

  /** 文档详情(任意成员) */
  @GetMapping("/{docId}")
  @RequireRole
  public ApiResponse<DocDTO> detail(@CurrentUser com.example.collabdoc.security.CurrentUser currentUser,
                                    @PathVariable String docId) {
    return ApiResponse.ok(documentService.detail(docId, currentUser.getUserId()));
  }

  /** 重命名文档(仅 owner) */
  @PutMapping("/{docId}")
  @RequireRole({"owner"})
  public ApiResponse<DocDTO> rename(@PathVariable String docId,
                                    @Valid @RequestBody DocUpdateRequest request) {
    return ApiResponse.ok(documentService.rename(docId, request.getTitle()));
  }

  /** 保留已发布 PATCH 契约：owner/editor 可重命名；文档类型不可变。 */
  @PatchMapping("/{docId}")
  @RequireRole({"owner", "editor"})
  public ApiResponse<DocDTO> patch(@CurrentUser com.example.collabdoc.security.CurrentUser currentUser,
                                   @PathVariable String docId,
                                   @Valid @RequestBody DocUpdateRequest request) {
    documentService.rename(docId, request.getTitle());
    return ApiResponse.ok(documentService.detail(docId, currentUser.getUserId()));
  }

  /** 删除文档(仅 owner) */
  @DeleteMapping("/{docId}")
  @RequireRole({"owner"})
  public ApiResponse<Void> delete(@PathVariable String docId) {
    documentService.delete(docId);
    return ApiResponse.ok();
  }
}
