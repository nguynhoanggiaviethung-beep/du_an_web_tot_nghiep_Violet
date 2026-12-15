const canvas = document.getElementById('wishCanvas');
const ctx = canvas.getContext('2d');

// Trạng thái thiết kế chuẩn (sẽ lưu thành design_json trong D1)
const state = {
  bgColor: '#F7EBDD',
  frameId: 'none',
  message: '',
  fontFamily: "'Caveat', cursive",
  senderName: '',
  isAnonymous: false,
  items: [], // Chứa ảnh (tối đa 3) và sticker
  selectedId: null
};

// Danh sách khung ảnh tự thiết kế (Sau này bạn thay bằng đường dẫn file PNG của bạn trong assets/frames/)
const FRAMES = {
  none: null,
  'y2k-star': createDemoFrameSVG('#8A4FFF', '✦ GRADUATION 2026 ✦'),
  'retro-win': createDemoFrameSVG('#3A6EA5', '🪟 A_Little_Wish.exe')
};

function createDemoFrameSVG(color, label) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
    <rect x="24" y="24" width="1032" height="1302" rx="28" fill="none" stroke="${color}" stroke-width="24"/>
    <rect x="48" y="48" width="984" height="64" rx="12" fill="${color}"/>
    <text x="80" y="90" fill="#ffffff" font-family="monospace" font-size="32" font-weight="bold">${label}</text>
    <text x="980" y="90" fill="#ffffff" font-family="monospace" font-size="32" font-weight="bold">[ _ ] [ X ]</text>
  </svg>`;
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  img.onload = () => render();
  return img;
}

// Hàm vẽ toàn bộ 4 lớp lên Canvas 1080x1350
function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // LỚP 1: Nền giấy + họa tiết chấm bi Y2K nhẹ
  ctx.fillStyle = state.bgColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  for (let x = 40; x < canvas.width; x += 60) {
    for (let y = 40; y < canvas.height; y += 60) {
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // LỚP 2: Vẽ các ảnh kỷ niệm người dùng tải lên
  state.items
    .filter(item => item.type === 'photo')
    .forEach(item => drawTransformableItem(item));

  // LỚP 3: Vẽ Khung ảnh PNG tự thiết kế đè lên viền ảnh
  const activeFrame = FRAMES[state.frameId];
  if (activeFrame && activeFrame.complete) {
    ctx.drawImage(activeFrame, 0, 0, canvas.width, canvas.height);
  }

  // LỚP 4A: Vẽ hộp lời chúc & tên người gửi
  drawMessageBox();

  // LỚP 4B: Vẽ các Sticker trang trí trên cùng
  state.items
    .filter(item => item.type === 'sticker')
    .forEach(item => drawTransformableItem(item));
}

function drawTransformableItem(item) {
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate((item.rotation * Math.PI) / 180);
  ctx.scale(item.scale, item.scale);

  if (item.type === 'photo' && item.img) {
    const pad = 18;
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,0.2)';
    ctx.shadowBlur = 16;
    ctx.fillRect(-item.w / 2 - pad, -item.h / 2 - pad, item.w + pad * 2, item.h + pad * 2 + 24);
    ctx.shadowBlur = 0;
    ctx.drawImage(item.img, -item.w / 2, -item.h / 2, item.w, item.h);
  } else if (item.type === 'sticker') {
    ctx.font = '110px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.emoji, 0, 0);
  }

  // Khung chọn nét đứt khi đang thao tác
  if (item.id === state.selectedId) {
    ctx.strokeStyle = '#8A4FFF';
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 8]);
    const boxW = item.type === 'photo' ? item.w + 44 : 130;
    const boxH = item.type === 'photo' ? item.h + 68 : 130;
    ctx.strokeRect(-boxW / 2, -boxH / 2, boxW, boxH);
  }

  ctx.restore();
}

function drawMessageBox() {
  const msg = state.message.trim() || 'Chúc mừng tốt nghiệp! Viết lời chúc của bạn ở cột bên phải nhé ✨';
  const author = state.isAnonymous
    ? '— Ẩn danh'
    : state.senderName.trim()
      ? `— ${state.senderName.trim()}`
      : '';

  const boxX = 90;
  const boxY = 860;
  const boxW = 900;
  const boxH = 390;

  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.strokeStyle = '#373230';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 20);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#231F20';
  const isHandwriting = state.fontFamily.includes('Caveat');
  const fontSize = isHandwriting ? 48 : 34;
  ctx.font = `${fontSize}px ${state.fontFamily}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  wrapText(ctx, msg, boxX + 40, boxY + 36, boxW - 80, fontSize * 1.25, 6);

  if (author) {
    ctx.font = `bold 32px 'DM Sans', sans-serif`;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#5B2C6F';
    ctx.fillText(author, boxX + boxW - 40, boxY + boxH - 55);
  }
  ctx.restore();
}

function wrapText(context, text, x, y, maxWidth, lineHeight, maxLines) {
  const paragraphs = text.split('\n');
  let lineCount = 0;

  for (let p = 0; p < paragraphs.length; p++) {
    const words = paragraphs[p].split(' ');
    let line = '';

    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' ';
      const metrics = context.measureText(testLine);
      if (metrics.width > maxWidth && n > 0) {
        context.fillText(line, x, y);
        line = words[n] + ' ';
        y += lineHeight;
        lineCount++;
        if (lineCount >= maxLines) return;
      } else {
        line = testLine;
      }
    }
    context.fillText(line, x, y);
    y += lineHeight;
    lineCount++;
    if (lineCount >= maxLines) return;
  }
}

// --- SỰ KIỆN TƯƠNG TÁC ---

// 1. Đổi màu nền
document.querySelectorAll('#bgSwatches .swatch-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#bgSwatches .swatch-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.bgColor = btn.dataset.color;
    render();
  });
});

// 2. Upload & nén ảnh tự động (Tối đa 3 ảnh)
document.getElementById('photoUpload').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const photoItems = state.items.filter(i => i.type === 'photo');
  if (photoItems.length >= 3) {
    alert('Bạn chỉ có thể thêm tối đa 3 ảnh cho mỗi tấm thiệp!');
    e.target.value = '';
    return;
  }

  const reader = new FileReader();
  reader.onload = (event) => {
    const img = new Image();
    img.onload = () => {
      const maxW = 480;
      const ratio = maxW / img.width;
      const w = maxW;
      const h = img.height * ratio;

      const newItem = {
        id: 'photo_' + Date.now(),
        type: 'photo',
        img,
        x: 340 + photoItems.length * 180,
        y: 440 + photoItems.length * 40,
        w,
        h,
        scale: 1,
        rotation: (photoItems.length - 1) * 6
      };

      state.items.push(newItem);
      state.selectedId = newItem.id;
      document.getElementById('photoCount').textContent = photoItems.length + 1;
      syncSliders();
      render();
    };
    img.src = event.target.result;
  };
  reader.readAsDataURL(file);
  e.target.value = '';
});

// 3. Chọn khung ảnh
document.querySelectorAll('#frameSelector .item-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#frameSelector .item-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.frameId = btn.dataset.frame;
    render();
  });
});

// 4. Thêm Sticker
document.querySelectorAll('#stickerSelector .item-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const newSticker = {
      id: 'sticker_' + Date.now(),
      type: 'sticker',
      emoji: btn.dataset.sticker,
      x: 540 + (Math.random() * 200 - 100),
      y: 350 + (Math.random() * 200 - 100),
      scale: 1,
      rotation: Math.floor(Math.random() * 30 - 15)
    };
    state.items.push(newSticker);
    state.selectedId = newSticker.id;
    syncSliders();
    render();
  });
});

// 5. Kéo thả phần tử trên Canvas (Chuột & cảm ứng điện thoại)
let isDragging = false;
let dragOffsetX = 0;
let dragOffsetY = 0;

function getCanvasCoords(e) {
  const rect = canvas.getBoundingClientRect();
  const clientX = e.touches ? e.touches[0].clientX : e.clientX;
  const clientY = e.touches ? e.touches[0].clientY : e.clientY;
  return {
    x: ((clientX - rect.left) / rect.width) * canvas.width,
    y: ((clientY - rect.top) / rect.height) * canvas.height
  };
}

function handlePointerDown(e) {
  const pos = getCanvasCoords(e);
  for (let i = state.items.length - 1; i >= 0; i--) {
    const item = state.items[i];
    const hitRadius = item.type === 'photo' ? (item.w * item.scale) / 2 : 70 * item.scale;
    if (Math.hypot(pos.x - item.x, pos.y - item.y) <= hitRadius) {
      state.selectedId = item.id;
      isDragging = true;
      dragOffsetX = pos.x - item.x;
      dragOffsetY = pos.y - item.y;
      syncSliders();
      render();
      return;
    }
  }
  state.selectedId = null;
  render();
}

function handlePointerMove(e) {
  if (!isDragging || !state.selectedId) return;
  e.preventDefault();
  const pos = getCanvasCoords(e);
  const item = state.items.find(i => i.id === state.selectedId);
  if (item) {
    item.x = pos.x - dragOffsetX;
    item.y = pos.y - dragOffsetY;
    render();
  }
}

function handlePointerUp() {
  isDragging = false;
}

canvas.addEventListener('mousedown', handlePointerDown);
window.addEventListener('mousemove', handlePointerMove);
window.addEventListener('mouseup', handlePointerUp);

canvas.addEventListener('touchstart', handlePointerDown, { passive: false });
window.addEventListener('touchmove', handlePointerMove, { passive: false });
window.addEventListener('touchend', handlePointerUp);

// 6. Thanh trượt Phóng to / Xoay / Xóa
function syncSliders() {
  const item = state.items.find(i => i.id === state.selectedId);
  if (!item) return;
  document.getElementById('scaleSlider').value = item.scale;
  document.getElementById('rotateSlider').value = item.rotation;
}

document.getElementById('scaleSlider').addEventListener('input', (e) => {
  const item = state.items.find(i => i.id === state.selectedId);
  if (item) {
    item.scale = parseFloat(e.target.value);
    render();
  }
});

document.getElementById('rotateSlider').addEventListener('input', (e) => {
  const item = state.items.find(i => i.id === state.selectedId);
  if (item) {
    item.rotation = parseInt(e.target.value, 10);
    render();
  }
});

document.getElementById('deleteSelectedBtn').addEventListener('click', () => {
  if (!state.selectedId) return;
  state.items = state.items.filter(i => i.id !== state.selectedId);
  state.selectedId = null;
  document.getElementById('photoCount').textContent = state.items.filter(i => i.type === 'photo').length;
  render();
});

// 7. Cập nhật chữ & thông tin người gửi theo thời gian thực
document.getElementById('wishMessage').addEventListener('input', (e) => {
  state.message = e.target.value;
  document.getElementById('charCount').textContent = e.target.value.length;
  render();
});

document.getElementById('fontSelector').addEventListener('change', (e) => {
  state.fontFamily = e.target.value;
  render();
});

document.getElementById('senderName').addEventListener('input', (e) => {
  state.senderName = e.target.value;
  render();
});

document.getElementById('displayAnonymously').addEventListener('change', (e) => {
  state.isAnonymous = e.target.checked;
  render();
});

// 8. Xuất file PNG 1080x1350 sắc nét (Tắt viền chọn trước khi xuất)
document.getElementById('downloadPngBtn').addEventListener('click', () => {
  const prevSelected = state.selectedId;
  state.selectedId = null;
  render();

  const link = document.createElement('a');
  link.download = `graduation-wish-${Date.now()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();

  state.selectedId = prevSelected;
  render();
});

// 9. Gửi Thiệp lên Cloudflare Workers API (/api/cards)
document.getElementById('submitCardForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const submitBtn = e.target.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  submitBtn.textContent = '⏳ Đang gửi thiệp...';

  const prevSelected = state.selectedId;
  state.selectedId = null;
  render();

  canvas.toBlob(async (blob) => {
    try {
      const formData = new FormData();
      formData.append('sender_name', document.getElementById('senderName').value.trim());
      formData.append('display_anonymously', state.isAnonymous ? '1' : '0');
      formData.append('instagram_handle', document.getElementById('instagramHandle').value.trim());
      formData.append('message', state.message.trim());
      formData.append('visibility', document.getElementById('visibilitySelect').value);
      formData.append('allow_story', document.getElementById('allowStory').checked ? '1' : '0');
      formData.append('design_json', JSON.stringify({
        bgColor: state.bgColor,
        frameId: state.frameId,
        fontFamily: state.fontFamily,
        items: state.items.map(({ img, ...rest }) => rest)
      }));
      formData.append('card_png', blob, 'card.png');

      const res = await fetch('/api/cards', { method: 'POST', body: formData });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || 'Gửi thất bại');

      const msgNote = data.visibility === 'PUBLIC'
        ? 'Thiệp của bạn sẽ xuất hiện trên The Wall sau khi được duyệt!'
        : 'Thiệp riêng tư của bạn đã được gửi an toàn đến chủ nhân website!';
      alert(`🎉 Gửi thiệp thành công!\n\n${msgNote}\nBạn có thể bấm nút "Tải PNG" để lưu kỷ niệm nhé.`);
    } catch (err) {
      alert('❌ Lỗi: ' + err.message + '\n\n(Lưu ý: Tính năng gửi online chỉ hoạt động sau khi bạn deploy website lên Cloudflare Pages)');
    } finally {
      state.selectedId = prevSelected;
      render();
      submitBtn.disabled = false;
      submitBtn.textContent = '🚀 Gửi Thiệp Tốt Nghiệp';
    }
  }, 'image/png');
});

// Khởi chạy lần đầu
document.fonts.ready.then(() => render());