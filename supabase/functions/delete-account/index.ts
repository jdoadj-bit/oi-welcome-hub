// MurcheiFit — Edge Function "delete-account".
//
// Exclui definitivamente a conta do usuário autenticado que fez a chamada.
// Os dados em profiles, user_app_data, subscriptions e na comunidade são
// removidos em cascata; as fotos da comunidade são apagadas do Storage
// (on delete cascade em auth.users).
//
// Segurança:
// - O usuário é identificado pelo token JWT enviado pelo aplicativo; não é
//   possível excluir a conta de outra pessoa.
// - SUPABASE_SERVICE_ROLE_KEY existe apenas no ambiente da função (injetada
//   automaticamente pelo Supabase). Nunca coloque essa chave no aplicativo.
//
// Publicação (Supabase CLI):
//   supabase functions deploy delete-account --project-ref SEU_PROJECT_REF

import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Método não permitido.' }, 405);

  const authHeader = req.headers.get('Authorization') ?? '';
  const token = authHeader.replace(/^Bearer\s+/i, '');
  if (!token) return json({ error: 'Sessão ausente.' }, 401);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceRoleKey) return json({ error: 'Função não configurada.' }, 500);

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Valida o token e descobre qual usuário está pedindo a exclusão.
  const { data: userData, error: userError } = await admin.auth.getUser(token);
  if (userError || !userData?.user) return json({ error: 'Sessão inválida ou expirada.' }, 401);

  // Remove as fotos publicadas na comunidade (pasta community/<user_id>/).
  const userId = userData.user.id;
  for (let page = 0; page < 50; page++) {
    const { data: files, error: listError } = await admin.storage.from('community').list(userId, { limit: 100 });
    if (listError || !files?.length) break;
    const { error: removeError } = await admin.storage.from('community').remove(files.map((f) => `${userId}/${f.name}`));
    if (removeError) { console.error('delete-account storage', userId, removeError.message); break; }
  }

  const { error: deleteError } = await admin.auth.admin.deleteUser(userId);
  if (deleteError) {
    console.error('delete-account', userData.user.id, deleteError.message);
    return json({ error: 'Não foi possível excluir a conta agora.' }, 500);
  }

  return json({ deleted: true });
});
