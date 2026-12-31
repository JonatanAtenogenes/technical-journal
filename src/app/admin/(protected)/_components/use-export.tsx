'use client';

import { useEffect, useState } from 'react';
import {
  CircleAlertIcon,
  CircleCheckIcon,
  LoaderCircleIcon,
  XIcon,
} from 'lucide-react';
import { exportEntries } from '@/app/admin/(protected)/_actions/export';
import { Button } from '@/components/ui/button';
import { downloadZip } from '@/lib/content/transfer/download-zip';
import type { TransferFile } from '@/lib/content/transfer/format';
import type { ExportScope } from '@/lib/content/transfer/schema';

type Notice = { kind: 'progress' | 'done' | 'warning'; text: string };

const SUCCESS_MS = 6000;

// An export and the message that follows it. A hook instead of a button
// because it also starts from a menu, which closes on click: the message
// has to live outside of it.
export function useExport(scope: ExportScope) {
  const [notice, setNotice] = useState<Notice | null>(null);
  const isExporting = notice?.kind === 'progress';

  // Only a success leaves by itself.
  useEffect(() => {
    if (notice?.kind !== 'done') return;
    const timer = setTimeout(() => setNotice(null), SUCCESS_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  async function startExport() {
    if (isExporting) return;
    setNotice({ kind: 'progress', text: 'Preparing the export…' });

    try {
      const result = await exportEntries(scope);
      if (!result.success) {
        setNotice({ kind: 'warning', text: result.error });
        return;
      }

      const fileName = getFileName(scope);
      const missing = await downloadZip(result.data, fileName, (done, total) =>
        setNotice({
          kind: 'progress',
          text: total
            ? `Downloading images… ${done} of ${total}`
            : 'Preparing the export…',
        }),
      );

      setNotice(
        missing.length > 0
          ? {
              kind: 'warning',
              text: `Downloaded ${fileName}, but Storage doesn't have: ${missing.join(', ')}`,
            }
          : {
              kind: 'done',
              text: `Downloaded ${fileName} · ${describe(result.data.content)}`,
            },
      );
    } catch (caught) {
      console.error(caught);
      setNotice({ kind: 'warning', text: 'Could not export. Try again.' });
    }
  }

  return {
    isExporting,
    startExport,
    exportNotice: notice && (
      <ExportNotice notice={notice} onClose={() => setNotice(null)} />
    ),
  };
}

function getFileName(scope: ExportScope) {
  if (scope.kind !== 'all') return `${scope.slug}.zip`;
  // en-CA writes dates as 2026-12-30.
  return `technical-journal-${new Intl.DateTimeFormat('en-CA').format(new Date())}.zip`;
}

function describe({ series, projects }: TransferFile) {
  const entries = `${projects.length} ${projects.length === 1 ? 'entry' : 'entries'}`;
  return series.length > 0 ? `${entries}, ${series.length} series` : entries;
}

const NOTICE_ICONS = {
  progress: LoaderCircleIcon,
  done: CircleCheckIcon,
  warning: CircleAlertIcon,
};

// Above the bottom bar on mobile and above the footer of the forms.
function ExportNotice({
  notice,
  onClose,
}: {
  notice: Notice;
  onClose: () => void;
}) {
  const Icon = NOTICE_ICONS[notice.kind];

  return (
    <div
      role={notice.kind === 'warning' ? 'alert' : 'status'}
      className="fixed inset-x-4 bottom-20 z-50 flex items-center gap-2.5 rounded-xl bg-foreground py-2.5 pr-2.5 pl-4 text-sm text-background shadow-lg md:right-auto md:left-6 md:max-w-lg"
    >
      <Icon
        className={`size-4 shrink-0 ${notice.kind === 'progress' ? 'animate-spin' : ''}`}
        aria-hidden="true"
      />
      <p className="max-h-32 min-w-0 flex-1 overflow-y-auto py-1 break-words">
        {notice.text}
      </p>
      {notice.kind !== 'progress' && (
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onClose}
          aria-label="Close"
        >
          <XIcon />
        </Button>
      )}
    </div>
  );
}
