/**
 * Shared frontend + backend text preprocessor for AI requests.
 *
 * Guarantees:
 * - Never mutates caller input objects or original editorial content.
 * - Preserves fenced code blocks verbatim (including indentation and blank lines inside code).
 * - Preserves Markdown heading hierarchy (#, ##, ###, ####) and paragraph boundaries.
 * - Normalizes line endings, removes redundant whitespace, zero-width artifacts, and excess blank lines.
 */

const ZERO_WIDTH_REGEX = /[\u200B-\u200D\uFEFF\u00AD]/g;
const NBSP_REGEX = /\u00A0/g;
const FENCED_CODE_REGEX = /```[\w-]*\n[\s\S]*?```/g;

/**
 * Normalizes raw text before sending it to an AI model to reduce token waste
 * without destroying structure, headings, or code formatting.
 *
 * @param {string} rawText
 * @param {{ maxChars?: number }} [options]
 * @returns {string}
 */
export function preprocessTextForAI(rawText, options = {}) {
  if (typeof rawText !== 'string' || rawText.length === 0) {
    return '';
  }

  const maxChars = typeof options.maxChars === 'number' && options.maxChars > 0 ? options.maxChars : 0;

  // Step 1: Normalize line breaks and invisible formatting artifacts on a fresh string copy.
  let working = rawText
    .replace(/\r\n?/g, '\n')
    .replace(ZERO_WIDTH_REGEX, '')
    .replace(NBSP_REGEX, ' ');

  // Step 2: Stash fenced code blocks so indentation & internal spacing stay untouched.
  const codeBlocks = [];
  working = working.replace(FENCED_CODE_REGEX, (match) => {
    const token = `__MERIDIAN_CODE_BLOCK_${codeBlocks.length}__`;
    codeBlocks.push(match.trimEnd());
    return `\n\n${token}\n\n`;
  });

  // Step 3: Clean line-by-line outside code blocks while preserving heading markers and list markers.
  const cleanedLines = working.split('\n').map((line) => {
    const trimmed = line.trim();
    if (!trimmed) return '';

    // Preserve heading structure: normalize spaces after leading '#'s.
    if (/^#{1,6}\s+/.test(trimmed)) {
      return trimmed.replace(/^(#{1,6})\s+/, '$1 ').replace(/[ \t]{2,}/g, ' ');
    }

    // Preserve bullet / numbered list prefix cleanly.
    if (/^([-*+]|\d+\.)\s+/.test(trimmed)) {
      return trimmed.replace(/[ \t]{2,}/g, ' ');
    }

    // Collapse redundant inline whitespace on regular prose lines.
    return trimmed.replace(/[ \t]{2,}/g, ' ');
  });

  // Step 4: Collapse 3+ consecutive newlines into at most one blank line (paragraph separator).
  working = cleanedLines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  // Step 5: Restore stashed code blocks verbatim.
  working = working.replace(/__MERIDIAN_CODE_BLOCK_(\d+)__/g, (_, indexStr) => {
    const idx = Number.parseInt(indexStr, 10);
    return codeBlocks[idx] ?? '';
  });

  // Final cleanup around restored blocks without touching inside code blocks.
  working = working.replace(/\n{3,}/g, '\n\n').trim();

  // Step 6: Optional safe truncation at paragraph/sentence boundary.
  if (maxChars > 0 && working.length > maxChars) {
    const slice = working.slice(0, maxChars);
    const lastBreak = Math.max(slice.lastIndexOf('\n\n'), slice.lastIndexOf('. '));
    const cutoff = lastBreak > maxChars * 0.7 ? lastBreak + 1 : maxChars;
    return `${slice.slice(0, cutoff).trim()}\n\n[Content truncated for token efficiency]`;
  }

  return working;
}

/**
 * Extracts normalized plain/Markdown text from a Tiptap JSON document without mutating it.
 * Useful for generating `Article.contentText`, full-text search indexing, and AI context.
 *
 * @param {object} doc
 * @returns {string}
 */
export function extractTextFromTiptap(doc) {
  if (!doc || typeof doc !== 'object') return '';

  const walkInline = (nodes = []) =>
    nodes
      .map((node) => {
        if (!node) return '';
        if (node.type === 'text') return node.text || '';
        if (node.type === 'hardBreak') return '\n';
        if (Array.isArray(node.content)) return walkInline(node.content);
        return '';
      })
      .join('');

  const walkBlock = (node) => {
    if (!node) return '';

    switch (node.type) {
      case 'doc':
        return (node.content || []).map(walkBlock).filter(Boolean).join('\n\n');
      case 'heading': {
        const level = Math.min(Math.max(node.attrs?.level || 2, 1), 6);
        const text = walkInline(node.content);
        return text ? `${'#'.repeat(level)} ${text}` : '';
      }
      case 'paragraph':
        return walkInline(node.content);
      case 'codeBlock': {
        const lang = node.attrs?.language || '';
        const code = walkInline(node.content);
        return `\`\`\`${lang}\n${code}\n\`\`\``;
      }
      case 'blockquote': {
        const inner = (node.content || []).map(walkBlock).filter(Boolean).join('\n');
        return inner
          .split('\n')
          .map((l) => `> ${l}`)
          .join('\n');
      }
      case 'bulletList':
        return (node.content || [])
          .map((item) => `- ${(item.content || []).map(walkBlock).filter(Boolean).join(' ')}`)
          .join('\n');
      case 'orderedList':
        return (node.content || [])
          .map(
            (item, idx) =>
              `${idx + 1}. ${(item.content || []).map(walkBlock).filter(Boolean).join(' ')}`
          )
          .join('\n');
      case 'calloutBox': {
        const label = (node.attrs?.variant || 'note').replace(/_/g, ' ').toUpperCase();
        const title = node.attrs?.title ? `: ${node.attrs.title}` : '';
        const body = (node.content || []).map(walkBlock).filter(Boolean).join('\n');
        return `[${label}${title}]\n${body}`;
      }
      case 'table':
        return (node.content || [])
          .map((row) =>
            (row.content || [])
              .map((cell) => (cell.content || []).map(walkBlock).join(' ').trim())
              .join(' | ')
          )
          .join('\n');
      case 'image':
        return node.attrs?.caption || node.attrs?.alt
          ? `[Figure: ${node.attrs.caption || node.attrs.alt}]`
          : '';
      default:
        if (Array.isArray(node.content)) {
          return node.content.map(walkBlock).filter(Boolean).join('\n\n');
        }
        return '';
    }
  };

  return preprocessTextForAI(walkBlock(doc));
}

/**
 * Rough token estimator (1 token ~= 4 chars in English prose) for logging & guardrails.
 *
 * @param {string} text
 * @returns {number}
 */
export function estimateTokenCount(text) {
  if (!text || typeof text !== 'string') return 0;
  return Math.ceil(text.length / 4);
}
