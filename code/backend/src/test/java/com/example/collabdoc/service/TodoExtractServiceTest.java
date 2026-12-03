package com.example.collabdoc.service;

import com.example.collabdoc.domain.DocDocument;
import com.example.collabdoc.domain.DocTask;
import com.example.collabdoc.dto.TodoExtractResultVO;
import com.example.collabdoc.mapper.DocTaskMapper;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * 待办提取单元测试(Sprint 4 / US-402)。
 *
 * <p>两条路径都要测:模型可用时走 JSON 解析,模型不可用或返回格式异常时必须回退规则匹配,
 * 不能整个功能报错——这是"外部依赖不可靠"的兜底。
 */
@ExtendWith(MockitoExtension.class)
class TodoExtractServiceTest {

  private static final String DOC_KEY = "doc-abc123";

  @Mock
  private DocTaskMapper docTaskMapper;

  @Mock
  private PermissionService permissionService;

  @Mock
  private LlmService llmService;

  @Mock
  private PromptTemplateService promptTemplateService;

  private TodoExtractService service;

  @BeforeEach
  void setUp() {
    service = new TodoExtractService(docTaskMapper, permissionService, llmService,
        promptTemplateService, new ObjectMapper());
  }

  // ---------------------------------------------------------------- 规则回退

  @Test
  @DisplayName("规则模式识别复选框、TODO: 与 待办: 三种写法,并抽出负责人与截止日期")
  void ruleModeExtractsAllSupportedForms() {
    String content = """
        # 第三周迭代

        - [ ] 完成登录接口 @alice 2026-11-30
        - [x] 已经写完的不要再提
        TODO: 补充接口文档
        待办：联调协同服务
        今天讨论得比较充分，大家都表示认可。
        """;

    List<TodoExtractService.Candidate> candidates = service.extractByRule(content);

    assertThat(candidates).hasSize(3);
    assertThat(candidates.get(0).title()).isEqualTo("完成登录接口");
    assertThat(candidates.get(0).assignee()).isEqualTo("alice");
    assertThat(candidates.get(0).dueDate()).isEqualTo(LocalDate.of(2026, 11, 30));
    assertThat(candidates.get(1).title()).isEqualTo("补充接口文档");
    assertThat(candidates.get(2).title()).isEqualTo("联调协同服务");
  }

  @Test
  @DisplayName("已完成项([x])与叙述性正文不会被误提为待办")
  void ruleModeIgnoresCompletedAndProse() {
    String content = "- [x] 已完成的\n- [X] 也完成了\n这是一段普通文字。";

    assertThat(service.extractByRule(content)).isEmpty();
  }

  @Test
  @DisplayName("空正文返回空列表,不抛异常")
  void ruleModeHandlesBlankContent() {
    assertThat(service.extractByRule("")).isEmpty();
    assertThat(service.extractByRule(null)).isEmpty();
  }

  // ---------------------------------------------------------------- 模型输出解析

  @Test
  @DisplayName("模型返回带代码块标记的 JSON 数组也能解析")
  void parseLlmJsonStripsCodeFence() {
    String raw = """
        ```json
        [
          {"title": "完成登录接口", "assignee": "alice", "dueDate": "2026-11-30"},
          {"title": "补充接口文档", "assignee": "", "dueDate": ""}
        ]
        ```
        """;

    List<TodoExtractService.Candidate> candidates = service.parseLlmJson(raw);

    assertThat(candidates).hasSize(2);
    assertThat(candidates.get(0).assignee()).isEqualTo("alice");
    assertThat(candidates.get(0).dueDate()).isEqualTo(LocalDate.of(2026, 11, 30));
    assertThat(candidates.get(1).assignee()).isNull();
    assertThat(candidates.get(1).dueDate()).isNull();
  }

  @Test
  @DisplayName("模型返回非 JSON 时抛异常,由调用方回退规则匹配")
  void parseLlmJsonRejectsNonJson() {
    assertThatThrownBy(() -> service.parseLlmJson("抱歉,我无法完成这个任务"))
        .isInstanceOf(IllegalStateException.class);
  }

  @Test
  @DisplayName("模型返回空数组时得到空结果而不是异常")
  void parseLlmJsonHandlesEmptyArray() {
    assertThat(service.parseLlmJson("[]")).isEmpty();
  }

  // ---------------------------------------------------------------- 端到端(服务层)

  @Test
  @DisplayName("模型调用失败时自动回退规则匹配,接口不报错")
  void extractFallsBackToRuleWhenLlmFails() {
    mockDocExists();
    when(llmService.hasApiKey()).thenReturn(true);
    when(promptTemplateService.render(anyString(), any())).thenReturn("rendered prompt");
    when(llmService.chat(anyString(), anyString())).thenThrow(new RuntimeException("网关 502"));
    when(docTaskMapper.selectList(any())).thenReturn(List.of());
    when(docTaskMapper.selectCount(any())).thenReturn(2L);

    TodoExtractResultVO result = service.extract(DOC_KEY, "- [ ] A 任务\n- [ ] B 任务", 7L);

    assertThat(result.getMode()).isEqualTo("rule");
    assertThat(result.getCreated()).hasSize(2);
    assertThat(result.getTotal()).isEqualTo(2);
    verify(docTaskMapper, times(2)).insert(any(DocTask.class));
  }

  @Test
  @DisplayName("重复提取跳过已存在标题,保证幂等")
  void extractSkipsDuplicatedTitles() {
    mockDocExists();
    when(llmService.hasApiKey()).thenReturn(false);

    DocTask existing = new DocTask();
    existing.setDocId(1L);
    existing.setTitle("A 任务");
    when(docTaskMapper.selectList(any())).thenReturn(List.of(existing));
    when(docTaskMapper.selectCount(any())).thenReturn(2L);

    TodoExtractResultVO result = service.extract(DOC_KEY, "- [ ] A 任务\n- [ ] B 任务", 7L);

    assertThat(result.getCreated()).hasSize(1);
    assertThat(result.getCreated().get(0).getTitle()).isEqualTo("B 任务");
    assertThat(result.getSkipped()).isEqualTo(1);
    verify(docTaskMapper, times(1)).insert(any(DocTask.class));
    // 未配置 Key 时不应触碰模型
    verify(llmService, never()).chat(anyString(), anyString());
  }

  @Test
  @DisplayName("空正文提取结果为空,不写库")
  void extractBlankContentWritesNothing() {
    mockDocExists();
    when(llmService.hasApiKey()).thenReturn(false);
    when(docTaskMapper.selectList(any())).thenReturn(List.of());
    when(docTaskMapper.selectCount(any())).thenReturn(0L);

    TodoExtractResultVO result = service.extract(DOC_KEY, "   ", 7L);

    assertThat(result.getCreated()).isEmpty();
    verify(docTaskMapper, never()).insert(any(DocTask.class));
  }

  private void mockDocExists() {
    DocDocument doc = new DocDocument();
    doc.setId(1L);
    doc.setDocId(DOC_KEY);
    when(permissionService.getByDocId(DOC_KEY)).thenReturn(doc);
  }
}
