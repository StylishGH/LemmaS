BEGIN;

-- Preserve existing records. Validation aborts the transaction on inconsistent ownership.
ALTER TABLE public.flashcards ADD CONSTRAINT flashcards_id_owner_unique UNIQUE (id, student_id);
ALTER TABLE public.card_reviews ADD CONSTRAINT card_reviews_card_owner_fk
  FOREIGN KEY (card_id, student_id) REFERENCES public.flashcards (id, student_id)
  ON DELETE CASCADE;

ALTER POLICY tentativas_proprio_aluno_insert ON public.tentativas
  TO authenticated WITH CHECK (aluno_id <> 9999 AND aluno_id = public.current_aluno_id());
ALTER POLICY tentativas_proprio_aluno_select ON public.tentativas
  TO authenticated USING (aluno_id <> 9999 AND aluno_id = public.current_aluno_id());

DO $$
DECLARE target_table text;
BEGIN
  FOREACH target_table IN ARRAY ARRAY['flashcards', 'card_reviews'] LOOP
    EXECUTE format('CREATE POLICY demo_insert_guard ON public.%I AS RESTRICTIVE FOR INSERT WITH CHECK (student_id NOT IN (''9999'', ''student-demo-01''))', target_table);
    EXECUTE format('CREATE POLICY demo_update_guard ON public.%I AS RESTRICTIVE FOR UPDATE USING (student_id NOT IN (''9999'', ''student-demo-01'')) WITH CHECK (student_id NOT IN (''9999'', ''student-demo-01''))', target_table);
    EXECUTE format('CREATE POLICY demo_delete_guard ON public.%I AS RESTRICTIVE FOR DELETE USING (student_id NOT IN (''9999'', ''student-demo-01''))', target_table);
  END LOOP;
END $$;

COMMIT;
