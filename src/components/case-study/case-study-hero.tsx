import { formatProjectYears } from '@/lib/format-project-years';
import { Project } from '@/lib/types/project';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Terminal, ExternalLink, Globe, type LucideIcon } from 'lucide-react';
import type { LinkIcon } from '@/lib/content/projects/constants';
import ProjectTags from '@/components/shared/project-tags';

// Record<LinkIcon, …> makes a new icon in LINK_ICONS fail to compile
// until it gets a component here.
const iconMap: Record<LinkIcon, LucideIcon> = {
  github: Terminal,
  'external-link': ExternalLink,
  globe: Globe,
};

export default function CaseStudyHero({ project }: { project: Project }) {
  const t = useTranslations('projectStatus');
  const tLinks = useTranslations('linkLabels');

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
        {project.title}
      </h1>
      <p className="mt-2 text-sm font-medium text-muted-foreground">
        {project.category}
      </p>
      <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
        {project.description}
      </p>
      {project.links && project.links.length > 0 && (
        <div className={'flex gap-2 mt-4'}>
          {project.links.map((link) => {
            // A link saved without an icon predates the closed icon list;
            // it is shown as a generic link.
            const icon = link.icon ?? 'external-link';
            const Icon = iconMap[icon];
            return (
              <Button key={link.url} variant={'outline'} size={'sm'}>
                <a
                  href={link.url}
                  target={'_blank'}
                  rel={'noopener noreferrer'}
                  className={'flex items-center justify-center gap-2'}
                >
                  <Icon className={'size-4'} />
                  {tLinks(icon)}
                </a>
              </Button>
            );
          })}
        </div>
      )}
      <ProjectTags project={project} className="mt-8" />
      <p className="mt-4 text-sm text-muted-foreground">
        {t(project.status)} ·{' '}
        {formatProjectYears(project.startYear, project.endYear)}
      </p>
    </div>
  );
}
