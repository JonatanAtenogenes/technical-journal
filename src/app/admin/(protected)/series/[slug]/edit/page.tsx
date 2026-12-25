import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeftIcon } from 'lucide-react';
import { getSeriesForEdit } from '@/lib/content/series/queries';
import { createClient } from '@/lib/supabase/server';
import { SeriesForm } from '../../_components/series-form';

export default async function EditSeriesPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();
  const series = await getSeriesForEdit(supabase, slug);

  if (!series) notFound();

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/admin/series/${series.meta.slug}`}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeftIcon className="size-4" />
          {series.en.title || series.meta.slug}
        </Link>
        <h1 className="text-2xl font-semibold">Edit series</h1>
      </div>
      <SeriesForm initialData={series} />
    </div>
  );
}
