-- Restoring and permanently deleting hidden entries. Each operation is a
-- single transaction, so a failure never leaves an entry half done.
--
-- SECURITY INVOKER (the default): RLS applies as it does to direct writes.

------------------------------------------------------------------------
-- Restoring a series
------------------------------------------------------------------------

-- Hiding a series gives its visible parts the same deleted_at. Restoring
-- it now brings back exactly those: a part hidden on its own has another
-- date and stays hidden. The existing trigger already calls this function.
CREATE OR REPLACE FUNCTION public.cascade_series_soft_delete()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL THEN
UPDATE public.projects
SET deleted_at = NEW.deleted_at
WHERE series_id = NEW.id
  AND deleted_at IS NULL;
ELSIF OLD.deleted_at IS NOT NULL AND NEW.deleted_at IS NULL THEN
UPDATE public.projects
SET deleted_at = NULL
WHERE series_id = NEW.id
  AND deleted_at = OLD.deleted_at;
END IF;

RETURN NEW;
END;
$$;

------------------------------------------------------------------------
-- Deleting for good
------------------------------------------------------------------------

-- Deletes a hidden project with its translations and images. Returns the
-- storage paths of those images: Storage can't join the transaction, so
-- the app removes the files afterwards.
CREATE OR REPLACE FUNCTION public.delete_hidden_project(p_id uuid)
RETURNS text[]
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
v_cover_id uuid;
  v_paths text[];
BEGIN
  -- FOR UPDATE: nobody can restore it while it's being deleted.
SELECT cover_image_id INTO v_cover_id
FROM public.projects
WHERE id = p_id
  AND deleted_at IS NOT NULL
    FOR UPDATE;

IF NOT FOUND THEN
    RAISE EXCEPTION 'Hidden project % not found', p_id
      USING ERRCODE = 'no_data_found';
END IF;

  -- The cover has no project_id, so the foreign key wouldn't delete it.
WITH removed AS (
DELETE FROM public.images
WHERE project_id = p_id
   OR id = v_cover_id
    RETURNING storage_path
  )
SELECT COALESCE(array_agg(storage_path), '{}') INTO v_paths
FROM removed;

-- Its translations go with it (ON DELETE CASCADE).
DELETE FROM public.projects WHERE id = p_id;

RETURN v_paths;
END;
$$;

-- Deletes a hidden series with all its parts. The parts can't outlive it:
-- projects_part_number_requires_series_check rejects a numbered part
-- without a series.
CREATE OR REPLACE FUNCTION public.delete_hidden_series(p_id uuid)
RETURNS text[]
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
v_cover_id uuid;
  v_part_id uuid;
  v_paths text[];
BEGIN
SELECT cover_image_id INTO v_cover_id
FROM public.series
WHERE id = p_id
  AND deleted_at IS NOT NULL
    FOR UPDATE;

IF NOT FOUND THEN
    RAISE EXCEPTION 'Hidden series % not found', p_id
      USING ERRCODE = 'no_data_found';
END IF;

WITH removed AS (
DELETE FROM public.images
WHERE id = v_cover_id
    RETURNING storage_path
  )
SELECT COALESCE(array_agg(storage_path), '{}') INTO v_paths
FROM removed;

-- A visible part makes this fail, and nothing is deleted.
FOR v_part_id IN
SELECT id FROM public.projects WHERE series_id = p_id
    LOOP
    v_paths := v_paths || public.delete_hidden_project(v_part_id);
END LOOP;

DELETE FROM public.series WHERE id = p_id;

RETURN v_paths;
END;
$$;

-- Same as the save functions: only the signed-in admin calls them.
REVOKE EXECUTE ON FUNCTION public.delete_hidden_project(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.delete_hidden_series(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_hidden_project(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_hidden_series(uuid) TO authenticated;