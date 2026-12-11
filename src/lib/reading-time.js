/**
 * Reading time estimation, slug helpers, and Table of Contents extraction.
 */

const WORDS_PER_MINUTE = 225;

/**
 * Converts text into a clean URL/anchor slug.
 * @param {string} input
 * @returns {string}
 */
export function slugify(input) {
  if (typeof input !== 'string') return '';
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

/**
 * Computes word count and estimated reading time in minutes (minimum 1).
 * @param {string} plainText
 * @returns {{ wordCount: number, readingTimeMin: number }}
 */
export function calculateReadingStats(plainText) {
  if (typeof plainText !== 'string' || !plainText.trim()) {
    return { wordCount: 0, readingTimeMin: 1 };
  }
  const words = plainText.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const readingTimeMin = Math.max(1, Math.ceil(wordCount / WORDS_PER_MINUTE));
  return { wordCount, readingTimeMin };
}

/**
 * Extracts H2 and H3 headings from a Tiptap JSON document for Table of Contents navigation.
 * Guarantees unique anchor IDs even if two sections share similar titles.
 *
 * @param {object} tiptapDoc
 * @returns {Array<{ id: string, text: string, level: number }>}
 */
export function extractTableOfContents(tiptapDoc) {
  if (!tiptapDoc || !Array.isArray(tiptapDoc.content)) return [];

  const seen = new Map();
  const headings = [];

  const getText = (nodes = []) =>
    nodes
      .map((n) => (n?.type === 'text' ? n.text || '' : getText(n?.content || [])))
      .join('')
      .trim();

  for (const node of tiptapDoc.content) {
    if (node?.type === 'heading') {
      const level = node.attrs?.level || 2;
      if (level < 2 || level > 3) continue;
      const text = getText(node.content);
      if (!text) continue;

      const baseId = slugify(text) || `section-${headings.length + 1}`;
      const count = seen.get(baseId) || 0;
      seen.set(baseId, count + 1);
      const id = count === 0 ? baseId : `${baseId}-${count + 1}`;

      headings.push({ id, text, level });
    }
  }

  return headings;
}
