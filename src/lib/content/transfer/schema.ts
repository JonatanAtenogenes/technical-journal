import { z } from 'zod';

// What to export: everything, a series with its parts, or one project.
export const exportScopeSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('all') }),
  z.object({ kind: z.literal('series'), slug: z.string().min(1) }),
  z.object({ kind: z.literal('project'), slug: z.string().min(1) }),
]);

export type ExportScope = z.infer<typeof exportScopeSchema>;
