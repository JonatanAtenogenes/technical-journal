import { getLocale } from 'next-intl/server';
import { Badge } from '@/components/ui/badge';
import { Link } from '@/i18n/navigation';
import { getLinkableTagSlugs } from '@/lib/content/tags/queries';
import { toTagSlug } from '@/lib/content/tags/slug';

// A technology or topic tag. It links to the tag's page when enough
// readings carry it; otherwise it stays a plain badge.
export default async function TagBadge({ tag }: { tag: string }) {
  const locale = await getLocale();
  const linkable = await getLinkableTagSlugs(locale);
  const slug = toTagSlug(tag);

  if (!linkable.has(slug)) {
    return <Badge variant={'secondary'}>{tag}</Badge>;
  }

  return (
    <Badge variant={'secondary'} render={<Link href={`/tags/${slug}`} />}>
      {tag}
    </Badge>
  );
}
