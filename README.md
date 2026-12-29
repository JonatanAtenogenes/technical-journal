# Technical Journal

> A bilingual platform for documenting software and data projects as long-form technical case studies.

**Live:** https://technical-journal.onrender.com

## Why it exists

A portfolio answers _what did you build?_ This journal answers the question that matters more to engineers and technical
recruiters: **how was it built, and why were those decisions made?**

Each case study documents the problem, context, architecture, implementation, trade-offs and lessons learned — including
what didn't work the first time. The journal complements the [main portfolio](https://jonatan-portfolio.onrender.com)
(Astro): the portfolio is the entry point, the journal is the depth.

The platform's own evolution is documented as a six-part series inside the journal itself.

## Principles

- **Content first.** The interface exists to support reading, not to decorate it.
- **Documentation-style navigation.** Closer to Vercel, GitHub or Stripe docs than to a blog.
- **Incremental architecture.** Abstractions are introduced only after a real problem proves they're needed.
- **Every feature must help explain a project better.** If it doesn't, it probably doesn't belong here.

## Tech stack

| Area         | Tools                                                                   |
|--------------|-------------------------------------------------------------------------|
| Framework    | Next.js 16 (App Router, Turbopack), React 19, TypeScript                |
| Styling      | Tailwind CSS v4, shadcn/ui on Base UI, next-themes                      |
| Content      | MDX via `next-mdx-remote/rsc`, remark-gfm, rehype-slug, Expressive Code |
| i18n         | next-intl (English and Spanish)                                         |
| Data         | Supabase — Postgres, Auth, Storage, Row Level Security                  |
| Validation   | Zod                                                                     |
| Admin editor | CodeMirror with live MDX preview                                        |
| Hosting      | Render (Web Service)                                                    |

## Architecture

```
Admin panel (/admin)  ──writes──▶  Supabase (Postgres + Storage)  ──reads──▶  Public site (/en, /es)
  Server Actions + Zod              RLS: public read, admin write              Server Components + MDX
```

- **Content lives in Supabase**, not in the repository. Projects, series and images are created and edited from the
  admin panel without a code change.
- **Bilingual data model.** Locale-independent data (`projects`, `series`) is separated from translated data
  (`project_i18n`, `series_i18n`), one row per locale. Every project and series requires both languages.
- **Soft delete.** Hiding a project or series sets `deleted_at`; hiding a series also hides its active projects through
  a database trigger.
- **Images** are stored in Supabase Storage. Content images are referenced from MDX with `<ProjectImage slot="..." />`.
- **Security.** RLS allows public reads of visible rows and restricts writes to the admin (`public.is_admin()`). Every
  Server Action verifies the session and admin role with `requireAdmin()`.
- **Two Supabase clients.** A cookie-aware client for the admin, and a cookie-free client for public reads, so public
  pages don't depend on a session.
- **Content layer.** Pages don't query Supabase directly. Each entity has a `queries.ts` (the selects, typed from the
  database) and a `mappers.ts` (rows into the shapes pages and forms use) under `src/lib/content/`.

## Project structure

```
src/
├── app/
│   ├── [locale]/          # Public site: home, projects/[slug], series/[slug]
│   └── admin/             # Admin panel: projects, series and their images (pages and Server Actions)
├── components/            # Case study, home, MDX and shared UI components
├── i18n/                  # next-intl routing and request config
├── lib/
│   ├── content/           # Database types, Zod schemas, queries and mappers
│   │   ├── projects/      # constants, schema, queries, mappers
│   │   ├── series/        # schema, queries, mappers
│   │   └── images/        # constants, schema, queries, commands
│   └── supabase/          # Clients (server, static, browser), storage helpers, requireAdmin
├── messages/              # UI translations (en.json, es.json)
└── proxy.ts               # Locale routing + admin session protection
```

## Getting started

**Requirements:** Node.js 22, pnpm 12 (pinned in `package.json`), and a Supabase project with the schema applied.

```bash
pnpm install
cp .env.example .env.local   # then fill in your Supabase URL and publishable key
pnpm dev
```

| Script       | Description                                                |
|--------------|------------------------------------------------------------|
| `pnpm dev`   | Start the development server                               |
| `pnpm build` | Production build (queries Supabase to pre-generate routes) |
| `pnpm start` | Serve the production build                                 |
| `pnpm lint`  | Run ESLint                                                 |

> The build reads from Supabase, so the environment variables must be available wherever `pnpm build` runs (locally, in
> CI and on Render).

## Deployment

Deployed on Render as a **Web Service** (free plan), auto-deploying on every push to `main`.

- Build: `pnpm install --frozen-lockfile; pnpm run build`
- Start: `pnpm run start`
- Environment: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

## Database

The schema lives in `supabase/migrations/` and is managed with the Supabase CLI (installed as a dev dependency). The
first migration is a baseline pulled from production; later ones add changes on top.

```bash
pnpm exec supabase login
pnpm exec supabase link --project-ref <project-ref>

# Create a migration, write the SQL, then preview and apply it
pnpm exec supabase migration new <name>
pnpm exec supabase db push --remote --dry-run
pnpm exec supabase db push --remote

# Regenerate TypeScript types after every schema change
pnpm db:types
```

Commands that target the hosted project need `--remote`; without it the CLI expects a local stack. Migrations are
applied manually, not from CI.

## Status

The platform is live and in active development. Known work in progress includes making public routes fully static with
on-demand revalidation, a CI pipeline, database migrations in the repository, and a JSON import for the admin panel.

## License

To be defined.