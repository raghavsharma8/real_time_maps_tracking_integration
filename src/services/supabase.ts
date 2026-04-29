import {createClient, type SupabaseClient} from '@supabase/supabase-js';

import {appConfig, isSupabaseConfigured} from '../config/appConfig';

export const supabase: SupabaseClient | null = isSupabaseConfigured()
  ? createClient(appConfig.supabaseUrl, appConfig.supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        detectSessionInUrl: false,
        persistSession: false,
      },
    })
  : null;
