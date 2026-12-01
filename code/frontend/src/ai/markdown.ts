import MarkdownIt from 'markdown-it'

// Parse Markdown only: model-supplied HTML stays escaped and images stay literal.
// Keep these settings aligned with collab-server/ai-markdown.cjs.
const markdown = new MarkdownIt({ html: false, breaks: true, linkify: false }).disable('image')
markdown.core.ruler.push('supported-headings', state => {
  for (const token of state.tokens) {
    if (/^h[4-6]$/.test(token.tag)) token.tag = 'h3'
  }
})

export function renderAiMarkdown(text: string): string {
  return markdown.render(text)
}
