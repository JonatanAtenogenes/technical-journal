import { revalidatePath } from 'next/cache';
import 'server-only';

// Marks every public page (all locales: home, projects, series) as stale,
// so each one regenerates on its next visit.
//
// Revalidating the whole site instead of specific paths is deliberate:
// one edit can touch several pages (a project's own page, its card on
// the home, its series page), and tracking old/new slugs per locale is
// easy to get wrong. With ~30 pages and a single author, regenerating
// everything on the next visit is cheap.
//
// Only call this after a write has succeeded.
export function revalidatePublicSite() {
  revalidatePath('/[locale]', 'layout');
}
