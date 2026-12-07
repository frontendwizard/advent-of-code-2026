const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: "\"",
  apos: "'",
  "#39": "'"
}

const decode = (s: string) => s.replace(/&(amp|lt|gt|quot|apos|#39);/g, (_, name: string) => ENTITIES[name]!)

const stripTags = (s: string) => s.replace(/<[^>]+>/g, "")

const absolute = (href: string) => new URL(decode(href), "https://adventofcode.com/").href

const inline = (html: string) =>
  html
    .replace(/<code><em>([\s\S]*?)<\/em><\/code>/g, (_, s: string) => `**\`${stripTags(s)}\`**`)
    .replace(/<em><code>([\s\S]*?)<\/code><\/em>/g, (_, s: string) => `**\`${stripTags(s)}\`**`)
    .replace(/<code>([\s\S]*?)<\/code>/g, (_, s: string) => `\`${stripTags(s)}\``)
    .replace(/<em[^>]*>([\s\S]*?)<\/em>/g, "**$1**")
    .replace(/<a href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g, (_, href: string, text: string) => `[${text}](${absolute(href)})`)

/** Converts the story articles (and "Your puzzle answer was" lines) of a day page to Markdown. */
export const puzzleToMarkdown = (page: string): string => {
  const sections = page.match(/<article[\s\S]*?<\/article>|<p>Your puzzle answer was[\s\S]*?<\/p>/g) ?? []
  const blocks: Array<string> = []
  const keep = (block: string) => `\u0000${blocks.push(block) - 1}\u0000`

  const body = sections
    .join("\n")
    .replace(/<pre><code>([\s\S]*?)<\/code><\/pre>/g, (_, code: string) =>
      keep(`\n\`\`\`\n${decode(stripTags(code)).replace(/\n$/, "")}\n\`\`\`\n`))
    .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/g, "\n## $1\n")
    .replace(/<li>/g, "- ")
    .replace(/<\/li>/g, "\n")
    .replace(/<\/?(ul|p|article)[^>]*>/g, "\n")

  return decode(stripTags(inline(body)))
    .replace(/\u0000(\d+)\u0000/g, (_, i: string) => blocks[Number(i)]!)
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim() + "\n"
}

/** The first `<pre><code>` block of the page, usually the example input. */
export const firstCodeBlock = (page: string): string | undefined => {
  const match = page.match(/<pre><code>([\s\S]*?)<\/code><\/pre>/)
  return match ? decode(stripTags(match[1]!)) : undefined
}

/** Plain text of the `<article>` in an answer-submission response. */
export const responseText = (page: string): string => {
  const article = page.match(/<article[\s\S]*?<\/article>/)?.[0] ?? page
  return decode(stripTags(article)).replace(/\s+/g, " ").trim()
}
