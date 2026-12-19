import { supabase } from './supabase.js';

// Os dados são armazenados em uma única linha por usuário, protegida por RLS.
export async function loadUserAppData(userId) {
  const { data, error } = await supabase
    .from('user_app_data')
    .select('data, updated_at')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data ? { data: data.data ?? null, updatedAt: data.updated_at ? Date.parse(data.updated_at) : 0 } : null;
}

export async function saveUserAppData(userId, data) {
  const { error } = await supabase
    .from('user_app_data')
    .upsert(
      { user_id: userId, data, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' }
    );
  if (error) throw error;
}
