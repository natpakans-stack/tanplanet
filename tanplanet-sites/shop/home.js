// หน้าแรก: รายชื่อหนังสือ (เลื่อน/ชี้ = เปลี่ยนท่าจัดปก) + ช่องลอง prompt กับ AI ของตัวเอง
(() => {
  const pick = document.getElementById('pick'), rows = [...pick.querySelectorAll('li')], covers = [...pick.querySelectorAll('.pk__cover img')], live = document.documentElement.classList.contains('live')
  const PER = 8, ruler = pick.querySelector('.ruler'), ticks = Array.from({ length: rows.length * PER + 1 }, () => ruler.appendChild(document.createElement('i')))
  const clamp = (x) => Math.min(1, Math.max(0, x))
  // แยกเป็นตัวอักษรไทยทีละตัว (สระ/วรรณยุกต์ติดไปด้วย) โปรแกรมอ่านจอยังได้ข้อความเต็ม
  const split = (n, tag) => { const text = n.textContent, chars = [...new Intl.Segmenter('th', { granularity: 'grapheme' }).segment(text)].map(({ segment }) => Object.assign(document.createElement(tag), { textContent: segment, ariaHidden: 'true' }))
    n.replaceChildren(Object.assign(document.createElement('span'), { className: 'sr', textContent: text }), ...chars); return chars }
  // ภาพข้างรายชื่อ: ปกชุดเดียว 21 ใบ แต่ละชื่อมีท่าจัดของตัวเอง · ใบเด่น = ปกของชื่อนั้น · f = เลื่อนอยู่ตรงไหนของชื่อ (0–1)
  const stage = pick.querySelector('.pk__cover'), N = covers.length, tiles = [...covers, ...covers, ...covers].map((c, i) => i < N ? c : stage.appendChild(c.cloneNode())), rnd = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v) }
  const T = Math.PI * 2, none = { x: 0, y: 0, s: .1, r: 0, ry: 0, o: 0, z: 0 }
  // คืนตำแหน่ง: x,y = สัดส่วนของเวที · s = ความสูงเทียบเวที · j = 0 คือใบเด่น
  const poses = [
    (j, f) => { if (j > 9) return none; const a = j / 10 * T + (f - .5) * .8, c = Math.cos(a); return { x: Math.sin(a) * .43, y: c * .07, s: .32 + c * .1 + (j ? 0 : .04), r: 0, ry: Math.sin(a) * 58, o: 1, z: 10 + Math.round(c * 9) } },
    (j, f) => { if (!j) return { x: 0, y: 0, s: .42, r: 0, ry: 0, o: 1, z: 20 }; if (j > 14) return none; const a = j / 14 * T + f * .7; return { x: Math.cos(a) * .4, y: Math.sin(a) * .4, k: 1, s: .2, r: a * 360 / T + 90, ry: 0, o: 1, z: 5 } },
    (j, f) => { if (j > 8) return none; const g = [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1]][j]; return { cx: g[0], cy: g[1], x: 0, y: (.5 - f) * .16, s: .78, r: 0, ry: 0, o: 1, z: j ? 5 : 10 } },
    (j, f) => { if (j > 6) return none; const i = j ? (j % 2 ? 1 : -1) * Math.ceil(j / 2) : 0, w = .6 + f * .5; return { x: i * .115 * w, y: Math.abs(i) ** 1.7 * .022 * w + .02, s: .58, r: i * 9 * w, ry: 0, o: 1, z: 20 - Math.abs(i) } },
    (j, f) => { if (!j) return { x: .04, y: .03, s: .5, r: 0, ry: 0, o: 1, z: 20 }; const e = 1 + f * .22; return j < 6 ? { x: Math.cos(j / 5 * T) * .24 * e, y: Math.sin(j / 5 * T) * .2 * e, s: .32 + rnd(j, 1) * .1, r: 0, ry: 0, o: 1, z: 10 + j } : { x: Math.cos(j * 2.4) * (.38 + rnd(j, 2) * .1) * e, y: Math.sin(j * 2.4) * (.38 + rnd(j, 3) * .1) * e, s: .06 + rnd(j, 4) * .05, r: 0, ry: 0, o: .75, z: 2 } },
    (j, f) => { if (j > 5) return none; const g = [[.03, .05, .56], [-.2, .12, .4], [.22, -.13, .44], [-.16, -.17, .46], [.24, .2, .34], [.02, -.27, .34]][j], e = .75 + f * .35; return { x: g[0] * e, y: g[1] * e, s: g[2], r: 0, ry: 0, o: 1, z: j ? 12 - j : 20 } },
    (j, f) => { if (j > 8) return none; const a = -.35 - j * .3 - (1 - f) * .25; return { x: Math.cos(a) * .34 - .13, y: Math.sin(a) * .34 + .24, s: .5 - j * .035, r: 0, ry: 0, o: 1 - j * .09, z: 20 - j } },
  ]
  let on = -1, fr = 0, sraf = 0, slast = 0, W = 1, H = 1; const now = tiles.map(() => null)
  const size = () => { W = stage.clientWidth; H = stage.clientHeight; const h = Math.min(H, W * 1.3); tiles.forEach((t) => { t.style.width = `${h * .75}px`; t.style.height = `${h}px`; t.style.margin = `${-h / 2}px 0 0 ${-h * .375}px`; t.style.borderRadius = `${h * .02}px` }); wake(0) }
  const pose = (dt) => { const h = Math.min(H, W * 1.3), a = dt ? 1 - Math.exp(-dt * 7) : 1; let busy = false
    tiles.forEach((t, k) => { const j = k === on ? 0 : k < on ? k + 1 : k, q = poses[on](j, fr), u = q.k ? Math.min(W, H) : 0
      const to = [q.x * (u || W) + (q.cx || 0) * h * q.s * .8, q.y * (u || H) + (q.cy || 0) * h * q.s * 1.05, q.s, q.r, q.ry, q.o, j ? h * (.012 + Math.min(j, 6) * .0025) : 0], c = now[k] || to.slice()
      now[k] = c.map((v, i) => { const d = to[i] - v; if (Math.abs(d) > (i === 2 || i === 5 ? .002 : .2)) { busy = true; return v + d * a } return to[i] })
      const [x, y, s, r, ry, o, b] = now[k]; t.style.transform = `perspective(1200px) translate(${x}px,${y}px) rotateY(${ry}deg) rotate(${r}deg) scale(${s})`; t.style.opacity = o; t.style.filter = b > .3 && o ? `blur(${b.toFixed(1)}px)` : '' /* เล่มที่พูดถึงคมเล่มเดียว ที่เหลือเบลอตามลำดับ */; t.style.zIndex = q.z })
    return busy }
  const roll = (n) => { const dt = Math.min(.05, (n - slast) / 1000 || .016); slast = n; sraf = pose(dt) ? requestAnimationFrame(roll) : 0 }
  const wake = (move = 1) => { if (on < 0) return; if (!live || !move) return void pose(0); if (!sraf) { slast = 0; sraf = requestAnimationFrame(roll) } }
  const set = (n) => { if (n === on) return; on = n; ticks.forEach((t, i) => t.style.setProperty('--k', Math.min(1, Math.max(0, (PER * .95 - Math.abs(i - (n + .5) * PER)) / (PER * .55)))))
    pick.style.setProperty('--i', n); rows.forEach((r, i) => r.classList.toggle('on', i === n)); wake() }
  let seen = -1
  const sync = () => { const r = pick.getBoundingClientRect(); if (!live || r.top > innerHeight || r.bottom < 0) return
    const u = clamp(-r.top / (r.height - innerHeight)) * rows.length, n = Math.min(rows.length - 1, Math.floor(u)); fr = Math.min(1, u - n); if (n !== seen) { seen = n; set(n) } wake() }
  set(0); size(); sync(); addEventListener('scroll', sync, { passive: true }); addEventListener('resize', size)
  rows.forEach((r, i) => { r.onpointerenter = (e) => e.pointerType === 'mouse' && set(i); r.addEventListener('focusin', () => set(i)) })

  // ท่อนคั่น: ปกปลิวจากมุมขวาบนมาซ้อนเป็นกอง + ประโยควิ่งขวา→ซ้าย ตัวอักษรเด้งขึ้นตอนเข้าจอ
  const cut = document.getElementById('cut'), line = cut.querySelector('h2'), pile = [...cut.querySelectorAll('img')]
  if (live) {
    const chars = split(line, 'span')
    let xs = [], w = 0, cur = -1, raf = 0, last = 0
    const measure = () => { xs = chars.map((c) => c.offsetLeft); w = line.offsetWidth; cur = -1; kick() }
    const paint = (p) => {
      const vw = innerWidth, vh = innerHeight, x = vw - clamp((p - .06) / .9) * (vw + w)
      line.style.transform = `translateX(${x}px)`
      chars.forEach((c, i) => { const q = 1 - clamp((vw * .97 - x - xs[i]) / (vw * .2)), e = q * q; c.style.transform = q ? `translateY(${e * 60}%) rotate(${e * 14}deg)` : ''; c.style.opacity = 1 - q })
      pile.forEach((c, i) => { const q = 1 - clamp((p * 1.9 - i * .1) / .42), e = q * q * q; c.style.transform = `translate(calc(var(--x) + ${e * vw * (.55 + i % 3 * .16)}px),${-e * vh * (.9 - i % 2 * .5)}px) rotate(calc(var(--r) + ${e * (i % 2 ? -70 : 55)}deg)) scale(${1 + e * .35})` })
    }
    const tick = (now) => { const r = cut.getBoundingClientRect(), to = clamp((innerHeight * .7 - r.top) / (r.height - innerHeight * .3)), dt = Math.min(.05, (now - last) / 1000 || .016); last = now
      cur = cur < 0 ? to : cur + (to - cur) * (1 - Math.exp(-dt * 9)); if (Math.abs(to - cur) < .0002) cur = to; paint(cur); raf = cur === to ? 0 : requestAnimationFrame(tick) }
    const kick = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick) } }
    measure(); document.fonts.ready.then(measure); addEventListener('resize', measure)
    addEventListener('scroll', () => { const r = cut.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0 || cur > 0 && cur < 1) kick() }, { passive: true })
  }

  const box = document.getElementById('try'), topic = box.querySelector('input'), out = box.querySelector('pre')
  const prompt = () => `ช่วยเขียนประโยคเปิดคลิปสั้นภาษาไทยให้ 3 ประโยค
เรื่องของคลิป: ${topic.value.trim() || topic.placeholder}

เขียนแบบละ 1 ประโยค
1 เริ่มจากปัญหาที่คนดูเจออยู่
2 เริ่มจากผลลัพธ์ แล้วค่อยบอกวิธี
3 เริ่มจากเรื่องที่คนส่วนใหญ่เข้าใจผิด

กติกา
- พูดจบใน 3 วินาที ใช้ภาษาพูด ไม่ทักทาย
- ห้ามแต่งตัวเลขหรือประสบการณ์ที่ฉันไม่ได้ให้ไว้
- บอกภาพแรกที่ควรถ่ายของแต่ละประโยค`
  const draw = () => { out.textContent = prompt(); box.querySelectorAll('[data-ai]').forEach((a) => a.href = a.dataset.ai + encodeURIComponent(prompt())) }
  topic.oninput = draw; draw()
  const copy = box.querySelector('button')
  copy.onclick = async () => { try { await navigator.clipboard.writeText(prompt()); copy.textContent = 'คัดลอกแล้ว' } catch { getSelection().selectAllChildren(out); copy.textContent = 'กดคัดลอกจากข้อความที่เลือกไว้' } setTimeout(() => copy.textContent = 'คัดลอก prompt', 2500) }

  // เดโมแชต: u = เลื่อนมาแล้วกี่จอ · data-at = โผล่ที่ u ไหน · data-on = ช่วงที่เห็น
  if (!live) return
  const ai = box.querySelector('.ai'), chat = ai.querySelector('.ai__chat'), panel = ai.querySelector('.ai__panel'), win = ai.querySelector('.ai__win'), typed = ai.querySelector('.chat__in span')
  const lines = [...ai.querySelectorAll('.ai__h>span')].map((n) => split(n, 'i')), head = lines.flatMap((l, y) => l.map((c, x) => ({ c, d: y * 5 + x }))), most = Math.max(...head.map((x) => x.d))
  const ats = [...ai.querySelectorAll('[data-at]')].map((e) => [e, +e.dataset.at]), notes = [...ai.querySelectorAll('[data-on]')].map((e) => [e, ...e.dataset.on.split(',').map(Number)])
  const says = [...ai.querySelectorAll('.say')], cmds = says.map((e) => [e.textContent, +e.dataset.at]), log = [...ai.querySelector('.chat__log').children]
  let cu = null, araf = 0, alast = 0, full = 1, pad = 32
  const fit = () => { ai.style.setProperty('--o', 1); pad = innerWidth < 721 ? 12 : 32; full = panel.clientWidth; win.style.cssText = `left:${pad}px;top:${pad}px;width:${full - pad * 2}px`; cu = null; go() }
  const scene = (u) => {
    const x = clamp((u - 1.35) / .75), o = x * x * (3 - 2 * x), e = 1 - (1 - clamp((u + .25) / .9)) ** 3
    ai.style.setProperty('--o', o); ai.style.setProperty('--e', e); const s = (panel.clientWidth - pad * 2) / (full - pad * 2); win.style.transform = `scale(${s})`; win.style.height = `${(panel.clientHeight - pad * 2) / s}px`
    for (const { c, d } of head) { const q = 1 - clamp((u + .25) * 2.2 - d / most * 1.1) , z = clamp(o * 2.2 - (1 - d / most) * 1.1), k = Math.max(q, z); c.style.opacity = 1 - k; c.style.transform = k ? `translateY(${q * q * 50 - z * 30}%) scaleY(${1 + q * q * .4})` : '' }
    ai.style.setProperty('--h', clamp((u + .25) * 2.2 - .7) * (1 - clamp(o * 2)))
    for (const [n, at] of ats) n.classList.toggle('in', u >= at)
    for (const [n, a, b] of notes) n.classList.toggle('in', u >= a && u < b)
    chat.classList.toggle('in', u > .6); ai.classList.toggle('s2', u >= 4.1); ai.classList.toggle('s3', u >= 5.5); ai.classList.toggle('try', u >= 6.5)
    const act = says.findLastIndex((n) => n.classList.contains('in')), from = log.indexOf(says[act]); log.forEach((n, i) => n.classList.toggle('old', i < from))
    const cmd = cmds.find(([, at]) => u < at && u > at - .7); const n = cmd ? Math.ceil(clamp((u - cmd[1] + .7) / .6) * cmd[0].length) : 0; const v = cmd ? cmd[0].slice(0, n) : ''; if (typed.textContent !== v) typed.textContent = v
  }
  const step = (now) => { const to = -box.getBoundingClientRect().top / innerHeight, dt = Math.min(.05, (now - alast) / 1000 || .016); alast = now
    cu = cu === null ? to : cu + (to - cu) * (1 - Math.exp(-dt * 9)); if (Math.abs(to - cu) < .001) cu = to; scene(cu); araf = cu === to ? 0 : requestAnimationFrame(step) }
  const go = () => { if (!araf) { alast = 0; araf = requestAnimationFrame(step) } }
  fit(); addEventListener('resize', fit); addEventListener('scroll', () => { const r = box.getBoundingClientRect(); if (r.top < innerHeight * 1.5 && r.bottom > -innerHeight) go() }, { passive: true })
  // กด Tab มาถึงช่องลองก่อนฉากจบ → เลื่อนไปให้เห็น
  ai.querySelector('.chat__try').addEventListener('focusin', () => { if (!ai.classList.contains('try')) scrollTo({ top: box.offsetTop + innerHeight * 7, behavior: 'instant' }) })
})()
