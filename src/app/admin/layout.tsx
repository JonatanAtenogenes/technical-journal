import type { Metadata } from 'next';
import { ReactNode } from 'react';
import RootDocument from '@/components/layout/root-document';

// The admin panel must never show up in search results.
export const metadata: Metadata = {
  title: 'Admin · Technical Journal',
  robots: { index: false, follow: false },
};

// Root layout for every /admin route, login included. The UI is in
// English, so the document language is fixed. Navigation and session
// handling stay in (protected)/layout.tsx.
export default function AdminRootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return <RootDocument lang="en">{children}</RootDocument>;
}
