// Dashcam game: drive into the ticket photo. A depth map (tools/depth.py) moves near things more than far ones.
// Without WebGL or a depth map the plain photo stays, so the game still works.
const VERT = 'attribute vec2 p; varying vec2 uv; void main() { uv = vec2(p.x, -p.y) * .5 + .5; gl_Position = vec4(p, 0, 1); }';
const FRAG = `precision mediump float;
uniform sampler2D photo, depth; uniform float zoom, steer; varying vec2 uv;
void main() {
  vec2 c = vec2(.5, .6), q = uv;
  // find the photo point that lands on this pixel: near points (white) grow and slide more than far ones
  for (int i = 0; i < 5; i++) {
    float d = texture2D(depth, q).r;
    q = c + (uv - c) / (1. + zoom * (.25 + d)) + vec2(steer * .06 * (d - .3), 0.);
  }
  gl_FragColor = texture2D(photo, clamp(q, 0., 1.));
}`;

const load = src => new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; });

// photo = the <img class="photo"> inside wrap; secs = time until the car reaches the scene
export function drive(wrap, photo, secs) {
  const car = { speed: 1, steer: 0, aim: 0, p: 0 };
  const dash = document.createElement('div');
  dash.className = 'dash';
  dash.innerHTML = '<span class="wheel">☸</span><span class="kmh">0 კმ/სთ</span>';
  wrap.after(dash);
  start(wrap, photo, secs, car, dash).catch(() => {}); // no WebGL or depth map: keep the plain photo
  return {
    gas() { car.speed = 3; },
    brake() { car.speed = 0; },
    lane(i, n) { car.aim = n > 1 ? i / (n - 1) * 2 - 1 : 0; car.speed = 2.5; }, // steer toward answer i of n
  };
}

async function start(wrap, photo, secs, car, dash) {
  const [img, depth] = await Promise.all([load(photo.src), load(photo.src.replace('/img/', '/img/depth/') + '.png')]);
  const cv = document.createElement('canvas');
  const gl = cv.getContext('webgl');
  if (!gl) return;
  cv.width = Math.min(800, img.width); cv.height = Math.round(cv.width * img.height / img.width);
  gl.viewport(0, 0, cv.width, cv.height);
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
  }
  gl.bindAttribLocation(prog, 0, 'p'); gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  [img, depth].forEach((src, unit) => {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
    // photos are not power-of-two sized: WebGL 1 needs clamp and no mipmaps for those
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  });
  gl.uniform1i(gl.getUniformLocation(prog, 'photo'), 0); gl.uniform1i(gl.getUniformLocation(prog, 'depth'), 1);
  const zoom = gl.getUniformLocation(prog, 'zoom'), steer = gl.getUniformLocation(prog, 'steer');

  // tap the moving view to see the full photo (app.js zooms the hidden img)
  const hide = () => { photo.style.display = photo.classList.contains('zoom') ? '' : 'none'; }; // .photo CSS beats the hidden attribute
  hide();
  cv.onclick = () => { photo.classList.add('zoom'); hide(); };
  photo.addEventListener('click', () => setTimeout(hide));
  photo.after(cv);

  let last = performance.now(), shown = 0;
  const frame = now => {
    if (!cv.isConnected) return; // next ticket replaced the stage
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    shown += (car.speed - shown) * Math.min(1, dt * 4); // speed eases toward the pedal
    car.p = Math.min(1, car.p + shown * dt / secs);
    car.steer += (car.aim - car.steer) * Math.min(1, dt * 3);
    if (car.p >= 1) wrap.classList.add('crash');
    gl.uniform1f(zoom, car.p * 0.9); gl.uniform1f(steer, car.steer);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    dash.querySelector('.wheel').style.transform = `rotate(${car.steer * 60}deg)`;
    dash.querySelector('.kmh').textContent = `${Math.round(car.p >= 1 ? 0 : shown * 40)} კმ/სთ`;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
