import { githubHandler } from '@/lib/github-server';
import { direct, repository } from '@/lib/github';
const handle = githubHandler({
  origin: process.env.HB_ORIGIN || '',
  client: process.env.HB_CLIENT_ID || '',
  secret: process.env.HB_CLIENT_SECRET || '',
  repo: repository,
});
export async function GET(req: Request, { params }: { params: Promise<{ action: string }> }) {
  if (!direct) return new Response(null, { status: 404 });
  return handle(req, (await params).action);
}
export const POST = GET;
