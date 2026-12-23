// Canvas drawing shared by free drive and patrol. Canvas is 400x640.
import { ROAD_L, ROAD_R, RAIL_FLASH, lightColor } from './rules.js';
import { SIGNS } from './signs.js';

export function drawRoad(ctx, scroll) {
  ctx.fillStyle = '#76816c'; ctx.fillRect(0, 0, 400, 640);
  ctx.fillStyle = '#6a745f';
  for (let y = -80; y < 720; y += 80) { const yy = (y + scroll) % 720; ctx.beginPath(); ctx.arc(18, yy, 12, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#454542'; ctx.fillRect(ROAD_L, 0, ROAD_R - ROAD_L, 640);
  ctx.strokeStyle = '#f7f2dc'; ctx.lineWidth = 3; ctx.setLineDash([24, 20]); ctx.lineDashOffset = -scroll;
  ctx.beginPath(); ctx.moveTo(200, 0); ctx.lineTo(200, 640); ctx.stroke(); ctx.setLineDash([]);
}

// x, y = car centre
export function drawCar(ctx, x, y, color, braking) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = color; ctx.fillRect(-16, -25, 32, 50);
  ctx.fillStyle = '#353832'; ctx.fillRect(-12, -18, 24, 10);
  ctx.fillStyle = '#111'; for (const [cx, cy] of [[-19, -18], [15, -18], [-19, 8], [15, 8]]) ctx.fillRect(cx, cy, 4, 12);
  if (braking) { ctx.fillStyle = '#f33'; ctx.fillRect(-14, 22, 8, 3); ctx.fillRect(6, 22, 8, 3); }
  ctx.restore();
}

function stopLine(ctx, y) { ctx.fillStyle = '#fff'; ctx.fillRect(ROAD_L, y - 3, ROAD_R - ROAD_L, 6); }
export function sign(ctx, x, y, fill, ring, text, size = 13) {
  ctx.beginPath(); ctx.arc(x, y, 17, 0, 7); ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = ring; ctx.stroke();
  ctx.fillStyle = '#000'; ctx.font = `bold ${size}px system-ui`; ctx.textAlign = 'center'; ctx.fillText(text, x, y + 5);
}

// arrows from a stem at x,y: dirs = any of 'L', 'S', 'R'
function arrows(ctx, x, y, dirs, c) {
  const tip = { S: [0, -11, 0, -1], R: [10, 0, 1, 0], L: [-10, 0, -1, 0] };
  ctx.strokeStyle = ctx.fillStyle = c; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x, y + 12); ctx.lineTo(x, y);
  for (const d of dirs) { const [dx, dy] = tip[d]; ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy); }
  ctx.stroke();
  for (const d of dirs) {
    const [dx, dy, ux, uy] = tip[d], hx = x + dx, hy = y + dy;
    ctx.beginPath(); ctx.moveTo(hx + ux * 5, hy + uy * 5); ctx.lineTo(hx - uy * 5, hy + ux * 5); ctx.lineTo(hx + uy * 5, hy - ux * 5); ctx.fill();
  }
}
// a sign from signs.js: its Figma artwork once loaded; until then (or if missing) its look = { shape, fill, ring, ink, text, arrow, slash, bar }
const art = {};
// the artwork is a sign on a white page: clear the white that touches the edge, unless the sign itself is white to the edge.
// deep = how far in from the edge; plates (5–8) are rectangles, where a white arrow may touch the edge
function cutOut(img, deep) {
  const c = Object.assign(document.createElement('canvas'), { width: img.naturalWidth, height: img.naturalHeight }), g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  const { width: w, height: h } = c, d = g.getImageData(0, 0, w, h), px = d.data, todo = [];
  for (let x = 0; x < w; x++) todo.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) todo.push(y * w, y * w + w - 1);
  let n = 0;
  while (todo.length) {
    const i = todo.pop(), o = i * 4, x = i % w, y = (i - x) / w;
    if (Math.min(x, y, w - 1 - x, h - 1 - y) >= deep || !px[o + 3] || Math.min(px[o], px[o + 1], px[o + 2]) < 225) continue;
    px[o + 3] = 0; n++;
    if (x) todo.push(i - 1); if (x < w - 1) todo.push(i + 1); if (y) todo.push(i - w); if (y < h - 1) todo.push(i + w);
  }
  if (n < w * h * .6) g.putImageData(d, 0, 0);
  return c;
}
export function roadSign(ctx, x, y, code) {
  if (!(code in art)) { art[code] = null; const img = new Image(); img.onload = () => { art[code] = cutOut(img, /^[5-8]/.test(code) ? 5 : Infinity); }; img.src = `img/signs/${code}.png`; }
  const img = art[code];
  if (img) { const k = 40 / Math.max(img.width, img.height), w = img.width * k, h = img.height * k; return ctx.drawImage(img, x - w / 2, y - h / 2, w, h); }
  const look = SIGNS[code].look ?? { shape: 'rect', text: code };
  const { shape = 'circle', fill = '#fff', ring, ink = '#000', text, arrow, slash, bar } = look;
  ctx.beginPath();
  if (shape === 'tri') { ctx.moveTo(x, y - 18); ctx.lineTo(x + 20, y + 15); ctx.lineTo(x - 20, y + 15); ctx.closePath(); }
  else if (shape === 'rect') ctx.rect(x - 17, y - 17, 34, 34);
  else ctx.arc(x, y, 17, 0, 7);
  ctx.fillStyle = fill; ctx.fill();
  if (ring) { ctx.lineWidth = 4; ctx.strokeStyle = ring; ctx.stroke(); }
  if (bar) { ctx.fillStyle = '#fff'; ctx.fillRect(x - 11, y - 3, 22, 6); }
  if (arrow) arrows(ctx, x, y - 1, arrow, ink);
  if (text) { ctx.fillStyle = ink; ctx.font = `bold ${[...text].length > 2 ? 10 : 15}px system-ui`; ctx.textAlign = 'center'; ctx.fillText(text, x, y + 5); }
  if (slash) { ctx.strokeStyle = slash === true ? '#d0021b' : slash; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 11, y - 11); ctx.lineTo(x + 11, y + 11); if (look.cross) { ctx.moveTo(x + 11, y - 11); ctx.lineTo(x - 11, y + 11); } ctx.stroke(); }
}
const signAt = ev => { const s = SIGNS[ev.sign]; return s.place === 'ahead' ? [200, -110] : s.place === 'island' ? [200, 70] : [380, 40]; }; // offset from ev.y on screen

// sy maps world y to screen y
export function drawEvent(ctx, ev, sy) {
  const y = sy(ev.y);
  if (ev.type === 'light') {
    stopLine(ctx, y);
    ctx.fillStyle = '#111'; ctx.fillRect(366, y - 90, 26, 70);
    ['red', 'yellow', 'green'].forEach((c, i) => {
      ctx.beginPath(); ctx.arc(379, y - 78 + i * 23, 9, 0, 7);
      ctx.fillStyle = lightColor(ev.t) === c ? { red: '#ff3b30', yellow: '#ffd60a', green: '#30d158' }[c] : '#333'; ctx.fill();
    });
  } else if (ev.type === 'stop') {
    stopLine(ctx, y);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; ctx.lineTo(380 + 18 * Math.cos(a), y - 30 + 18 * Math.sin(a)); }
    ctx.fillStyle = '#d0021b'; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center'; ctx.fillText('STOP', 380, y - 26);
  } else if (ev.type === 'zebra') {
    ctx.fillStyle = '#fff';
    for (let x = ROAD_L + 6; x < ROAD_R; x += 28) ctx.fillRect(x, y - 50, 16, 50);
    sign(ctx, 380, y - 70, '#1e5bd8', '#fff', '🚶', 16);
    if (ev.px != null) {
      ctx.fillStyle = '#f39c12'; ctx.beginPath(); ctx.arc(ev.px, y - 25, 10, 0, 7); ctx.fill();
      ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(ev.px, y - 25, 5, 0, 7); ctx.fill();
    }
  } else if (ev.type === 'rail') {
    stopLine(ctx, y);
    ctx.fillStyle = '#6b4f2a'; for (let x = 0; x < 400; x += 18) ctx.fillRect(x, y - 75, 8, 40);
    ctx.fillStyle = '#aaa'; ctx.fillRect(0, y - 68, 400, 4); ctx.fillRect(0, y - 46, 400, 4);
    const on = ev.flash != null && ev.flash < RAIL_FLASH, blink = Math.floor((ev.flash ?? 0) * 3) % 2;
    for (const [i, x] of [[0, 370], [1, 390]]) {
      ctx.beginPath(); ctx.arc(x, y - 14, 7, 0, 7); ctx.fillStyle = on && blink === i ? '#ff3b30' : '#333'; ctx.fill();
    }
    if (on && ev.flash > 1.5) { ctx.fillStyle = '#2c3e50'; ctx.fillRect(-500 + (ev.flash - 1.5) * 380, y - 78, 420, 44); }
  } else if (ev.type === 'park') {
    const e = sy(ev.end);
    ctx.strokeStyle = '#f1c40f'; ctx.lineWidth = 4; // yellow curb line = no stopping
    ctx.beginPath(); ctx.moveTo(ROAD_R - 3, e); ctx.lineTo(ROAD_R - 3, y); ctx.stroke();
    for (const [sgnY, end] of [[y - 20, false], [e - 20, true]]) {
      sign(ctx, 380, sgnY, '#1e5bd8', '#d0021b', '');
      ctx.strokeStyle = end ? '#333' : '#d0021b'; ctx.lineWidth = 3; ctx.beginPath();
      if (end) { ctx.moveTo(368, sgnY + 12); ctx.lineTo(392, sgnY - 12); }
      else { ctx.moveTo(369, sgnY - 11); ctx.lineTo(391, sgnY + 11); ctx.moveTo(391, sgnY - 11); ctx.lineTo(369, sgnY + 11); }
      ctx.stroke();
    }
  } else if (ev.type === 'yield') {
    ctx.fillStyle = '#454542'; ctx.fillRect(0, y - 75, 400, 60); // main road crossing ours
    ctx.fillStyle = '#fff'; // give-way line: a row of triangles
    for (let x = ROAD_L + 4; x < ROAD_R - 10; x += 22) { ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.lineTo(x + 14, y - 8); ctx.lineTo(x + 7, y + 4); ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(362, y + 12); ctx.lineTo(398, y + 12); ctx.lineTo(380, y + 44); ctx.closePath(); // give-way sign
    ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#d0021b'; ctx.stroke();
    if (ev.cx != null) { ctx.save(); ctx.translate(ev.cx, y - 45); ctx.rotate(Math.PI / 2); drawCar(ctx, 0, 0, '#c0392b'); ctx.restore(); }
  } else if (ev.type === 'solid') {
    ctx.fillStyle = '#fff'; ctx.fillRect(198, sy(ev.end), 4, ev.end - ev.y); // solid centre line: no lane change
  } else if (ev.type === 'ticket') { // 🎫 checkpoint gate across the road
    ctx.fillStyle = ev.done ? '#555' : '#f5e65e'; ctx.fillRect(ROAD_L, y - 34, ROAD_R - ROAD_L, 30);
    ctx.fillStyle = '#111'; ctx.font = 'bold 18px system-ui'; ctx.textAlign = 'center'; ctx.fillText(ev.text ?? '🎫 ბილეთი', 200, y - 12);
  } else if (ev.type === 'plate') {
    roadSign(ctx, 380, y, ev.sign);
  } else if (ev.type === 'junction') {
    const s = SIGNS[ev.sign], [sx, so] = signAt(ev);
    if (s.place === 'island') { // traffic island in the middle third
      ctx.fillStyle = '#ddd'; ctx.fillRect(150, y - 60, 100, 160); ctx.fillStyle = '#76816c'; ctx.fillRect(156, y - 54, 88, 148);
    } else {
      ctx.fillStyle = '#454542'; ctx.fillRect(0, y - 80, 400, 80); // crossing road
      ctx.fillRect(196, y, 8, 260); // hide the centre line on the approach
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.setLineDash([16, 12]);
      ctx.beginPath(); for (const x of [147, 253]) { ctx.moveTo(x, y); ctx.lineTo(x, y + 260); } ctx.stroke(); ctx.setLineDash([]);
      for (const [x, d] of [[93, 'L'], [200, 'S'], [307, 'R']]) { ctx.save(); ctx.translate(x, y + 80); ctx.scale(2, 2); arrows(ctx, 0, 0, d, '#fff'); ctx.restore(); }
    }
    roadSign(ctx, sx, y + so, ev.sign);
  } else if (ev.type === 'speed') {
    sign(ctx, 380, y - 20, '#fff', '#d0021b', ev.limit);
    const e = sy(ev.end);
    sign(ctx, 380, e - 20, '#fff', '#888', ev.limit); ctx.strokeStyle = '#333'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(368, e - 8); ctx.lineTo(392, e - 32); ctx.stroke();
  }
}


// where each event's signs sit on screen (same spots as drawEvent above), for tap-to-explain: [x, y, kind]
export function signSpots(ev, sy) {
  const y = sy(ev.y);
  return { light: [[379, y - 55, 'light']], stop: [[380, y - 30, 'stop']], zebra: [[380, y - 70, 'zebra'], [200, y - 25, 'zebra']],
    rail: [[380, y - 14, 'rail'], [200, y - 55, 'rail']], yield: [[380, y + 26, 'yield']],
    speed: [[380, y - 20, 'speed'], [380, sy(ev.end) - 20, 'speedEnd']], plate: [[380, y, 'sign']],
    junction: ev.sign && [[signAt(ev)[0], y + signAt(ev)[1], 'sign']] }[ev.type] ?? [];
}
