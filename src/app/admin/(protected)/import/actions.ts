'use server';

import { fail, fromZodError, ok, type Result } from '@/lib/content/result';
import { checkImport } from '@/lib/content/transfer/check-import';
import type { ImportRow } from '@/lib/content/transfer/format';
import { importContentSchema } from '@/lib/content/transfer/schema';
import { requireAdmin } from '@/lib/supabase/require-admin';

// Only reads: says what an import would do.
export async function previewImport(
  input: unknown,
): Promise<Result<ImportRow[]>> {
  const auth = await requireAdmin();
  if (!auth) return fail('Not authorized.');

  const parsed = importContentSchema.safeParse(input);
  if (!parsed.success) return fail(fromZodError(parsed.error));

  return ok(await checkImport(auth.supabase, parsed.data));
}
