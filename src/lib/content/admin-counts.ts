import 'server-only';
import type { TypedSupabaseClient } from '@/lib/supabase/types';

export type AdminCounts = {
  projects: number | null;
  series: number | null;
};

// Visible entries and series, for the numbers next to the admin tabs.
// Unlike the other reads this one doesn't throw: error.tsx can't catch an
// error thrown by the layout next to it, so a failed count would take the
// whole admin down. null just hides the number.
export async function getAdminCounts(
  supabase: TypedSupabaseClient,
): Promise<AdminCounts> {
  const [projects, series] = await Promise.all([
    // head: true asks only for the count, no rows travel.
    supabase
      .from('projects')
      .select('id', { count: 'exact', head: true })
      .is('deleted_at', null),
    supabase
      .from('series')
      .select('id', { count: 'exact', head: true })
      .is('deleted_at', null),
  ]);

  if (projects.error) {
    console.error('Failed to count projects', projects.error);
  }
  if (series.error) {
    console.error('Failed to count series', series.error);
  }

  return { projects: projects.count, series: series.count };
}
