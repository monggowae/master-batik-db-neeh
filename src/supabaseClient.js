import { createClient } from "@supabase/supabase-js";

// ============================================================================
// 1. SUPABASE PROJECT URL
// Paste your Supabase Project URL here (or project ID, e.g. "https://xyz.supabase.co")
// ============================================================================
const SUPABASE_URL = "https://nspwflxtwtksvxnpgwju.supabase.co";

// ============================================================================
// 2. SUPABASE PUBLIC (ANON) KEY
// Paste your Supabase publishable / anon public API key here
// ============================================================================
const SUPABASE_PUBLIC_KEY = "sb_publishable_x9CHr41bmLmT-F-rVE7FlQ_eproOb39";

// Normalize URL in case only the project ref/ID was provided
const formattedUrl = SUPABASE_URL.startsWith("http://") || SUPABASE_URL.startsWith("https://")
  ? SUPABASE_URL
  : `https://${SUPABASE_URL}.supabase.co`;

// Export the initialized Supabase client
export const supabase = createClient(formattedUrl, SUPABASE_PUBLIC_KEY);
