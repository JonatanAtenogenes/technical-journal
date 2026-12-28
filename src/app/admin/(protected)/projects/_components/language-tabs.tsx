import type { ReactNode } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import type { FormLocale } from './form-values';

const LANGUAGES = [
  { locale: 'en', label: 'English' },
  { locale: 'es', label: 'Español' },
] as const;

type LanguageTabsProps = {
  value: FormLocale;
  onChange: (locale: FormLocale) => void;
  // Languages with everything this step asks for.
  complete: Record<FormLocale, boolean>;
  // Next to the tabs, on the right.
  aside?: ReactNode;
  children: ReactNode;
};

// Switches the language of a step. The dot says, without opening it, that
// the other language is still missing something.
export function LanguageTabs({
  value,
  onChange,
  complete,
  aside,
  children,
}: LanguageTabsProps) {
  return (
    <Tabs value={value} onValueChange={onChange} className="gap-4">
      <div className="flex items-center justify-between gap-2">
        <TabsList>
          {LANGUAGES.map(({ locale, label }) => (
            <TabsTrigger key={locale} value={locale} className="max-sm:px-2.5">
              {label}
              <span
                className={cn(
                  'size-1.5 rounded-full',
                  complete[locale]
                    ? 'bg-status-completed-dot'
                    : 'bg-status-progress-dot',
                )}
              />
              {!complete[locale] && <span className="sr-only">incomplete</span>}
            </TabsTrigger>
          ))}
        </TabsList>
        {aside}
      </div>
      <TabsContent value={value}>{children}</TabsContent>
    </Tabs>
  );
}
