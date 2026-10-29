package com.example.collabdoc.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.example.collabdoc.domain.DocMember;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

@Mapper
public interface DocMemberMapper extends BaseMapper<DocMember> {

  /** 查询用户在某文档的角色,非成员返回 null */
  @Select("SELECT role FROM doc_member WHERE doc_id = #{docId} AND user_id = #{userId}")
  String selectRoleByDocAndUser(@Param("docId") Long docId, @Param("userId") Long userId);
}
