import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getSeriesForEdit } from '@/lib/content/series/queries';
import { SeriesForm } from '@/app/admin/(protected)/series/_components/series-form';

export default async function EditSeriesPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();
  const series = await getSeriesForEdit(supabase, slug);

  if (!series) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Edit series</h1>
      <SeriesForm initialData={series.initialData} projects={series.projects} />
    </div>
  );
}
