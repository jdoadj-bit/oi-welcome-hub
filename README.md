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

## Funcionalidades atuais

- Painel inicial com resumo diário e movimento real da semana.
- Hábitos, passos, atividades com estimativa de calorias e hidratação.
- Treinos por categoria e nível, agenda semanal, histórico e guias ilustrados.
- Sugestões de refeições, diário de calorias e planejamento semanal.
- Progresso semanal e histórico de peso.
- Login com Supabase, sincronização dos dados por conta e exclusão de conta.
- Planos Gratuito, Básico, Pro e Ultra (pagos bloqueados até a ativação dos pagamentos).

> No modo visitante os dados ficam apenas no navegador. Com login, são sincronizados com a conta no Supabase e removidos do aparelho ao sair.


## Configuração da autenticação (Supabase)

O aplicativo usa Supabase Auth para login com e-mail/telefone e senha, confirmação de contato e recuperação de acesso.

1. Crie um projeto em https://supabase.com/.
2. Em **Project Settings → API**, copie a Project URL e a chave pública anon/publishable.
3. Crie um arquivo `.env.local` baseado em `.env.example` e preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
4. No SQL Editor do Supabase, execute nesta ordem: `supabase/schema.sql`, `supabase/user-data.sql` e `supabase/security-plans.sql` (proteção do plano, tabela de assinaturas e função `get_my_plan`).
   - Publique a função de exclusão de conta com a Supabase CLI: `supabase functions deploy delete-account --project-ref SEU_PROJECT_REF`. A chave `service_role` é fornecida automaticamente à função pelo Supabase e nunca deve ir para o aplicativo.
5. Em **Authentication → URL Configuration**, cadastre o endereço publicado do app em Site URL e Redirect URLs.
6. Em **Authentication → Providers**, habilite Email. Para login por telefone e códigos SMS, habilite Phone e configure um provedor SMS suportado pelo Supabase.
7. Configure SMTP próprio em **Authentication → SMTP Settings** para entrega confiável dos e-mails de confirmação e recuperação.
8. Para o GitHub Pages, adicione os dois valores como secrets do repositório e injete-os no passo de build do workflow como variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.

**Segurança:** use somente a chave pública anon/publishable no frontend. Nunca inclua a chave `service_role` no aplicativo, no repositório ou em variáveis expostas ao Vite. Revise os modelos de e-mail, limites de envio, proteção contra abuso e política de privacidade antes de abrir o cadastro ao público.

Sem essas variáveis, o aplicativo permanece no modo visitante e informa que a autenticação ainda precisa ser configurada; nenhuma senha é armazenada localmente.
