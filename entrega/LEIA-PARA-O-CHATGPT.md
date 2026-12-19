# MurcheiFit — contexto para continuar o desenvolvimento

App de emagrecimento/saúde em **React 18 + Vite 6**, Supabase (Auth, banco com RLS, Storage, Edge Function) e PWA. Publicado no GitHub Pages. Repositório: `jdoadj-bit/oi-welcome-hub`, branch de trabalho `claude/nifty-faraday-22jpqg` (não mexer direto na `main`).

## Como rodar
```
npm ci
npm run dev      # desenvolvimento
npm test         # 30 testes (Vitest)
npm run build
```
Variáveis: `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` em `.env.local` (nunca use a chave service_role no app).

## Onde está cada coisa
- `src/App.jsx` — telas e estado (Início, Hábitos, Atividades, Treinos, Alimentação, Comunidade, Planos, Configurações, Progresso).
- `src/lib/` — regras puras testadas: `dates`, `habits`, `nutrition` (Mifflin-St Jeor), `workout`, `entitlements` (planos; `PAYMENTS_ACTIVE=false`), `userDataSync`, `community`.
- `src/components/` — `Community.jsx` (feed estilo Instagram), `PlanIcon.jsx` (ícones dos planos), `PlanBadge.jsx`, `RestTimer`, `Celebration`, `CountUp`.
- `src/components/PlanPerks.jsx` + `src/lib/planPerks.js` — aba Exclusivos (funções únicas de Básico, Pro e Ultra; regras em `PLAN_PERKS`).
- `src/data/exclusivePrograms.js` — treinos exclusivos Básico/Pro/Ultra.
- `src/modern.css` — visual (botões 3D, animações, temas night/day/aurora).
- `supabase/` — SQL na ordem: `schema.sql`, `user-data.sql`, `security-plans.sql`, `community.sql`; função `functions/delete-account`.
- `public/` — PWA (manifest, sw.js, ícones) e `privacidade.html` (LGPD; campos `[preencher]` pendentes).

## Regras do projeto
- O plano do usuário vem só do servidor (`get_my_plan`), nunca do localStorage.
- Não remover funcionalidades existentes; dados do usuário nunca são apagados ao restringir recursos.
- Toda segurança da Comunidade está no banco (RLS + triggers): manter assim.
- Rodar `npm test` e `npm run build` antes de cada commit.

## Próximos passos sugeridos
Pagamentos (Google Play Billing / Mercado Pago ou Stripe via webhook → tabela `subscriptions`), empacotar Android com Capacitor, notificações, seguir pessoas e desafios na comunidade, painel de moderação, gráfico de peso de longo prazo.
