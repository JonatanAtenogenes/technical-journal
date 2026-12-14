import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/content/database';

// Single alias for functions that receive a client as a parameter,
// so they don't repeat the generic everywhere.
export type TypedSupabaseClient = SupabaseClient<Database>;
