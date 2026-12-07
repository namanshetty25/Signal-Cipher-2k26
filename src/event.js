const canvas = document.getElementById('scope');
function drawScope() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#223447';
  ctx.lineWidth = 0.6;
  for (let x = 0; x < w; x += 24) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  for (let y = 0; y < h; y += 24) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  for (let row = 0; row < 54; row++) {
    ctx.beginPath();
    ctx.strokeStyle = 'hsla(' + (35 + row * .35) + ',92%,' + (43 + row * .46) + '%,.88)';
    for (let x = 0; x <= w; x += 1.3) {
      const t = x / w;
      const envelope = Math.exp(-Math.pow((t - .52 + row * .0018) / .22, 2));
      const y = h * (.39 + row * .0065 - .14 * t) - h * .26 * envelope * Math.sin(t * 39 + row * .058 + 3 * Math.sin(t * 8));
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}
new ResizeObserver(drawScope).observe(canvas);
