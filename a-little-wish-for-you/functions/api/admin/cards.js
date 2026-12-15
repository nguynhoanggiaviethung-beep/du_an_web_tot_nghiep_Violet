export async function onRequestGet(context) {
  const { request, env } = context;
  if (request.headers.get('X-Admin-Password') !== env.ADMIN_PASSWORD) {
    return Response.json({ error: 'Sai mật khẩu Admin' }, { status: 401 });
  }

  const { results } = await env.DB.prepare(
    `SELECT c.*, a.r2_key
     FROM cards c
     LEFT JOIN card_assets a ON c.id = a.card_id AND a.asset_type = 'EXPORTED_PNG'
     ORDER BY c.created_at DESC`
  ).all();

  return Response.json({ cards: results });
}