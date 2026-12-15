export async function onRequestGet(context) {
  const { params, request, env } = context;
  const key = Array.isArray(params.path) ? params.path.join('/') : params.path;

  // Lấy cardId từ key dạng graduation-cards/{cardId}/export/card.png
  const parts = key.split('/');
  const cardId = parts[1];

  const card = await env.DB.prepare(
    `SELECT visibility, status FROM cards WHERE id = ?`
  ).bind(cardId).first();

  if (!card) return new Response('Not Found', { status: 404 });

  // Nếu thiệp không phải PUBLIC + APPROVED, bắt buộc phải có header Admin mới được xem ảnh[cite: 1]
  const isPublicApproved = card.visibility === 'PUBLIC' && card.status === 'APPROVED';
  if (!isPublicApproved) {
    const authPass = request.headers.get('X-Admin-Password');
    if (!authPass || authPass !== env.ADMIN_PASSWORD) {
      return new Response('Forbidden: Private Card Asset', { status: 403 });
    }
  }

  const object = await env.BUCKET.get(key);
  if (!object) return new Response('Image Not Found', { status: 404 });

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('etag', object.httpEtag);
  return new Response(object.body, { headers });
}