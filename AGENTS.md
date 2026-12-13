# PRF TÁTICO — Engineering Guide

This repository is developed and maintained independently. Do not rely on Lovable-specific tooling, gateways, editor behavior, or managed secrets.

## Product ownership and content model

- The platform owns and curates the shared educational catalog: contests, notices, syllabi, subjects, study materials, historical exams, official questions where redistribution/use is authorized, and platform-authored questions.
- Students are consumers of the study experience. Do not make student-created questions the primary source of the question bank or a prerequisite for studying.
- Optional private notes, annotations, bookmarks, and personal study records may belong to students, but they are distinct from the platform's editorial question catalog.
- AI-generated questions must be labeled as AI-generated, validated for structure, syllabus alignment, ambiguity, answer correctness, and source support, and reviewed before publication according to editorial policy.
- Never label an unverified question or answer as official. Preserve provenance, source URLs, rights/redistribution status, answer-key version, review status, and change history.
- Historical exams and questions must only be ingested, stored, or redistributed under documented legal/rights conditions. Public accessibility alone is not permission to republish.

## Working agreements

- Preserve published Git history. Prefer small, reviewable commits and feature branches.
- Do not claim a feature is implemented, tested, deployed, or synchronized without direct evidence.
- Never commit real environment files, access tokens, passwords, private keys, or service-role credentials.
- Keep `.env.example` limited to variable names and safe placeholders. Keep actual values in an ignored local `.env`.
- Do not modify generated files unless the task explicitly requires regenerating them with the project's documented generator.
- Before changing database schema, inspect existing migrations, RLS policies, triggers, and database functions. Add new migrations; do not rewrite applied migrations.
- Keep user-owned data protected by authenticated, owner-scoped database policies.
- Keep deterministic readiness, coverage, mastery, accuracy, and priority calculations in `src/lib/readiness-engine.ts`, with tests.
- Keep the multi-cycle edital model in `public.edital_references` (`cycle_type`: `historico` vs. `ciclo_futuro`), with items in `public.edital_items` and per-user tracking in `public.user_edital_progress`.
- Gate student operational views through the authenticated route boundary and verify server-side authorization for every data operation.
- Keep question grading and its attempt/error/session/progress writes in one authenticated database operation with an idempotent attempt ID.
- Keep the platform's shared question catalog separate from student-owned attempts, favorites, error notebooks, and study history. Apply appropriate editorial permissions to catalog writes and owner-scoped policies to personal records.
- Keep flashcard/review scheduling per user, with version-checked writes and the FSRS scheduler in `review-engine.ts`.
- Keep shared forms and study UI outside route files; use authenticated server functions and query loaders for data boundaries.

## Local development

1. Install the Node.js version compatible with the lockfile and project dependencies.
2. Install dependencies using the package manager represented by the committed lockfile.
3. Copy `.env.example` to `.env` and fill in local Supabase configuration.
4. Run the scripts declared in `package.json`.
5. Before merging, run build, lint, and tests where available and report exact results.

## Environment variables

The Supabase client currently reads `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and server-side `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY`. The project ID variables are retained as deployment metadata only unless code references them. Never use a Supabase service-role key in browser code.

## Independence boundary

Supabase is an external backend dependency, not a Lovable dependency. The project is not considered operationally independent until authentication, preview-specific storage, build configuration, environment setup, and deployment are validated without Lovable services.

## Supabase project of record

The application uses project `zysemzbkyxvyyeieemig` (named `PRF-TATICO`, us-west-2); see `src/integrations/supabase/public-config.ts`. A second project named `prf-tatico` (`wbvfdniykzhcvbwqpvlo`, sa-east-1) is not used by the application. Do not run migrations or publish content there.
