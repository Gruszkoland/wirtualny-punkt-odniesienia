/* Silnik widoku z góry: glob -> zdjęcie satelitarne -> model miasta 3D. Współrzędne x,y w metrach od ORG. */
(() => {
const R = 6371000, D2R = Math.PI / 180, ORG = [16.93, 52.408], KY = 111200, KX = 111320 * Math.cos(ORG[1] * D2R), FOV = 40 * D2R, TF = Math.tan(FOV / 2);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sm = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const boxKm = (w) => [ORG[0] - w * 500 / KX, ORG[1] - w * 500 / KY, ORG[0] + w * 500 / KX, ORG[1] + w * 500 / KY];
const LAYERS = [['bm', [-180, -90, 180, 90]], ['eu', [4, 44, 30, 60.5]], ['s100', boxKm(120)], ['s30', boxKm(36)], ['s12', boxKm(14)]];
const VS = `#version 300 es
in vec2 p; out vec2 v; void main(){ v=p; gl_Position=vec4(p,0.,1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform vec2 view, off; uniform float h, lat, alpha, cloudA, near; uniform vec3 space; uniform vec2 c[5], k[5]; uniform sampler2D t0,t1,t2,t3,t4,tc;
float rnd(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); }
vec4 lay(sampler2D t, vec2 uv, vec3 base, float on){ vec2 d=min(uv,1.-uv); float e=min(d.x,d.y)+on*0.; vec3 s=texture(t,clamp(uv,0.,1.)).rgb; float a=smoothstep(0.,.16,e)*on*smoothstep(.02,.06,s.r+s.g+s.b); return vec4(mix(base,s,a),1.); }
void main(){
  vec2 p=(v-off)*view; float r=length(p), a=atan(r); vec2 dir=r>0.?p/r:vec2(0.);
  float s=(1.+h)*sin(a), g; vec3 col;
  if(h>.01 && s>=1.){ float gl=exp(-(s-1.)*16.); vec2 q=floor((v*view)*520.); float st=step(.9985,rnd(q))*rnd(q+3.); col=space+vec3(st*.8)+vec3(.28,.55,.95)*gl*.75; }
  else {
    g = h>.01 ? asin(s)-a : h*r; vec2 d;
    if(h>.01){ float sl=sin(lat)*cos(g)+cos(lat)*sin(g)*dir.y, la=asin(clamp(sl,-1.,1.)); d=vec2(atan(dir.x*sin(g)*cos(lat),cos(g)-sin(lat)*sl), la-lat); }
    else d=vec2(dir.x*g/cos(lat), dir.y*g);
    col=texture(t0,vec2(fract(c[0].x+d.x*k[0].x),c[0].y+d.y*k[0].y)).rgb; col=pow(col,vec3(.8))*1.12; { float sea=smoothstep(.04,.16,col.b-col.r); col=mix(col,mix(col*vec3(.8,.86,.7),vec3(.04,.11,.2),sea),near); }
    vec2 cu=vec2(fract(c[0].x+d.x*k[0].x),c[0].y+d.y*k[0].y);
    col=lay(t1,c[1]+d*k[1],col,near).rgb; col=lay(t2,c[2]+d*k[2],col,1.).rgb; col=lay(t3,c[3]+d*k[3],col,1.).rgb; col=lay(t4,c[4]+d*k[4],col,1.).rgb;
    col=mix(col,vec3(1.),texture(tc,cu).r*cloudA);
    if(h>.01){ float rim=smoothstep(.55,1.,s); float ca=min(1.,h*4.); col=mix(col,vec3(.45,.7,1.),rim*rim*.5*ca); col*=1.-.45*pow(s,6.)*ca*(.5-.5*dir.x); }
  }
  o=vec4(col,alpha);
}`;
const VC = `#version 300 es
in vec3 p; in vec4 q; uniform mat4 m; uniform float mode; out vec4 cq; out vec3 w; void main(){ cq=q; w=p; gl_Position=m*vec4(p,1.); }`;
const FC = `#version 300 es
precision highp float; in vec4 cq; in vec3 w; out vec4 o; uniform sampler2D gt; uniform float mode, half_; uniform vec3 eye, fog; uniform vec2 ctr; uniform float fogD;
void main(){ vec3 c; if(mode>.5){ vec2 u=(w.xy-ctr)/(2.*half_)+.5; c=texture(gt,u).rgb; } else c=cq.rgb*(.8+.2*clamp(w.z/9.,0.,1.));
  float d=distance(w.xy,ctr)/half_; float f=max(smoothstep(.62,.97,d), smoothstep(fogD,fogD*3.2,distance(w,eye))*.9); o=vec4(mix(c,fog,f),1.); }`;
const STYLES = {
  foto: { ground: '#a3a393', green: '#5f7f47', wood: '#3c5a35', water: '#3f6478', road: '#c9c7bf', rail: '#7f786f', shadow: 'rgba(22,28,38,.45)', fog: [.74, .82, .88], wall: [226, 218, 204], roofs: [[176, 92, 66], [158, 78, 58], [190, 112, 82], [142, 140, 138], [176, 174, 170], [120, 84, 70]], hi: [255, 106, 69], trees: 1, gable: 1 },
  model: { ground: '#1a38a6', green: '#16308f', wood: '#16308f', water: '#0a1c66', road: '#2c4fc4', rail: '#2c4fc4', shadow: 'rgba(7,18,74,.55)', fog: [.075, .18, .56], wall: [62, 92, 214], roofs: [[92, 125, 240], [80, 112, 230], [104, 137, 246]], hi: [255, 92, 53], trees: 0, gable: 1 }
};
const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return o; };
function tri(P) { // ear clipping, wielokąt przeciwnie do zegara
  const n = P.length / 2, I = [...Array(n).keys()], out = []; let guard = n * n;
  const cr = (a, b, c) => (P[b * 2] - P[a * 2]) * (P[c * 2 + 1] - P[a * 2 + 1]) - (P[b * 2 + 1] - P[a * 2 + 1]) * (P[c * 2] - P[a * 2]);
  for (let i = 0; I.length > 3 && guard--;) {
    const m = I.length, a = I[i % m], b = I[(i + 1) % m], c = I[(i + 2) % m];
    if (cr(a, b, c) > 0 && !I.some(j => j !== a && j !== b && j !== c && cr(a, b, j) >= 0 && cr(b, c, j) >= 0 && cr(c, a, j) >= 0)) { out.push(a, b, c); I.splice((i + 1) % m, 1); } else i++;
  }
  if (I.length === 3) out.push(...I); return out;
}
class Lot {
  constructor(cv, { style = 'foto', base = '', sat = true, dpr = 1.5, space = [.012, .02, .05] } = {}) {
    Object.assign(this, { cv, st: STYLES[style], base, sat, dpr, space, cam: { x: 0, y: 0, alt: 14e6, tilt: 0, head: 0 }, off: [0, 0], tiles: {}, half: 1700, city: null, seq: 0 });
    const gl = this.gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no webgl2');
    const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.bindAttribLocation(p, 0, 'p'); gl.bindAttribLocation(p, 1, 'q'); gl.linkProgram(p); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
    this.pc = prog(VC, FC); this.quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    this.bb = gl.createBuffer(); this.gb = gl.createBuffer(); this.gt = gl.createTexture();
    if (sat) { this.ps = prog(VS, FS); this.tx = LAYERS.map(l => this.tex(l[0])); this.tc = this.tex('cl'); }
    this.loaded = sat ? Promise.all([this.tx[0].ok, this.tx[1].ok]) : Promise.resolve();
  }
  tex(n) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    const im = new Image(); const ok = new Promise(r => { im.onload = () => { this.up(t, im); r(); this.dirty = 1; }; im.onerror = r; }); im.src = this.base + n + '.jpg'; return { t, ok };
  }
  up(t, src) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
  tile(i, j) { const k = (i + 20) + '_' + (j + 20); const g = (i + 20 >> 1) + '_' + (j + 20 >> 1); return (this.tiles[g] ??= fetch(this.base + 't/' + g + '.json').then(r => r.ok ? r.json() : null).catch(() => null)).then(a => a && a[k]).then(d => d && { ...d, ox: i * 2000, oy: j * 2000 }); }
  /* Buduje model miasta wokół punktu. mark: [[x,y],...] wyróżnia najbliższe budynki. */
  async build(x, y, mark = [], half = 1700) {
    const id = ++this.seq, H = half, job = []; for (let i = Math.floor((x - H) / 2000); i <= Math.floor((x + H) / 2000); i++) for (let j = Math.floor((y - H) / 2000); j <= Math.floor((y + H) / 2000); j++) job.push(this.tile(i, j));
    const T = (await Promise.all(job)).filter(Boolean); if (id !== this.seq) return false;
    const S = this.st, N = 2048, k = N / (2 * H), cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d'); c.fillStyle = S.ground; c.fillRect(0, 0, N, N); c.setTransform(k, 0, 0, -k, N / 2 - x * k, N / 2 + y * k); c.lineJoin = c.lineCap = 'round';
    const path = (a, s, f = 0) => { let X = a[f] / s, Y = a[f + 1] / s; c.moveTo(X, Y); for (let i = f + 2; i < a.length; i += 2) c.lineTo(X += a[i] / s, Y += a[i + 1] / s); };
    for (const [key, col] of [['g', S.green], ['w', S.water]]) for (const t of T) { c.fillStyle = col; for (const p of t[key]) { c.beginPath(); p.forEach(r => { path(r, 1); c.closePath(); }); c.fill('evenodd');
      if (key === 'g' && S.trees) { let X = p[0][0], Y = p[0][1], a = X, b = Y, A = X, B = Y; for (let i = 2; i < p[0].length; i += 2) { X += p[0][i]; Y += p[0][i + 1]; a = Math.min(a, X); A = Math.max(A, X); b = Math.min(b, Y); B = Math.max(B, Y); } a = Math.max(a, x - H); A = Math.min(A, x + H); b = Math.max(b, y - H); B = Math.min(B, y + H); if (A > a && B > b) { c.save(); c.clip('evenodd'); let s = 7; const rn = () => (s = s * 16807 % 2147483647) / 2147483647, n = Math.min(2600, (A - a) * (B - b) / 110); for (let i = 0; i < n; i++) { const r = 2.5 + rn() * 3.5, u = a + rn() * (A - a), v = b + rn() * (B - b); c.fillStyle = 'rgba(20,32,18,.4)'; c.beginPath(); c.arc(u + 2, v + 2.5, r, 0, 7); c.fill(); c.fillStyle = ['#3f5f34', '#4d7040', '#35532f'][i % 3]; c.beginPath(); c.arc(u, v, r, 0, 7); c.fill(); } c.restore(); } } } }
    const RW = { 1: 4, 2: 7, 3: 10, 4: 14, 5: 19, 6: 4 }; for (const g of [6, 1, 2, 3, 4, 5]) for (const t of T) { c.strokeStyle = g === 6 ? S.rail : S.road; c.lineWidth = RW[g]; c.beginPath(); for (const r of t.r) if (r[0] === g) path(r, 1, 1); c.stroke(); }
    const B = []; for (const t of T) for (const a of t.b) { const P = new Float32Array(a.length - 1); let X = a[1] / 2, Y = a[2] / 2; P[0] = X; P[1] = Y; for (let i = 3; i < a.length; i += 2) { X += a[i] / 2; Y += a[i + 1] / 2; P[i - 1] = X; P[i] = Y; } if (Math.abs(P[0] - x) < H && Math.abs(P[1] - y) < H) B.push({ h: a[0], P }); }
    const sh = document.createElement('canvas'); sh.width = sh.height = N; const s = sh.getContext('2d'); s.setTransform(k, 0, 0, -k, N / 2 - x * k, N / 2 + y * k); s.fillStyle = '#000'; s.beginPath();
    for (const { h, P } of B) { const u = h * .75, v = h * .6, n = P.length; for (let i = 0; i < n; i += 2) { const j = (i + 2) % n, e = (P[j] - P[i]) * v - (P[j + 1] - P[i + 1]) * u; if (e > 0) { s.moveTo(P[i], P[i + 1]); s.lineTo(P[i] + u, P[i + 1] + v); s.lineTo(P[j] + u, P[j + 1] + v); s.lineTo(P[j], P[j + 1]); } else { s.moveTo(P[i], P[i + 1]); s.lineTo(P[j], P[j + 1]); s.lineTo(P[j] + u, P[j + 1] + v); s.lineTo(P[i] + u, P[i + 1] + v); } s.closePath(); } }
    s.fill('nonzero'); s.globalCompositeOperation = 'source-in'; s.fillStyle = S.shadow.replace(/[\d.]+\)$/, '1)'); s.setTransform(1, 0, 0, 1, 0, 0); s.fillRect(0, 0, N, N); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = +S.shadow.match(/([\d.]+)\)$/)[1]; c.drawImage(sh, 0, 0); c.globalAlpha = 1;
    for (const [mx, my] of mark) { let b = null, d = 1e9; for (const q of B) { let X = 0, Y = 0; for (let i = 0; i < q.P.length; i += 2) { X += q.P[i]; Y += q.P[i + 1]; } const e = Math.hypot(X * 2 / q.P.length - mx, Y * 2 / q.P.length - my); if (e < d) { d = e; b = q; } } if (b && d < 90) b.hi = 1; }
    let n = 0; for (const b of B) n += b.P.length / 2 * 9; let F = new Float32Array(n * 4 + 400), U = new Uint8Array(F.buffer), o = 0;
    const V = (X, Y, Z, C, l) => { F[o] = X; F[o + 1] = Y; F[o + 2] = Z; const q = o * 4 + 12; U[q] = Math.min(255, C[0] * l); U[q + 1] = Math.min(255, C[1] * l); U[q + 2] = Math.min(255, C[2] * l); U[q + 3] = 255; o += 4; };
    const lit = (dx, dy) => { const L = Math.hypot(dx, dy) || 1; return .76 + .24 * ((-dy * .6 + dx * -.0 + (dy * -1) * .2) / L * .4 + (dy * -.78 + dx * .62) / L * -.6); };
    B.forEach(({ h, P, hi }, z) => { const m = P.length, C = hi ? S.hi : S.roofs[(z * 7 + (z >> 3)) % S.roofs.length], W = hi ? S.hi.map(v => v * .82) : S.wall; let A = 0;
      for (let i = 0; i < m; i += 2) { const j = (i + 2) % m, l = lit(P[j] - P[i], P[j + 1] - P[i + 1]); A += P[i] * P[j + 1] - P[j] * P[i + 1]; V(P[i], P[i + 1], 0, W, l); V(P[j], P[j + 1], 0, W, l); V(P[j], P[j + 1], h, W, l); V(P[i], P[i + 1], 0, W, l); V(P[j], P[j + 1], h, W, l); V(P[i], P[i + 1], h, W, l); }
      if (S.gable && m === 8 && A < 900) { const e = Math.hypot(P[2] - P[0], P[3] - P[1]) < Math.hypot(P[4] - P[2], P[5] - P[3]) ? 0 : 2, g = i => [P[(i * 2 + e) % 8], P[(i * 2 + 1 + e) % 8]], [a, b, c2, d] = [g(0), g(1), g(2), g(3)], t = h + 3, r = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], q = [(c2[0] + d[0]) / 2, (c2[1] + d[1]) / 2], l1 = 1.12 * lit(c2[0] - b[0], c2[1] - b[1]) + .1, l2 = 1.12 * lit(a[0] - d[0], a[1] - d[1]) + .1;
        V(...a, h, W, .9); V(...b, h, W, .9); V(...r, t, W, .9); V(...c2, h, W, .9); V(...d, h, W, .9); V(...q, t, W, .9); V(...b, h, C, l1); V(...c2, h, C, l1); V(...q, t, C, l1); V(...b, h, C, l1); V(...q, t, C, l1); V(...r, t, C, l1); V(...d, h, C, l2); V(...a, h, C, l2); V(...r, t, C, l2); V(...d, h, C, l2); V(...r, t, C, l2); V(...q, t, C, l2);
      } else for (const i of tri(P)) V(P[i * 2], P[i * 2 + 1], h, C, 1);
      if (o + 4000 > F.length) { const G = new Float32Array(F.length * 1.5 + 8000 | 0); G.set(F); F = G; U = new Uint8Array(F.buffer); } });
    const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.bb); gl.bufferData(gl.ARRAY_BUFFER, F.subarray(0, o), gl.STATIC_DRAW); this.up(this.gt, cv);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.gb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([x - H, y - H, 0, 0, x + H, y - H, 0, 0, x - H, y + H, 0, 0, x + H, y + H, 0, 0]), gl.STATIC_DRAW);
    this.city = { x, y, H, n: o / 4, count: B.length }; this.dirty = 1; return true;
  }
  resize() { const d = Math.min(devicePixelRatio || 1, this.dpr), w = this.cv.clientWidth * d | 0, h = this.cv.clientHeight * d | 0; if (w && h && (this.cv.width !== w || this.cv.height !== h)) { this.cv.width = w; this.cv.height = h; this.dirty = 1; } }
  mat() {
    const { x, y, alt: D, tilt: t, head: a } = this.cam, as = this.cv.width / this.cv.height, n = Math.max(2, D * .05), f = D * 4 + 6000, st = Math.sin(t), ct = Math.cos(t), sa = Math.sin(a), ca = Math.cos(a);
    const r = [ca, -sa, 0], u = [sa * ct, ca * ct, st], b = [-sa * st, -ca * st, ct]; this.eye = [x + b[0] * D, y + b[1] * D, b[2] * D]; const e = this.eye, d = v => -(v[0] * e[0] + v[1] * e[1] + v[2] * e[2]);
    const V = [r[0], u[0], b[0], 0, r[1], u[1], b[1], 0, r[2], u[2], b[2], 0, d(r), d(u), d(b), 1], P = [1 / TF / as, 0, 0, 0, 0, 1 / TF, 0, 0, -this.off[0], -this.off[1], (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; return mul(P, V);
  }
  project(x, y, z = 0) { const m = this.mat(), q = i => m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i], w = q(3); return [(q(0) / w + 1) / 2 * this.cv.clientWidth, (1 - q(1) / w) / 2 * this.cv.clientHeight, w > 0]; }
  draw() {
    this.resize(); const gl = this.gl, c = this.cam, S = this.st, as = this.cv.width / this.cv.height; gl.viewport(0, 0, this.cv.width, this.cv.height);
    const a = !this.city ? 1 : this.sat ? sm(1300, 2500, c.alt) : 0; gl.clearColor(...S.fog, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (this.city && a < 1) { const { p, u } = this.pc, K = this.city; gl.useProgram(p); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.uniformMatrix4fv(u.m, false, this.mat()); gl.uniform3fv(u.eye, this.eye); gl.uniform3fv(u.fog, S.fog); gl.uniform2f(u.ctr, K.x, K.y); gl.uniform1f(u.half_, K.H); gl.uniform1f(u.fogD, Math.max(900, c.alt * 1.3)); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.gt); gl.uniform1i(u.gt, 0);
      for (const [b, m, n, t] of [[this.gb, 1, 4, gl.TRIANGLE_STRIP], [this.bb, 0, K.n, gl.TRIANGLES]]) { gl.uniform1f(u.mode, m); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 16, 12); gl.drawArrays(t, 0, n); } }
    if (this.sat && a > 0) { const { p, u } = this.ps; gl.useProgram(p); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); const lo = ORG[0] + c.x / KX, la = ORG[1] + c.y / KY, C = [], K = []; for (const [, b] of LAYERS) { C.push((lo - b[0]) / (b[2] - b[0]), (la - b[1]) / (b[3] - b[1])); K.push(1 / D2R / (b[2] - b[0]), 1 / D2R / (b[3] - b[1])); }
      gl.uniform2f(u.view, TF * as, TF); gl.uniform2f(u.off, ...this.off); gl.uniform1f(u.h, c.alt / R); gl.uniform1f(u.lat, la * D2R); gl.uniform1f(u.alpha, a); gl.uniform1f(u.near, 1 - sm(1.5e6, 4.5e6, c.alt)); gl.uniform1f(u.cloudA, sm(5e5, 3e6, c.alt) * .8); gl.uniform3fv(u.space, this.space); gl.uniform2fv(u.c, C); gl.uniform2fv(u.k, K);
      [...this.tx, this.tc].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.uniform1i(u[i < 5 ? 't' + i : 'tc'], i); }); gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); gl.disableVertexAttribArray(1); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  }
}
window.Lot = Lot; window.lotU = { clamp, sm, calm: () => matchMedia('(prefers-reduced-motion: reduce)').matches };
})();
