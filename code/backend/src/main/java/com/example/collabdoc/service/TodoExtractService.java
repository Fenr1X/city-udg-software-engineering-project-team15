package com.example.collabdoc.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.example.collabdoc.common.BusinessException;
import com.example.collabdoc.common.ErrorCode;
import com.example.collabdoc.domain.DocDocument;
import com.example.collabdoc.domain.DocTask;
import com.example.collabdoc.dto.DocTaskVO;
import com.example.collabdoc.dto.TodoExtractResultVO;
import com.example.collabdoc.mapper.DocTaskMapper;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * 文档待办提取服务(US-402):文档正文 → 看板任务。
 *
 * <p>两条路径:
 * <ol>
 *   <li>配置了 {@code LLM_API_KEY} 时调大模型抽取,要求返回 JSON 数组;</li>
 *   <li>未配置 Key、或模型调用/返回格式失败时,回退到规则匹配
 *       ({@code - [ ] 任务}、{@code TODO: 任务}、{@code 待办: 任务} 三种写法)。</li>
 * </ol>
 *
 * <p>幂等:同一文档内标题唯一,重复提取时跳过已存在的标题,返回 {@code skipped} 计数。
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class TodoExtractService {

  /** 单次提取上限,防止模型输出过长撑爆看板 */
  static final int MAX_TASKS = 20;
  /** 标题长度上限,与 doc_task.title 列宽一致 */
  static final int TITLE_MAX = 255;

  private static final Pattern CHECKBOX =
      Pattern.compile("^\\s*[-*+]\\s*\\[([ xX]?)]\\s*(.+)$");
  private static final Pattern TODO_PREFIX =
      Pattern.compile("^\\s*(?:TODO|待办|待完成|行动项|action\\s*item)\\s*[:：]\\s*(.+)$",
          Pattern.CASE_INSENSITIVE);
  private static final Pattern ASSIGNEE_TOKEN =
      Pattern.compile("@([\\w\\u4e00-\\u9fa5.\\-]{1,32})");
  private static final Pattern DUE_TOKEN =
      Pattern.compile("(\\d{4})-(\\d{2})-(\\d{2})");

  private static final String SYSTEM_PROMPT =
      "你是软件工程协作工具中的任务抽取助手。"
          + "你只根据用户给出的文档正文抽取可执行的待办事项,不臆造正文中不存在的信息。"
          + "输出必须是严格合法的 JSON 数组,不能包含解释文字或 Markdown 代码块。";

  private final DocTaskMapper docTaskMapper;
  private final PermissionService permissionService;
  private final LlmService llmService;
  private final PromptTemplateService promptTemplateService;
  private final ObjectMapper objectMapper;

  /** 从正文抽取待办并落库(需 editor 及以上,由 Controller 的 @RequireRole 保证) */
  @Transactional
  public TodoExtractResultVO extract(String docId, String content, Long userId) {
    DocDocument doc = requireDoc(docId);

    String mode = "llm";
    List<Candidate> candidates;
    if (llmService.hasApiKey()) {
      try {
        String userPrompt = promptTemplateService.render("todo", Map.of("content", content));
        candidates = parseLlmJson(llmService.chat(SYSTEM_PROMPT, userPrompt));
      } catch (Exception e) {
        // 模型不可用不能让整个功能失败,降级到规则匹配
        log.warn("待办提取调用大模型失败,回退规则匹配: docId={}, err={}", docId, e.getMessage());
        candidates = extractByRule(content);
        mode = "rule";
      }
    } else {
      candidates = extractByRule(content);
      mode = "rule";
    }

    List<DocTask> existing = docTaskMapper.selectList(
        new LambdaQueryWrapper<DocTask>().eq(DocTask::getDocId, doc.getId()));
    Set<String> existingTitles = existing.stream()
        .map(DocTask::getTitle)
        .collect(Collectors.toSet());

    List<DocTaskVO> created = new ArrayList<>();
    Set<String> seen = new HashSet<>();
    int skipped = 0;
    for (Candidate c : candidates) {
      String title = c.title();
      if (title == null || title.isBlank()) {
        continue;
      }
      if (!seen.add(title) || existingTitles.contains(title)) {
        skipped++;
        continue;
      }
      if (created.size() >= MAX_TASKS) {
        skipped++;
        continue;
      }
      DocTask task = new DocTask();
      task.setDocId(doc.getId());
      task.setTitle(title);
      task.setAssignee(c.assignee());
      task.setDueDate(c.dueDate());
      task.setStatus("todo");
      task.setSource(mode);
      task.setCreatedBy(userId);
      docTaskMapper.insert(task);
      created.add(toVO(task));
    }

    long total = docTaskMapper.selectCount(
        new LambdaQueryWrapper<DocTask>().eq(DocTask::getDocId, doc.getId()));
    log.info("待办提取完成: docId={}, mode={}, created={}, skipped={}, total={}",
        docId, mode, created.size(), skipped, total);
    return new TodoExtractResultVO(docId, mode, created, skipped, total);
  }

  /** 某文档下全部待办(按创建顺序,新抽取的排在后面便于对照) */
  public List<DocTaskVO> list(String docId) {
    DocDocument doc = requireDoc(docId);
    return docTaskMapper.selectList(new LambdaQueryWrapper<DocTask>()
            .eq(DocTask::getDocId, doc.getId())
            .orderByAsc(DocTask::getId))
        .stream()
        .map(this::toVO)
        .toList();
  }

  /** 更新待办状态 */
  public DocTaskVO updateStatus(String docId, Long taskId, String status) {
    DocDocument doc = requireDoc(docId);
    DocTask task = requireTask(doc.getId(), taskId);
    docTaskMapper.update(null, new LambdaUpdateWrapper<DocTask>()
        .eq(DocTask::getId, task.getId())
        .set(DocTask::getStatus, status));
    task.setStatus(status);
    return toVO(task);
  }

  /** 删除待办(看板卡片被拖出"待办"列时调用) */
  public void delete(String docId, Long taskId) {
    DocDocument doc = requireDoc(docId);
    DocTask task = requireTask(doc.getId(), taskId);
    docTaskMapper.deleteById(task.getId());
  }

  // ---------------------------------------------------------------- 规则回退

  /**
   * 规则匹配:识别 Markdown 复选框与 {@code TODO:/待办:} 前缀。
   *
   * <p>包级可见,便于单元测试直接校验解析结果。
   */
  List<Candidate> extractByRule(String content) {
    List<Candidate> out = new ArrayList<>();
    if (content == null || content.isBlank()) {
      return out;
    }
    for (String rawLine : content.split("\\R")) {
      String line = rawLine.strip();
      if (line.isEmpty()) {
        continue;
      }

      Matcher box = CHECKBOX.matcher(line);
      if (box.matches()) {
        // [x] / [X] 表示已完成,不提取
        if (!box.group(1).isBlank()) {
          continue;
        }
        out.add(buildCandidate(box.group(2)));
      } else {
        Matcher todo = TODO_PREFIX.matcher(line);
        if (todo.matches()) {
          out.add(buildCandidate(todo.group(1)));
        }
      }
      if (out.size() >= MAX_TASKS) {
        break;
      }
    }
    return out;
  }

  private Candidate buildCandidate(String rawText) {
    String text = rawText == null ? "" : rawText.strip();
    String assignee = null;
    LocalDate dueDate = null;

    Matcher assigneeMatcher = ASSIGNEE_TOKEN.matcher(text);
    if (assigneeMatcher.find()) {
      assignee = assigneeMatcher.group(1);
      text = assigneeMatcher.replaceFirst("").strip();
    }
    Matcher dueMatcher = DUE_TOKEN.matcher(text);
    if (dueMatcher.find()) {
      dueDate = parseDate(dueMatcher.group(0));
      text = dueMatcher.replaceFirst("").strip();
    }

    text = text.replaceAll("^[（(\\[【]\\s*", "")
        .replaceAll("[）)\\]】]\\s*$", "")
        .replaceAll("^(?:截止|due)\\s*[:：]?\\s*", "")
        .replaceAll("[:：;；,，。.]+$", "")
        .strip();

    if (text.isEmpty()) {
      return new Candidate("", assignee, dueDate);
    }
    return new Candidate(cleanTitle(text), assignee, dueDate);
  }

  // ---------------------------------------------------------------- 模型输出解析

  /**
   * 解析模型返回的 JSON 数组。
   *
   * @throws IllegalStateException 返回体里找不到 JSON 数组时抛出,由调用方回退规则匹配
   */
  List<Candidate> parseLlmJson(String raw) {
    String text = raw == null ? "" : raw;
    int start = text.indexOf('[');
    int end = text.lastIndexOf(']');
    if (start < 0 || end <= start) {
      throw new IllegalStateException("模型返回中没有 JSON 数组");
    }
    JsonNode root;
    try {
      root = objectMapper.readTree(text.substring(start, end + 1));
    } catch (Exception e) {
      throw new IllegalStateException("模型返回的 JSON 无法解析: " + e.getMessage(), e);
    }
    if (root == null || !root.isArray()) {
      throw new IllegalStateException("模型返回的 JSON 不是数组");
    }

    List<Candidate> out = new ArrayList<>();
    for (JsonNode node : root) {
      String title = cleanTitle(text(node, "title"));
      if (title.isEmpty()) {
        continue;
      }
      out.add(new Candidate(title, blankToNull(text(node, "assignee")),
          parseDate(text(node, "dueDate"))));
      if (out.size() >= MAX_TASKS) {
        break;
      }
    }
    return out;
  }

  private String text(JsonNode node, String field) {
    JsonNode v = node.get(field);
    return v == null || v.isNull() ? "" : v.asText("").strip();
  }

  // ---------------------------------------------------------------- 内部工具

  private DocDocument requireDoc(String docId) {
    DocDocument doc = permissionService.getByDocId(docId);
    if (doc == null) {
      throw new BusinessException(ErrorCode.NOT_FOUND, "文档不存在");
    }
    return doc;
  }

  private DocTask requireTask(Long docPrimaryId, Long taskId) {
    DocTask task = docTaskMapper.selectById(taskId);
    if (task == null || !docPrimaryId.equals(task.getDocId())) {
      // 跨文档访问同一 taskId 也算不存在,避免通过 taskId 探测他人文档
      throw new BusinessException(ErrorCode.TASK_NOT_FOUND);
    }
    return task;
  }

  private DocTaskVO toVO(DocTask task) {
    return new DocTaskVO(task.getId(), task.getTitle(), task.getAssignee(),
        task.getDueDate(), task.getStatus(), task.getSource());
  }

  private static String cleanTitle(String raw) {
    String t = raw == null ? "" : raw.strip().replaceAll("\\s+", " ");
    if (t.length() > TITLE_MAX) {
      t = t.substring(0, TITLE_MAX).strip();
    }
    return t;
  }

  private static String blankToNull(String s) {
    return s == null || s.isBlank() ? null : s;
  }

  private static LocalDate parseDate(String raw) {
    if (raw == null || raw.isBlank()) {
      return null;
    }
    try {
      return LocalDate.parse(raw.strip());
    } catch (DateTimeParseException e) {
      return null;
    }
  }

  /** 抽取出的候选待办(未落库) */
  record Candidate(String title, String assignee, LocalDate dueDate) {
  }
}
