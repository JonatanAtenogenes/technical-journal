'use client';

import { useRef, useState } from 'react';
import { Combobox } from '@base-ui/react/combobox';
import { XIcon } from 'lucide-react';
import { addTags, suggestTags, toTagKey } from '@/lib/content/tags/standard';
import { cn } from '@/lib/utils';

const MAX_SUGGESTIONS = 8;

type TagInputProps = {
  id: string;
  value: string[];
  onChange: (tags: string[]) => void;
  // Tags to suggest. Without them the field is just free text.
  knownTags?: string[];
  // Tags shown in amber: something about them needs a look.
  isMarked: (tag: string) => boolean;
  placeholder: string;
};

// Tags as chips, with suggestions while typing. Enter, a comma or leaving
// the field adds what was typed.
export function TagInput({
  id,
  value,
  onChange,
  knownTags = [],
  isMarked,
  placeholder,
}: TagInputProps) {
  const [query, setQuery] = useState('');
  const fieldRef = useRef<HTMLDivElement>(null);

  const suggestions = suggestTags(query, value, knownTags).slice(
    0,
    MAX_SUGGESTIONS,
  );

  // What was typed is the last option when it isn't a known tag.
  const key = toTagKey(query);
  const isKnown = (tag: string) => toTagKey(tag) === key;
  if (key && knownTags.length > 0 && ![...knownTags, ...value].some(isKnown)) {
    suggestions.push(query.trim());
  }

  function add(typed: string[]) {
    onChange(addTags(value, typed, knownTags));
    setQuery('');
  }

  return (
    <Combobox.Root
      multiple
      autoHighlight
      items={suggestions}
      // The list is already filtered above.
      filter={null}
      value={value}
      onValueChange={(tags) => {
        // Goes through addTags so every way of adding follows one rule.
        onChange(addTags([], tags, knownTags));
        setQuery('');
      }}
      inputValue={query}
      onInputValueChange={(next, { reason }) => {
        // Closing the list clears the text by default. It's kept instead,
        // for onBlur to add it.
        if (reason === 'input-clear') return;
        // A pasted "Kotlin, Room" adds both.
        if (next.includes(',')) add(next.split(','));
        else setQuery(next);
      }}
    >
      <Combobox.Chips
        ref={fieldRef}
        className="flex min-h-9 w-full flex-wrap items-center gap-1.5 rounded-3xl border border-transparent bg-input/50 px-2 py-1 transition-[color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/30"
      >
        {value.map((tag) => (
          <Combobox.Chip
            key={tag}
            className={cn(
              'flex h-6 items-center gap-1 rounded-full border bg-background pr-1 pl-2.5 text-xs font-medium outline-none focus:ring-2 focus:ring-ring',
              isMarked(tag) &&
                'border-transparent bg-status-progress text-status-progress-foreground',
            )}
          >
            {tag}
            <Combobox.ChipRemove
              aria-label={`Remove ${tag}`}
              className="flex size-5 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
            >
              <XIcon className="size-3" />
            </Combobox.ChipRemove>
          </Combobox.Chip>
        ))}
        <Combobox.Input
          id={id}
          placeholder={value.length === 0 ? placeholder : 'Add tag'}
          onKeyDown={(event) => {
            // With nothing in the list to pick, Enter adds the text.
            if (event.key === 'Enter' && suggestions.length === 0) {
              add([query]);
            }
          }}
          onBlur={() => {
            if (query.trim()) add([query]);
          }}
          className="h-7 min-w-24 flex-1 bg-transparent px-1 text-base outline-none placeholder:text-muted-foreground md:text-sm"
        />
      </Combobox.Chips>

      <Combobox.Portal>
        <Combobox.Positioner
          anchor={fieldRef}
          sideOffset={6}
          className="z-50 outline-none"
        >
          <Combobox.Popup className="max-h-(--available-height) w-(--anchor-width) overflow-y-auto rounded-2xl border bg-popover p-1.5 text-sm text-popover-foreground shadow-lg data-empty:hidden">
            <Combobox.List>
              {(tag: string) => (
                <Combobox.Item
                  key={tag}
                  value={tag}
                  className="flex min-h-9 cursor-default items-center justify-between gap-3 rounded-xl px-2.5 py-1.5 outline-none data-highlighted:bg-muted"
                >
                  {tag}
                  {isMarked(tag) && (
                    <span className="shrink-0 rounded-full bg-status-progress px-2 py-0.5 text-xs font-medium text-status-progress-foreground">
                      new tag
                    </span>
                  )}
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
