export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    try {
      // 1. API: Lấy danh sách thiệp PUBLIC + APPROVED cho The Wall
      if (path === '/api/cards' && request.method === 'GET') {
        const { results } = await env.DB.prepare(
          `SELECT c.id, c.sender_name, c.display_anonymously, c.instagram_handle, c.message, c.created_at, a.r2_key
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

      // 2. API: Nhận thiệp mới từ người gửi
      if (path === '/api/cards' && request.method === 'POST') {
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

        await env.DB.prepare(
          `INSERT INTO cards (id, sender_name, display_anonymously, instagram_handle, message, design_json, visibility, status, allow_story, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?, ?)`
        ).bind(cardId, senderName, isAnon, igHandle, message, designJson, visibility, allowStory, now, now).run();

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
      }

      // 3. API: Phục vụ ảnh từ R2 & bảo vệ ảnh PRIVATE
      if (path.startsWith('/api/images/') && request.method === 'GET') {
        const key = path.replace('/api/images/', '');
        const cardId = key.split('/')[1];

        const card = await env.DB.prepare(
          `SELECT visibility, status FROM cards WHERE id = ?`
        ).bind(cardId).first();

        if (!card) return new Response('Not Found', { status: 404 });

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

      // 4. API Admin: Lấy danh sách tất cả thiệp
      if (path === '/api/admin/cards' && request.method === 'GET') {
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

      // 5. API Admin: Xuất dữ liệu Backup JSON
      if (path === '/api/admin/export' && request.method === 'GET') {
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

      // 6. API Admin: Duyệt / Ẩn / Xóa từng thiệp
      if (path.startsWith('/api/admin/cards/')) {
        if (request.headers.get('X-Admin-Password') !== env.ADMIN_PASSWORD) {
          return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const id = path.replace('/api/admin/cards/', '');

        if (request.method === 'POST') {
          const { status } = await request.json();
          const now = new Date().toISOString();
          await env.DB.prepare(
            `UPDATE cards SET status = ?, updated_at = ? WHERE id = ?`
          ).bind(status, now, id).run();
          return Response.json({ success: true });
        }

        if (request.method === 'DELETE') {
          const { results: assets } = await env.DB.prepare(
            `SELECT r2_key FROM card_assets WHERE card_id = ?`
          ).bind(id).all();

          for (const asset of assets) {
            await env.BUCKET.delete(asset.r2_key);
          }

          await env.DB.prepare(`DELETE FROM cards WHERE id = ?`).bind(id).run();
          return Response.json({ success: true });
        }
      }

      // 7. Mặc định: Trả về các file giao diện tĩnh (index.html, create.html, css, js...)
      return env.ASSETS.fetch(request);

    } catch (err) {
      return Response.json({ error: 'Lỗi Server: ' + err.message }, { status: 500 });
    }
  }
};