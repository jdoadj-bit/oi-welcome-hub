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

- Painel inicial com resumo diário.
- Hábitos interativos com marcação de conclusão.
- Visão de progresso e histórico de peso da sessão.
- Layout responsivo com navegação mobile.
- Interface em português do Brasil.

> Os dados desta primeira versão ficam apenas no estado da sessão do navegador. Persistência, autenticação e sincronização em nuvem serão etapas futuras.


## Configuração da autenticação (Supabase)

O aplicativo usa Supabase Auth para login com e-mail/telefone e senha, confirmação de contato e recuperação de acesso.

1. Crie um projeto em https://supabase.com/.
2. Em **Project Settings → API**, copie a Project URL e a chave pública anon/publishable.
3. Crie um arquivo `.env.local` baseado em `.env.example` e preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
4. No SQL Editor do Supabase, execute `supabase/schema.sql`.
5. Em **Authentication → URL Configuration**, cadastre o endereço publicado do app em Site URL e Redirect URLs.
6. Em **Authentication → Providers**, habilite Email. Para login por telefone e códigos SMS, habilite Phone e configure um provedor SMS suportado pelo Supabase.
7. Configure SMTP próprio em **Authentication → SMTP Settings** para entrega confiável dos e-mails de confirmação e recuperação.
8. Para o GitHub Pages, adicione os dois valores como secrets do repositório e injete-os no passo de build do workflow como variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.

**Segurança:** use somente a chave pública anon/publishable no frontend. Nunca inclua a chave `service_role` no aplicativo, no repositório ou em variáveis expostas ao Vite. Revise os modelos de e-mail, limites de envio, proteção contra abuso e política de privacidade antes de abrir o cadastro ao público.

Sem essas variáveis, o aplicativo permanece no modo visitante e informa que a autenticação ainda precisa ser configurada; nenhuma senha é armazenada localmente.

## META MOTORS — site da concessionária

Site estático e independente em `public/meta-motors/` (HTML, CSS e JavaScript puros, sem dependências).
É publicado junto com o app em `/oi-welcome-hub/meta-motors/`.

- Para ver localmente: `npm run dev` e abra `http://localhost:5173/oi-welcome-hub/meta-motors/`.
- Dados da loja (WhatsApp, telefone, e-mail, endereço) ficam no objeto `STORE`, no início de `app.js`.
- Estoque, depoimentos e perguntas frequentes ficam em `CARS`, `TESTIMONIALS` e `FAQ`, no mesmo arquivo.
- Os formulários validam os dados, geram um protocolo, guardam o contato no navegador e abrem o WhatsApp da loja com a mensagem pronta.
