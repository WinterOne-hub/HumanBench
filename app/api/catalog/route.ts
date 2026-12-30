import { normalize } from '@/lib/live';
import { snapshot } from '@/lib/snapshot';
import { createClient } from '@supabase/supabase-js';
export const dynamic = 'force-dynamic';
let latest: ReturnType<typeof normalize> = [...snapshot],
  checked = 0;
export async function GET() {
  if (Date.now() - checked > 900000) {
    try {
      const res = await fetch('https://openrouter.ai/api/v1/models', {
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw Error();
      const fresh = normalize((await res.json()).data);
      if (!fresh.length) throw Error();
      const merged = [...new Map([...latest, ...fresh].map((m) => [m.id, m])).values()];
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
        key = process.env.SUPABASE_SERVICE_ROLE_KEY;
      if (url) {
        if (!key) throw Error();
        const db = createClient(url, key, { auth: { persistSession: false } });
        const { error } = await db.from('models').upsert(
          merged.map((m) => ({ id: m.id, metadata: m })),
          { onConflict: 'id' },
        );
        if (error) throw error;
        const { data, error: readError } = await db
          .from('models')
          .select('metadata')
          .not('metadata', 'is', null);
        if (readError) throw readError;
        latest = data.map((r) => r.metadata);
      } else latest = merged;
      checked = Date.now();
    } catch {
      return Response.json({ items: latest, checked, offline: true });
    }
  }
  return Response.json({ items: latest, checked });
}
