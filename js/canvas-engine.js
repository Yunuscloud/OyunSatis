// MasaOyun — Pro Drawing Canvas Engine (Brush, Scanline Paint Bucket Fill, Eraser, Undo, Multi-Device Replay)
// Uses a fixed logical resolution (600x380) so pixel flood-fill behaves IDENTICALLY on every phone screen!

export const CANVAS_W = 600;
export const CANVAS_H = 380;

export const DRAW_PALETTE = [
  '#1F1B18', // Siyah
  '#FFFFFF', // Beyaz
  '#8C8279', // Gri
  '#D9383A', // Kırmızı
  '#F0713E', // Turuncu
  '#F2C12E', // Sarı
  '#7AC143', // Açık Yeşil
  '#238A5C', // Orman Yeşili
  '#22B5BF', // Turkuaz
  '#3B82F6', // Mavi
  '#2B4C8C', // Lacivert
  '#8B5CF6', // Mor
  '#EC5E95', // Pembe
  '#8B5A2B', // Kahverengi
];

export const BRUSH_SIZES = [
  { id: 'sm', label: 'İnce', size: 4 },
  { id: 'md', label: 'Orta', size: 9 },
  { id: 'lg', label: 'Kalın', size: 18 },
];

function hexToRgba(hex) {
  const clean = hex.replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map(c => c + c).join('')
    : clean;
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255, 255];
}

// Fast iterative scanline flood-fill with slight tolerance for anti-aliased brush edges
export function floodFillCanvas(ctx, startX, startY, fillHex) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const sx = Math.max(0, Math.min(w - 1, Math.round(startX)));
  const sy = Math.max(0, Math.min(h - 1, Math.round(startY)));

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  const startIdx = (sy * w + sx) * 4;
  const sr = data[startIdx];
  const sg = data[startIdx + 1];
  const sb = data[startIdx + 2];
  const sa = data[startIdx + 3];

  const [fr, fg, fb, fa] = hexToRgba(fillHex);
  if (Math.abs(sr - fr) <= 4 && Math.abs(sg - fg) <= 4 && Math.abs(sb - fb) <= 4 && Math.abs(sa - fa) <= 4) {
    return;
  }

  const tolerance = 38;
  const visited = new Uint8Array(w * h);

  function matches(pixelPos) {
    if (visited[pixelPos]) return false;
    const i = pixelPos * 4;
    return (
      Math.abs(data[i] - sr) <= tolerance &&
      Math.abs(data[i + 1] - sg) <= tolerance &&
      Math.abs(data[i + 2] - sb) <= tolerance &&
      Math.abs(data[i + 3] - sa) <= tolerance
    );
  }

  function colorPixel(pixelPos) {
    visited[pixelPos] = 1;
    const i = pixelPos * 4;
    data[i] = fr;
    data[i + 1] = fg;
    data[i + 2] = fb;
    data[i + 3] = fa;
  }

  const stack = [[sx, sy]];
  while (stack.length > 0) {
    const [cx, cy] = stack.pop();
    let x = cx;
    let pos = cy * w + x;

    while (x >= 0 && matches(pos)) {
      x--;
      pos--;
    }
    x++;
    pos++;

    let spanAbove = false;
    let spanBelow = false;

    while (x < w && matches(pos)) {
      colorPixel(pos);

      if (cy > 0) {
        const upMatch = matches(pos - w);
        if (!spanAbove && upMatch) {
          stack.push([x, cy - 1]);
          spanAbove = true;
        } else if (spanAbove && !upMatch) {
          spanAbove = false;
        }
      }

      if (cy < h - 1) {
        const downMatch = matches(pos + w);
        if (!spanBelow && downMatch) {
          stack.push([x, cy + 1]);
          spanBelow = true;
        } else if (spanBelow && !downMatch) {
          spanBelow = false;
        }
      }

      x++;
      pos++;
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

// Replay an array of drawing operations identically on any device
// Action types:
//   { t: 's', c: '#hex', w: 9, p: [[x,y], ...] }   (stroke / eraser in 600x380 space)
//   { t: 'f', c: '#hex', x: 120, y: 80 }           (flood fill at x,y in 600x380 space)
export function renderDrawActions(canvas, actions) {
  if (!canvas) return;
  if (canvas.width !== CANVAS_W || canvas.height !== CANVAS_H) {
    canvas.width = CANVAS_W;
    canvas.height = CANVAS_H;
  }
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const act of (actions || [])) {
    if (!act) continue;
    if (act.t === 'f') {
      floodFillCanvas(ctx, act.x, act.y, act.c || '#1F1B18');
    } else if (act.t === 's' && act.p && act.p.length > 0) {
      ctx.beginPath();
      ctx.strokeStyle = act.c || '#1F1B18';
      ctx.fillStyle = act.c || '#1F1B18';
      ctx.lineWidth = act.w || 6;
      if (act.p.length === 1) {
        ctx.arc(act.p[0][0], act.p[0][1], (act.w || 6) / 2, 0, Math.PI * 2);
        ctx.fill();
      } else if (act.p.length === 2) {
        ctx.moveTo(act.p[0][0], act.p[0][1]);
        ctx.lineTo(act.p[1][0], act.p[1][1]);
        ctx.stroke();
      } else {
        ctx.moveTo(act.p[0][0], act.p[0][1]);
        for (let i = 1; i < act.p.length - 1; i++) {
          const midX = (act.p[i][0] + act.p[i + 1][0]) / 2;
          const midY = (act.p[i][1] + act.p[i + 1][1]) / 2;
          ctx.quadraticCurveTo(act.p[i][0], act.p[i][1], midX, midY);
        }
        const last = act.p[act.p.length - 1];
        ctx.lineTo(last[0], last[1]);
        ctx.stroke();
      }
    }
  }
}

export function pointerToCanvasCoords(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const pt = event.touches ? event.touches[0] : event;
  const x = ((pt.clientX - rect.left) / Math.max(1, rect.width)) * CANVAS_W;
  const y = ((pt.clientY - rect.top) / Math.max(1, rect.height)) * CANVAS_H;
  return [
    Math.max(0, Math.min(CANVAS_W - 1, Math.round(x))),
    Math.max(0, Math.min(CANVAS_H - 1, Math.round(y))),
  ];
}
