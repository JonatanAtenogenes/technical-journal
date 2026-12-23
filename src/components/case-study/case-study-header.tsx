import { ArrowLeftIcon } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import ThemeToggle from '@/components/shared/theme-toggle';
import { useTranslations } from 'next-intl';
import LocaleSwitcher from '@/components/shared/locale-switcher';

type CaseStudyHeaderProps = {
  // Where the back link goes. Defaults to the home page; a part of a
  // series passes its series instead.
  back?: { href: string; label: string };
};

export default function CaseStudyHeader({ back }: CaseStudyHeaderProps) {
  const t = useTranslations('caseStudyHeader');

  return (
    <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-sm">
      <div className="container mx-auto flex h-12 items-center justify-between px-4">
        <Link
          href={back?.href ?? '/'}
          className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeftIcon className="size-4 shrink-0" />
          <span className="truncate">{back?.label ?? t('caseStudies')}</span>
        </Link>

        <div className={'flex items-center ml-1 border-l pl-2'}>
          <LocaleSwitcher />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
