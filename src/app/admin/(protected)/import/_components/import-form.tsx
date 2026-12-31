'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  readImportFiles,
  type ReadFiles,
} from '@/lib/content/transfer/read-files';
import { isCreated, runImport } from '@/lib/content/transfer/run-import';
import type { ImportRow } from '@/lib/content/transfer/format';
import { FormFooter } from '../../projects/_components/form-footer';
import { previewImport } from '../actions';
import { FilePicker } from './file-picker';
import { ImportPreview, type ShownRow } from './import-preview';

type Stage = 'choosing' | 'checking' | 'ready' | 'importing' | 'finished';

// Choosing the files reads and checks them; only the button saves.
export function ImportForm() {
  const [stage, setStage] = useState<Stage>('choosing');
  const [fileNames, setFileNames] = useState<string[]>([]);
  // The images wait here, in memory, until their entry exists.
  const [read, setRead] = useState<ReadFiles | null>(null);
  const [rows, setRows] = useState<ShownRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  // Entries of this import. toCreate gets shorter as they are created.
  const [total, setTotal] = useState(0);

  const isImporting = stage === 'importing';

  // Closing the tab would leave the rest of the entries out.
  useEffect(() => {
    if (!isImporting) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isImporting]);

  async function handleChoose(files: File[]) {
    setFileNames(files.map((file) => file.name));
    setRead(null);
    setRows([]);
    setError(null);
    setStage('checking');

    try {
      const opened = await readImportFiles(files);
      setRead(opened);

      const { series, projects } = opened.content;
      if (series.length + projects.length > 0) {
        const result = await previewImport(opened.content);
        if (result.success) setRows(result.data);
        else setError(result.error);
      }
    } catch (caught) {
      console.error(caught);
      setError('Could not check the files. Try again.');
    } finally {
      setStage('ready');
    }
  }

  const toCreate = rows.filter(isToCreate);
  const done = rows.filter((row) => isCreated(row.outcome)).length;
  const failed = rows.filter((row) => row.outcome === 'failed').length;

  async function handleImport() {
    if (!read || toCreate.length === 0) return;
    setTotal(toCreate.length);
    setError(null);
    setStage('importing');

    try {
      await runImport(read, toCreate, (row, update) =>
        setRows((current) =>
          current.map((shown) =>
            shown.kind === row.kind && shown.index === row.index
              ? { ...shown, ...update }
              : shown,
          ),
        ),
      );
    } catch (caught) {
      // Only the last call can get here, with everything already saved.
      console.error(caught);
      setError(
        'The site could not be updated now. It will show them in an hour.',
      );
    } finally {
      setStage('finished');
    }
  }

  const problems = read?.problems ?? [];

  return (
    // Room for the footer, which is fixed.
    <div className="space-y-4 md:pb-16">
      <FilePicker
        fileNames={fileNames}
        isChecking={stage === 'checking'}
        isDisabled={stage === 'checking' || isImporting}
        onChoose={handleChoose}
      />

      {problems.length > 0 && (
        <ul role="alert" className="space-y-1 text-sm text-destructive">
          {problems.map((problem, index) => (
            <li key={index} className="break-words">
              {problem.name}: {problem.reason}.
            </li>
          ))}
        </ul>
      )}

      {rows.length > 0 && (
        <ImportPreview
          rows={rows}
          hasStarted={isImporting || stage === 'finished'}
        />
      )}

      <FormFooter
        error={error}
        status={
          isImporting
            ? `Importing ${Math.min(done + failed + 1, total)} of ${total}. Keep this page open`
            : stage === 'finished'
              ? `${done} of ${total} imported`
              : null
        }
        start={
          !isImporting &&
          stage !== 'finished' && (
            <Button
              variant="ghost"
              nativeButton={false}
              render={<Link href="/admin" />}
            >
              Cancel
            </Button>
          )
        }
        end={
          stage === 'finished' ? (
            <Button nativeButton={false} render={<Link href="/admin" />}>
              Go to Projects
            </Button>
          ) : (
            <Button
              onClick={handleImport}
              disabled={stage !== 'ready' || toCreate.length === 0}
            >
              {isImporting ? 'Importing…' : getImportLabel(toCreate.length)}
            </Button>
          )
        }
      />
    </div>
  );
}

const isToCreate = (row: ShownRow): row is ImportRow =>
  row.outcome === 'create';

function getImportLabel(count: number) {
  if (count === 0) return 'Import';
  return `Import ${count} ${count === 1 ? 'entry' : 'entries'}`;
}
