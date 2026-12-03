package com.example.collabdoc.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.example.collabdoc.domain.DocDocument;
import com.example.collabdoc.dto.DocDTO;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

@Mapper
public interface DocDocumentMapper extends BaseMapper<DocDocument> {

  /**
   * 查询用户参与的文档列表(含 owner/editor/viewer),按更新时间倒序。
   * docType 为 null 时不按类型过滤。
   */
  @Select("<script>"
      + "SELECT d.doc_id, d.title, d.doc_type, d.owner_id, d.created_at, d.updated_at, m.role "
      + "FROM doc_document d JOIN doc_member m ON m.doc_id = d.id "
      + "WHERE m.user_id = #{userId} "
      + "<if test='docType != null'> AND d.doc_type = #{docType} </if>"
      + "ORDER BY d.updated_at DESC"
      + "</script>")
  IPage<DocDTO> selectDocsByUserId(Page<DocDTO> page,
                                   @Param("userId") Long userId,
                                   @Param("docType") String docType);

  /** 查询单个文档详情(含当前用户角色);非成员或文档不存在返回 null */
  @Select("SELECT d.doc_id, d.title, d.doc_type, d.owner_id, d.created_at, d.updated_at, m.role "
      + "FROM doc_document d JOIN doc_member m ON m.doc_id = d.id "
      + "WHERE d.doc_id = #{docId} AND m.user_id = #{userId}")
  DocDTO selectDocDetail(@Param("docId") String docId, @Param("userId") Long userId);
}
