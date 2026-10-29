package com.example.collabdoc.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.example.collabdoc.domain.DocDocument;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

@Mapper
public interface DocDocumentMapper extends BaseMapper<DocDocument> {

  /** 查询用户参与的文档列表(含 owner/editor/viewer),按更新时间倒序 */
  @Select("SELECT d.* FROM doc_document d " +
      "JOIN doc_member m ON m.doc_id = d.id " +
      "WHERE m.user_id = #{userId} " +
      "ORDER BY d.updated_at DESC")
  IPage<DocDocument> selectDocsByUserId(Page<DocDocument> page, @Param("userId") Long userId);

  /** 按类型筛选用户参与的文档 */
  @Select("SELECT d.* FROM doc_document d " +
      "JOIN doc_member m ON m.doc_id = d.id " +
      "WHERE m.user_id = #{userId} AND d.doc_type = #{docType} " +
      "ORDER BY d.updated_at DESC")
  IPage<DocDocument> selectDocsByUserIdAndType(Page<DocDocument> page,
                                               @Param("userId") Long userId,
                                               @Param("docType") String docType);
}
