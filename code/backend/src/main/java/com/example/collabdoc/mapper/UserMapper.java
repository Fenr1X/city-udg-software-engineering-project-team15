package com.example.collabdoc.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.example.collabdoc.domain.User;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface UserMapper extends BaseMapper<User> {
}
