import { createBrowserClient } from '@supabase/ssr';
import { Database } from '@/lib/content/database';

// Used inside Client Components only.
// Reads the public env vars, safe to expose to the browser.
export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
