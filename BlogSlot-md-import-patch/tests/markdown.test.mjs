import test from 'node:test';
import assert from 'node:assert/strict';
import { markdownToHtml } from '../src/lib/markdown.js';

test('markdownToHtml converts headings, formatting, lists, tables, and code blocks', () => {
  const md = `---
title: Ada Lovelace and Note G
subtitle: The 1843 Analytical Engine paper
excerpt: How Ada Lovelace wrote the first published algorithm in 1843.
---

# Ignored Duplicate H1

## Background

Ada worked with **Charles Babbage** and used *symbols* plus \`loops\`.

> The Engine might compose music.

- First point
- Second point

| Year | Event |
| --- | --- |
| 1843 | Published Notes |

\`\`\`js
console.log('Note G');
\`\`\`
`;

  const result = markdownToHtml(md);
  assert.equal(result.title, 'Ada Lovelace and Note G');
  assert.equal(result.subtitle, 'The 1843 Analytical Engine paper');
  assert.equal(result.excerpt, 'How Ada Lovelace wrote the first published algorithm in 1843.');
  assert.match(result.html, /<h2>Background<\/h2>/);
  assert.match(result.html, /<strong>Charles Babbage<\/strong>/);
  assert.match(result.html, /<em>symbols<\/em>/);
  assert.match(result.html, /<code>loops<\/code>/);
  assert.match(result.html, /<blockquote><p>The Engine might compose music\.<\/p><\/blockquote>/);
  assert.match(result.html, /<ul><li><p>First point<\/p><\/li>/);
  assert.match(result.html, /<table><thead><tr><th>Year<\/th><th>Event<\/th><\/tr><\/thead>/);
  assert.match(result.html, /<pre><code class="language-js">console\.log\('Note G'\);<\/code><\/pre>/);
});

test('markdownToHtml strips unsafe script tags and javascript: links', () => {
  const md = `# Safe Title

[Click](javascript:alert(1)) <script>alert('xss')</script>
`;
  const result = markdownToHtml(md);
  assert.equal(result.title, 'Safe Title');
  assert.doesNotMatch(result.html, /<script>/i);
  assert.doesNotMatch(result.html, /javascript:/i);
});
