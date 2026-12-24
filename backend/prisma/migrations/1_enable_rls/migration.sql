-- O Supabase publica o schema "public" numa API REST. Com RLS ligado e nenhuma
-- política, essa API não lê nem grava nada. O backend não é afetado, porque
-- conecta como dono das tabelas. Toda tabela nova precisa da mesma linha.
DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tableowner = current_user LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;
END $$;
