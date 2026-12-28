import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';

// Storage can be full or blocked by the browser. The form then works the
// same, only without a draft.
function readDraft(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeDraft(key: string, draft: string | null) {
  try {
    if (draft === null) window.sessionStorage.removeItem(key);
    else window.sessionStorage.setItem(key, draft);
  } catch {
    // Nothing to do: see above.
  }
}

// A draft counts only if it has every field of the form: one written by an
// older version of the page could be missing some.
function parseDraft<T extends object>(draft: string | null, saved: T) {
  if (!draft) return null;
  try {
    const values = JSON.parse(draft) as T;
    return Object.keys(saved).every((key) => key in values) ? values : null;
  } catch {
    return null;
  }
}

// Only this form writes its draft, so there is nothing to listen to.
const subscribe = () => () => {};

// Reads the draft the first time it's asked for and keeps that answer:
// what the previous visit left, whatever this one writes later.
function createDraftReader(key: string) {
  let draft: string | null | undefined;
  return () => {
    if (draft === undefined) draft = readDraft(key);
    return draft;
  };
}

// The values of the form, with every change kept in the tab until it's
// saved. A reload or the back gesture can't be stopped reliably, so
// instead of only warning, what was written is there on the way back.
//
// What the form shows, in order: what was edited since the page opened,
// the draft of a previous visit, or the saved values.
export function useFormDraft<T extends object>(key: string, saved: T) {
  const [edited, setEdited] = useState<T | null>(null);

  // null on the server and while hydrating: the draft only exists in the
  // browser, and reading it earlier would not match the server's HTML.
  const [readPreviousDraft] = useState(() => createDraftReader(key));
  const stored = useSyncExternalStore(subscribe, readPreviousDraft, () => null);
  // saved only lends its keys, which never change.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const draft = useMemo(() => parseDraft(stored, saved), [stored]);

  const values = edited ?? draft ?? saved;
  const isDirty = JSON.stringify(values) !== JSON.stringify(saved);

  // Only after an edit: on the way in, the draft must not be erased.
  useEffect(() => {
    if (edited) writeDraft(key, isDirty ? JSON.stringify(edited) : null);
  }, [key, edited, isDirty]);

  // Closing the tab does erase the draft, so the browser asks first.
  useEffect(() => {
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isDirty]);

  return {
    values,
    setValues: setEdited,
    isDirty,
    // The draft of a previous visit is showing, untouched so far.
    isRestored: edited === null && draft !== null && isDirty,
    // Both write now, without waiting for the effect: the page may be
    // about to change.
    clearDraft: () => writeDraft(key, null),
    keepDraft: () => writeDraft(key, JSON.stringify(values)),
  };
}
