import type { z } from 'zod';

// What a write returns. Server actions send it back to the admin forms,
// which already read `success` and `error`.
export type Result<T = void> =
  { success: true; data: T } | { success: false; error: string };

export function ok<T>(data: T): { success: true; data: T } {
  return { success: true, data };
}

export function fail(error: string): { success: false; error: string } {
  return { success: false, error };
}

// The form shows one message at a time; the first issue is the one the
// author has to fix first. The path says which field it is.
export function fromZodError(error: z.ZodError): string {
  const issue = error.issues[0];
  return issue.path.length > 0
    ? `${issue.path.join('.')}: ${issue.message}`
    : issue.message;
}

// Constraint names from supabase/migrations. Postgres includes the name in
// the error message, which tells apart errors that share a code: a 23505
// can be a repeated slug or a repeated part number.
const CONSTRAINT_MESSAGES: Record<string, string> = {
  projects_slug_key:
    'A project with this slug already exists. It may be a hidden one.',
  projects_series_part_number_active_key:
    'This series already has a visible part with that number.',
  projects_years_check: "End year can't be before start year.",
  projects_part_number_requires_series_check: 'A part number needs a series.',
  series_slug_key:
    'A series with this slug already exists. It may be a hidden one.',
  images_project_slot_key_unique:
    'This project already has an image with that slot.',
};

export function fromDatabaseError(error: {
  code?: string;
  message: string;
}): string {
  for (const [constraint, message] of Object.entries(CONSTRAINT_MESSAGES)) {
    if (error.message.includes(`"${constraint}"`)) return message;
  }

  // Raised by save_project / save_series for a missing or hidden row.
  if (error.code === 'P0002') {
    return 'It no longer exists or was hidden. Reload the page.';
  }

  return error.message;
}
