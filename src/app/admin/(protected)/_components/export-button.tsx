'use client';

import { DownloadIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ExportScope } from '@/lib/content/transfer/schema';
import { useExport } from './use-export';

type ExportButtonProps = {
  scope: ExportScope;
  label: string;
  size?: 'default' | 'sm';
  // Only the icon on mobile, where the text doesn't fit next to a title.
  compact?: boolean;
};

export function ExportButton({
  scope,
  label,
  size = 'default',
  compact = false,
}: ExportButtonProps) {
  const { isExporting, startExport, exportNotice } = useExport(scope);

  return (
    <>
      <Button
        variant="outline"
        size={size}
        onClick={startExport}
        disabled={isExporting}
        aria-label={compact ? label : undefined}
      >
        <DownloadIcon data-icon="inline-start" />
        <span className={compact ? 'hidden sm:inline' : undefined}>
          {label}
        </span>
      </Button>
      {exportNotice}
    </>
  );
}
