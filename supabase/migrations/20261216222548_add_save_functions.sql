-- Atomic saves for the admin forms. Each function writes the main row and
-- both translations in a single transaction: if any statement fails, none
-- of them is kept. Before this, the app did two separate writes and undid
-- the first one by hand when the second failed.
--
-- SECURITY INVOKER: the function runs with the caller's permissions, so the
-- RLS policies (public.is_admin()) apply exactly as they do to direct
-- writes. Validation stays in Zod; the table constraints still apply here.
--
-- Optional parameters go last with DEFAULT NULL, so the generated
-- TypeScript types mark them as optional instead of non-nullable.

CREATE OR REPLACE FUNCTION public.save_project(
    p_slug text,
    p_status text,
    p_start_year integer,
    p_tags jsonb,
    p_links jsonb,
    p_translations jsonb,
    p_id uuid DEFAULT NULL,
    p_end_year integer DEFAULT NULL,
    p_series_id uuid DEFAULT NULL,
    p_part_number integer DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
v_id uuid;
BEGIN
    IF p_id IS NULL THEN
        INSERT INTO public.projects
            (slug, status, start_year, end_year, series_id, part_number, tags, links)
        VALUES
            (p_slug, p_status, p_start_year, p_end_year, p_series_id, p_part_number, p_tags, p_links)
        RETURNING id INTO v_id;
ELSE
UPDATE public.projects
SET slug = p_slug,
    status = p_status,
    start_year = p_start_year,
    end_year = p_end_year,
    series_id = p_series_id,
    part_number = p_part_number,
    tags = p_tags,
    links = p_links
WHERE id = p_id
  AND deleted_at IS NULL
    RETURNING id INTO v_id;

IF v_id IS NULL THEN
            RAISE EXCEPTION 'Project % not found', p_id
                USING ERRCODE = 'no_data_found';
END IF;
END IF;

    -- One row per locale; ON CONFLICT turns it into an update when editing.
INSERT INTO public.project_i18n
(project_id, locale, title, description, category, part_tags, mdx_content)
SELECT v_id, t.locale, t.title, t.description, t.category,
       COALESCE(t.part_tags, '[]'::jsonb), t.mdx_content
FROM jsonb_to_recordset(p_translations) AS t(
                                             locale text,
                                             title text,
                                             description text,
                                             category text,
                                             part_tags jsonb,
                                             mdx_content text
    )
    ON CONFLICT (project_id, locale) DO UPDATE
                                            SET title = EXCLUDED.title,
                                            description = EXCLUDED.description,
                                            category = EXCLUDED.category,
                                            part_tags = EXCLUDED.part_tags,
                                            mdx_content = EXCLUDED.mdx_content;

RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.save_series(
    p_slug text,
    p_tags jsonb,
    p_translations jsonb,
    p_id uuid DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
v_id uuid;
BEGIN
    IF p_id IS NULL THEN
        INSERT INTO public.series (slug, tags)
        VALUES (p_slug, p_tags)
        RETURNING id INTO v_id;
ELSE
UPDATE public.series
SET slug = p_slug,
    tags = p_tags
WHERE id = p_id
  AND deleted_at IS NULL
    RETURNING id INTO v_id;

IF v_id IS NULL THEN
            RAISE EXCEPTION 'Series % not found', p_id
                USING ERRCODE = 'no_data_found';
END IF;
END IF;

INSERT INTO public.series_i18n (series_id, locale, title, description)
SELECT v_id, t.locale, t.title, t.description
FROM jsonb_to_recordset(p_translations) AS t(
                                             locale text,
                                             title text,
                                             description text
    )
    ON CONFLICT (series_id, locale) DO UPDATE
                                           SET title = EXCLUDED.title,
                                           description = EXCLUDED.description;

RETURN v_id;
END;
$$;

-- New functions are executable by PUBLIC by default. Only the signed-in
-- admin calls them, and RLS would reject anyone else anyway; revoking
-- keeps anon from reaching them at all.
REVOKE EXECUTE ON FUNCTION public.save_project(text, text, integer, jsonb, jsonb, jsonb, uuid, integer, uuid, integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.save_series(text, jsonb, jsonb, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_project(text, text, integer, jsonb, jsonb, jsonb, uuid, integer, uuid, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.save_series(text, jsonb, jsonb, uuid) TO authenticated;