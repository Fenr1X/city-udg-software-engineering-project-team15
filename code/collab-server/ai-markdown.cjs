const MarkdownIt = require('markdown-it')
const Y = require('yjs')

const markdown = new MarkdownIt({ html: false, breaks: true, linkify: false }).disable('image')
const blocks = {
  paragraph: 'paragraph', heading: 'heading', blockquote: 'blockquote',
  bullet_list: 'bulletList', ordered_list: 'orderedList', list_item: 'listItem',
  table: 'table', tr: 'tableRow', th: 'tableHeader', td: 'tableCell',
}
const marks = { strong: 'bold', em: 'italic', s: 'strike', link: 'link' }

function inlineContent(tokens) {
  const content = [], active = []
  const text = value => {
    if (value) content.push({ type: 'text', text: value, ...(active.length ? { marks: active.map(mark => ({ ...mark })) } : {}) })
  }
  for (const token of tokens || []) {
    const name = token.type.replace(/_(open|close)$/, '')
    if (marks[name] && token.nesting === 1) {
      active.push({ type: marks[name], ...(name === 'link' ? { attrs: {
        href: token.attrGet('href'), target: '_blank', rel: 'noopener noreferrer nofollow',
      } } : {}) })
    } else if (marks[name] && token.nesting === -1) {
      active.splice(active.map(mark => mark.type).lastIndexOf(marks[name]), 1)
    } else if (token.type === 'code_inline') {
      content.push({ type: 'text', text: token.content, marks: [{ type: 'code' }] })
    } else if (token.type === 'softbreak' || token.type === 'hardbreak') {
      content.push({ type: 'hardBreak' })
    } else text(token.content)
  }
  return content
}

/** Only emit nodes and marks supported by the editor; never parse model HTML. */
function markdownToContent(source) {
  const root = { content: [] }, stack = [root]
  const append = node => stack[stack.length - 1].content.push(node)
  for (const token of markdown.parse(String(source || ''), {})) {
    const name = token.type.replace(/_(open|close)$/, '')
    if (blocks[name] && token.nesting === 1) {
      const node = { type: blocks[name], content: [] }
      if (name === 'heading') node.attrs = { level: Math.min(3, Number(token.tag.slice(1))) }
      if (name === 'ordered_list') node.attrs = { start: Number(token.attrGet('start') || 1) }
      if (name === 'th' || name === 'td') node.attrs = { colspan: 1, rowspan: 1, colwidth: null }
      append(node); stack.push(node)
    } else if (blocks[name] && token.nesting === -1) {
      const node = stack.pop()
      if (name === 'th' || name === 'td') node.content = [{ type: 'paragraph', content: node.content }]
    } else if (token.type === 'inline') {
      stack[stack.length - 1].content.push(...inlineContent(token.children))
    } else if (token.type === 'fence' || token.type === 'code_block') {
      const text = token.content.replace(/\n$/, '')
      append({ type: 'codeBlock', attrs: { language: token.info.trim().split(/\s+/)[0] || null },
        content: text ? [{ type: 'text', text }] : [] })
    } else if (token.type === 'hr') append({ type: 'horizontalRule' })
    // Table head/body are grouping tokens, not editor nodes.
  }
  return root.content
}

function toYNodes(content) {
  const nodes = []
  let run, runLength = 0
  for (const node of content) {
    if (node.type === 'text') {
      if (!run) { run = new Y.XmlText(); runLength = 0; nodes.push(run) }
      // Group adjacent differently formatted text into one Y.XmlText, as y-tiptap does.
      run.applyDelta([{ retain: runLength }, { insert: node.text,
        attributes: Object.fromEntries((node.marks || []).map(mark => [mark.type, mark.attrs || {}])) }])
      runLength += node.text.length
    } else {
      run = undefined
      const element = new Y.XmlElement(node.type)
      for (const [key, value] of Object.entries(node.attrs || {})) element.setAttribute(key, value)
      const children = toYNodes(node.content || [])
      if (children.length) element.insert(0, children)
      nodes.push(element)
    }
  }
  return nodes
}

function appendMarkdown(doc, source, field = 'default') {
  const nodes = toYNodes(markdownToContent(source))
  doc.transact(() => { if (nodes.length) doc.getXmlFragment(field).push(nodes) }, 'ai-virtual-peer-append')
}

module.exports = { markdownToContent, appendMarkdown }
