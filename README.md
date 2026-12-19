# MurcheiFit

Aplicativo mobile-first de bem-estar e acompanhamento de hábitos, desenvolvido com React e Vite.

## Começar

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Testes

```bash
npm test
```

## Funcionalidades atuais

- Painel inicial com resumo diário, sequência real de dias e movimento da semana.
- Hábitos que recomeçam a cada dia, sequência atual e recorde, histórico de 7 dias, hábitos personalizados (criar, editar, remover).
- Passos, atividades com estimativa de calorias e hidratação com meta pelo peso.
- Treinos por categoria e nível, guias ilustrados, cronômetro de descanso, agenda semanal e histórico.
- **Programas exclusivos com selo de cada plano:** Básico (Primeiros 30 dias, Queima leve), Pro (Hipertrofia ABCD, Definição metabólica) e Ultra (Periodização 5 dias, Atleta híbrido). Liberados apenas com assinatura confirmada pelo servidor.
- Alimentação: receitas com macros, diário, planejamento semanal e meta estimada de calorias e macros (Mifflin-St Jeor).
- Progresso semanal e histórico de peso.
- Login com Supabase, sincronização por conta (vale a versão mais recente entre aparelho e nuvem), exclusão de conta e consentimento LGPD no cadastro.
- **Comunidade** (estilo rede social): perfil público com apelido, posts de resultado do dia com cartão automático (hábitos, sequência, passos, água, kcal, treinos; peso só se a pessoa marcar), fotos (reduzidas e sem EXIF no aparelho), curtidas com animação (inclusive dois toques na foto), comentários, compartilhamento como imagem (Web Share/download), filtro "Meus posts", denúncia, bloqueio e ocultação automática após 3 denúncias. Selo do plano ao lado do nome.
- **Exclusivos de cada plano** (aba Exclusivos, liberados pelo plano confirmado no servidor):
  - Básico: calendário de consistência (35 dias), medidas corporais com evolução, diário de cargas com recorde (1RM) e sugestão da próxima série.
  - Pro: relatório semanal comparativo, lista de compras automática a partir do planejamento de refeições e tema Neon.
  - Ultra: plano do dia inteligente, desafios de 30 dias conferidos automaticamente, relatório de 30 dias para profissionais e tema Ouro.
- Ícones próprios para cada plano (broto, haltere, raio e coroa) em `src/components/PlanIcon.jsx`.
- Sino com lembretes reais do dia (hábitos, água, passos, treino).
- Planos Gratuito, Básico, Pro e Ultra com selos; contratação liberada após a integração dos pagamentos (`PAYMENTS_ACTIVE` em `src/lib/entitlements.js`).
- Visual com botões 3D, animações, confetes e 3 temas; respeita "reduzir movimento" do sistema.
- App instalável (PWA) com funcionamento offline e página pública de privacidade (`public/privacidade.html`).

> No modo visitante os dados ficam apenas no navegador. Com login, são sincronizados com a conta no Supabase e removidos do aparelho ao sair.

## Estrutura

- `src/App.jsx` — telas e estado do aplicativo.
- `src/lib/` — regras puras e testadas: datas, hábitos, nutrição, descanso, planos (entitlements) e sincronização.
- `src/data/exclusivePrograms.js` — programas exclusivos por plano.
- `src/components/PlanPerks.jsx` e `src/lib/planPerks.js` — funções exclusivas de cada plano.
- `src/components/Community.jsx` e `src/lib/community.js` — aba Comunidade (carregada sob demanda).
- `src/components/` — ícones e selo do plano, cronômetro de descanso, confetes e contador animado.
- `src/modern.css` — camada visual (botões 3D, animações, selos).
- `public/` — manifesto, ícones, service worker e política de privacidade.

## Antes de publicar

1. Preencha os campos `[preencher]` (controlador, CPF/CNPJ e e-mail) em `public/privacidade.html` e faça revisão jurídica.
2. Execute os SQLs e publique a função `delete-account` (veja abaixo).
3. Para gerar o pacote Android (Capacitor/TWA), compile com `VITE_BASE=./ npm run build`.

## Configuração da autenticação (Supabase)

O aplicativo usa Supabase Auth para login com e-mail/telefone e senha, confirmação de contato e recuperação de acesso.

1. Crie um projeto em https://supabase.com/.
2. Em **Project Settings → API**, copie a Project URL e a chave pública anon/publishable.
3. Crie um arquivo `.env.local` baseado em `.env.example` e preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
4. No SQL Editor do Supabase, execute nesta ordem: `supabase/schema.sql`, `supabase/user-data.sql` e `supabase/security-plans.sql` (proteção do plano, tabela de assinaturas e função `get_my_plan`) e `supabase/community.sql` (Comunidade: perfis, posts, curtidas, comentários, denúncias, bloqueios, limites anti-spam e bucket privado `community` para as fotos).
   - Moderação: posts com 3 denúncias de pessoas diferentes ficam ocultos automaticamente. Revise a tabela `community_reports` no painel do Supabase e apague o que violar as regras (exigência da Google Play para conteúdo gerado por usuários).
   - Publique a função de exclusão de conta com a Supabase CLI: `supabase functions deploy delete-account --project-ref SEU_PROJECT_REF`. A chave `service_role` é fornecida automaticamente à função pelo Supabase e nunca deve ir para o aplicativo.
5. Em **Authentication → URL Configuration**, cadastre o endereço publicado do app em Site URL e Redirect URLs.
6. Em **Authentication → Providers**, habilite Email. Para login por telefone e códigos SMS, habilite Phone e configure um provedor SMS suportado pelo Supabase.
7. Configure SMTP próprio em **Authentication → SMTP Settings** para entrega confiável dos e-mails de confirmação e recuperação.
8. Para o GitHub Pages, adicione os dois valores como secrets do repositório e injete-os no passo de build do workflow como variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.

**Segurança:** use somente a chave pública anon/publishable no frontend. Nunca inclua a chave `service_role` no aplicativo, no repositório ou em variáveis expostas ao Vite. Revise os modelos de e-mail, limites de envio, proteção contra abuso e política de privacidade antes de abrir o cadastro ao público.

Sem essas variáveis, o aplicativo permanece no modo visitante e informa que a autenticação ainda precisa ser configurada; nenhuma senha é armazenada localmente.
