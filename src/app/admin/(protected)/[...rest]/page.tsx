import { notFound } from 'next/navigation';

// Catch-all for unknown admin URLs (e.g. /admin/anything). Without it,
// those URLs match no route, skip the admin's not-found page and fall
// back to Next.js's generic 404. Lives inside (protected) so the 404
// renders with the admin navigation and stays behind the session check.
export default function AdminCatchAllPage() {
  notFound();
}
