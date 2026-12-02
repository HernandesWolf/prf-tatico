# Testes SQL das migrations

Rodam contra um Postgres descartável com stubs do Supabase (`supabase-stubs.sql`).

```bash
createdb t && psql -d t -f drizzle/tests/supabase-stubs.sql
for f in drizzle/migrations/*.sql; do psql -d t -v ON_ERROR_STOP=1 -q -f "$f"; done
psql -d t -v ON_ERROR_STOP=1 -f drizzle/tests/0013_exam_answer_sheets.test.sql
psql -d t -v ON_ERROR_STOP=1 -f drizzle/tests/0014_exam_sheet_read_models.test.sql
```

Os testes 0014 e 0015 dependem dos dados preparados pelos testes anteriores e devem ser executados em sequência, no mesmo banco descartável. Cada `NOTICE: OK ...`, resultado `t` e mensagem final `OK` indica uma asserção aprovada; qualquer `ERROR` é falha.


The `0016_pedagogy_summary_read_model.test.sql` test verifies aggregate parity for answer/error/review metrics, cross-user isolation, and denial of anonymous execution.

The `0017_question_catalog_server_pagination.test.sql` test covers server-side filters, deterministic pagination, answer-key projection safety, anonymous denial, and per-user catalog isolation.

The `0018_question_catalog_facets.test.sql` test verifies catalog filter facets are derived under the caller's RLS visibility.
