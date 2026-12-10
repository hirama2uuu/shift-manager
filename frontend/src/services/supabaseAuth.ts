import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const publishableKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY)?.trim();

// Only browser-safe project settings belong here. The client owns session persistence.
export const supabaseAuth = url && publishableKey
  ? createClient(url, publishableKey)
  : null;
