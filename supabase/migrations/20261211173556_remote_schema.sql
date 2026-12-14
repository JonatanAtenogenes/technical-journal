SET local check_function_bodies = off;

CREATE TABLE "public"."images" (
  "id"           uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "storage_path" text                     NOT NULL,
  "alt"          jsonb                    NOT NULL DEFAULT '{}'::jsonb,
  "caption"      jsonb,
  "width"        integer,
  "height"       integer,
  "kind"         text                     NOT NULL,
  "project_id"   uuid,
  "slot_key"     text,
  "position"     integer,
  "created_at"   timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "images_kind_check" CHECK ((kind = ANY (ARRAY['cover'::text, 'content'::text]))),
  CONSTRAINT "images_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."images"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."project_i18n" (
  "id"          uuid  NOT NULL DEFAULT gen_random_uuid(),
  "project_id"  uuid  NOT NULL,
  "locale"      text  NOT NULL,
  "title"       text  NOT NULL,
  "description" text  NOT NULL,
  "category"    text,
  "part_tags"   jsonb NOT NULL DEFAULT '[]'::jsonb,
  "mdx_content" text  NOT NULL,
  CONSTRAINT "project_i18n_locale_check" CHECK ((locale = ANY (ARRAY['en'::text, 'es'::text]))),
  CONSTRAINT "project_i18n_pkey" PRIMARY KEY (id),
  CONSTRAINT "project_i18n_project_id_locale_key" UNIQUE (project_id, LOCALE)
);

ALTER TABLE "public"."project_i18n"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."projects" (
  "id"             uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "slug"           text                     NOT NULL,
  "series_id"      uuid,
  "part_number"    integer,
  "status"         text                     NOT NULL,
  "start_year"     integer,
  "tags"           jsonb                    NOT NULL DEFAULT '[]'::jsonb,
  "links"          jsonb                    NOT NULL DEFAULT '[]'::jsonb,
  "cover_image_id" uuid,
  "deleted_at"     timestamp with time zone,
  "created_at"     timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"     timestamp with time zone NOT NULL DEFAULT now(),
  "end_year"       integer,
  CONSTRAINT "projects_pkey" PRIMARY KEY (id),
  CONSTRAINT "projects_slug_key" UNIQUE (slug)
);

ALTER TABLE "public"."projects"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."series_i18n" (
  "id"          uuid NOT NULL DEFAULT gen_random_uuid(),
  "series_id"   uuid NOT NULL,
  "locale"      text NOT NULL,
  "title"       text NOT NULL,
  "description" text NOT NULL,
  CONSTRAINT "series_i18n_locale_check" CHECK ((locale = ANY (ARRAY['en'::text, 'es'::text]))),
  CONSTRAINT "series_i18n_pkey" PRIMARY KEY (id),
  CONSTRAINT "series_i18n_series_id_locale_key" UNIQUE (series_id, LOCALE)
);

ALTER TABLE "public"."series_i18n"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."series" (
  "id"             uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "slug"           text                     NOT NULL,
  "tags"           jsonb                    NOT NULL DEFAULT '[]'::jsonb,
  "cover_image_id" uuid,
  "deleted_at"     timestamp with time zone,
  "created_at"     timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"     timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "series_pkey" PRIMARY KEY (id),
  CONSTRAINT "series_slug_key" UNIQUE (slug)
);

ALTER TABLE "public"."series"
  ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.cascade_series_soft_delete()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  AS $function$
BEGIN
  IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL THEN
    UPDATE projects
    SET deleted_at = NEW.deleted_at
    WHERE series_id = NEW.id
      AND deleted_at IS NULL;
  END IF;

  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.is_admin()
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SET search_path TO ''
  AS $function$
  select coalesce(
    (select auth.uid()) = '9297859a-9ec7-405a-9d09-3bb59046775b'::uuid,
    false
  );
$function$;

CREATE OR REPLACE FUNCTION public.set_updated_at()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$;

ALTER TABLE "public"."projects"
  ADD CONSTRAINT "fk_projects_cover_image" FOREIGN KEY (cover_image_id) REFERENCES public.images(id) ON DELETE SET NULL;

ALTER TABLE "public"."images"
  ADD CONSTRAINT "images_project_id_fkey" FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE;

ALTER TABLE "public"."project_i18n"
  ADD CONSTRAINT "project_i18n_project_id_fkey" FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE;

ALTER TABLE "public"."series"
  ADD CONSTRAINT "fk_series_cover_image" FOREIGN KEY (cover_image_id) REFERENCES public.images(id) ON DELETE SET NULL;

ALTER TABLE "public"."projects"
  ADD CONSTRAINT "projects_series_id_fkey" FOREIGN KEY (series_id) REFERENCES public.series(id) ON DELETE SET NULL;

ALTER TABLE "public"."series_i18n"
  ADD CONSTRAINT "series_i18n_series_id_fkey" FOREIGN KEY (series_id) REFERENCES public.series(id) ON DELETE CASCADE;

CREATE INDEX idx_images_project_id ON public.images USING btree (project_id)
  WHERE (kind = 'content'::text);

CREATE INDEX idx_project_i18n_project_locale ON public.project_i18n USING btree (project_id, LOCALE);

CREATE INDEX idx_projects_active ON public.projects USING btree (slug)
  WHERE (deleted_at IS NULL);

CREATE INDEX idx_projects_series_id ON public.projects USING btree (series_id, part_number);

CREATE INDEX idx_series_active ON public.series USING btree (slug)
  WHERE (deleted_at IS NULL);

CREATE INDEX idx_series_i18n_series_locale ON public.series_i18n USING btree (series_id, LOCALE);

CREATE UNIQUE INDEX images_project_slot_key_unique ON public.images USING btree (project_id, slot_key)
  WHERE (kind = 'content'::text);

CREATE TRIGGER trg_projects_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_cascade_series_soft_delete
  AFTER UPDATE OF deleted_at ON public.series
  FOR EACH ROW
  EXECUTE FUNCTION public.cascade_series_soft_delete();

CREATE TRIGGER trg_series_updated_at
  BEFORE UPDATE ON public.series
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE POLICY "images_admin_all" ON "public"."images"
  FOR ALL
  TO "authenticated"
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "images_public_read" ON "public"."images"
  FOR SELECT
  TO "anon", "authenticated"
  USING ((((kind = 'content'::text) AND (EXISTS ( SELECT 1
   FROM public.projects p
  WHERE ((p.id = images.project_id) AND (p.deleted_at IS NULL))))) OR ((kind = 'cover'::text) AND ((EXISTS ( SELECT 1
   FROM public.projects p
  WHERE ((p.cover_image_id = images.id) AND (p.deleted_at IS NULL)))) OR (EXISTS ( SELECT 1
   FROM public.series s
  WHERE ((s.cover_image_id = images.id) AND (s.deleted_at IS NULL))))))));

CREATE POLICY "project_i18n_admin_all" ON "public"."project_i18n"
  FOR ALL
  TO "authenticated"
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "project_i18n_public_read" ON "public"."project_i18n"
  FOR SELECT
  TO "anon", "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM public.projects p
  WHERE ((p.id = project_i18n.project_id) AND (p.deleted_at IS NULL)))));

CREATE POLICY "projects_admin_all" ON "public"."projects"
  FOR ALL
  TO "authenticated"
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "projects_public_read" ON "public"."projects"
  FOR SELECT
  TO "anon", "authenticated"
  USING ((deleted_at IS NULL));

CREATE POLICY "series_admin_all" ON "public"."series"
  FOR ALL
  TO "authenticated"
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "series_public_read" ON "public"."series"
  FOR SELECT
  TO "anon", "authenticated"
  USING ((deleted_at IS NULL));

CREATE POLICY "series_i18n_admin_all" ON "public"."series_i18n"
  FOR ALL
  TO "authenticated"
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "series_i18n_public_read" ON "public"."series_i18n"
  FOR SELECT
  TO "anon", "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM public.series s
  WHERE ((s.id = series_i18n.series_id) AND (s.deleted_at IS NULL)))));

CREATE POLICY "project_images_admin_all" ON "storage"."objects"
  FOR ALL
  TO "authenticated"
  USING (((bucket_id = 'project-images'::text) AND public.is_admin()))
  WITH CHECK (((bucket_id = 'project-images'::text) AND public.is_admin()));

GRANT EXECUTE ON FUNCTION "public"."cascade_series_soft_delete"() TO PUBLIC, "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."cascade_series_soft_delete"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."cascade_series_soft_delete"() TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."cascade_series_soft_delete"() TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."is_admin"() TO PUBLIC, "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."is_admin"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."is_admin"() TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."is_admin"() TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."set_updated_at"() TO PUBLIC, "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."set_updated_at"() FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."set_updated_at"() TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."set_updated_at"() TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."images" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."images" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."images" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."images" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."project_i18n" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."project_i18n" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."project_i18n" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."project_i18n" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."projects" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."projects" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."projects" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."projects" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."series" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."series" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."series" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."series" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."series_i18n" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."series_i18n" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."series_i18n" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."series_i18n" TO "service_role";

