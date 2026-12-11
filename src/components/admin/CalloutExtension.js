import { Node, mergeAttributes } from '@tiptap/core';

/**
 * Custom Tiptap block node for special editorial callouts:
 * highlighted_fact, discovery, definition, did_you_know,
 * research_finding, key_takeaways, statistics, warning, info.
 */
export const CalloutBox = Node.create({
  name: 'calloutBox',
  group: 'block',
  content: 'block+',
  defining: true,

  addAttributes() {
    return {
      variant: {
        default: 'highlighted_fact',
        parseHTML: (el) => el.getAttribute('data-variant') || 'highlighted_fact',
        renderHTML: (attrs) => ({ 'data-variant': attrs.variant }),
      },
      title: {
        default: 'Important Fact',
        parseHTML: (el) => el.getAttribute('data-title') || '',
        renderHTML: (attrs) => ({ 'data-title': attrs.title }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'aside[data-type="callout-box"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'aside',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'callout-box',
        class:
          'my-4 rounded-xl border-l-4 border border-accent/50 bg-accent-soft/60 p-4 text-sm',
      }),
      0,
    ];
  },

  addCommands() {
    return {
      insertCalloutBox:
        (attrs) =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: {
              variant: attrs?.variant || 'highlighted_fact',
              title: attrs?.title || 'Important Fact',
            },
            content: [
              {
                type: 'paragraph',
                content: [{ type: 'text', text: attrs?.placeholder || 'Write callout text here...' }],
              },
            ],
          }),
    };
  },
});

export const CALLOUT_OPTIONS = [
  { variant: 'highlighted_fact', label: 'Highlighted Fact' },
  { variant: 'discovery', label: 'Interesting Discovery' },
  { variant: 'definition', label: 'Important Definition' },
  { variant: 'did_you_know', label: 'Did You Know?' },
  { variant: 'research_finding', label: 'Research Finding' },
  { variant: 'key_takeaways', label: 'Key Takeaways' },
  { variant: 'statistics', label: 'Important Statistics' },
  { variant: 'warning', label: 'Warning Box' },
  { variant: 'info', label: 'Information Box' },
];
