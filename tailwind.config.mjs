import typography from '@tailwindcss/typography';

/** @type {import('tailwindcss').Config} */
const config = {
  darkMode: 'class',
  content: [
    './src/app/**/*.{js,jsx}',
    './src/components/**/*.{js,jsx}',
    './src/lib/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        serif: ['var(--font-newsreader)', 'Georgia', 'Cambria', 'serif'],
        sans: ['var(--font-inter)', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['var(--font-jetbrains-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        paper: {
          DEFAULT: 'rgb(var(--bg-paper) / <alpha-value>)',
          subtle: 'rgb(var(--bg-subtle) / <alpha-value>)',
          elevated: 'rgb(var(--bg-elevated) / <alpha-value>)',
        },
        ink: {
          DEFAULT: 'rgb(var(--text-primary) / <alpha-value>)',
          secondary: 'rgb(var(--text-secondary) / <alpha-value>)',
          muted: 'rgb(var(--text-muted) / <alpha-value>)',
        },
        accent: {
          DEFAULT: 'rgb(var(--accent-primary) / <alpha-value>)',
          soft: 'rgb(var(--accent-soft) / <alpha-value>)',
        },
        border: {
          DEFAULT: 'rgb(var(--border-color) / <alpha-value>)',
        },
      },
      maxWidth: {
        reading: '70ch',
      },
      typography: {
        editorial: {
          css: {
            '--tw-prose-body': 'rgb(var(--text-primary))',
            '--tw-prose-headings': 'rgb(var(--text-primary))',
            '--tw-prose-links': 'rgb(var(--accent-primary))',
            '--tw-prose-bold': 'rgb(var(--text-primary))',
            '--tw-prose-quotes': 'rgb(var(--text-secondary))',
            '--tw-prose-quote-borders': 'rgb(var(--accent-primary))',
            '--tw-prose-code': 'rgb(var(--text-primary))',
            lineHeight: '1.8',
            fontSize: '1.125rem',
          },
        },
      },
    },
  },
  plugins: [typography],
};

export default config;
