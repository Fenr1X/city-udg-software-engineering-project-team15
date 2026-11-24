package com.example.collabdoc.controller;

import com.example.collabdoc.annotation.CurrentUser;
import com.example.collabdoc.annotation.RequireRole;
import com.example.collabdoc.common.ApiResponse;
import com.example.collabdoc.dto.DocTaskVO;
import com.example.collabdoc.dto.ExtractTodoRequest;
import com.example.collabdoc.dto.TodoExtractResultVO;
import com.example.collabdoc.dto.UpdateTaskStatusRequest;
import com.example.collabdoc.service.TodoExtractService;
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
 * 文档待办接口(US-402):文档转看板任务。
 *
 * <p>路径挂在 {@code /api/docs/{docId}/todos} 下,这样 {@code @RequireRole} 能直接解析
 * {@code docId} 完成成员/角色校验,不需要在 Controller 里手写权限判断。
 */
@RestController
@RequestMapping("/api/docs/{docId}/todos")
@RequiredArgsConstructor
public class TodoController {

  private final TodoExtractService todoExtractService;

  /** 从正文抽取待办:owner / editor 才可以改文档内容,因此也只给他们提取权限 */
  @PostMapping("/extract")
  @RequireRole({"owner", "editor"})
  public ApiResponse<TodoExtractResultVO> extract(
      @PathVariable String docId,
      @CurrentUser com.example.collabdoc.security.CurrentUser currentUser,
      @Valid @RequestBody ExtractTodoRequest request) {
    return ApiResponse.ok(
        todoExtractService.extract(docId, request.getContent(), currentUser.getUserId()));
  }

  /** 待办列表:任意成员(viewer 可见只读) */
  @GetMapping
  @RequireRole
  public ApiResponse<List<DocTaskVO>> list(@PathVariable String docId) {
    return ApiResponse.ok(todoExtractService.list(docId));
  }

  /** 更新待办状态(todo / doing / done) */
  @PutMapping("/{taskId}")
  @RequireRole({"owner", "editor"})
  public ApiResponse<DocTaskVO> updateStatus(
      @PathVariable String docId,
      @PathVariable Long taskId,
      @Valid @RequestBody UpdateTaskStatusRequest request) {
    return ApiResponse.ok(todoExtractService.updateStatus(docId, taskId, request.getStatus()));
  }

  /** 删除待办 */
  @DeleteMapping("/{taskId}")
  @RequireRole({"owner", "editor"})
  public ApiResponse<Void> delete(@PathVariable String docId, @PathVariable Long taskId) {
    todoExtractService.delete(docId, taskId);
    return ApiResponse.ok();
  }
}
