import { getImageSlots } from '@/lib/mdx/image-slots';
import type { FormLocale } from './form-values';

// An image the text asks for, and the languages that use it.
export type SlotUse = { slot: string; languages: FormLocale[] };

// Images both bodies use, in reading order and without repeats. Usually
// both use the same ones; when they don't, the English order goes first.
export function getSlotUses(en: string, es: string): SlotUse[] {
  const uses = new Map<string, FormLocale[]>();
  for (const slot of getImageSlots(en)) uses.set(slot, ['en']);
  for (const slot of getImageSlots(es)) {
    uses.set(slot, [...(uses.get(slot) ?? []), 'es']);
  }
  return [...uses].map(([slot, languages]) => ({ slot, languages }));
}
