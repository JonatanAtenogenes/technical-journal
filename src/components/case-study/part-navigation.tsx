import { ArrowLeftIcon, ArrowRightIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import type { PartLink, PartNavigation } from '@/lib/types/project';
import { cn } from '@/lib/utils';

type PartLinkCardProps = {
  part: PartLink;
  direction: 'previous' | 'next';
};

function PartLinkCard({ part, direction }: PartLinkCardProps) {
  const t = useTranslations('partNavigation');
  const tSeries = useTranslations('seriesDetail');
  const isNext = direction === 'next';

  const label =
    part.partNumber !== null
      ? `${t(direction)} · ${tSeries('partLabel', { number: part.partNumber })}`
      : t(direction);

  return (
    <Link
      href={`/projects/${part.slug}`}
      className={cn(
        'flex flex-col gap-1 rounded-lg border p-4 transition-colors hover:bg-muted',
        // Next always sits in the right column, even when there is no
        // previous part to fill the left one.
        isNext && 'md:col-start-2 md:items-end md:text-right',
      )}
    >
      <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
        {!isNext && <ArrowLeftIcon className="size-4 shrink-0" />}
        {label}
        {isNext && <ArrowRightIcon className="size-4 shrink-0" />}
      </span>
      <span className="font-medium">{part.title}</span>
    </Link>
  );
}

// Previous / next part links at the end of a part. Stacked on mobile,
// side by side from md up.
export default function PartNavigation({
  navigation,
}: {
  navigation: PartNavigation;
}) {
  const t = useTranslations('partNavigation');
  const { previous, next } = navigation;

  // A series with a single visible part has nowhere to go.
  if (!previous && !next) return null;

  return (
    <nav
      aria-label={t('ariaLabel')}
      className="grid grid-cols-1 gap-4 border-t pt-8 md:grid-cols-2"
    >
      {previous && <PartLinkCard part={previous} direction="previous" />}
      {next && <PartLinkCard part={next} direction="next" />}
    </nav>
  );
}
