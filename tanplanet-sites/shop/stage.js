// ฉากเลื่อนหน้าร้าน: ผลงานกระจาย → วงหน้าหนังสือ → กำแพงปก → 7 เล่มเป็นรังสีโลโก้ · WebGL2 ล้วน
// atlas.webp สร้างจาก tools/shop-atlas.mjs (ช่อง 0–6 = ปก · 8–21 = ผลงาน) · ไม่มี WebGL/ลดการเคลื่อนไหว = หน้าแบบนิ่ง (ไม่ใส่ class live)
(async () => {
  const stage = document.getElementById('stage'), cv = stage.querySelector('canvas'), root = document.documentElement
  // index.html ใส่ .live ตั้งแต่ก่อนวาดหน้า กันหน้าแบบนิ่งแวบ · ใช้ฉากไม่ได้ = ถอดออก กลับเป็นหน้านิ่ง
  if (!root.classList.contains('live')) return
  const still = () => root.classList.remove('live')
  const gl = cv.getContext('webgl2', { antialias: false, premultipliedAlpha: true }); if (!gl) return still()
  const img = new Image(); img.src = '/atlas.webp'; try { await img.decode() } catch { return still() }

  const N = 49, D = 16, H = 10, CW = 1.65, CH = 2.2, TAU = Math.PI * 2
  const prog = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;' + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o) } gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n) } return { p, u } }
  const card = prog(`in vec2 a;uniform vec4 q;uniform vec3 pos;uniform vec4 k;uniform float W;out vec2 uv;out float sh;
    vec3 rot(vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
    void main(){uv=a;vec2 c=a-.5;float t=c.x+c.y*k.z;vec3 v=vec3(c.x*${CW},c.y*${CH},k.y*(t*t*2.2-.25));v=rot(v*k.x)+pos;
      vec3 n=rot(normalize(vec3(-k.y*t*2.6,0.,1.)));sh=.8+.2*abs(n.z);float w=${D}.-v.z;gl_Position=vec4(v.x*2./W*${D}.,v.y*2./${H}.*${D}.,-mix(v.z,pos.z,k.w)/14.*w,w);}`,
    `in vec2 uv;in float sh;uniform sampler2D t;uniform vec2 cell;out vec4 o;
    void main(){vec2 p=(uv-.5)*vec2(384,512);vec2 d=abs(p)-vec2(192,256)+20.;float r=length(max(d,0.))-20.;float a=clamp(.5-r/max(fwidth(r),1e-4),0.,1.);if(a<=0.)discard;
      float id=gl_FrontFacing?cell.x:cell.y;vec2 u=vec2(gl_FrontFacing?uv.x:1.-uv.x,1.-uv.y);u=mix(vec2(.006),vec2(.994),u);
      vec2 g=vec2(mod(id,8.),floor(id/8.));o=vec4(textureGrad(t,(g+u)/vec2(8,3),dFdx(uv)/vec2(8,3),dFdy(uv)/vec2(8,3)).rgb*sh,a);}`)
  // เบลอแยกสีตามแนวรัศมี: แรงตามความเร็วเลื่อน + ขอบจอ (นิ่งแล้วคมกลับ)
  const post = prog(`out vec2 uv;void main(){uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;gl_Position=vec4(uv*2.-1.,0,1);}`,
    `in vec2 uv;uniform sampler2D t;uniform float v,asp;out vec4 o;
    void main(){vec2 c=uv-.5;float r=length(c*vec2(min(asp,1.),1.));vec2 d=c*(v*smoothstep(.02,.6,r)+.05*smoothstep(.42,.72,r));if(dot(d,d)<1e-8){o=texture(t,uv);return;}
      vec4 s=vec4(0);vec3 ws=vec3(0);float wa=0.;for(int i=0;i<16;i++){float f=float(i)/15.;vec4 x=texture(t,uv+d*(f-.5));vec3 w=clamp(1.6-abs(f*3.-vec3(.3,1.5,2.7))*1.05,.0,1.)+.05;s.rgb+=x.rgb*w;s.a+=x.a;ws+=w;wa+=1.;}
      vec3 cr=s.rgb/ws;float al=s.a/wa;o=vec4(min(cr,vec3(1)),max(al,max(cr.r,max(cr.g,cr.b))));}`)
  const SX = 14, SY = 4, vtx = [], idx = []
  for (let y = 0; y <= SY; y++) for (let x = 0; x <= SX; x++) vtx.push(x / SX, y / SY)
  for (let y = 0; y < SY; y++) for (let x = 0; x < SX; x++) { const i = y * (SX + 1) + x; idx.push(i, i + 1, i + SX + 1, i + 1, i + SX + 2, i + SX + 1) }
  const vao = gl.createVertexArray(), empty = gl.createVertexArray(); gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vtx), gl.STATIC_DRAW)
  const loc = gl.getAttribLocation(card.p, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW)
  const tex = (f) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t }
  const atlas = tex(gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D)
  const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8)
  const scr = tex(gl.LINEAR), fms = gl.createFramebuffer(), fout = gl.createFramebuffer(), rc = gl.createRenderbuffer(), rd = gl.createRenderbuffer()

  // ---- ขนาดจอ + ตำแหน่งรังสี (อ่านจาก svg โลโก้จริง) ----
  let W, vw, vh, narrow, sun, gap, hole, atEnd = false
  const end = document.querySelector('.end'), pin = cv.parentNode, home = cv.nextSibling
  const svg = stage.querySelector('.logo')
  const size = () => {
    vw = cv.clientWidth; vh = cv.clientHeight; W = H * vw / vh; narrow = vw < 760
    const r = Math.min(devicePixelRatio, narrow ? 2 : 1.75); cv.width = vw * r; cv.height = vh * r
    const ms = Math.min(4, gl.getParameter(gl.MAX_SAMPLES))
    for (const [b, f, a] of [[rc, gl.RGBA8, gl.COLOR_ATTACHMENT0], [rd, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) { gl.bindRenderbuffer(gl.RENDERBUFFER, b); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, f, cv.width, cv.height); gl.bindFramebuffer(gl.FRAMEBUFFER, fms); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, b) }
    gl.bindTexture(gl.TEXTURE_2D, scr); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, cv.width, cv.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
    gl.bindFramebuffer(gl.FRAMEBUFFER, fout); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, scr, 0)
    if (atEnd) return
    const b = svg.getBoundingClientRect(), c = cv.getBoundingClientRect(), u = b.width / 245, px = H / vh
    const h1 = stage.querySelector('h1'), a = h1.offsetTop, z = a + h1.offsetHeight
    gap = [H / 2 - a * px, (a - 94) * px, H / 2 - z * px, (vh - z) * px] // จอแคบ: ที่ว่างเหนือหัวเรื่อง (ใต้เมนู) [ขอบ, สูง] + ใต้หัวเรื่อง [ขอบ, สูง]
    const [l, r2] = h1.children, x1 = l.offsetLeft + l.offsetWidth, x2 = r2.offsetLeft; hole = { x: (h1.offsetLeft + (x1 + x2) / 2 - vw / 2) * px, w: (x2 - x1) * px, side: vw - h1.offsetWidth > 300 ? h1.offsetHeight * px * .42 : 0 } // จอกว้าง: ช่องว่างระหว่างสองประโยค · side = มีที่ข้างหัวเรื่อง ให้สองใบลงมาลอยข้าง ๆ
    sun = { x: (b.left - c.left + 122.5 * u - vw / 2) * px, y: (vh / 2 - (b.top - c.top + 78 * u)) * px, u: u * px }
  }

  // ---- คณิต ----
  const Q = (x, y, z, a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)] }
  const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]
  const app = (q, v) => { const [x, y, z, w] = q, t = [2 * (y * v[2] - z * v[1]), 2 * (z * v[0] - x * v[2]), 2 * (x * v[1] - y * v[0])]; return [v[0] + w * t[0] + y * t[2] - z * t[1], v[1] + w * t[1] + z * t[0] - x * t[2], v[2] + w * t[2] + x * t[1] - y * t[0]] }
  const clamp = (x) => Math.min(1, Math.max(0, x)), ease = (x) => x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2, lerp = (a, b, t) => a + (b - a) * t
  const rnd = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x) }
  const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], back = Q(...Y, Math.PI)
  // แต่ละท่า: { p ตำแหน่ง, q หมุน, s ขนาด, b งอ, f 1 = ซ้อนเป็นชั้นทั้งใบ (กันกระดาษเสียบทะลุกันจนรอยตัดพริบ) + บิดได้ }
  // จอแคบ: การ์ดล้อมหัวเรื่องกลางจอ [x สัดส่วนความกว้าง, y ห่างจากหัวเรื่อง (+ เหนือ, − ใต้), เอียง]
  const SPOT = [[-.35, .38, .3], [-.12, .7, -.16], [.13, .37, .12], [.36, .68, -.34], [-.36, -.66, -.3], [-.11, -.36, .14], [.13, -.7, -.12], [.35, -.38, .32]]
  // จอกว้าง: [x, y แบบเดียวกัน, เอียง, ขนาด] ล้อมรอบ สลับสูงต่ำและขนาด · y = 0 คือใบกลางช่องระหว่างสองประโยค
  const WIDE = [[-.47, .4, .32, 1.1], [.06, -.4, .2, 1.15], [-.3, .74, -.24, .8], [.47, -.5, -.3, 1.1], [-.14, .42, .16, 1.15], [-.46, -.62, -.24, 1.15], [.09, .82, -.3, .8], [0, 0, -.3, 1], [.25, .4, .26, 1.05], [-.3, -.4, .3, .95], [.46, .66, -.18, 1.1], [-.13, -.86, -.2, .95], [.27, -.78, -.14, 1.1]]
  const scatter = (i, t) => { // ตาม SPOT/WIDE · ใบเกินไปรออยู่นอกจอ
    if (!narrow && WIDE[i]) {
      const [x, y, a, k] = WIDE[i], drop = i === 0 || i === 3 ? hole.side : 0, s = y ? k * Math.min(.95, gap[1] * .33, gap[3] * .33, W * .066) : Math.min(.92, hole.w / 3.1, (gap[0] - gap[2]) / 2.9)
      return { p: [y ? x * W : hole.x, (y > 0 ? gap[0] + y * gap[1] : y ? gap[2] + y * gap[3] : (gap[0] + gap[2]) / 2) - Math.sign(y) * drop + Math.sin(t * .5 + i) * .08, i * .1 - .6], q: mul(Q(...Z, a + Math.sin(t * .3 + i) * .06), mul(Q(...X, (rnd(i, 4) - .5) * .8), Q(...Y, (rnd(i, 5) - .5) * .9 + Math.sin(t * .4 + i * 2) * .14))), s, b: .5 + rnd(i, 6) * .35, f: 1 }
    }
    if (narrow && SPOT[i]) {
      const [x, y, a] = SPOT[i], s = Math.min(1, gap[1] * .24, gap[3] * .24, W * .155)
      return { p: [x * Math.min(W, s * 8), y > 0 ? gap[0] + y * gap[1] : gap[2] + y * gap[3] + Math.sin(t * .5 + i) * .06, i * .12 - .6], q: mul(Q(...Z, a + Math.sin(t * .3 + i) * .05), mul(Q(...X, (rnd(i, 4) - .5) * .6), Q(...Y, (rnd(i, 5) - .5) * .7 + Math.sin(t * .4 + i * 2) * .12))), s, b: .5 + rnd(i, 6) * .3, f: 1 }
    }
    const a = i * 2.39996, r = (narrow ? 2.6 : 1.9) + rnd(i, 1), px = Math.cos(a) * r * Math.max(W * .47, 2.4), py = Math.sin(a) * r * H * .43
    return { p: [px, py + Math.sin(t * .5 + i) * .12, -2 + rnd(i, 2) * 3], q: mul(Q(...Z, (rnd(i, 3) - .5) * 2.4 + Math.sin(t * .3 + i) * .08), mul(Q(...X, (rnd(i, 4) - .5) * 1.1), Q(...Y, (rnd(i, 5) - .5) * 1.1 + Math.sin(t * .4 + i * 2) * .15))), s: narrow ? .72 : .92, b: .5 + rnd(i, 6) * .4, f: 1 }
  }
  // ท่อนปิดหน้า: 14 ปกโคจรช้า ๆ รอบข้อความ เว้นกลางจอ
  const around = (i, t) => { const a = i / 14 * TAU + t * .045, far = i % 2 ? 1.12 : .88
    // จอแคบ: แถวบน/ล่างอย่างละ 7 ใบ ไม่โคจรทับข้อความ
    const x = narrow ? (i % 7 - 3) / 3 * W * .46 : Math.cos(a) * W * .43 * far, y = narrow ? (i < 7 ? 1 : -1) * H * (i % 2 ? .43 : .31) : Math.sin(a) * H * .44 * far
    return { p: [x, y + Math.sin(t * .5 + i) * .12, -1 + rnd(i, 2) * 2], q: mul(Q(...Z, (rnd(i, 3) - .5) * 1.8 + Math.sin(t * .3 + i) * .1), mul(Q(...X, (rnd(i, 4) - .5) * 1.1), Q(...Y, (rnd(i, 5) - .5) * 1.1 + Math.sin(t * .4 + i * 2) * .2))), s: narrow ? .46 : .8, b: .5 + rnd(i, 6) * .4, f: 1 } }
  const tilt = Q(...X, .3)
  const ring = (i, spin) => { const a = i / N * TAU + spin, k = narrow ? .62 : 1, r = 2.15 * k; const p = app(tilt, [Math.sin(a) * r, 0, Math.cos(a) * r]); p[1] += narrow ? .9 : .7; return { p, q: mul(tilt, Q(...Y, a - Math.PI / 2)), s: 1.42 * k, b: .55, f: 0 } }
  const plane = mul(Q(...X, -.72), Q(...Z, .42))
  const grid = (i, off) => { const c = i % 7 - 3, r = (i / 7 | 0) - 3, k = narrow ? .74 : 1.12, p = app(plane, [c * 1.86 * k, (r * 2.42 + off) * k, 0]); return { p: [p[0] - (narrow ? 0 : W * .25), p[1] + (narrow ? 2.5 : .2), p[2] - 1], q: mul(plane, back), s: k, b: 0, f: 0 } }
  const book = (i) => ((i % 7) + 3 * (i / 7 | 0)) % 7
  const rays = (i) => { const k = book(i), u = sun.u; if ((i / 7 | 0) !== 3) { const g = i * 2.4; return { p: [Math.cos(g) * W, -H * 1.1 - rnd(i, 7) * 4, 1], q: Q(...Z, g), s: .7, b: .6, f: 0 } }
    const a = -(k - 3) * 24 * Math.PI / 180, R = 71 * u, s = 40 * u / CH; return { p: [sun.x - Math.sin(a) * R, sun.y + Math.cos(a) * R, 0], q: mul(Q(...Z, a), back), s: s * .86, b: 0, f: 0 } }
  const mix = (A, B, t) => { if (t <= 0) return A; if (t >= 1) return B; let d = 0; for (let j = 0; j < 4; j++) d += A.q[j] * B.q[j]; const g = d < 0 ? -1 : 1, q = A.q.map((v, j) => lerp(v, B.q[j] * g, t)), l = Math.hypot(...q); return { p: A.p.map((v, j) => lerp(v, B.p[j], t) + (j === 2 ? Math.sin(t * Math.PI) * 1.6 : 0)), q: q.map((v) => v / l), s: lerp(A.s, B.s, t), b: lerp(A.b, B.b, t) + Math.sin(t * Math.PI) * .5, f: lerp(A.f, B.f, t) } }

  // ---- จังหวะ (หน่วย = ความสูงจอที่เลื่อนไป) ----
  const K = { ring: [.35, 1.45], grid: [2.35, 3.45], rays: [4.45, 5.45], end: 6.1 }
  stage.style.setProperty('--len', K.end); cv.style.opacity = 1; size(); addEventListener('resize', size); document.fonts?.ready.then(size)
  const seg = (x, [a, b]) => clamp((x - a) / (b - a)), acts = [...stage.querySelectorAll('[data-in]')].map((e) => ({ e, in: +e.dataset.in, out: +(e.dataset.out || 99) }))
  // เมาส์: ใบใกล้เอียงเข้าหา ขยายนิด และหลบออก · ใบไกลขยับตามเบา ๆ (จอสัมผัสไม่มี)
  const ptr = { x: 0, y: 0, on: 0 }, feel = Array.from({ length: N }, () => [0, 0, 0, 0, 0])
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { const c = cv.getBoundingClientRect(); ptr.x = (e.clientX - c.left - vw / 2) * H / vh; ptr.y = (vh / 2 - e.clientY + c.top) * H / vh; ptr.on = 1 } }, { passive: true })
  document.documentElement.addEventListener('pointerleave', () => { ptr.on = 0 })
  const touch = (s, i, w, dt) => {
    const dx = s.p[0] - ptr.x, dy = s.p[1] - ptr.y, d = Math.hypot(dx, dy) || 1, n = ptr.on * w * Math.max(0, 1 - d / 3.2), far = ptr.on * w * (.03 + rnd(i, 7) * .06), f = feel[i], e = 1 - Math.exp(-dt * 6)
    const to = [dx / d * n * .7 - ptr.x * far, dy / d * n * .7 - ptr.y * far, clamp(n * 1.6) * -dx * .3, clamp(n * 1.6) * dy * .3, n * .14]
    for (let j = 0; j < 5; j++) f[j] += (to[j] - f[j]) * e
    return { ...s, p: [s.p[0] + f[0], s.p[1] + f[1], s.p[2]], q: mul(mul(Q(...Y, f[2]), Q(...X, f[3])), s.q), s: s.s * (1 + f[4]) }
  }
  const lines = stage.querySelectorAll('.logo path'), want = () => Math.min(K.end, Math.max(0, -stage.getBoundingClientRect().top / vh))
  let cur = want(), vel = 0, last = 0, t0 = performance.now(), on = true, raf = 0, sy = scrollY
  const frame = (now) => {
    raf = on ? requestAnimationFrame(frame) : 0
    // เวลาเฟรมย้อนได้ตอนกลับมาที่แท็บ ต้องกันค่าติดลบ
    const dt = Math.min(.05, Math.max(.004, (now - last) / 1000)); last = now; const t = (now - t0) / 1000, prev = cur
    cur += (want() - cur) * (1 - Math.exp(-dt * 7)); const dy = atEnd ? (scrollY - sy) / vh : cur - prev; sy = scrollY; vel += (Math.min(1, Math.abs(dy) / dt * .55) - vel) * (1 - Math.exp(-dt * 9))
    const g1 = seg(cur, K.ring), g2 = seg(cur, K.grid), g3 = seg(cur, K.rays), spin = cur * .9 + t * .05, off = (cur - 3.9) * 1.3
    for (const a of acts) { const o = clamp((cur - a.in) / .25) * clamp((a.out - cur) / .25); a.e.style.opacity = o; a.e.style.transform = `translateY(${(cur < a.in + .25 ? 1 - o : o - 1) * 28}px)`; a.e.style.visibility = o ? 'visible' : 'hidden' }
    const cut = ease(clamp((cur - K.grid[1] + .35) / .35)) * (1 - ease(clamp((cur - K.rays[0] + .1) / .25))) // ตัดครึ่งจอเฉพาะตอนกำแพงปก
    cv.style.clipPath = cut > .001 && !atEnd ? (narrow ? `inset(0 0 ${cut * 50}% 0)` : `inset(0 ${cut * 50}% 0 0)`) : 'none'
    const draw = ease(clamp((cur - K.rays[0] - .3) / .8)); svg.style.opacity = draw ? 1 : 0; lines.forEach((l) => l.style.strokeDashoffset = 1 - draw)

    gl.bindFramebuffer(gl.FRAMEBUFFER, fms); gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.useProgram(card.p); gl.bindVertexArray(vao); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.uniform1f(card.u.W, W)
    for (let i = 0; i < (atEnd ? 14 : N); i++) {
      const st = (g, k) => ease(clamp(g * 1.6 - k * .6)), o = rnd(i, 9)
      let s = atEnd || g3 < 1 || (i / 7 | 0) === 3 ? null : 0; if (s === 0) continue
      if (atEnd) s = around(i, t)
      else if (g2 <= 0) s = mix(scatter(i, t), ring(i, spin), st(g1, i / N))
      else if (g3 <= 0) s = mix(ring(i, spin), grid(i, off), st(g2, 1 - (i / 7 | 0) / 6 * .7 - (i % 7) / 6 * .3))
      else s = mix(grid(i, off), rays(i), st(g3, (i / 7 | 0) === 3 ? .35 + Math.abs(book(i) - 3) * .15 : o * .5))
      if (atEnd || g1 < 1) s = touch(s, i, atEnd ? 1 : 1 - g1, dt)
      gl.uniform4fv(card.u.q, s.q); gl.uniform3fv(card.u.pos, s.p); gl.uniform4f(card.u.k, s.s, s.b, (rnd(i, 8) - .5) * .8 * s.f, s.f * .97); gl.uniform2f(card.u.cell, atEnd ? i % 7 : 8 + i % 14, book(i))
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0)
    }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fout); gl.blitFramebuffer(0, 0, cv.width, cv.height, 0, 0, cv.width, cv.height, gl.COLOR_BUFFER_BIT, gl.NEAREST)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.DEPTH_TEST); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.useProgram(post.p); gl.bindVertexArray(empty); gl.bindTexture(gl.TEXTURE_2D, scr)
    gl.uniform1f(post.u.v, vel * .22); gl.uniform1f(post.u.asp, vw / vh); gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  // canvas ใบเดียวใช้สองที่: ฉากบน กับท่อนปิด (ไม่มีทางเห็นพร้อมกัน)
  const seen = new Map(), io = new IntersectionObserver((es) => {
    for (const e of es) seen.set(e.target, e.isIntersecting)
    const go = !!seen.get(end) && !seen.get(stage)
    if (go !== atEnd) { atEnd = go; go ? end.prepend(cv) : pin.insertBefore(cv, home); size() }
    on = atEnd || !!seen.get(stage); if (on && !raf) { last = performance.now(); sy = scrollY; raf = requestAnimationFrame(frame) }
  }); io.observe(stage); io.observe(end)
})()
