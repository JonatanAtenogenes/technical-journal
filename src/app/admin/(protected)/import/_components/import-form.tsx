'use client';

import { useState } from 'react';
import type { ImportRow } from '@/lib/content/transfer/format';
import {
  readImportFiles,
  type ReadFiles,
} from '@/lib/content/transfer/read-files';
import { previewImport } from '../actions';
import { FilePicker } from './file-picker';
import { ImportPreview } from './import-preview';

// Choosing the files is enough: they are read and checked right away, and
// nothing is saved.
export function ImportForm() {
  const [fileNames, setFileNames] = useState<string[]>([]);
  const [problems, setProblems] = useState<ReadFiles['problems']>([]);
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  async function handleChoose(files: File[]) {
    setFileNames(files.map((file) => file.name));
    setProblems([]);
    setRows([]);
    setError(null);
    setIsChecking(true);

    try {
      const read = await readImportFiles(files);
      setProblems(read.problems);

      const { series, projects } = read.content;
      if (series.length + projects.length > 0) {
        const result = await previewImport(read.content);
        if (result.success) setRows(result.data);
        else setError(result.error);
      }
    } catch (caught) {
      console.error(caught);
      setError('Could not check the files. Try again.');
    } finally {
      setIsChecking(false);
    }
  }

  return (
    <div className="space-y-4">
      <FilePicker
        fileNames={fileNames}
        isBusy={isChecking}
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
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {rows.length > 0 && <ImportPreview rows={rows} />}
    </div>
  );
}
