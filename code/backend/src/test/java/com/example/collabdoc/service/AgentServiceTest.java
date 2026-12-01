package com.example.collabdoc.service;

import com.example.collabdoc.common.BusinessException;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.Mockito.*;

class AgentServiceTest {
  private final LlmService llm = mock(LlmService.class);
  private final AgentService service = new AgentService(llm, new PromptTemplateService());

  @AfterEach
  void close() { service.close(); }

  @Test
  void instructionCanGenerateFromAnEmptyDocument() {
    when(llm.chat(anyString(), anyString())).thenReturn("模拟会议日志");
    assertThat(service.run("instruction", "", null, "生成模拟会议日志")).isEqualTo("模拟会议日志");
    verify(llm).chat(anyString(), contains("生成模拟会议日志"));
  }

  @Test
  void instructionWithoutContextIsAlsoAllowed() {
    when(llm.chat(anyString(), anyString())).thenReturn("草稿");
    assertThat(service.run("instruction", null, null, "生成草稿")).isEqualTo("草稿");
  }

  @Test
  void emptyInstructionIsRejectedBeforeCallingModel() {
    for (String instruction : new String[] {null, "", "  "}) {
      assertThatThrownBy(() -> service.run("instruction", "", null, instruction))
          .isInstanceOf(BusinessException.class).hasMessage("请输入 AI 指令");
      assertThatThrownBy(() -> service.stream("instruction", "", null, instruction))
          .isInstanceOf(BusinessException.class).hasMessage("请输入 AI 指令");
    }
    verifyNoInteractions(llm);
  }

  @Test
  void otherActionsStillRequireTextForBothEndpoints() {
    for (String action : new String[] {"polish", "translate", "summarize", "continue", "tasks"}) {
      for (String text : new String[] {null, "", "  "}) {
        assertThatThrownBy(() -> service.run(action, text, null, "指令"))
            .isInstanceOf(BusinessException.class).hasMessage("请先输入正文，再使用 AI");
        assertThatThrownBy(() -> service.stream(action, text, null, "指令"))
            .isInstanceOf(BusinessException.class).hasMessage("请先输入正文，再使用 AI");
      }
    }
    verifyNoInteractions(llm);
  }
}
