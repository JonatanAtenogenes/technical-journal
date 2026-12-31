import { Badge } from '@/components/ui/badge';
import type { LocaleContent, MetaValues } from './form-values';

type CardPreviewProps = {
  meta: MetaValues;
  content: LocaleContent;
};

// How the entry reads on the site's cards, before saving it. Only the
// text: the real card is a server component that looks up its cover and
// which tags have a page.
export function CardPreview({ meta, content }: CardPreviewProps) {
  return (
    <aside className="space-y-3 rounded-xl border bg-muted/40 p-4">
      <h2 className="text-sm font-semibold">How the card will look</h2>
      <div className="space-y-2 rounded-lg border bg-card p-4">
        {meta.seriesId && meta.partNumber && (
          <p className="text-xs font-medium text-muted-foreground">
            Part {meta.partNumber}
          </p>
        )}
        <p className="font-semibold break-words">{content.title || 'Title'}</p>
        <p className="text-sm break-words text-muted-foreground">
          {content.description || 'Description'}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {content.part_tags.map((tag) => (
            // Prefixed: the same text could appear in both lists.
            <Badge key={`part-${tag}`} variant="outline">
              {tag}
            </Badge>
          ))}
          {meta.tags.map((tag) => (
            <Badge key={tag} variant="secondary">
              {tag}
            </Badge>
          ))}
        </div>
      </div>
    </aside>
  );
}
