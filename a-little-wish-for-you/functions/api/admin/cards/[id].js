export async function onRequestPost(context) {
  const { params, request, env } = context;
  if (request.headers.get('X-Admin-Password') !== env.ADMIN_PASSWORD) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { status } = await request.json(); // 'APPROVED' hoặc 'REJECTED'
  const now = new Date().toISOString();

  await env.DB.prepare(
    `UPDATE cards SET status = ?, updated_at = ? WHERE id = ?`
  ).bind(status, now, params.id).run();

  return Response.json({ success: true });
}

export async function onRequestDelete(context) {
  const { params, request, env } = context;
  if (request.headers.get('X-Admin-Password') !== env.ADMIN_PASSWORD) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Xóa file ảnh trên R2 trước khi xóa record trong D1[cite: 1]
  const { results: assets } = await env.DB.prepare(
    `SELECT r2_key FROM card_assets WHERE card_id = ?`
  ).bind(params.id).all();

  for (const asset of assets) {
    await env.BUCKET.delete(asset.r2_key);
  }

  await env.DB.prepare(`DELETE FROM cards WHERE id = ?`).bind(params.id).run();
  return Response.json({ success: true });
}