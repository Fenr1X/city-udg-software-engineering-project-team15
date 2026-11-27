package com.example.collabdoc.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

/**
 * 更新待办状态请求(US-402)。
 */
@Data
public class UpdateTaskStatusRequest {

  @NotBlank(message = "状态不能为空")
  @Pattern(regexp = "todo|doing|done", message = "状态只能是 todo / doing / done")
  private String status;
}
