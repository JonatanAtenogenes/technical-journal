import type { Project } from '@/lib/types/project';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import TagBadge from '@/components/shared/tag-badge';

type ProjectTagsProps = {
  project: Pick<Project, 'partTags' | 'tags'>;
  className?: string;
};

// Part tags (what this project or part introduced) come first and are
// outlined, so they read apart from the technology tags, which keep the
// filled style.
export default function ProjectTags({ project, className }: ProjectTagsProps) {
  if (project.partTags.length === 0 && project.tags.length === 0) {
    return null;
  }

  return (
    <div className={cn('flex flex-wrap gap-2', className)}>
      {project.partTags.map((tag) => (
        // Prefixed: the same text could appear in both lists.
        <Badge key={`part-${tag}`} variant={'outline'}>
          {tag}
        </Badge>
      ))}
      {project.tags.map((tag) => (
        <TagBadge key={tag} tag={tag} />
      ))}
    </div>
  );
}
