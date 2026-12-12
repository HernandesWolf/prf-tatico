-- Redação: tentativas discursivas do aluno (dado pessoal, owner-scoped).
-- Temas de treino são autorais da plataforma; nenhum tema oficial é
-- republicado aqui. Correção automática/IA não faz parte desta migration.
CREATE TABLE public.essay_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  theme_id text NOT NULL CHECK (length(theme_id) BETWEEN 1 AND 80),
  theme_title text NOT NULL CHECK (length(theme_title) BETWEEN 1 AND 300),
  body text NOT NULL CHECK (length(body) BETWEEN 1 AND 20000),
  word_count integer NOT NULL DEFAULT 0 CHECK (word_count BETWEEN 0 AND 10000),
  duration_seconds integer NOT NULL DEFAULT 0 CHECK (duration_seconds BETWEEN 0 AND 86400),
  rubric jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX essay_attempts_user_created_idx
  ON public.essay_attempts (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.essay_attempts TO authenticated;
GRANT ALL ON public.essay_attempts TO service_role;
ALTER TABLE public.essay_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY essays_read_own ON public.essay_attempts
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY essays_insert_own ON public.essay_attempts
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY essays_update_own ON public.essay_attempts
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY essays_delete_own ON public.essay_attempts
  FOR DELETE TO authenticated USING (user_id = auth.uid());
