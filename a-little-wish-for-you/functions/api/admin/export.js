export async function onRequestGet(context) {
  const { request, env } = context;
  if (request.headers.get('X-Admin-Password') !== env.ADMIN_PASSWORD) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { results } = await env.DB.prepare(`SELECT * FROM cards ORDER BY created_at DESC`).all();
  return new Response(JSON.stringify(results, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="graduation-backup-${new Date().toISOString().slice(0,10)}.json"`
    }
  });
}