import { Geist, Geist_Mono, Raleway } from 'next/font/google';
import { ThemeProvider } from 'next-themes';
import { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import '@/app/globals.css';

const raleway = Raleway({ subsets: ['latin'], variable: '--font-sans' });

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

type RootDocumentProps = {
  lang: string;
  children: ReactNode;
};

// Shared <html>/<body> shell for the app's two root layouts:
// [locale]/layout.tsx (public site, lang = active locale) and
// admin/layout.tsx (admin panel, English UI). Fonts, global styles and
// the theme provider live here so both roots stay identical except for
// the document language.
export default function RootDocument({ lang, children }: RootDocumentProps) {
  return (
    <html
      lang={lang}
      suppressHydrationWarning
      className={cn(
        'h-full',
        'antialiased',
        geistSans.variable,
        geistMono.variable,
        'font-sans',
        raleway.variable,
      )}
    >
      <body className={'min-h-full flex flex-col'}>
        <ThemeProvider attribute={'class'} defaultTheme={'system'} enableSystem>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
