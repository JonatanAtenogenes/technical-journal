import { listKnownTags } from '@/lib/content/tags/queries';
import { createClient } from '@/lib/supabase/server';
import { SeriesForm } from '../_components/series-form';

export default async function NewSeriesPage() {
  const supabase = await createClient();
  const knownTags = await listKnownTags(supabase);

  return (
    <div className="mx-auto max-w-6xl">
      <SeriesForm
        title="New series"
        back={{ href: '/admin/series', label: 'Series' }}
        knownTags={knownTags}
      />
    </div>
  );
}
