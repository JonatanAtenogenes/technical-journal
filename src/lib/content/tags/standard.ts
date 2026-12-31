import { toTagSlug } from './slug';

// Topics a tag can name besides technologies. A closed list: adding one
// is a decision, written down in the entry guide (section 4.4).
export const TAG_TOPICS = [
  'AI-assisted development',
  'Data Analysis',
  'Data Modeling',
  'Local-First',
  'Networking',
  'Software Architecture',
  'Testing',
  'UI Design',
] as const;

// What makes two tags the same one: "nextjs", "next js" and "Next.js" are.
// Looser than the slug on purpose. Two spellings with one slug break the
// build of the public site, and the rest would still split its readings.
export function toTagKey(tag: string): string {
  return toTagSlug(tag).replaceAll('-', '');
}

// Adds tags to a list, skipping empty ones and the ones already there. A
// known tag is added with the spelling already in use.
export function addTags(
  current: string[],
  typed: string[],
  knownTags: string[],
): string[] {
  const result = [...current];
  for (const text of typed) {
    const key = toTagKey(text);
    if (key && !result.some((tag) => toTagKey(tag) === key)) {
      const known = knownTags.find((tag) => toTagKey(tag) === key);
      result.push(known ?? text.trim());
    }
  }
  return result;
}

// Tags to offer for what's being typed: the ones that start with it first,
// then the ones that contain it. Those already added are left out.
export function suggestTags(
  query: string,
  added: string[],
  knownTags: string[],
): string[] {
  const text = toTagKey(query);
  const addedKeys = new Set(added.map(toTagKey));
  const matches = knownTags.filter((tag) => {
    const key = toTagKey(tag);
    return !addedKeys.has(key) && key.includes(text);
  });

  return [
    ...matches.filter((tag) => toTagKey(tag).startsWith(text)),
    ...matches.filter((tag) => !toTagKey(tag).startsWith(text)),
  ];
}
