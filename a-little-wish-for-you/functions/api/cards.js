export async function onRequestGet(context) {
  const { env } = context;
  // Chỉ lấy thiệp PUBLIC và APPROVED theo đúng quy tắc bảo mật[cite: 1]
  const { results } = await env.DB.prepare(
    `SELECT c.id, c.sender_name, c.display_anonymously, c.instagram_handle, c.message, c.created_at,
            a.r2_key
     FROM cards c
     LEFT JOIN card_assets a ON c.id = a.card_id AND a.asset_type = 'EXPORTED_PNG'
     WHERE c.visibility = 'PUBLIC' AND c.status = 'APPROVED'
     ORDER BY c.created_at DESC`
  ).all();

  const cards = results.map(row => ({
    id: row.id,
    sender_name: row.display_anonymously ? 'Ẩn danh' : (row.sender_name || 'Ẩn danh'),
    instagram_handle: row.instagram_handle || '',
    message: row.message,
    created_at: row.created_at,
    image_url: row.r2_key ? `/api/images/${row.r2_key}` : ''
  }));

  return Response.json({ cards });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    const formData = await request.formData();
    const message = (formData.get('message') || '').toString().trim();
    if (!message || message.length > 1000) {
      return Response.json({ error: 'Lời chúc không hợp lệ (1-1000 ký tự).' }, { status: 400 });
    }

    const visibility = formData.get('visibility') === 'PRIVATE' ? 'PRIVATE' : 'PUBLIC';
    const allowStory = formData.get('allow_story') === '1' ? 1 : 0;
    const isAnon = formData.get('display_anonymously') === '1' ? 1 : 0;
    const senderName = isAnon ? null : (formData.get('sender_name') || '').toString().trim();
    const igHandle = (formData.get('instagram_handle') || '').toString().trim();
    const designJson = (formData.get('design_json') || '{}').toString();
    const imageFile = formData.get('card_png');

    const cardId = crypto.randomUUID();
    const now = new Date().toISOString();

    // 1. Lưu metadata vào D1 (Trạng thái mặc định PENDING để chờ bạn duyệt)[cite: 1]
    await env.DB.prepare(
      `INSERT INTO cards (id, sender_name, display_anonymously, instagram_handle, message, design_json, visibility, status, allow_story, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?, ?)`
    ).bind(cardId, senderName, isAnon, igHandle, message, designJson, visibility, allowStory, now, now).run();

    // 2. Lưu file ảnh PNG xuất ra vào R2[cite: 1]
    if (imageFile && typeof imageFile.arrayBuffer === 'function') {
      const assetId = crypto.randomUUID();
      const r2Key = `graduation-cards/${cardId}/export/card.png`;
      const buffer = await imageFile.arrayBuffer();

      await env.BUCKET.put(r2Key, buffer, {
        httpMetadata: { contentType: 'image/png' }
      });

      await env.DB.prepare(
        `INSERT INTO card_assets (id, card_id, asset_type, r2_key, mime_type, size_bytes, created_at)
         VALUES (?, ?, 'EXPORTED_PNG', ?, 'image/png', ?, ?)`
      ).bind(assetId, cardId, r2Key, buffer.byteLength, now).run();
    }

    return Response.json({ success: true, id: cardId, visibility });
  } catch (err) {
    return Response.json({ error: 'Lỗi hệ thống: ' + err.message }, { status: 500 });
  }
}