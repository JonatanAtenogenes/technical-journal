-- A content image is referenced from MDX by its slot_key, so a content
-- image without one can never be rendered. Covers keep slot_key optional.
ALTER TABLE public.images
    ADD CONSTRAINT images_content_requires_slot_key_check
        CHECK (kind <> 'content' OR slot_key IS NOT NULL);