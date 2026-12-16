// Turns a Supabase error into a thrown Error with context. Reads must fail
// loudly: at build time a swallowed error produces a "successful" deploy of
// an empty site, and in the admin it shows a form with missing data.
export function throwQueryError(
  context: string,
  error: { message: string },
): never {
  throw new Error(`${context}: ${error.message}`);
}
