'use client';

import { useRef, useState, type DragEvent } from 'react';
import { UploadIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type FilePickerProps = {
  fileNames: string[];
  isChecking: boolean;
  isDisabled: boolean;
  onChoose: (files: File[]) => void;
};

// One or more files, dropped or from a file dialog.
export function FilePicker({
  fileNames,
  isChecking,
  isDisabled,
  onChoose,
}: FilePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const hasFiles = fileNames.length > 0;

  function choose(files: FileList | null) {
    if (files && files.length > 0 && !isDisabled) onChoose([...files]);
  }

  function handleDrop(event: DragEvent) {
    // Without this, the browser leaves the page to open the file.
    event.preventDefault();
    setIsDragging(false);
    choose(event.dataTransfer.files);
  }

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={cn(
        'flex flex-col gap-3 rounded-xl border border-dashed bg-card p-4 sm:flex-row sm:items-center sm:gap-4',
        isDragging && 'border-primary bg-status-completed',
      )}
    >
      <UploadIcon
        className="hidden size-5 shrink-0 text-muted-foreground sm:block"
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1 space-y-1.5">
        <p className="text-sm font-medium" role="status">
          {isChecking
            ? 'Checking the files…'
            : hasFiles
              ? `${fileNames.length} ${fileNames.length === 1 ? 'file' : 'files'}`
              : 'Choose the files to import'}
        </p>
        {hasFiles ? (
          <ul className="flex flex-wrap gap-1.5">
            {fileNames.map((name, index) => (
              <li
                key={index}
                className="max-w-full truncate rounded-full border px-2.5 py-0.5 font-mono text-xs"
              >
                {name}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-muted-foreground">
            A .zip from Export, or a .json in the same format without images.
          </p>
        )}
      </div>
      <Button
        variant={hasFiles ? 'outline' : 'default'}
        disabled={isDisabled}
        onClick={() => inputRef.current?.click()}
        className="shrink-0"
      >
        {hasFiles ? 'Choose other files' : 'Choose files'}
      </Button>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept=".zip,.json"
        aria-label="Files to import"
        className="hidden"
        onChange={(event) => {
          choose(event.target.files);
          // So choosing the same file again, once fixed, counts as a change.
          event.target.value = '';
        }}
      />
    </div>
  );
}
