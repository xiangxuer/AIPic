const $ = (s) => document.querySelector(s);
const elFile = $('#fileInput');
const elChooseBtn = $('#chooseBtn');
const elFileName = $('#fileName');
const elText = $('#textInput');
const elLineHeight = $('#lineHeight');
const elFontSize = $('#fontSize');
const elFontColor = $('#fontColor');
const elStrokeColor = $('#strokeColor');
const elStrokeWidth = $('#strokeWidth');
const elBgColor = $('#bgColor');
const elBgAlpha = $('#bgAlpha');
const elBgAlphaVal = $('#bgAlphaVal');
const elSepToggle = $('#sepToggle');
const elSepColor = $('#sepColor');
const elSepAlpha = $('#sepAlpha');
const elSepAlphaVal = $('#sepAlphaVal');
const elPaddingX = $('#paddingX');
const elAlign = $('#align');
const elAutoscale = $('#autoscale');
const elMinFont = $('#minFontSize');
const elExportFmt = $('#exportFmt');
const elSave = $('#saveBtn');
const canvas = $('#canvas');
const ctx = canvas.getContext('2d');
const placeholder = $('#placeholder');
let imageBitmapCache = null;
function hexToRgba(hex, alpha) {
  const h = hex.replace('#', '');
  const n = parseInt(h, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}
function setCanvasSize(w, h) {
  canvas.width = w;
  canvas.height = h;
  canvas.style.display = 'block';
  placeholder.style.display = 'none';
}
function measureTextWidth(text, px) {
  ctx.save();
  ctx.font = `600 ${px}px "Microsoft YaHei","PingFang SC",Arial,sans-serif`;
  const width = ctx.measureText(text).width;
  ctx.restore();
  return width;
}
function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}
function parseLines() {
  const raw = elText.value.replace(/\r/g, '');
  return raw.split('\n').map(s => s.trim()).filter(Boolean);
}
function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}
function draw() {
  if (!imageBitmapCache) {
    alert('请先选择图片');
    return;
  }
  const lines = parseLines();
  const count = lines.length;
  const lineH = clamp(+elLineHeight.value || 40, 24, 120);
  const baseFont = clamp(+elFontSize.value || 20, 12, 72);
  const minFont = clamp(+elMinFont.value || 12, 8, 48);
  const padX = Math.max(0, +elPaddingX.value || 24);
  const sepOn = $('#sepToggle').checked;
  const sepH = sepOn ? 1 : 0;
  const w = imageBitmapCache.width;
  const h = imageBitmapCache.height;
  setCanvasSize(w, h);
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(imageBitmapCache, 0, 0, w, h);
  if (count === 0) {
    elSave.disabled = false;
    return;
  }
  const bg = hexToRgba(elBgColor.value, +elBgAlpha.value);
  const sep = hexToRgba(elSepColor.value, +elSepAlpha.value);
  let yBottom = h;
  const align = elAlign.value;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  for (let i = count - 1; i >= 0; i--) {
    const text = lines[i];
    const rectY = yBottom - lineH;
    ctx.fillStyle = bg;
    ctx.fillRect(0, rectY, w, lineH);
    if (sepOn && i !== 0) {
      ctx.fillStyle = sep;
      ctx.fillRect(0, rectY, w, sepH);
    }
    const avail = w - padX * 2;
    let px = baseFont;
    if (elAutoscale.checked) {
      let width = measureTextWidth(text, px);
      while (width > avail && px > minFont) {
        px -= 1;
        width = measureTextWidth(text, px);
      }
    }
    ctx.font = `600 ${px}px "Microsoft YaHei","PingFang SC",Arial,sans-serif`;
    ctx.fillStyle = elFontColor.value;
    const lw = Math.max(0, +elStrokeWidth.value || 2);
    ctx.lineWidth = lw;
    ctx.strokeStyle = elStrokeColor.value;
    let x = w / 2;
    if (align === 'left') x = padX;
    if (align === 'right') x = w - padX;
    if (align === 'center') ctx.textAlign = 'center';
    if (align === 'left') ctx.textAlign = 'left';
    if (align === 'right') ctx.textAlign = 'right';
    if (lw > 0) ctx.strokeText(text, x, rectY + lineH / 2);
    ctx.fillText(text, x, rectY + lineH / 2);
    yBottom = rectY - sepH;
  }
  elSave.disabled = false;
}
function save() {
  if (!canvas.width) return;
  const fmt = elExportFmt.value || 'png';
  const mime = fmt === 'jpeg' ? 'image/jpeg' : 'image/png';
  const q = fmt === 'jpeg' ? 0.92 : 1;
  canvas.toBlob((blob) => {
    const a = document.createElement('a');
    a.download = `subtitle_${Date.now()}.${fmt}`;
    a.href = URL.createObjectURL(blob);
    a.click();
    URL.revokeObjectURL(a.href);
  }, mime, q);
}
function updateAlphaLabels() {
  elBgAlphaVal.textContent = (+elBgAlpha.value).toFixed(2);
  elSepAlphaVal.textContent = (+elSepAlpha.value).toFixed(2);
}
elBgAlpha.addEventListener('input', updateAlphaLabels);
elSepAlpha.addEventListener('input', updateAlphaLabels);
updateAlphaLabels();
elChooseBtn.addEventListener('click', () => elFile.click());
elFile.addEventListener('change', async (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  elFileName.textContent = file.name;
  try {
    const img = await loadImage(file);
    let w = img.naturalWidth;
    let h = img.naturalHeight;
    const MAX = 6000;
    if (Math.max(w, h) > MAX) {
      const s = MAX / Math.max(w, h);
      w = Math.round(w * s);
      h = Math.round(h * s);
    }
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    off.getContext('2d').drawImage(img, 0, 0, w, h);
    imageBitmapCache = await createImageBitmap(off);
    setCanvasSize(w, h);
    ctx.drawImage(imageBitmapCache, 0, 0);
    elSave.disabled = false;
  } catch {
    alert('图片加载失败');
  }
});
document.querySelector('#renderBtn').addEventListener('click', draw);
document.querySelector('#saveBtn').addEventListener('click', save);
window.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    e.preventDefault();
    save();
  }
});
