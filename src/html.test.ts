import { describe, expect, it } from "vitest"
import { firstCodeBlock, puzzleToMarkdown, responseText } from "./html.ts"

const page = `<main>
<article class="day-desc"><h2>--- Day 1: Test ---</h2><p>Read <a href="/2026/about" target="_blank">this</a> and count <code>a &lt; b</code> or <em>stars</em>.</p>
<pre><code>1 &amp; 2
<em>3</em>
</code></pre>
<ul>
<li>The answer is <code><em>42</em></code>.</li>
</ul>
</article>
<p>Your puzzle answer was <code>7</code>.</p>
<form method="post"></form>
</main>`

describe("puzzleToMarkdown", () => {
  it("renders the story as Markdown", () => {
    expect(puzzleToMarkdown(page)).toBe(`## --- Day 1: Test ---

Read [this](https://adventofcode.com/2026/about) and count \`a < b\` or **stars**.

\`\`\`
1 & 2
3
\`\`\`

- The answer is **\`42\`**.

Your puzzle answer was \`7\`.
`)
  })
})

describe("firstCodeBlock", () => {
  it("returns the first example verbatim", () => {
    expect(firstCodeBlock(page)).toBe("1 & 2\n3\n")
  })
})

describe("responseText", () => {
  it("drops link targets", () => {
    expect(responseText(`<article><p>That's the right answer! <a href="/2026">[Return]</a></p></article>`))
      .toBe("That's the right answer! [Return]")
  })
})
