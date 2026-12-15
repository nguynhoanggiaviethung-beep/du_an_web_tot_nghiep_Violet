// Tự động tạo danh sách 19 nền từ assets/frames/nền 1.png đến nền 19.png
const TOTAL_FRAME_BGS = 19;
const FALLBACK_COLORS = [
  '#FAF5EB', '#E9D8FD', '#FCE7F3', '#E0F2FE', '#FEF3C7',
  '#F3E8FF', '#DCFCE7', '#FFE4E6', '#EDE9FE', '#FAE8FF'
];

const FRAME_BACKGROUNDS = Array.from({ length: TOTAL_FRAME_BGS }, (_, idx) => {
  const num = idx + 1;
  const fileName = `nền ${num}`;
  return {
    id: `nen-${num}`,
    fileName,
    label: `Nền ${num}`,
    src: encodeURI(`assets/frames/${fileName}.png`),
    fallbackColor: FALLBACK_COLORS[idx % FALLBACK_COLORS.length]
  };
});

const state = {
  selectedBg: FRAME_BACKGROUNDS[0],
  selectedShape: 'rect', // 'rect' | 'square' | 'circle' | 'heart' | 'flower'
  bgImageObj: null,
  userImageObj: null,
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
  isDragging: false,
  dragStartX: 0,
  dragStartY: 0
};

const canvas = document.getElementById('preview-canvas');
const ctx = canvas.getContext('2d');

// Khởi tạo thanh trượt ngang chọn 19 nền + 2 nút lướt trái/phải
function initBgSelector() {
  const track = document.getElementById('bg-selector-grid');
  const prevBtn = document.getElementById('bg-prev-btn');
  const nextBtn = document.getElementById('bg-next-btn');
  const bgNameLabel = document.getElementById('selected-bg-name');

  track.innerHTML = '';

  FRAME_BACKGROUNDS.forEach((bg, index) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bg-option-btn' + (index === 0 ? ' active' : '');

    const img = document.createElement('img');
    img.src = bg.src;
    img.alt = bg.label;
    img.className = 'bg-thumb';

    const fallbackDiv = document.createElement('div');
    fallbackDiv.style.cssText = `display:none; width:100%; height:38px; border-radius:4px; background:${bg.fallbackColor};`;

    let extStep = 0;
    img.onerror = () => {
      extStep++;
      if (extStep === 1) {
        bg.src = encodeURI(`assets/frames/${bg.fileName}.jpg`);
        img.src = bg.src;
      } else if (extStep === 2) {
        bg.src = encodeURI(`assets/frames/${bg.fileName}.jpeg`);
        img.src = bg.src;
      } else if (extStep === 3) {
        bg.src = encodeURI(`assets/frames/${bg.fileName}.webp`);
        img.src = bg.src;
      } else {
        img.style.display = 'none';
        fallbackDiv.style.display = 'block';
      }
    };

    const span = document.createElement('span');
    span.textContent = bg.label;

    btn.appendChild(img);
    btn.appendChild(fallbackDiv);
    btn.appendChild(span);

    btn.addEventListener('click', () => {
      document.querySelectorAll('.bg-option-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      if (bgNameLabel) bgNameLabel.textContent = `Đang chọn: ${bg.label}`;
      btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      selectBackground(bg);
    });

    track.appendChild(btn);
  });

  if (prevBtn && nextBtn) {
    prevBtn.addEventListener('click', () => {
      track.scrollBy({ left: -220, behavior: 'smooth' });
    });
    nextBtn.addEventListener('click', () => {
      track.scrollBy({ left: 220, behavior: 'smooth' });
    });
  }

  selectBackground(FRAME_BACKGROUNDS[0]);
}

function selectBackground(bg) {
  state.selectedBg = bg;
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    state.bgImageObj = img;
    renderCanvas();
  };
  img.onerror = () => {
    state.bgImageObj = null;
    renderCanvas();
  };
  img.src = bg.src;
}

// Khởi tạo nút chọn 5 dáng khung
function initShapeSelector() {
  const buttons = document.querySelectorAll('.shape-btn');
  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      buttons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.selectedShape = btn.dataset.shape;
      renderCanvas();
    });
  });
}

// Tạo ảnh mẫu mặc định
function createPlaceholderPhoto() {
  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = 600;
  tempCanvas.height = 600;
  const tctx = tempCanvas.getContext('2d');

  const grad = tctx.createLinearGradient(0, 0, 600, 600);
  grad.addColorStop(0, '#E9D5FF');
  grad.addColorStop(0.5, '#F5D0FE');
  grad.addColorStop(1, '#FDE68A');
  tctx.fillStyle = grad;
  tctx.fillRect(0, 0, 600, 600);

  tctx.fillStyle = '#4C1D95';
  tctx.font = 'bold 34px sans-serif';
  tctx.textAlign = 'center';
  tctx.fillText('🎓 GRADUATION 2026', 300, 285);
  tctx.font = '24px sans-serif';
  tctx.fillText('Chọn ảnh kỷ niệm của bạn', 300, 330);

  const img = new Image();
  img.onload = () => {
    state.userImageObj = img;
    renderCanvas();
  };
  img.src = tempCanvas.toDataURL();
}

// Vẽ đường dẫn hình học (Path) TO RÕ GẦN SÁT VIỀN cho 5 kiểu khung
function traceFrameShapePath(c, shape, w, h) {
  const cx = w / 2;
  const cy = h / 2;
  c.beginPath();

  if (shape === 'rect') {
    // Khung hình chữ nhật mở rộng sát viền (84% rộng x 88% cao)
    const rw = w * 0.84;
    const rh = h * 0.88;
    const x = cx - rw / 2;
    const y = cy - rh / 2;
    c.roundRect(x, y, rw, rh, 26);
  } else if (shape === 'square') {
    // Khung hình vuông lớn (85% chiều rộng)
    const size = w * 0.85;
    const x = cx - size / 2;
    const y = cy - size / 2;
    c.roundRect(x, y, size, size, 24);
  } else if (shape === 'circle') {
    // Khung hình tròn lớn (bán kính 43.5% chiều rộng -> đường kính 87%)
    const r = w * 0.435;
    c.arc(cx, cy, r, 0, Math.PI * 2);
  } else if (shape === 'heart') {
    // Khung trái tim phóng to gần sát hai mép ngang (rộng ~88% canvas)
    const scale = w * 0.0585;
    const topY = cy - 9.2 * scale;
    c.moveTo(cx, topY + 3.4 * scale);
    c.bezierCurveTo(cx, topY, cx - 7.5 * scale, topY, cx - 7.5 * scale, topY + 5.4 * scale);
    c.bezierCurveTo(cx - 7.5 * scale, topY + 10.6 * scale, cx, topY + 14.8 * scale, cx, topY + 18.2 * scale);
    c.bezierCurveTo(cx, topY + 14.8 * scale, cx + 7.5 * scale, topY + 10.6 * scale, cx + 7.5 * scale, topY + 5.4 * scale);
    c.bezierCurveTo(cx + 7.5 * scale, topY, cx, topY, cx, topY + 3.4 * scale);
  } else if (shape === 'flower') {
    // Khung bông hoa 6 cánh nở to gần sát viền (~88% chiều rộng)
    const petals = 6;
    const baseR = w * 0.375;
    const lobeAmp = w * 0.072;
    const steps = 180;
    for (let i = 0; i <= steps; i++) {
      const theta = (i / steps) * Math.PI * 2;
      const r = baseR + lobeAmp * Math.cos(petals * theta);
      const px = cx + r * Math.cos(theta);
      const py = cy + r * Math.sin(theta);
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
  }

  c.closePath();
}

// Vẽ toàn bộ tấm thiệp lên Canvas
function renderCanvas() {
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // 1. Vẽ lớp Nền khung (nền 1 -> nền 19)
  if (state.bgImageObj) {
    const imgRatio = state.bgImageObj.width / state.bgImageObj.height;
    const canvasRatio = w / h;
    let dw, dh, dx, dy;
    if (imgRatio > canvasRatio) {
      dh = h;
      dw = h * imgRatio;
      dx = (w - dw) / 2;
      dy = 0;
    } else {
      dw = w;
      dh = w / imgRatio;
      dx = 0;
      dy = (h - dh) / 2;
    }
    ctx.drawImage(state.bgImageObj, dx, dy, dw, dh);
  } else {
    ctx.fillStyle = state.selectedBg.fallbackColor || '#FAF5EB';
    ctx.fillRect(0, 0, w, h);
  }

  // 2. Đổ bóng nhẹ phía dưới lỗ khung
  ctx.save();
  traceFrameShapePath(ctx, state.selectedShape, w, h);
  ctx.shadowColor = 'rgba(59, 30, 109, 0.3)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  // 3. Cắt theo hình dáng khung và vẽ ảnh của người dùng vào bên trong
  ctx.save();
  traceFrameShapePath(ctx, state.selectedShape, w, h);
  ctx.clip();

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);

  if (state.userImageObj) {
    const img = state.userImageObj;
    const targetBox = w * 0.88;
    const baseScale = Math.max(targetBox / img.width, (h * 0.88) / img.height);
    const finalScale = baseScale * state.zoom;

    const drawW = img.width * finalScale;
    const drawH = img.height * finalScale;
    const drawX = (w - drawW) / 2 + state.offsetX;
    const drawY = (h - drawH) / 2 + state.offsetY;

    ctx.drawImage(img, drawX, drawY, drawW, drawH);
  }
  ctx.restore();

  // 4. Vẽ viền đôi vàng kem quanh mép khung
  ctx.save();
  traceFrameShapePath(ctx, state.selectedShape, w, h);
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#FFFDF9';
  ctx.stroke();

  ctx.lineWidth = 3;
  ctx.strokeStyle = '#C9A86A';
  ctx.stroke();
  ctx.restore();
}

// Lắng nghe sự kiện tải ảnh, thu phóng, kéo chỉnh vị trí ảnh và nhập chữ
function bindEvents() {
  const photoInput = document.getElementById('photo-input');
  const fileNameLabel = document.getElementById('file-name-label');
  const zoomSlider = document.getElementById('photo-zoom');
  const zoomVal = document.getElementById('zoom-val');
  const msgInput = document.getElementById('message-input');
  const senderInput = document.getElementById('sender-input');
  const charCount = document.getElementById('char-count');

  photoInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    fileNameLabel.textContent = file.name;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        state.userImageObj = img;
        state.zoom = 1;
        state.offsetX = 0;
        state.offsetY = 0;
        zoomSlider.value = 1;
        zoomVal.textContent = '100%';
        renderCanvas();
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

  zoomSlider.addEventListener('input', (e) => {
    state.zoom = parseFloat(e.target.value);
    zoomVal.textContent = Math.round(state.zoom * 100) + '%';
    renderCanvas();
  });

  canvas.style.cursor = 'grab';
  canvas.addEventListener('mousedown', (e) => {
    state.isDragging = true;
    state.dragStartX = e.clientX - state.offsetX;
    state.dragStartY = e.clientY - state.offsetY;
    canvas.style.cursor = 'grabbing';
  });

  window.addEventListener('mousemove', (e) => {
    if (!state.isDragging) return;
    state.offsetX = e.clientX - state.dragStartX;
    state.offsetY = e.clientY - state.dragStartY;
    renderCanvas();
  });

  window.addEventListener('mouseup', () => {
    if (state.isDragging) {
      state.isDragging = false;
      canvas.style.cursor = 'grab';
    }
  });

  canvas.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    state.isDragging = true;
    state.dragStartX = e.touches[0].clientX - state.offsetX;
    state.dragStartY = e.touches[0].clientY - state.offsetY;
  }, { passive: true });

  window.addEventListener('touchmove', (e) => {
    if (!state.isDragging || e.touches.length !== 1) return;
    state.offsetX = e.touches[0].clientX - state.dragStartX;
    state.offsetY = e.touches[0].clientY - state.dragStartY;
    renderCanvas();
  }, { passive: true });

  window.addEventListener('touchend', () => {
    state.isDragging = false;
  });

  msgInput.addEventListener('input', () => {
    const val = msgInput.value.trim();
    charCount.textContent = `${msgInput.value.length} / 400`;
    document.getElementById('preview-msg').textContent =
      val || 'Chúc mừng tốt nghiệp nha! Chúc hành trình sắp tới thật rực rỡ ✦';
  });

  senderInput.addEventListener('input', () => {
    const val = senderInput.value.trim();
    document.getElementById('preview-sender').textContent =
      val ? `— TỪ: ${val.toUpperCase()}` : '— TỪ: MỘT NGƯỜI BẠN';
  });

  document.getElementById('wish-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const statusBox = document.getElementById('form-status');
    const submitBtn = document.getElementById('submit-btn');

    const message = msgInput.value.trim();
    if (!message) {
      statusBox.className = 'status-banner error';
      statusBox.textContent = 'Vui lòng nhập lời chúc tốt nghiệp trước khi gửi nhé!';
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = '⏳ ĐANG GHÉP KHUNG & GỬI...';
    statusBox.className = 'status-banner';

    try {
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png', 0.92));

      const formData = new FormData();
      formData.append('sender_name', senderInput.value.trim() || 'Ẩn danh');
      formData.append('message', message);
      formData.append('is_public', document.getElementById('is-public-check').checked ? '1' : '0');
      formData.append('frame_bg', state.selectedBg.id);
      formData.append('frame_shape', state.selectedShape);
      if (blob) {
        formData.append('photos', blob, `wish-${Date.now()}.png`);
      }

      const res = await fetch('/api/wishes', {
        method: 'POST',
        body: formData
      });

      if (!res.ok) {
        throw new Error('Không thể gửi thiệp lúc này, vui lòng thử lại.');
      }

      statusBox.className = 'status-banner success';
      statusBox.textContent = '🎉 Đã gửi thiệp thành công! Cảm ơn lời chúc tốt nghiệp của bạn.';
      submitBtn.textContent = '✓ ĐÃ GỬI THÀNH CÔNG';

      setTimeout(() => {
        window.location.href = 'wall.html';
      }, 1500);
    } catch (err) {
      statusBox.className = 'status-banner error';
      statusBox.textContent = err.message || 'Có lỗi xảy ra khi gửi thiệp.';
      submitBtn.disabled = false;
      submitBtn.textContent = '✨ GỬI THIỆP TỐT NGHIỆP';
    }
  });
}

// Khởi chạy toàn bộ studio tạo thiệp
initBgSelector();
initShapeSelector();
createPlaceholderPhoto();
bindEvents();