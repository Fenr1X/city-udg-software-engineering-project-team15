package com.example.collabdoc.dto;

import com.baomidou.mybatisplus.core.metadata.IPage;
import lombok.AllArgsConstructor;
import lombok.Data;

import java.util.List;

/**
 * 分页返回体,避免把 MyBatis-Plus 的 IPage 内部字段直接暴露给前端。
 */
@Data
@AllArgsConstructor
public class PageResult<T> {

  private List<T> records;
  private long total;
  private long page;
  private long size;

  public static <T> PageResult<T> of(IPage<T> page) {
    return new PageResult<>(page.getRecords(), page.getTotal(), page.getCurrent(), page.getSize());
  }
}
