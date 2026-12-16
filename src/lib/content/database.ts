import type { Database as GeneratedDatabase } from './database.types';
import type { routing } from '@/i18n/routing';
import type { ProjectLink, ProjectStatus } from '@/lib/types/project';

// The generator can't infer jsonb shapes or CHECK enums, so it emits
// `Json` and `string` for them. This file narrows those columns to the
// shapes the app actually writes. The admin validates every write with
// Zod and anon has no write grants, so the narrowing is trusted on read.

export type Locale = (typeof routing.locales)[number];
export type ImageKind = 'cover' | 'content';
export type LocalizedText = Partial<Record<Locale, string>>;

type GeneratedTables = GeneratedDatabase['public']['Tables'];

// Homomorphic mapped type: replaces only the listed columns and keeps
// each property's optional modifier, so Insert/Update stay correct.
type Override<T, U> = { [K in keyof T]: K extends keyof U ? U[K] : T[K] };

type OverrideTable<Name extends keyof GeneratedTables, Columns> = {
  Row: Override<GeneratedTables[Name]['Row'], Columns>;
  Insert: Override<GeneratedTables[Name]['Insert'], Columns>;
  Update: Override<GeneratedTables[Name]['Update'], Columns>;
  Relationships: GeneratedTables[Name]['Relationships'];
};

type Tables = {
  projects: OverrideTable<
    'projects',
    { status: ProjectStatus; tags: string[]; links: ProjectLink[] }
  >;
  project_i18n: OverrideTable<
    'project_i18n',
    { locale: Locale; part_tags: string[] }
  >;
  series: OverrideTable<'series', { tags: string[] }>;
  series_i18n: OverrideTable<'series_i18n', { locale: Locale }>;
  images: OverrideTable<
    'images',
    { kind: ImageKind; alt: LocalizedText; caption: LocalizedText | null }
  >;
};

export type Database = Omit<GeneratedDatabase, 'public'> & {
  public: Omit<GeneratedDatabase['public'], 'Tables'> & { Tables: Tables };
};

// Row type of a table after the overrides above. Mappers declare the
// columns they read with Pick<TableRow<...>, ...>, so a column type change
// in the database flows into them.
export type TableRow<Name extends keyof Tables> = Tables[Name]['Row'];
