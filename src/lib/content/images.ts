// slot_key is nullable in the images table because covers don't use it,
// but images_content_requires_slot_key_check guarantees it for content
// images. Postgres knows that; the generated types can't, so this guard
// carries the guarantee into TypeScript after a `kind = 'content'` query.
export function hasSlotKey<T extends { slot_key: string | null }>(
  image: T,
): image is T & { slot_key: string } {
  return image.slot_key !== null;
}
