// graphics.js - drawing on the canvas (attendance ring and bar chart)
// Everything here is drawn by our own code on an HTML canvas.

function cssColour(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

// "#5fe6c8" -> [95, 230, 200]  (RGB colour model)
function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Linear interpolation: t = 0 gives colour a, t = 1 gives colour b
function mixColour(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

// Progress ring made of many short lines.
// A point on a circle: x = cx + r * cos(angle), y = cy + r * sin(angle)
function drawRing(canvas, percent, label) {
  const g = canvas.getContext("2d");
  const cx = canvas.width / 2, cy = canvas.height / 2, r = 80, steps = 120;
  const from = cssColour("--mint"), to = cssColour("--violet");
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.lineWidth = 14;

  for (let i = 0; i < steps; i++) {
    const a1 = (i / steps) * 2 * Math.PI - Math.PI / 2;        // start at the top
    const a2 = ((i + 1.3) / steps) * 2 * Math.PI - Math.PI / 2;
    const filled = i / steps < percent;
    g.strokeStyle = filled ? mixColour(from, to, i / steps) : cssColour("--line");
    g.beginPath();
    g.moveTo(cx + r * Math.cos(a1), cy + r * Math.sin(a1));
    g.lineTo(cx + r * Math.cos(a2), cy + r * Math.sin(a2));
    g.stroke();
  }
  g.fillStyle = cssColour("--text");
  g.font = "bold 20px Arial";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(label, cx, cy);
}

// Animation: redraw the ring a little more filled in each frame
function animateRing(canvas, target, label) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return drawRing(canvas, target, label);
  const start = performance.now();
  function frame(now) {
    const t = Math.min(Math.max((now - start) / 700, 0), 1);
    drawRing(canvas, target * t, label);
    if (t < 1 && canvas.isConnected) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Bar chart. translate() moves the origin; scale(1, -1) flips the y axis,
// so that bars grow upwards like on graph paper.
function drawBars(canvas, days) {
  const g = canvas.getContext("2d");
  const base = canvas.height - 30, space = canvas.width / days.length;
  const unit = (base - 10) / Math.max(1, ...days.map((d) => d.onTime + d.late));
  g.clearRect(0, 0, canvas.width, canvas.height);

  g.save();
  g.translate(0, base);
  g.scale(1, -1);
  days.forEach((d, i) => {
    const x = i * space + space * 0.25, w = space * 0.5;
    g.fillStyle = cssColour("--mint");
    g.fillRect(x, 0, w, d.onTime * unit);
    g.fillStyle = cssColour("--amber");
    g.fillRect(x, d.onTime * unit, w, d.late * unit);
  });
  g.restore();

  g.fillStyle = cssColour("--muted");
  g.font = "14px Arial";
  g.textAlign = "center";
  days.forEach((d, i) => g.fillText(d.day, i * space + space / 2, canvas.height - 8));
}
