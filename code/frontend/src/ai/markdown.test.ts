import { test } from 'node:test'
import assert from 'node:assert/strict'
import { renderAiMarkdown } from './markdown'

test('meeting Markdown renders headings, lists, formatting, quotes, tables and code', () => {
  const html = renderAiMarkdown('# Sprint\n\n- **负责人**：成员甲\n\n> 模拟记录\n\n| 任务 | 状态 |\n| --- | --- |\n| 登录 | 完成 |\n\n```js\nconst x = 1\n```')
  for (const expected of ['<h1>Sprint</h1>', '<ul>', '<strong>负责人</strong>', '<blockquote>', '<table>', '<th>任务</th>', '<td>完成</td>', 'language-js']) assert.ok(html.includes(expected), expected)
  assert.match(renderAiMarkdown('###### 小节'), /<h3>小节<\/h3>/)
})

test('model HTML, image tags and unsafe links stay inert even in a streaming prefix', () => {
  const source = '<script>window.aiExecuted=true</script>\n<img src=x onerror=alert(1)>\n[x](javascript:alert(1))\n![image](https://example.com/tracker.png)'
  const html = renderAiMarkdown(source)
  assert.doesNotMatch(html, /<script|<img|href="javascript:/i)
  assert.match(html, /&lt;script&gt;/)
  assert.doesNotMatch(renderAiMarkdown('<img src=x onerror='), /<img/)
})
