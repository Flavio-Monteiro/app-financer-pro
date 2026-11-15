
CREATE TABLE public.preferencias (
  user_id uuid PRIMARY KEY DEFAULT auth.uid(),
  familia text NOT NULL DEFAULT '',
  tema text NOT NULL DEFAULT 'light',
  teto_variaveis numeric NOT NULL DEFAULT 0,
  var_projetado numeric NOT NULL DEFAULT 0,
  fat_projetado numeric NOT NULL DEFAULT 0,
  teto_comprometimento numeric NOT NULL DEFAULT 0.30,
  boas_vindas boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.rendas (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL DEFAULT auth.uid(), nome text NOT NULL DEFAULT '', valor numeric NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.categorias (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL DEFAULT auth.uid(), nome text NOT NULL, classificacao text NOT NULL DEFAULT 'Essencial', limite numeric NOT NULL DEFAULT 0, UNIQUE(user_id, nome));
CREATE TABLE public.lancamentos (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL DEFAULT auth.uid(), data date NOT NULL, descricao text NOT NULL DEFAULT '', categoria text NOT NULL DEFAULT 'Outros', classificacao text NOT NULL DEFAULT 'Essencial', bloco text NOT NULL DEFAULT 'Variável', valor numeric NOT NULL DEFAULT 0, obs text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX lancamentos_user_data ON public.lancamentos(user_id, data);
CREATE TABLE public.fixas (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL DEFAULT auth.uid(), item text NOT NULL DEFAULT '', categoria text NOT NULL DEFAULT 'Outros', classificacao text NOT NULL DEFAULT 'Essencial', valor numeric NOT NULL DEFAULT 0, inicio text, fim text, obs text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.parcelados (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL DEFAULT auth.uid(), item text NOT NULL DEFAULT '', categoria text NOT NULL DEFAULT 'Outros', classificacao text NOT NULL DEFAULT 'Essencial', valor numeric NOT NULL DEFAULT 0, primeira text NOT NULL, total integer NOT NULL DEFAULT 1, taxa numeric NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.metas (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL DEFAULT auth.uid(), nome text NOT NULL DEFAULT '', alvo numeric NOT NULL DEFAULT 0, prazo text, aporte numeric NOT NULL DEFAULT 0, taxa numeric NOT NULL DEFAULT 0, cor text NOT NULL DEFAULT '#2563eb', icone text NOT NULL DEFAULT '🎯', inicial numeric NOT NULL DEFAULT 0, criada date NOT NULL DEFAULT current_date, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.movimentos (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL DEFAULT auth.uid(), meta_id uuid NOT NULL REFERENCES public.metas(id) ON DELETE CASCADE, data date NOT NULL, tipo text NOT NULL DEFAULT 'Depósito', valor numeric NOT NULL DEFAULT 0, obs text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.dividas (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL DEFAULT auth.uid(), descricao text NOT NULL DEFAULT '', saldo numeric NOT NULL DEFAULT 0, taxa numeric NOT NULL DEFAULT 0, pagamento numeric NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.notas (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL DEFAULT auth.uid(), titulo text NOT NULL DEFAULT '', conteudo text NOT NULL DEFAULT '', cor text, fixada boolean NOT NULL DEFAULT false, atualizada timestamptz NOT NULL DEFAULT now());

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['preferencias','rendas','categorias','lancamentos','fixas','parcelados','metas','movimentos','dividas','notas'] LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY "own rows select" ON public.%I FOR SELECT TO authenticated USING (user_id = auth.uid())', t);
    EXECUTE format('CREATE POLICY "own rows insert" ON public.%I FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid())', t);
    EXECUTE format('CREATE POLICY "own rows update" ON public.%I FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid())', t);
    EXECUTE format('CREATE POLICY "own rows delete" ON public.%I FOR DELETE TO authenticated USING (user_id = auth.uid())', t);
  END LOOP;
END $$;

-- movimentos must point at the caller's own meta
CREATE OR REPLACE FUNCTION public.check_movimento_owner() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.metas WHERE id = NEW.meta_id AND user_id = NEW.user_id) THEN
    RAISE EXCEPTION 'meta inválida';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER movimentos_owner BEFORE INSERT OR UPDATE ON public.movimentos FOR EACH ROW EXECUTE FUNCTION public.check_movimento_owner();

-- default categories + preferences on signup
CREATE OR REPLACE FUNCTION public.handle_new_user_orcamento() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.preferencias(user_id) VALUES (NEW.id) ON CONFLICT DO NOTHING;
  INSERT INTO public.categorias(user_id, nome, classificacao) VALUES
    (NEW.id,'Alimentação','Essencial'),(NEW.id,'Moradia','Essencial'),(NEW.id,'Saúde','Essencial'),
    (NEW.id,'Educação','Essencial'),(NEW.id,'Transporte','Essencial'),(NEW.id,'Dependentes','Essencial'),
    (NEW.id,'Contas da casa','Essencial'),(NEW.id,'Telefonia','Não Essencial'),(NEW.id,'Lazer','Não Essencial'),
    (NEW.id,'Vestuário','Não Essencial'),(NEW.id,'E-commerce','Não Essencial'),(NEW.id,'Beleza','Não Essencial'),
    (NEW.id,'Financiamento','Essencial'),(NEW.id,'Outros','Não Essencial')
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user_orcamento() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER on_auth_user_created_orcamento AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_orcamento();
