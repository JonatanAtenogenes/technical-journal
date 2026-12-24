// URL-safe slug for a tag: lowercase, spaces, dots and slashes become
// dashes, anything else is dropped. ".NET" → "net", "Next.js" →
// "next-js", "shadcn/ui" → "shadcn-ui", "AI-assisted development" →
// "ai-assisted-development".
export function toTagSlug(tag: string): string {
  return tag
    .toLowerCase()
    .replace(/[\s./]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}
