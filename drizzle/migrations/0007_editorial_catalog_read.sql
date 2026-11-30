-- Editorial read access for moderators and administrators.
-- Drafts remain invisible to ordinary candidates.
DROP POLICY IF EXISTS questions_editor_read ON public.practice_questions;
CREATE POLICY questions_editor_read
  ON public.practice_questions
  FOR SELECT TO authenticated
  USING (
    user_id IS NULL
    AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'))
  );
