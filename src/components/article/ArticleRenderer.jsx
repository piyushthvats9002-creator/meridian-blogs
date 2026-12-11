'use client';

import { useState } from 'react';
import {
  Lightbulb,
  BookOpen,
  Sparkles,
  FlaskConical,
  CheckCircle2,
  BarChart3,
  AlertTriangle,
  Info,
  BookmarkCheck,
  Copy,
  Check,
} from 'lucide-react';
import { slugify } from '@/lib/reading-time';

const CALLOUT_STYLES = {
  highlighted_fact: {
    label: 'Important Fact',
    icon: BookmarkCheck,
    container: 'border-blue-300 bg-blue-50/70 dark:border-blue-800/80 dark:bg-blue-950/30',
    title: 'text-blue-900 dark:text-blue-200',
  },
  discovery: {
    label: 'Interesting Discovery',
    icon: Sparkles,
    container: 'border-violet-300 bg-violet-50/70 dark:border-violet-800/80 dark:bg-violet-950/30',
    title: 'text-violet-900 dark:text-violet-200',
  },
  definition: {
    label: 'Important Definition',
    icon: BookOpen,
    container: 'border-indigo-300 bg-indigo-50/70 dark:border-indigo-800/80 dark:bg-indigo-950/30',
    title: 'text-indigo-900 dark:text-indigo-200',
  },
  did_you_know: {
    label: 'Did You Know?',
    icon: Lightbulb,
    container: 'border-amber-300 bg-amber-50/75 dark:border-amber-800/80 dark:bg-amber-950/30',
    title: 'text-amber-900 dark:text-amber-200',
  },
  research_finding: {
    label: 'Research Finding',
    icon: FlaskConical,
    container: 'border-teal-300 bg-teal-50/70 dark:border-teal-800/80 dark:bg-teal-950/30',
    title: 'text-teal-900 dark:text-teal-200',
  },
  key_takeaways: {
    label: 'Key Takeaways',
    icon: CheckCircle2,
    container: 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-800/80 dark:bg-emerald-950/30',
    title: 'text-emerald-900 dark:text-emerald-200',
  },
  statistics: {
    label: 'Important Statistics',
    icon: BarChart3,
    container: 'border-sky-300 bg-sky-50/70 dark:border-sky-800/80 dark:bg-sky-950/30',
    title: 'text-sky-900 dark:text-sky-200',
  },
  warning: {
    label: 'Important Note',
    icon: AlertTriangle,
    container: 'border-rose-300 bg-rose-50/70 dark:border-rose-800/80 dark:bg-rose-950/30',
    title: 'text-rose-900 dark:text-rose-200',
  },
  info: {
    label: 'Context & Information',
    icon: Info,
    container: 'border-slate-300 bg-slate-50/80 dark:border-slate-700 dark:bg-slate-900/50',
    title: 'text-slate-900 dark:text-slate-200',
  },
};

function CodeBlockView({ language, code }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="my-6 overflow-hidden rounded-xl border border-border bg-slate-950 text-slate-100">
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2 text-xs text-slate-400">
        <span className="font-mono uppercase">{language || 'code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded px-2 py-0.5 hover:bg-slate-800 hover:text-white no-print"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-sm leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function renderInlineMarks(node, key) {
  let element = node.text || '';
  const marks = node.marks || [];

  for (const mark of marks) {
    if (mark.type === 'bold') element = <strong key={`${key}-b`}>{element}</strong>;
    else if (mark.type === 'italic') element = <em key={`${key}-i`}>{element}</em>;
    else if (mark.type === 'underline')
      element = (
        <span key={`${key}-u`} className="editorial-fact-underline">
          {element}
        </span>
      );
    else if (mark.type === 'highlight')
      element = (
        <mark key={`${key}-h`} className="editorial-highlight">
          {element}
        </mark>
      );
    else if (mark.type === 'code')
      element = (
        <code
          key={`${key}-c`}
          className="rounded bg-paper-subtle px-1.5 py-0.5 font-mono text-[0.9em] text-ink"
        >
          {element}
        </code>
      );
    else if (mark.type === 'link') {
      const href = mark.attrs?.href || '#';
      const isExternal = /^https?:\/\//i.test(href);
      element = (
        <a
          key={`${key}-l`}
          href={href}
          target={isExternal ? '_blank' : undefined}
          rel={isExternal ? 'noopener noreferrer' : undefined}
          className="text-accent underline decoration-accent/40 underline-offset-4 hover:decoration-accent"
        >
          {element}
        </a>
      );
    }
  }

  return <span key={key}>{element}</span>;
}

export default function ArticleRenderer({ contentJson }) {
  if (!contentJson || !Array.isArray(contentJson.content)) {
    return null;
  }

  const headingCounts = new Map();

  const extractPlainText = (nodes = []) =>
    nodes.map((n) => (n.type === 'text' ? n.text || '' : extractPlainText(n.content || []))).join('');

  const renderNode = (node, idx) => {
    if (!node) return null;
    const key = `${node.type}-${idx}`;

    switch (node.type) {
      case 'paragraph':
        return (
          <p key={key} className="my-4 leading-[1.82] text-ink">
            {(node.content || []).map((child, i) =>
              child.type === 'hardBreak' ? <br key={i} /> : renderInlineMarks(child, `${key}-${i}`)
            )}
          </p>
        );

      case 'heading': {
        const level = node.attrs?.level || 2;
        const text = extractPlainText(node.content);
        const baseId = slugify(text) || `section-${idx}`;
        const seen = headingCounts.get(baseId) || 0;
        headingCounts.set(baseId, seen + 1);
        const id = seen === 0 ? baseId : `${baseId}-${seen + 1}`;

        if (level === 2) {
          return (
            <h2
              key={key}
              id={id}
              className="mt-10 mb-4 scroll-mt-24 font-serif text-2xl sm:text-3xl font-bold tracking-tight text-ink"
            >
              {text}
            </h2>
          );
        }
        if (level === 3) {
          return (
            <h3
              key={key}
              id={id}
              className="mt-8 mb-3 scroll-mt-24 font-serif text-xl sm:text-2xl font-semibold text-ink"
            >
              {text}
            </h3>
          );
        }
        return (
          <h4 key={key} id={id} className="mt-6 mb-2 scroll-mt-24 font-semibold text-lg text-ink">
            {text}
          </h4>
        );
      }

      case 'bulletList':
        return (
          <ul key={key} className="my-4 list-disc space-y-2 pl-6 text-ink">
            {(node.content || []).map((item, i) => (
              <li key={`${key}-li-${i}`} className="leading-relaxed">
                {(item.content || []).map((child, ci) =>
                  child.type === 'paragraph'
                    ? (child.content || []).map((tNode, ti) =>
                        renderInlineMarks(tNode, `${key}-li-${i}-${ci}-${ti}`)
                      )
                    : renderNode(child, `${i}-${ci}`)
                )}
              </li>
            ))}
          </ul>
        );

      case 'orderedList':
        return (
          <ol key={key} className="my-4 list-decimal space-y-2 pl-6 text-ink">
            {(node.content || []).map((item, i) => (
              <li key={`${key}-ol-${i}`} className="leading-relaxed">
                {(item.content || []).map((child, ci) =>
                  child.type === 'paragraph'
                    ? (child.content || []).map((tNode, ti) =>
                        renderInlineMarks(tNode, `${key}-ol-${i}-${ci}-${ti}`)
                      )
                    : renderNode(child, `${i}-${ci}`)
                )}
              </li>
            ))}
          </ol>
        );

      case 'blockquote':
        return (
          <blockquote
            key={key}
            className="my-6 border-l-4 border-accent pl-5 font-serif text-lg italic text-ink-secondary"
          >
            {(node.content || []).map((child, i) => renderNode(child, `${idx}-bq-${i}`))}
          </blockquote>
        );

      case 'codeBlock':
        return (
          <CodeBlockView
            key={key}
            language={node.attrs?.language}
            code={extractPlainText(node.content)}
          />
        );

      case 'image':
        return (
          <figure key={key} className="my-8 overflow-hidden rounded-xl border border-border bg-paper-subtle">
            <img
              src={node.attrs?.src}
              alt={node.attrs?.alt || 'Editorial illustration'}
              loading="lazy"
              className="w-full h-auto object-cover"
            />
            {(node.attrs?.caption || node.attrs?.alt) && (
              <figcaption className="border-t border-border px-4 py-2.5 text-xs text-ink-muted">
                {node.attrs.caption || node.attrs.alt}
              </figcaption>
            )}
          </figure>
        );

      case 'table':
        return (
          <div key={key} className="my-6 overflow-x-auto rounded-xl border border-border">
            <table className="w-full border-collapse text-left text-sm">
              <tbody>
                {(node.content || []).map((row, ri) => (
                  <tr key={`${key}-r-${ri}`} className="border-b border-border last:border-0">
                    {(row.content || []).map((cell, ci) => {
                      const Tag = cell.type === 'tableHeader' ? 'th' : 'td';
                      return (
                        <Tag
                          key={`${key}-c-${ri}-${ci}`}
                          className={`px-4 py-3 ${
                            cell.type === 'tableHeader'
                              ? 'bg-paper-subtle font-semibold text-ink'
                              : 'text-ink-secondary'
                          }`}
                        >
                          {(cell.content || []).map((child, k) =>
                            child.type === 'paragraph'
                              ? (child.content || []).map((tNode, tk) =>
                                  renderInlineMarks(tNode, `${ri}-${ci}-${k}-${tk}`)
                                )
                              : renderNode(child, k)
                          )}
                        </Tag>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      case 'calloutBox': {
        const variantKey = node.attrs?.variant || 'info';
        const style = CALLOUT_STYLES[variantKey] || CALLOUT_STYLES.info;
        const Icon = style.icon;
        return (
          <aside
            key={key}
            className={`my-7 rounded-xl border-l-4 border p-5 ${style.container}`}
          >
            <div className={`mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider ${style.title}`}>
              <Icon className="h-4 w-4 shrink-0" />
              <span>{style.label}</span>
              {node.attrs?.title && (
                <>
                  <span className="opacity-40">·</span>
                  <span className="normal-case tracking-normal text-sm font-semibold">
                    {node.attrs.title}
                  </span>
                </>
              )}
            </div>
            <div className="text-sm sm:text-[0.98rem] leading-relaxed text-ink [&>p]:my-2 [&>ul]:my-2">
              {(node.content || []).map((child, i) => renderNode(child, `${idx}-cb-${i}`))}
            </div>
          </aside>
        );
      }

      default:
        return null;
    }
  };

  return <div className="editorial-prose">{contentJson.content.map(renderNode)}</div>;
}
