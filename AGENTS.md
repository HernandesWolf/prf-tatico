# PRF TÁTICO — Engineering Guide

This repository is developed and maintained independently. Do not rely on Lovable-specific tooling, gateways, editor behavior, or managed secrets.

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
- Use the FSRS scheduler in `review-engine.ts` with per-user settings and version-checked writes.
- Store candidate-authored questions and cards behind owner-scoped policies. Never seed purported historical questions without an authorized source.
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
