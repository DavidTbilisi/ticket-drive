// Canvas drawing shared by free drive and patrol. Canvas is 400x640.
import { ROAD_L, ROAD_R, RAIL_FLASH, lightColor } from './rules.js';

export function drawRoad(ctx, scroll) {
  ctx.fillStyle = '#3a7d44'; ctx.fillRect(0, 0, 400, 640);
  ctx.fillStyle = '#2e6236';
  for (let y = -80; y < 720; y += 80) { const yy = (y + scroll) % 720; ctx.beginPath(); ctx.arc(18, yy, 12, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#555'; ctx.fillRect(ROAD_L, 0, ROAD_R - ROAD_L, 640);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.setLineDash([24, 20]); ctx.lineDashOffset = -scroll;
  ctx.beginPath(); ctx.moveTo(200, 0); ctx.lineTo(200, 640); ctx.stroke(); ctx.setLineDash([]);
}

// x, y = car centre
export function drawCar(ctx, x, y, color, braking) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = color; ctx.fillRect(-16, -25, 32, 50);
  ctx.fillStyle = '#cdeefa'; ctx.fillRect(-12, -18, 24, 10);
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
    ctx.fillStyle = '#555'; ctx.fillRect(0, y - 75, 400, 60); // main road crossing ours
    ctx.fillStyle = '#fff'; // give-way line: a row of triangles
    for (let x = ROAD_L + 4; x < ROAD_R - 10; x += 22) { ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.lineTo(x + 14, y - 8); ctx.lineTo(x + 7, y + 4); ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(362, y + 12); ctx.lineTo(398, y + 12); ctx.lineTo(380, y + 44); ctx.closePath(); // give-way sign
    ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#d0021b'; ctx.stroke();
    if (ev.cx != null) { ctx.save(); ctx.translate(ev.cx, y - 45); ctx.rotate(Math.PI / 2); drawCar(ctx, 0, 0, '#c0392b'); ctx.restore(); }
  } else if (ev.type === 'solid') {
    ctx.fillStyle = '#fff'; ctx.fillRect(198, sy(ev.end), 4, ev.end - ev.y); // solid centre line: no lane change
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
    speed: [[380, y - 20, 'speed'], [380, sy(ev.end) - 20, 'speedEnd']] }[ev.type] ?? [];
}
