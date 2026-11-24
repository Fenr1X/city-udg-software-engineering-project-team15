package com.example.collabdoc.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.example.collabdoc.domain.DocTask;
import org.apache.ibatis.annotations.Mapper;

/**
 * 文档待办 Mapper(US-402)。
 */
@Mapper
public interface DocTaskMapper extends BaseMapper<DocTask> {
}
