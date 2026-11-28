-- 1. Helper function for updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 2. User Roles (security-first separation)
CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL DEFAULT 'user',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own roles"
  ON public.user_roles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- 3. Profiles Table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  email TEXT,
  avatar_url TEXT,
  theme_preference TEXT NOT NULL DEFAULT 'dark',
  target_exam TEXT NOT NULL DEFAULT 'PRF — Policial Rodoviário Federal',
  exam_date DATE,
  experience_level TEXT NOT NULL DEFAULT 'iniciante',
  previous_exams_count INTEGER NOT NULL DEFAULT 0,
  weekly_hours_goal NUMERIC(5,1) NOT NULL DEFAULT 20.0,
  available_days TEXT[] NOT NULL DEFAULT ARRAY['seg','ter','qua','qui','sex','sab'],
  study_mode TEXT NOT NULL DEFAULT 'ciclos',
  preparation_phase TEXT NOT NULL DEFAULT 'pre_edital',
  objective TEXT,
  strong_subjects TEXT[] NOT NULL DEFAULT '{}',
  weak_subjects TEXT[] NOT NULL DEFAULT '{}',
  onboarding_completed BOOLEAN NOT NULL DEFAULT false,
  initial_strategy JSONB,
  privacy_consent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can delete own profile"
  ON public.profiles FOR DELETE TO authenticated
  USING (auth.uid() = id);

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Auto-create profile & default user role on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', split_part(COALESCE(NEW.email, ''), '@', 1)),
    NEW.raw_user_meta_data ->> 'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user')
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 4. Edital References Table (multi-edital ready)
CREATE TABLE public.edital_references (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  institution TEXT NOT NULL,
  board TEXT NOT NULL,
  year INTEGER NOT NULL,
  is_historical_reference BOOLEAN NOT NULL DEFAULT true,
  disclaimer TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.edital_references TO anon, authenticated;
GRANT ALL ON public.edital_references TO service_role;

ALTER TABLE public.edital_references ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view edital references"
  ON public.edital_references FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Admins can manage edital references"
  ON public.edital_references FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 5. Edital Items Table (Verticalized Syllabus)
CREATE TABLE public.edital_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  edital_id UUID NOT NULL REFERENCES public.edital_references(id) ON DELETE CASCADE,
  block_name TEXT NOT NULL,
  subject_name TEXT NOT NULL,
  subject_code TEXT NOT NULL,
  topic_code TEXT NOT NULL,
  topic_title TEXT NOT NULL,
  subtopic_title TEXT,
  weight_priority INTEGER NOT NULL DEFAULT 2,
  display_order INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (edital_id, topic_code)
);

CREATE INDEX idx_edital_items_edital_subject ON public.edital_items(edital_id, subject_name, display_order);

GRANT SELECT ON public.edital_items TO anon, authenticated;
GRANT ALL ON public.edital_items TO service_role;

ALTER TABLE public.edital_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view edital items"
  ON public.edital_items FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Admins can manage edital items"
  ON public.edital_items FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 6. User Edital Progress Table
CREATE TABLE public.user_edital_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  edital_item_id UUID NOT NULL REFERENCES public.edital_items(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'nao_iniciado',
  priority_override TEXT,
  study_minutes INTEGER NOT NULL DEFAULT 0,
  questions_answered INTEGER NOT NULL DEFAULT 0,
  questions_correct INTEGER NOT NULL DEFAULT 0,
  revisions_count INTEGER NOT NULL DEFAULT 0,
  last_studied_at TIMESTAMPTZ,
  next_review_at TIMESTAMPTZ,
  notes TEXT,
  material_reference TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, edital_item_id)
);

CREATE INDEX idx_user_edital_progress_user ON public.user_edital_progress(user_id, status);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_edital_progress TO authenticated;
GRANT ALL ON public.user_edital_progress TO service_role;

ALTER TABLE public.user_edital_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own edital progress"
  ON public.user_edital_progress FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own edital progress"
  ON public.user_edital_progress FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own edital progress"
  ON public.user_edital_progress FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own edital progress"
  ON public.user_edital_progress FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE TRIGGER update_user_edital_progress_updated_at
  BEFORE UPDATE ON public.user_edital_progress
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 7. Study Sessions Table (feeds real dashboard telemetry)
CREATE TABLE public.study_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  edital_item_id UUID REFERENCES public.edital_items(id) ON DELETE SET NULL,
  subject_name TEXT NOT NULL,
  session_type TEXT NOT NULL DEFAULT 'teoria',
  duration_minutes INTEGER NOT NULL,
  questions_answered INTEGER NOT NULL DEFAULT 0,
  questions_correct INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  studied_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_study_sessions_user_date ON public.study_sessions(user_id, studied_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.study_sessions TO authenticated;
GRANT ALL ON public.study_sessions TO service_role;

ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own study sessions"
  ON public.study_sessions FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own study sessions"
  ON public.study_sessions FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own study sessions"
  ON public.study_sessions FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own study sessions"
  ON public.study_sessions FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- 8. Seed PRF 2021 Historical Reference Edital
WITH inserted_edital AS (
  INSERT INTO public.edital_references (code, title, institution, board, year, is_historical_reference, disclaimer)
  VALUES (
    'PRF-2021',
    'Edital PRF 2021 — Policial Rodoviário Federal (Referência Histórica)',
    'Polícia Rodoviária Federal',
    'CEBRASPE',
    2021,
    true,
    'Estrutura baseada no Edital nº 1 — PRF, de 18 de janeiro de 2021, utilizada exclusivamente como referência histórica de preparação. Não representa garantia de conteúdo para futuros editais.'
  )
  RETURNING id
)
INSERT INTO public.edital_items (edital_id, block_name, subject_name, subject_code, topic_code, topic_title, subtopic_title, weight_priority, display_order)
SELECT
  inserted_edital.id,
  v.block_name,
  v.subject_name,
  v.subject_code,
  v.topic_code,
  v.topic_title,
  v.subtopic_title,
  v.weight_priority,
  v.display_order
FROM inserted_edital
CROSS JOIN (
  VALUES
    -- BLOCO I
    ('Bloco I', 'Língua Portuguesa', 'LP', 'LP-01', 'Compreensão e interpretação de textos de gêneros variados', 'Reconhecimento de tipos e gêneros textuais; coerência e coesão', 3, 1),
    ('Bloco I', 'Língua Portuguesa', 'LP', 'LP-02', 'Ortografia oficial e acentuação gráfica', 'Emprego de letras, hífen e regras de acentuação vigentes', 2, 2),
    ('Bloco I', 'Língua Portuguesa', 'LP', 'LP-03', 'Emprego das classes de palavras e tempos/modos verbais', 'Flexão, valor semântico de conectivos, pronomes e verbos', 3, 3),
    ('Bloco I', 'Língua Portuguesa', 'LP', 'LP-04', 'Sintaxe da oração e do período', 'Termos da oração, coordenação, subordinação e reescritura de frases', 3, 4),
    ('Bloco I', 'Língua Portuguesa', 'LP', 'LP-05', 'Pontuação, concordância, regência e crase', 'Concordância nominal e verbal; regência nominal e verbal; sinal indicativo de crase', 3, 5),
    ('Bloco I', 'Língua Portuguesa', 'LP', 'LP-06', 'Redação oficial (Manual da Presidência da República)', 'Aspectos gerais, padrão ofício, pronomes de tratamento e adequação', 2, 6),

    ('Bloco I', 'Raciocínio Lógico-Matemático', 'RLM', 'RLM-01', 'Modelagem de situações-problema por equações e inequações', 'Equações de 1º e 2º graus, sistemas lineares e proporcionalidade', 2, 7),
    ('Bloco I', 'Raciocínio Lógico-Matemático', 'RLM', 'RLM-02', 'Funções lineares, quadráticas, exponenciais e logarítmicas', 'Gráficos, domínio, imagem e taxas de variação', 2, 8),
    ('Bloco I', 'Raciocínio Lógico-Matemático', 'RLM', 'RLM-03', 'Contagem, análise combinatória e probabilidade', 'Princípio multiplicativo, permutações, arranjos, combinações e probabilidade condicional', 3, 9),
    ('Bloco I', 'Raciocínio Lógico-Matemático', 'RLM', 'RLM-04', 'Estatística descritiva e análise de dados', 'Média, mediana, moda, variância, desvio padrão e leitura de gráficos', 2, 10),
    ('Bloco I', 'Raciocínio Lógico-Matemático', 'RLM', 'RLM-05', 'Sequências, progressões e geometria básica', 'PA, PG, áreas, volumes e relações métricas', 2, 11),

    ('Bloco I', 'Informática', 'INF', 'INF-01', 'Conceitos de Internet, Intranet e redes de computadores', 'Protocolos, navegadores, correio eletrônico e busca avançada', 2, 12),
    ('Bloco I', 'Informática', 'INF', 'INF-02', 'Segurança da informação e ameaças digitais', 'Vírus, worms, trojans, ransomware, phishing e engenharia social', 3, 13),
    ('Bloco I', 'Informática', 'INF', 'INF-03', 'Mecanismos de proteção, backup e computação em nuvem', 'Firewall, antivírus, VPN, criptografia, autenticação e cloud computing', 3, 14),

    ('Bloco I', 'Física', 'FIS', 'FIS-01', 'Cinemática escalar, vetorial e movimento circular', 'MRU, MRUV, gráficos de velocidade/posição e lançamento oblíquo', 3, 15),
    ('Bloco I', 'Física', 'FIS', 'FIS-02', 'Dinâmica e Leis de Newton', 'Força de atrito, plano inclinado, força centrípeta e aplicações viárias', 3, 16),
    ('Bloco I', 'Física', 'FIS', 'FIS-03', 'Trabalho, potência, energia mecânica e colisões', 'Conservação de energia, impulso, quantidade de movimento e colisões elásticas/inelásticas', 3, 17),

    ('Bloco I', 'Ética e Cidadania', 'ETI', 'ETI-01', 'Ética, moral, princípios e valores no setor público', 'Ética e democracia; exercício da cidadania e função pública', 2, 18),
    ('Bloco I', 'Ética e Cidadania', 'ETI', 'ETI-02', 'Decreto nº 1.171/1994 e Decreto nº 6.029/2007', 'Código de Ética Profissional do Servidor Público e Sistema de Gestão da Ética', 3, 19),

    ('Bloco I', 'Geopolítica Brasileira', 'GEO', 'GEO-01', 'O Brasil político: nação, território e organização do Estado', 'Fronteiras, divisão regional e integração territorial', 2, 20),
    ('Bloco I', 'Geopolítica Brasileira', 'GEO', 'GEO-02', 'Estrutura urbana, população e dinâmica migratória', 'Metrópoles, distribuição espacial e redes urbanas brasileiras', 2, 21),
    ('Bloco I', 'Geopolítica Brasileira', 'GEO', 'GEO-03', 'Infraestrutura de transportes, logística e economia', 'Matriz rodoviária, corredores logísticos e inserção internacional', 2, 22),

    ('Bloco I', 'Língua Estrangeira', 'EST', 'EST-01', 'Compreensão e interpretação de texto (Inglês ou Espanhol)', 'Estratégias de leitura, vocabulário contextual e conectores', 2, 23),
    ('Bloco I', 'Língua Estrangeira', 'EST', 'EST-02', 'Estruturas gramaticais aplicadas à leitura', 'Tempos verbais, voz passiva, modais e referências pronominais', 1, 24),

    -- BLOCO II (ALTO PESO HISTÓRICO — 30 ITENS)
    ('Bloco II', 'Legislação de Trânsito', 'CTB', 'CTB-01', 'Sistema Nacional de Trânsito e Competências (CTB)', 'Art. 1º ao 25 da Lei nº 9.503/1997; competências da PRF (art. 20)', 3, 25),
    ('Bloco II', 'Legislação de Trânsito', 'CTB', 'CTB-02', 'Normas Gerais de Circulação e Conduta', 'Regras de preferência, ultrapassagem, velocidades, uso de luzes e pedestres', 3, 26),
    ('Bloco II', 'Legislação de Trânsito', 'CTB', 'CTB-03', 'Sinalização de Trânsito e Engenharia de Tráfego', 'Ordens do agente, sinalização vertical, horizontal e dispositivos auxiliares', 3, 27),
    ('Bloco II', 'Legislação de Trânsito', 'CTB', 'CTB-04', 'Veículos, Registro, Licenciamento e Condução de Escolares', 'Classificação de veículos, equipamentos obrigatórios, dimensões e pesos', 3, 28),
    ('Bloco II', 'Legislação de Trânsito', 'CTB', 'CTB-05', 'Habilitação (CNH, PPD, ACC e Categorias)', 'Requisitos, exames, renovação, mudança de categoria e cursos especializados', 3, 29),
    ('Bloco II', 'Legislação de Trânsito', 'CTB', 'CTB-06', 'Infrações, Penalidades e Medidas Administrativas', 'Natureza das infrações, pontuação, retenção, remoção, recolhimento e processo administrativo', 3, 30),
    ('Bloco II', 'Legislação de Trânsito', 'CTB', 'CTB-07', 'Crimes de Trânsito (Arts. 291 a 312-B do CTB)', 'Embriaguez ao volante, homicídio culposo, omissão de socorro e agravantes', 3, 31),
    ('Bloco II', 'Legislação de Trânsito', 'CTB', 'CTB-08', 'Resoluções do CONTRAN aplicáveis à fiscalização rodoviária', 'Fiscalização de alcoolemia, velocidade, transporte de cargas, cronotacógrafo e equipamentos', 3, 32),

    -- BLOCO III
    ('Bloco III', 'Direito Administrativo', 'DAD', 'DAD-01', 'Organização Administrativa: Administração Direta e Indireta', 'Centralização, descentralização, desconcentração, autarquias, fundações, EP e SEM', 3, 33),
    ('Bloco III', 'Direito Administrativo', 'DAD', 'DAD-02', 'Ato Administrativo', 'Conceito, requisitos (COFIFOMO), atributos, classificação, anulação e revogação', 3, 34),
    ('Bloco III', 'Direito Administrativo', 'DAD', 'DAD-03', 'Poderes Administrativos', 'Poder vinculado, discricionário, hierárquico, disciplinar, regulamentar e poder de polícia', 3, 35),
    ('Bloco III', 'Direito Administrativo', 'DAD', 'DAD-04', 'Agentes Públicos e Regime Jurídico (Lei nº 8.112/1990)', 'Provimento, vacância, direitos, deveres, proibições e processo administrativo disciplinar', 3, 36),
    ('Bloco III', 'Direito Administrativo', 'DAD', 'DAD-05', 'Responsabilidade Civil do Estado, Controle e Improbidade', 'Teoria do risco administrativo, controle judicial/administrativo e Lei nº 8.429/1992', 3, 37),

    ('Bloco III', 'Direito Constitucional', 'DCO', 'DCO-01', 'Princípios Fundamentais e Aplicabilidade das Normas', 'Fundamentos, objetivos da República e eficácia das normas constitucionais', 2, 38),
    ('Bloco III', 'Direito Constitucional', 'DCO', 'DCO-02', 'Direitos e Garantias Fundamentais (Arts. 5º a 17 da CF/88)', 'Direitos individuais, remédios constitucionais, nacionalidade e direitos políticos', 3, 39),
    ('Bloco III', 'Direito Constitucional', 'DCO', 'DCO-03', 'Poder Executivo e Organização do Estado', 'Atribuições do Presidente da República, competências da União e repartição de competências', 2, 40),
    ('Bloco III', 'Direito Constitucional', 'DCO', 'DCO-04', 'Defesa do Estado e Segurança Pública (Art. 144 da CF/88)', 'Estado de defesa, estado de sítio e atribuições constitucionais da PRF', 3, 41),

    ('Bloco III', 'Direito Penal', 'DPE', 'DPE-01', 'Princípios Básicos e Aplicação da Lei Penal', 'Legalidade, anterioridade, lei penal no tempo e no espaço', 3, 42),
    ('Bloco III', 'Direito Penal', 'DPE', 'DPE-02', 'Teoria Geral do Crime: Fato Típico, Ilicitude e Culpabilidade', 'Conduta, nexo causal, tipicidade, excludentes de ilicitude e imputabilidade', 3, 43),
    ('Bloco III', 'Direito Penal', 'DPE', 'DPE-03', 'Crimes contra a Pessoa e contra o Patrimônio', 'Homicídio, lesão corporal, furto, roubo, extorsão, estelionato e receptação', 3, 44),
    ('Bloco III', 'Direito Penal', 'DPE', 'DPE-04', 'Crimes contra a Administração Pública e Fé Pública', 'Peculato, concussão, corrupção ativa/passiva, prevaricação, desacato e falsidade documental', 3, 45),

    ('Bloco III', 'Direito Processual Penal', 'DPP', 'DPP-01', 'Inquérito Policial e Ação Penal', 'Características, instauração, indiciamento, arquivamento e espécies de ação penal', 3, 46),
    ('Bloco III', 'Direito Processual Penal', 'DPP', 'DPP-02', 'Provas e Cadeia de Custódia (Arts. 155 a 250 do CPP)', 'Meios de prova, buscas pessoais/veiculares, provas ilícitas e cadeia de custódia', 3, 47),
    ('Bloco III', 'Direito Processual Penal', 'DPP', 'DPP-03', 'Prisões: Flagrante, Preventiva e Temporária', 'Espécies de flagrante, audiência de custódia, requisitos da preventiva e medidas cautelares', 3, 48),

    ('Bloco III', 'Legislação Especial', 'LES', 'LES-01', 'Lei de Drogas (Lei nº 11.343/2006) e Desarmamento (Lei nº 10.826/2003)', 'Tráfico, porte para uso, associação, posse e porte ilegal de arma de fogo', 3, 49),
    ('Bloco III', 'Legislação Especial', 'LES', 'LES-02', 'Abuso de Autoridade (Lei nº 13.869/2019) e Tortura (Lei nº 9.455/1997)', 'Condutas típicas, dolo específico, efeitos da condenação e sujeitos', 3, 50),
    ('Bloco III', 'Legislação Especial', 'LES', 'LES-03', 'Crimes Hediondos, Organizações Criminosas e Crimes Ambientais', 'Lei nº 8.072/1990, Lei nº 12.850/2013 e Lei nº 9.605/1998', 3, 51),
    ('Bloco III', 'Legislação Especial', 'LES', 'LES-04', 'ECA, Juizados Especiais e Identificação Criminal', 'Lei nº 8.069/1990, Lei nº 9.099/1995, Lei nº 5.553/1968 e Lei nº 12.037/2009', 2, 52),

    ('Bloco III', 'Direitos Humanos e Cidadania', 'DHU', 'DHU-01', 'Teoria Geral e Afirmação Histórica dos Direitos Humanos', 'Características, gerações/dimensões e proteção constitucional na CF/88', 2, 53),
    ('Bloco III', 'Direitos Humanos e Cidadania', 'DHU', 'DHU-02', 'Sistema Global e Interamericano (DUDH e Pacto de São José)', 'Declaração Universal dos Direitos Humanos e Convenção Americana de Direitos Humanos', 2, 54)
) AS v(block_name, subject_name, subject_code, topic_code, topic_title, subtopic_title, weight_priority, display_order);
