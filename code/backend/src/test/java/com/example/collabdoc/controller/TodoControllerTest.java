package com.example.collabdoc.controller;

import com.example.collabdoc.annotation.CurrentUser;
import com.example.collabdoc.dto.DocTaskVO;
import com.example.collabdoc.dto.TodoExtractResultVO;
import com.example.collabdoc.service.TodoExtractService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.core.MethodParameter;
import org.springframework.http.MediaType;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.LocalDate;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * 待办接口的 API 层单元测试(Sprint 4)。
 *
 * <p>用 standalone MockMvc,不启动 Spring 上下文、不连数据库:
 * 只验证"参数校验 → 业务调用 → 统一响应结构"这条链路。
 *
 * <p>注意:{@code @RequireRole} 是 AOP,standalone 环境不会织入,
 * 权限拒绝由 {@code RequireRoleAspectTest} 单独覆盖,两者不重叠。
 */
class TodoControllerTest {

  private static final String BASE = "/api/docs/doc-abc123/todos";

  private TodoExtractService todoExtractService;
  private MockMvc mockMvc;

  @BeforeEach
  void setUp() {
    todoExtractService = mock(TodoExtractService.class);
    mockMvc = MockMvcBuilders.standaloneSetup(new TodoController(todoExtractService))
        .setCustomArgumentResolvers(currentUserResolver())
        .build();
  }

  @Test
  @DisplayName("待办列表返回统一结构 code=0,data 为数组")
  void listWrapsInApiResponse() throws Exception {
    when(todoExtractService.list("doc-abc123")).thenReturn(List.of(
        new DocTaskVO(1L, "完成登录接口", "alice", LocalDate.of(2026, 11, 30), "todo", "rule")));

    mockMvc.perform(get(BASE))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.code").value(0))
        .andExpect(jsonPath("$.data[0].title").value("完成登录接口"))
        .andExpect(jsonPath("$.data[0].status").value("todo"));
  }

  @Test
  @DisplayName("提取接口:合法正文透传给服务,返回抽取结果")
  void extractReturnsResult() throws Exception {
    when(todoExtractService.extract(eq("doc-abc123"), eq("- [ ] A 任务"), eq(7L)))
        .thenReturn(new TodoExtractResultVO("doc-abc123", "llm",
            List.of(new DocTaskVO(1L, "A 任务", null, null, "todo", "llm")), 0, 1L));

    mockMvc.perform(post(BASE + "/extract")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"content\":\"- [ ] A 任务\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.code").value(0))
        .andExpect(jsonPath("$.data.mode").value("llm"))
        .andExpect(jsonPath("$.data.created[0].title").value("A 任务"));
  }

  @Test
  @DisplayName("提取接口:正文为空时 400,不进入业务逻辑")
  void extractRejectsBlankContent() throws Exception {
    mockMvc.perform(post(BASE + "/extract")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"content\":\"\"}"))
        .andExpect(status().isBadRequest());

    verifyNoInteractions(todoExtractService);
  }

  @Test
  @DisplayName("更新状态:非法状态值 400,防止写脏数据")
  void updateRejectsInvalidStatus() throws Exception {
    mockMvc.perform(put(BASE + "/1")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"status\":\"archived\"}"))
        .andExpect(status().isBadRequest());

    verifyNoInteractions(todoExtractService);
  }

  @Test
  @DisplayName("更新状态:合法状态返回更新后的待办")
  void updateReturnsTask() throws Exception {
    when(todoExtractService.updateStatus(eq("doc-abc123"), anyLong(), eq("done")))
        .thenReturn(new DocTaskVO(1L, "A 任务", null, null, "done", "llm"));

    mockMvc.perform(put(BASE + "/1")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"status\":\"done\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.code").value(0))
        .andExpect(jsonPath("$.data.status").value("done"));
  }

  @Test
  @DisplayName("提取接口:正文超长 400,避免把超长文本打到模型")
  void extractRejectsTooLongContent() throws Exception {
    String longContent = "x".repeat(20001);

    mockMvc.perform(post(BASE + "/extract")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"content\":\"" + longContent + "\"}"))
        .andExpect(status().isBadRequest());

    verifyNoInteractions(todoExtractService);
  }

  /** standalone 环境没有 @CurrentUser 解析器,这里补一个固定登录用户 */
  private HandlerMethodArgumentResolver currentUserResolver() {
    return new HandlerMethodArgumentResolver() {
      @Override
      public boolean supportsParameter(MethodParameter parameter) {
        return parameter.hasParameterAnnotation(CurrentUser.class);
      }

      @Override
      public Object resolveArgument(MethodParameter parameter, ModelAndViewContainer mavContainer,
                                    NativeWebRequest webRequest, WebDataBinderFactory binderFactory) {
        return new com.example.collabdoc.security.CurrentUser(7L, "tester");
      }
    };
  }
}
