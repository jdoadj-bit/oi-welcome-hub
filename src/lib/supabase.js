import { createClient } from '@supabase/supabase-js';

// O Supabase espera a URL base do projeto (origem), não a rota REST /rest/v1.
// Usar apenas a origem também evita que caminhos copiados do painel sejam
// concatenados incorretamente aos endpoints /auth/v1 e /rest/v1.
const configuredUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

let supabaseUrl = '';
let rememberSessionChoice = true;
export const setRememberSession = (remember) => {
  rememberSessionChoice = Boolean(remember);
  try {
    localStorage.setItem('murcheifit-remember-session', rememberSessionChoice ? '1' : '0');
  } catch {}
};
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
        storage: {
          getItem: (key) => {
            try { return localStorage.getItem(key) ?? sessionStorage.getItem(key); } catch { return null; }
          },
          setItem: (key, value) => {
            try {
              if (rememberSessionChoice) { localStorage.setItem(key, value); sessionStorage.removeItem(key); }
              else { sessionStorage.setItem(key, value); localStorage.removeItem(key); }
            } catch {}
          },
          removeItem: (key) => {
            try { localStorage.removeItem(key); sessionStorage.removeItem(key); } catch {}
          },
        },
      },
    })
  : null;
