# Pedagogy Read Models — Implementation Plan

Status: implementation in progress. PR A now has an initial PostgreSQL aggregate RPC, supporting indexes, and SQL regression coverage. Pagination and consumer migration are still pending.

## Observed problem

`loadPedagogy()` currently loads eight datasets in one request and returns full arrays to the browser:

- `practice_questions`: shared question catalog; ordered by `created_at`, with no range.
- `question_attempts`: personal answer history; `select('*')`, no range.
- `question_favorites`: personal favorites; `select('*')`, no range.
- `error_notebook`: personal error records; `select('*')`, no range.
- `review_cards`: personal flashcards; `select('*')`, no range.
- `card_reviews`: personal review history; `select('*')`, no range.
- `edital_items`: shared syllabus catalog; `select('*')`, no range.
- `edital_references`: shared reference catalog; `select('*')`, no range.

The same payload is reused by the questions, errors, flashcards, review, and dashboard screens. Client-side filters and metrics currently depend on the full arrays. Adding a `limit()` here would silently change counts, filters, historical views, and review scheduling; it is explicitly prohibited as a quick fix.

## Existing consumer dependencies

| Consumer | Data dependency that must be preserved |
| --- | --- |
| Questions | Question search/filter/paging; all attempts to determine answered/wrong state; favorites; attempt history for the selected question; references |
| Errors | Error filtering, resolved/recurrent counts, question lookup for linked errors, references |
| Flashcards | Card search/filter/favorites/due state |
| Reviews | Due-card queue, review history, card lookup, review metrics |
| Dashboard / shared metrics | Aggregate answer accuracy, open/recurrent errors, due cards, completed reviews, question count |
| Profile | Calls `loadPedagogy`; must be inspected before removing or changing the legacy contract |

## Target read model contracts

1. **Question catalog page** — server-side filters (search, subject, edital cycle, difficulty, board, type, year), stable ordering, cursor/page metadata, explicit projection. The browser receives one page, not the whole bank.
2. **Personal study summary** — one authenticated, owner-scoped aggregate read for total answered, correct, accuracy, open errors, recurring errors, due cards, and completed reviews. Aggregates must be calculated from complete eligible records in PostgreSQL, not from the currently visible page.
3. **Question activity** — bounded attempts for one question, with an explicit history policy and stable ordering; summary counts remain complete.
4. **Error notebook page** — server-side filters and pagination; question preview data must be joined or fetched in a bounded batch.
5. **Flashcard collection / due queue** — separate paginated library and bounded due queue. Do not truncate the due queue before applying the user's configured daily limit and scheduling order.
6. **Review history page** — paginated history, joined with card subject/topic labels; summary totals remain independent.
7. **Reference catalog** — small, shared, explicit projection; cacheable separately from personal data.
8. **Syllabus catalog** — shared, explicit projection; avoid shipping it with every pedagogy request if the screen does not need it.

## Security and correctness invariants

- Every personal read must be authenticated and owner-scoped; retain RLS as defense in depth.
- Never accept a user ID from the browser as authority. Derive identity from authenticated server context / `auth.uid()`.
- Any `SECURITY DEFINER` aggregate RPC must set a safe `search_path`, check authenticated identity, grant execute narrowly, and have SQL tests proving cross-user isolation.
- Shared catalog reads and personal records must remain separate in their authorization model.
- Stable pagination requires a deterministic tie-breaker (for example `created_at DESC, id DESC`); offset pagination is acceptable only where mutation drift is understood. Prefer keyset cursors for growing histories.
- Preserve historical attempt correctness and answer-key version references. Read-model changes must not rewrite or recompute past grades against a newer answer key.
- Use explicit column lists; do not return secrets, internal metadata, or unused columns.
- Keep the old `loadPedagogy` contract until every consumer is migrated and regression-tested. Remove it only in a separate cleanup after repository-wide usage search.
- Never apply arbitrary limits to attempts, cards, errors, or review history where the UI or business logic currently expects complete data.

## Delivery sequence

### PR A — Contract and database foundation
- Add additive migration(s) for aggregate/read RPCs only after confirming exact schema, indexes, ownership policies, and existing grants.
- Add SQL tests for authenticated access, anonymous denial, cross-user isolation, aggregate correctness, empty data, and due-date boundaries.
- Add typed server adapters and Zod-validated filter/cursor inputs.
- Keep existing screens on `loadPedagogy`; no user-visible behavior change in this PR.

### PR B — Questions and activity
- Migrate question filters and pagination to the server.
- Fetch selected-question attempts separately.
- Preserve favorites and answered/wrong filters using server-side existence predicates or dedicated summary fields.
- Add tests for stable pagination, filter combinations, and favorite/attempt state.

### PR C — Errors, flashcards, and review history
- Migrate each collection independently.
- Keep the review queue semantics and daily limit unchanged.
- Add regression tests for recurring errors, resolved filters, card due ordering, and review history.

### PR D — Dashboard and legacy removal
- Replace array-derived dashboard metrics with the aggregate read model.
- Inspect and migrate the Profile consumer.
- Remove the broad loader only after a repository-wide usage search and full CI.

## Acceptance criteria

- No screen loses access to older personal history.
- Counts and percentages are independent of the current page.
- Query payload sizes are bounded by explicit page sizes or bounded queues.
- All personal reads are owner-scoped and SQL-tested.
- Ordering is deterministic and pagination has no duplicate/omitted rows under the documented cursor model.
- Existing grading, answer-key versioning, review scheduling, and editorial permissions remain unchanged.
- Lint, unit tests, production build, and PostgreSQL migration/RLS tests pass in CI.
- Production Supabase migration status is reported separately; CI success is not production deployment evidence.
