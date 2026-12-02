# Testes SQL das migrations

Rodam contra um Postgres descartável com stubs do Supabase (`supabase-stubs.sql`).

```bash
createdb t && psql -d t -f drizzle/tests/supabase-stubs.sql
for f in drizzle/migrations/*.sql; do psql -d t -v ON_ERROR_STOP=1 -q -f "$f"; done
psql -d t -v ON_ERROR_STOP=1 -f drizzle/tests/0013_exam_answer_sheets.test.sql
```

Cada `NOTICE: OK ...` e cada coluna `t` indica uma asserção aprovada; qualquer `ERROR` é falha.
