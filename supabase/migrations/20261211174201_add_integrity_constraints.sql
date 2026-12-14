-- Integrity rules that so far only lived in the app (Zod and form logic),
-- plus security hardening flagged on the baseline schema.
-- Data was checked beforehand: no existing row violates any of these.

------------------------------------------------------------------------
-- projects: integrity
------------------------------------------------------------------------

-- Same four values the admin's Zod schema accepts. Until now Zod was the
-- only barrier, so any other client could write an unknown status.
ALTER TABLE public.projects
    ADD CONSTRAINT projects_status_check
        CHECK (status IN ('completed', 'in-progress', 'paused', 'archived'));

-- Every project has a start year. The public adapters used to fall back
-- to the current year when it was missing, which hid the gap.
ALTER TABLE public.projects
    ALTER COLUMN start_year SET NOT NULL;

ALTER TABLE public.projects
    ADD CONSTRAINT projects_years_check
        CHECK (end_year IS NULL OR end_year >= start_year);

-- A part number only means something inside a series. A plain CHECK is
-- enough here; no trigger needed.
ALTER TABLE public.projects
    ADD CONSTRAINT projects_part_number_requires_series_check
        CHECK (part_number IS NULL OR series_id IS NOT NULL);

-- Part numbers are unique within a series among visible projects only:
-- hiding a part and creating a replacement with the same number must
-- work, while restoring the old one next to it must fail.
CREATE UNIQUE INDEX projects_series_part_number_active_key
    ON public.projects (series_id, part_number)
    WHERE deleted_at IS NULL
    AND series_id IS NOT NULL
    AND part_number IS NOT NULL;

------------------------------------------------------------------------
-- Functions: fixed search_path (Supabase linter: function_search_path_mutable)
------------------------------------------------------------------------

-- Only calls now(), which lives in pg_catalog and is always resolvable.
ALTER FUNCTION public.set_updated_at() SET search_path = '';

-- Same body as before, with the table schema-qualified so it doesn't
-- depend on the caller's search_path.
CREATE OR REPLACE FUNCTION public.cascade_series_soft_delete()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SET search_path = ''
  AS $function$
BEGIN
  IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL THEN
UPDATE public.projects
SET deleted_at = NEW.deleted_at
WHERE series_id = NEW.id
  AND deleted_at IS NULL;
END IF;

RETURN NEW;
END;
$function$;

------------------------------------------------------------------------
-- Table privileges: defense in depth on top of RLS
------------------------------------------------------------------------

-- Anonymous visitors only ever read. RLS already blocks their writes,
-- but without the privilege a misconfigured policy can't open a hole.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE
    ON public.projects, public.project_i18n,
    public.series, public.series_i18n, public.images
    FROM anon;

-- TRUNCATE bypasses RLS entirely and the admin never uses it.
REVOKE TRUNCATE
    ON public.projects, public.project_i18n,
    public.series, public.series_i18n, public.images
    FROM authenticated;