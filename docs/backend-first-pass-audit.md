# Backend audit — first pass

**Scope:** static inspection of selected files and migrations on `main`, as of 2026-12-01. This is not a full repository audit, runtime verification, or database penetration test.

## Evidence reviewed
- `src/lib/pedagogy.functions.ts`
- `src/lib/pedagogy-schemas.ts`
- `src/lib/pedagogy-queries.ts`
- `src/lib/queries.ts`
- `src/integrations/supabase/auth-middleware.ts`
- `src/integrations/supabase/client.server.ts`
- Migrations `0002`, `0005`, `0006`, `0008` (selected)

## Positive controls observed
- Server functions in the pedagogy flow use `requireSupabaseAuth`.
- Response grading and associated study records are coordinated in a database function; attempt IDs provide duplicate protection.
- Question catalog editorial access is role-checked; SQL policies restrict editorial operations to platform-owned rows.
- Publication guardrails require recorded review/source/right evidence (migration 0006).
- Answer key retrieval is delegated to a database function, not exposed in the regular catalog select list.
- Review completion uses a version condition, helping prevent concurrent stale updates.

## Risks / opportunities

### A — Unbounded multi-query data loading
`loadPedagogy()` issues parallel reads for questions, attempts, favorites, error notebook, cards, review history, edital items, and references. Several user-history/catalog reads have no explicit range, limit, or pagination. The response also uses `select('*')` on user-history tables.

**Risk:** latency, response size, client memory, and growth-related degradation. RLS scopes user-owned records, but it does not control response volume.

**Recommended remediation:** separate study aggregates from list endpoints; introduce bounded pagination and explicit column selections; fetch due-review counts and dashboard summaries through targeted queries; avoid sending full history to the browser unless needed.

### B — Service-function concentration
`pedagogy.functions.ts` combines catalog/editorial operations, answer submission, answer reveal, error-notebook writes, flashcard lifecycle, review settings, favorites, deletion, and source-registry import.

**Risk:** responsibilities, validation, and permission checks become harder to reason about and test independently.

**Recommended remediation:** split into server-function adapters by feature, keeping domain/service logic and repository/data access distinct. Refactor incrementally, preserving contracts.

### C — Data contract/schema drift potential
The Drizzle schema entrypoint is nearly empty while migrations and generated Supabase types represent the actual database. The migration system and type-generation workflow should be explicitly documented and reconciled before any schema ownership change.

**Risk:** developers may believe Drizzle is authoritative when migrations/types are maintained elsewhere.

**Recommended remediation:** document canonical schema workflow; avoid generating migrations from an incomplete schema; eventually reconcile schema representation.

### D — Static-review limits
The selected review did not exhaustively inspect every SQL policy, function, trigger, server route, CI job, or frontend data boundary. No runtime test, SQL execution, build, or lint was performed in this audit.

## Prioritized next actions
1. Implement bounded data contracts for pedagogy loading, with compatibility-conscious UI migration.
2. Split server-function modules by feature (catalog, attempts, errors, reviews, editorial).
3. Add focused tests for owner scope, idempotent attempts, answer-key gating, editorial transitions and stale review versions.
4. Audit every SQL SECURITY DEFINER function for authorization, search_path, grants and execution scope.
5. Establish a database migration/type/schema source-of-truth workflow.
6. Validate with local build, lint, tests and a disposable/controlled database environment before merging.

## Status
Audit documentation only. No application code, database migrations, or runtime behavior was changed by this audit.
