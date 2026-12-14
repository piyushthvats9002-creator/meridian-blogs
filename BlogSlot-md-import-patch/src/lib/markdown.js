function escapeHtml(text = '') {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function sanitizeUrl(url = '') {
  const trimmed = String(url).trim();
  if (/^(https?:\/\/|\/)/i.test(trimmed)) return trimmed;
  return '';
}

function formatInline(text = '') {
  const codeTokens = [];
  let working = String(text).replace(/`([^`]+)`/g, (_, code) => {
    const token = `@@CODE_${codeTokens.length}@@`;
    codeTokens.push(`<code>${escapeHtml(code)}</code>`);
    return token;
  });

  working = escapeHtml(working);

  // Images: ![alt](url)
  working = working.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;[^&]*&quot;)?\)/g, (_, alt, rawUrl) => {
    const safe = sanitizeUrl(rawUrl);
    if (!safe) return escapeHtml(alt);
    return `<img src="${escapeHtml(safe)}" alt="${alt}" />`;
  });

  // Links: [label](url)
  working = working.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;[^&]*&quot;)?\)/g, (_, label, rawUrl) => {
    const safe = sanitizeUrl(rawUrl);
    if (!safe) return label;
    return `<a href="${escapeHtml(safe)}">${label}</a>`;
  });

  // Highlight ==text==, Bold **text** / __text__, Italic *text* / _text_, Strike ~~text~~
  working = working.replace(/==(.+?)==/g, '<mark>$1</mark>');
  working = working.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  working = working.replace(/__(.+?)__/g, '<strong>$1</strong>');
  working = working.replace(/~~(.+?)~~/g, '<s>$1</s>');
  working = working.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>');
  working = working.replace(/(^|[\s(])_([^_\n]+)_(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>');

  for (let i = 0; i < codeTokens.length; i += 1) {
    working = working.replace(`@@CODE_${i}@@`, codeTokens[i]);
  }

  return working;
}

function parseFrontmatter(raw = '') {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return { meta: {}, body: raw };

  const meta = {};
  for (const line of match[1].split(/\r?\n/)) {
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    const val = line.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
    if (key && val) meta[key] = val;
  }

  return { meta, body: raw.slice(match[0].length) };
}

function isTableSeparator(line = '') {
  return /^\s*\|?(?:\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?\s*$/.test(line);
}

function splitTableRow(line = '') {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

/**
 * Converts a Markdown string (with optional YAML frontmatter) into
 * sanitized HTML ready for Tiptap's `editor.commands.setContent(html)`.
 */
export function markdownToHtml(markdownInput = '') {
  const normalized = String(markdownInput || '').replace(/\r\n/g, '\n');
  const { meta, body } = parseFrontmatter(normalized);

  const lines = body.split('\n');
  const blocks = [];
  let extractedTitle = meta.title || '';
  let firstParagraphText = '';

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    // Blank line
    if (!line.trim()) {
      i += 1;
      continue;
    }

    // Fenced code block ```
    const fenceMatch = line.match(/^```(\w*)\s*$/);
    if (fenceMatch) {
      const lang = fenceMatch[1] || '';
      const codeLines = [];
      i += 1;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1; // skip closing ```
      const langAttr = lang ? ` class="language-${escapeHtml(lang)}"` : '';
      blocks.push(`<pre><code${langAttr}>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
      continue;
    }

    // Heading # ... ######
    const headingMatch = line.match(/^(#{1,6})\s+(.+?)\s*#*$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const rawHeading = headingMatch[2].trim();
      if (level === 1 && !extractedTitle) {
        extractedTitle = rawHeading;
        i += 1;
        continue;
      }
      const tagLevel = Math.min(Math.max(level, 2), 3);
      blocks.push(`<h${tagLevel}>${formatInline(rawHeading)}</h${tagLevel}>`);
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^\s*(?:---|\*\*\*|___)\s*$/.test(line)) {
      blocks.push('<hr />');
      i += 1;
      continue;
    }

    // Markdown table
    if (line.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableRow(line);
      i += 2; // skip header & separator
      const rows = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      const thead = `<tr>${headers.map((h) => `<th>${formatInline(h)}</th>`).join('')}</tr>`;
      const tbody = rows
        .map((r) => `<tr>${headers.map((_, idx) => `<td>${formatInline(r[idx] || '')}</td>`).join('')}</tr>`)
        .join('');
      blocks.push(`<table><thead>${thead}</thead><tbody>${tbody}</tbody></table>`);
      continue;
    }

    // Blockquote
    if (/^\s*>\s?/.test(line)) {
      const quoteLines = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ''));
        i += 1;
      }
      blocks.push(`<blockquote><p>${formatInline(quoteLines.join(' '))}</p></blockquote>`);
      continue;
    }

    // Unordered list
    if (/^\s*[-*+]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(`<li><p>${formatInline(lines[i].replace(/^\s*[-*+]\s+/, ''))}</p></li>`);
        i += 1;
      }
      blocks.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(`<li><p>${formatInline(lines[i].replace(/^\s*\d+\.\s+/, ''))}</p></li>`);
        i += 1;
      }
      blocks.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    // Paragraph (collect consecutive non-special lines)
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^```/.test(lines[i]) &&
      !/^#{1,6}\s+/.test(lines[i]) &&
      !/^\s*>\s?/.test(lines[i]) &&
      !/^\s*[-*+]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^\s*(?:---|\*\*\*|___)\s*$/.test(lines[i])
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    const paraText = paraLines.join(' ');
    if (!firstParagraphText) {
      firstParagraphText = paraText.replace(/[*_`~=\[\]()]/g, '').trim();
    }
    blocks.push(`<p>${formatInline(paraText)}</p>`);
  }

  const html = blocks.join('\n') || '<p></p>';

  return {
    html,
    title: extractedTitle,
    subtitle: meta.subtitle || '',
    excerpt: meta.excerpt || meta.description || firstParagraphText.slice(0, 260),
  };
}
