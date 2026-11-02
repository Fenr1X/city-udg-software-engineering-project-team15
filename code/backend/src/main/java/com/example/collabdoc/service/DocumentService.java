package com.example.collabdoc.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.example.collabdoc.common.BusinessException;
import com.example.collabdoc.common.ErrorCode;
import com.example.collabdoc.domain.DocDocument;
import com.example.collabdoc.domain.DocMember;
import com.example.collabdoc.mapper.DocDocumentMapper;
import com.example.collabdoc.mapper.DocMemberMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/**
 * 文档元数据服务(US-201,主责 D)。
 *
 * <p>doc_document 有两个键:{@code id}(自增主键)与 {@code docId}(业务唯一键)。
 * 对外接口一律使用 docId,涉及成员权限校验时再用 id,避免把内部主键暴露给前端。
 */
@Service
@RequiredArgsConstructor
public class DocumentService {

  private static final Set<String> VALID_DOC_TYPES = Set.of("doc", "board");
  /** MVP 阶段列表不分页,单用户参与文档量远小于该上限 */
  private static final int LIST_LIMIT = 500;

  private final DocDocumentMapper docDocumentMapper;
  private final DocMemberMapper docMemberMapper;

  /** 创建文档:生成 docId,并把创建者写进 doc_document.owner_id */
  public DocDocument create(Long ownerId, String title, String rawDocType) {
    String docType = normalizeDocType(rawDocType, "doc");

    DocDocument doc = new DocDocument();
    doc.setDocId("doc-" + UUID.randomUUID());
    doc.setTitle(title.trim());
    doc.setDocType(docType);
    doc.setOwnerId(ownerId);
    LocalDateTime now = LocalDateTime.now();
    doc.setCreatedAt(now);
    doc.setUpdatedAt(now);
    docDocumentMapper.insert(doc);
    return doc;
  }

  /** 按业务键查文档,不存在返回 null */
  public DocDocument getByDocId(String docId) {
    if (docId == null || docId.isBlank()) {
      return null;
    }
    return docDocumentMapper.selectOne(
        new LambdaQueryWrapper<DocDocument>().eq(DocDocument::getDocId, docId));
  }

  /** 按业务键查文档,不存在抛 404 */
  public DocDocument getByDocIdOrThrow(String docId) {
    DocDocument doc = getByDocId(docId);
    if (doc == null) {
      throw new BusinessException(ErrorCode.NOT_FOUND, "文档不存在或已被删除");
    }
    return doc;
  }

  /**
   * 列出当前用户参与的文档(owner + editor + viewer)。
   *
   * @param docType 可选,doc / board,为空则不过滤
   */
  public List<DocDocument> listMine(Long userId, String docType) {
    Page<DocDocument> page = new Page<>(1, LIST_LIMIT);
    if (docType == null || docType.isBlank()) {
      return docDocumentMapper.selectDocsByUserId(page, userId).getRecords();
    }
    return docDocumentMapper.selectDocsByUserIdAndType(page, userId, docType.trim().toLowerCase())
        .getRecords();
  }

  /** 重命名 / 调整类型 */
  public DocDocument updateMeta(DocDocument doc, String title, String rawDocType) {
    doc.setTitle(title.trim());
    if (rawDocType != null && !rawDocType.isBlank()) {
      doc.setDocType(normalizeDocType(rawDocType, doc.getDocType()));
    }
    doc.setUpdatedAt(LocalDateTime.now());
    docDocumentMapper.updateById(doc);
    return doc;
  }

  /** 删除文档并级联清理成员记录(同一事务) */
  @Transactional
  public void deleteCascade(DocDocument doc) {
    docMemberMapper.delete(new LambdaQueryWrapper<DocMember>().eq(DocMember::getDocId, doc.getId()));
    docDocumentMapper.deleteById(doc.getId());
  }

  /** 校验并归一化类型;fallback 为 null 表示该字段必填 */
  private String normalizeDocType(String raw, String fallback) {
    if (raw == null || raw.isBlank()) {
      if (fallback == null) {
        throw new BusinessException(ErrorCode.BAD_REQUEST, "docType 只能是 doc 或 board");
      }
      return fallback;
    }
    String type = raw.trim().toLowerCase();
    if (!VALID_DOC_TYPES.contains(type)) {
      throw new BusinessException(ErrorCode.BAD_REQUEST, "docType 只能是 doc 或 board");
    }
    return type;
  }
}
