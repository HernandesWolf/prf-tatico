-- Post-merge hardening for the platform-owned question catalog.
-- Keep migration 0005 immutable: it may already be applied in hosted databases.

-- Editors may update/delete institutional records only, never student-private legacy rows.
DROP POLICY IF EXISTS questions_editor_update ON public.practice_questions;
CREATE POLICY questions_editor_update
  ON public.practice_questions
  FOR UPDATE TO authenticated
  USING (
    user_id IS NULL
    AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'))
  )
  WITH CHECK (
    user_id IS NULL
    AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'))
  );

DROP POLICY IF EXISTS questions_editor_delete ON public.practice_questions;
CREATE POLICY questions_editor_delete
  ON public.practice_questions
  FOR DELETE TO authenticated
  USING (
    user_id IS NULL
    AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'))
  );

-- Publishing requires a recorded editorial review and evidence of redistribution rights.
CREATE OR REPLACE FUNCTION public.enforce_question_publication_requirements()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.editorial_status = 'published' THEN
    IF NEW.user_id IS NOT NULL THEN
      RAISE EXCEPTION 'Questões privadas não podem ser publicadas no catálogo.';
    END IF;
    IF NEW.reviewed_by IS NULL OR NEW.reviewed_at IS NULL THEN
      RAISE EXCEPTION 'A publicação exige revisão editorial registrada.';
    END IF;
    IF NEW.source IS NULL OR btrim(NEW.source) = '' THEN
      RAISE EXCEPTION 'A publicação exige identificação da fonte.';
    END IF;
    IF NEW.rights_evidence IS NULL OR btrim(NEW.rights_evidence) = '' THEN
      RAISE EXCEPTION 'A publicação exige evidência dos direitos de uso.';
    END IF;
    IF NEW.rights = 'licenciada' AND (NEW.license_name IS NULL OR btrim(NEW.license_name) = '') THEN
      RAISE EXCEPTION 'Questões licenciadas exigem identificação da licença.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_question_publication_requirements ON public.practice_questions;
CREATE TRIGGER enforce_question_publication_requirements
  BEFORE INSERT OR UPDATE ON public.practice_questions
  FOR EACH ROW EXECUTE FUNCTION public.enforce_question_publication_requirements();

-- Students can create personal flashcards from published catalog questions.
DROP POLICY IF EXISTS cards_insert_own ON public.review_cards;
CREATE POLICY cards_insert_own
  ON public.review_cards
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND (
      question_id IS NULL
      OR EXISTS (
        SELECT 1
        FROM public.practice_questions q
        WHERE q.id = question_id
          AND (q.editorial_status = 'published' OR q.user_id = auth.uid())
      )
    )
  );
