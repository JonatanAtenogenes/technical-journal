import { notFound } from 'next/navigation';

// Catch-all for unknown URLs inside a locale (e.g. /es/anything). Without
// it, those URLs match no route and skip [locale]/not-found.tsx, falling
// back to Next.js's generic, untranslated 404.
export default function CatchAllPage() {
  notFound();
}
