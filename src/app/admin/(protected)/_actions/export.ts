'use server';

import { getExportBundle } from '@/lib/content/transfer/queries';
import type { ExportBundle } from '@/lib/content/transfer/format';
import { exportScopeSchema } from '@/lib/content/transfer/schema';
import { fail, fromZodError, ok, type Result } from '@/lib/content/result';
import { requireAdmin } from '@/lib/supabase/require-admin';

// Only reads: the browser downloads the images and builds the .zip.
export async function exportEntries(
  input: unknown,
): Promise<Result<ExportBundle>> {
  const auth = await requireAdmin();
  if (!auth) return fail('Not authorized.');

  const parsed = exportScopeSchema.safeParse(input);
  if (!parsed.success) return fail(fromZodError(parsed.error));

  const bundle = await getExportBundle(auth.supabase, parsed.data);
  return bundle
    ? ok(bundle)
    : fail(`This ${parsed.data.kind} no longer exists or is hidden.`);
}
