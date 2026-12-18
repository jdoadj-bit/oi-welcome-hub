import { createClient } from '@supabase/supabase-js';

// O Supabase espera a URL base do projeto (origem), não a rota REST /rest/v1.
// Usar apenas a origem também evita que caminhos copiados do painel sejam
// concatenados incorretamente aos endpoints /auth/v1 e /rest/v1.
const configuredUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

let supabaseUrl = '';
if (configuredUrl) {
  try {
    const parsedUrl = new URL(configuredUrl);
    if (parsedUrl.protocol === 'https:' || parsedUrl.protocol === 'http:') {
      supabaseUrl = parsedUrl.origin;
    }
  } catch {
    // Mantém a integração desativada quando a URL não é válida.
  }
}

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
