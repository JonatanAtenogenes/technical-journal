import type { RehypeExpressiveCodeOptions } from 'rehype-expressive-code';

export const expressiveCodeOptions: RehypeExpressiveCodeOptions = {
  themes: ['material-theme-darker', 'material-theme-lighter'],
  useDarkModeMediaQuery: false, // Matches your next-themes class strategy (class="dark" on <html>)
  themeCssSelector: (theme) =>
    theme.type === 'dark' ? '.dark' : ':root:not(.dark)',
  // The copy button never worked: its script is rendered inside the code
  // block's HTML, and React does not run <script> tags it renders. The
  // journal is read far more than it is copied from, so it is hidden.
  frames: {
    showCopyToClipboardButton: false,
  },
  styleOverrides: {
    borderRadius: 'var(--radius)',
    borderColor: 'var(--border)',
    codeFontFamily: 'var(--font-mono)',
    codeFontSize: '0.875rem',
    frames: {
      shadowColor: 'transparent',
    },
  },
};
