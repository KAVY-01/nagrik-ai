import postgres from "postgres";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Server-only. Direct Postgres via the Supabase pooler (transaction mode → prepare: false).
let _sql: ReturnType<typeof postgres> | null = null;
export function sql() {
  if (!_sql) {
    const url = process.env.SUPABASE_DB_URL;
    if (!url) throw new Error("SUPABASE_DB_URL missing");
    _sql = postgres(url, { prepare: false, max: 3, idle_timeout: 20 });
  }
  return _sql;
}

// Supabase client with the service-role key: used for Storage only.
let _sb: SupabaseClient | null = null;
export function storage() {
  if (!_sb) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) throw new Error("NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing");
    _sb = createClient(url, key, { auth: { persistSession: false } });
  }
  return _sb.storage.from("media");
}
