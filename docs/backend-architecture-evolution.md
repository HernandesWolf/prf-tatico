# Backend Architecture Evolution — PRF TÁTICO

Status: architecture baseline / implementation plan. Planned components are not claimed to exist.

## Baseline observed (2026-12-01)
- TanStack Start server functions with Zod and auth middleware; Supabase/PostgreSQL, RLS, RPC and additive SQL migrations.
- Pedagogy functions currently aggregate catalog loading, editorial permissions, answer submission/reveal, error notebook and FSRS reviews.
- `drizzle/schema.ts` is blank; SQL migrations currently serve as schema source of truth.
- Existing RPC transactions, version checks and editorial workflow must be preserved and audited.
- Selected Vitest tests exist; integration coverage of server/database paths needs assessment.
- `loadPedagogy` makes broad multi-query reads; pagination and bounded projections need review.

## Target modular monolith
```
src/server/
  core/ (safe errors, result conventions)
  auth/ (context, permission checks)
  modules/{contests,syllabus,questions,attempts,exams,planning,reviews,analytics,library,ai,editorial}/
  repositories/ (narrow server-side data access)
  services/ (cross-module orchestration)
  observability/ (structured logging, request correlation)
src/lib/ (client-safe code)
drizzle/migrations/ (additive SQL; preserve history)
```

## Rules
1. Server functions are transport adapters: auth, validation, service call, safe DTO.
2. Domain rules belong in pure logic or server-side services, not duplicated in UI.
3. Data access is server-side, narrow, typed and owner-scoped.
4. Authorization is checked server-side on every operation; RLS is defense-in-depth.
5. Shared editorial data is distinct from personal records and governed by role/state transitions.
6. Critical multi-record workflows use transaction/RPC and idempotency when needed.
7. Bounded reads, pagination, server filters and aggregates; avoid loading full histories.
8. Only additive migrations; never rewrite applied migrations or reset production data.
9. AI output is untrusted: validate, label, source, scope context, and editorially review before publication.
10. Provider keys are server-only; rate/usage limits and auditing for expensive operations.
11. No tokens, secrets, or sensitive user data in logs.
12. No claims of tests/build/deployment without evidence.

## Phases and exit criteria

### 0 — Inventory and baseline
Inventory migrations, schema, functions, triggers, RLS/grants, server functions, client-side DB usage, integrations and risks; map auth/ownership/read/write/RPC per operation; baseline typecheck, lint, tests, build and deployment migration state.
**Exit:** reviewed inventory/risk register and recorded checks.

### 1 — Core boundary
Create server-only module conventions, safe errors/DTOs, permission checks; extract attempts flow into adapter/service/repository; integration tests for auth, ownership, grading, retries/idempotency, atomic writes.
**Exit:** behavior preserved and verified.

### 2 — Pedagogy and review
Split catalog, attempts, error notebook, favorites and reviews; pagination/filtering; audit FSRS optimistic concurrency, validation, RPC and failures.

### 3 — Exams and answer keys
Audit sessions/documents/question links/versioned keys; exam lifecycle, timed attempts, scoring, annulments/rectifications and provenance/rights.

### 4 — Planning and analytics
Separate deterministic readiness calculations from recommendations; server-side aggregates and stable DTOs; test formulas and data completeness.

### 5 — AI mentor and question generation
Provider abstraction/fallback, retrieval scoped to user/edital, structured output validation, provenance, safety, evaluation, cost/rate limits and observability. AI questions remain drafts until review.

### 6 — Library/content ingestion
Controlled ingestion, metadata, provenance, rights, checksums and editorial states; no redistribution without documented permission.

### 7 — Operational hardening
Rate limiting, abuse protection, structured logs/correlation, monitoring, backup/restore procedures, migration CI, test environment, release gates, performance and secret/dependency scans.

## Audit checklist
- [ ] Explicit authentication/authorization per server function.
- [ ] Classified client DB access; sensitive writes routed server-side.
- [ ] RLS and policy combinations reviewed table-by-table.
- [ ] SECURITY DEFINER search_path, grants and authorization verified.
- [ ] RPC argument validation and retry semantics checked.
- [ ] Catalog reads paginated with safe projections.
- [ ] Error notebook ownership and affected-row checks.
- [ ] Review concurrency and scheduling state validated.
- [ ] Account deletion, cascade and storage cleanup verified.
- [ ] Secret/environment/logging review.
- [ ] Integration tests isolated from production.
- [ ] Schema tooling mismatch reconciled/documented.

This document is the roadmap, not completion evidence. Work each phase in reviewable changes with test evidence.
