/* นามบัตร: การ์ดลิงก์จากหลังบ้าน (tanplanet-cms › นามบัตร › ลิงก์บนนามบัตร · GET /api/site/namecard)
   HTML เดิมจาก Framer อยู่ครบเสมอ — api ล่ม/ยังไม่ตั้ง = เห็นของเดิม · ได้ข้อมูลแล้วค่อยซ่อนของเดิมแล้ววาดใหม่ด้วยหน้าตาเดียวกัน
   ไอคอน: svg มากับ api (icons · ต้นทาง tanplanet-cms lib/namecard-icons.ts) · สำรอง = svg จากการ์ดเดิมในหน้า (Phosphor) */
(function () {
  var CMS = location.hostname === "localhost" ? "http://localhost:4100" : "https://tanplanet-cms.vercel.app";
  var links = document.querySelector('[data-framer-name="Links"]'), social = document.querySelector('[data-framer-name="Social Links"]');
  if (!links || !social || !window.fetch) return;

  var ICONS = { globe: "myfolio.tanplanet", projects: "projects.tanplanet", blog: "blog.tanplanet", map: "trips.tanplanet",
    bookmark: "/project/nocnoc", mail: "mailto:", instagram: "instagram.com", facebook: "facebook.com", linkedin: "linkedin.com", medium: "medium.com/@", calendar: "cal.com" };
  var TONE = { lavender: "#cdc8e1", lime: "#e0f27a", pink: "#edafb8", amber: "#ffe29e", sky: "#bfe0f5", mint: "#bfe8d2" };
  var svg = {};
  Object.keys(ICONS).forEach(function (k) {
    var a = document.querySelector('a[href*="' + ICONS[k] + '"]'), s = a && a.querySelector("svg");
    if (s) svg[k] = s.outerHTML;
  });
  var ss = document.querySelectorAll('a[href*="myfolio.tanplanet"] svg'), go = ss.length > 1 ? ss[ss.length - 1].outerHTML : "";

  var css = document.createElement("style");
  css.textContent =
    ".tp-nc{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;width:600px;max-width:100%;margin:0 auto}" +
    ".tp-nc .full{grid-column:1/-1}" +
    ".tp-nc a{position:relative;display:flex;gap:20px;align-items:flex-start;box-sizing:border-box;min-width:0;padding:15px;border-radius:20px;text-decoration:none;" +
    "background:#fafafa;color:#121212;font-family:'DM Sans','DM Sans Placeholder',sans-serif;transition:transform .15s}" +
    ".tp-nc a:hover{transform:translateY(-2px)}.tp-nc a:focus-visible{outline:2px solid #c9b8ff;outline-offset:3px}" +
    ".tp-nc--dark a{background:#262626;color:#fafafa}" +
    ".tp-nc .i{flex:none;display:grid;place-items:center;width:45px;height:45px;border-radius:15px}.tp-nc .i svg{width:25px!important;height:25px!important;color:#121212}" +
    ".tp-nc .t{flex:1;min-width:0;padding-right:40px}" +
    ".tp-nc b{display:block;font-size:24px;font-weight:600;letter-spacing:-1.44px;line-height:26.4px}" +
    ".tp-nc .t span{display:block;margin-top:10px;font-size:16px;letter-spacing:-.32px;line-height:19.2px;overflow-wrap:anywhere}" +
    ".tp-nc .g{position:absolute;top:15px;right:15px;display:grid;place-items:center;width:30px;height:30px;border-radius:10px;background:#ebebeb}.tp-nc .g svg{width:20px!important;height:20px!important}" +
    ".tp-nc--dark a.stack{flex-direction:column}.tp-nc--dark a.stack .t{padding-right:0}.tp-nc--light a.stack .t{padding-right:0}" +
    // มือถือ: 2 คอลัมน์เหมือนจอกว้าง (1 · 2 · 2) การ์ดคู่วางไอคอนไว้บน ข้อความล่าง คำอธิบายไม่เกิน 3 บรรทัด
    "@media (max-width:809.98px){.tp-nc{width:100%}.tp-nc a:not(.full){flex-direction:column;gap:12px}.tp-nc a:not(.full) .t{padding-right:0;width:100%}" +
    ".tp-nc a:not(.full) b{font-size:20px;letter-spacing:-.8px;line-height:24px}.tp-nc a:not(.full) .t span{margin-top:6px;font-size:14px;line-height:19px;letter-spacing:-.1px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}}" +
    // ลูกเล่น: แถบสีหัวการ์ดตามสีไอคอน · โผล่ขึ้นทีละใบตอนเลื่อนถึง · แสงวิ่งผ่านแถบ · ไอคอนเด้งตอนชี้ · กดแล้วยุบ
    ".tp-nc--light a{overflow:hidden;padding-top:27px;isolation:isolate}.tp-nc--light .full{padding-top:27px}" +
    ".tp-nc--light a::before{content:'';position:absolute;z-index:-2;inset:0 0 auto;height:66px;background:radial-gradient(90px 60px at 88% 10%,rgba(255,255,255,.5),transparent 70%),radial-gradient(130px 70px at 58% 120%,rgba(255,255,255,.35),transparent 70%),var(--c)}" +
    ".tp-nc--light a::after{content:'';position:absolute;z-index:-1;inset:48px 0 0;border-radius:18px 18px 0 0;background:#fafafa}" +
    ".tp-nc--light .i{box-shadow:0 0 0 4px #fafafa}.tp-nc--light .t{padding-top:27px}@media (max-width:809.98px){.tp-nc--light a:not(.full) .t{padding-top:0}}.tp-nc--light .full .t{padding-right:0}.tp-nc--light .g{top:9px;background:rgba(255,255,255,.72)}" +
    ".tp-nc .s{position:absolute;z-index:-2;top:0;left:-45%;width:34%;height:66px;background:linear-gradient(100deg,transparent,rgba(255,255,255,.75),transparent);transform:skewX(-18deg);opacity:0}" +
    ".tp-nc .i{transition:transform .45s cubic-bezier(.3,1.8,.5,1)}.tp-nc a:hover .i{transform:rotate(-8deg) scale(1.08)}.tp-nc a:active{transform:scale(.97)}" +
    "@media (prefers-reduced-motion:no-preference){.tp-nc.wait a{opacity:0;transform:translateY(36px) scale(.96)}" +
    ".tp-nc.in a{animation:tpUp .7s cubic-bezier(.2,.9,.25,1.12) calc(var(--n)*80ms) backwards}.tp-nc.in .s{animation:tpSh 1.1s ease-out calc(var(--n)*80ms + .45s)}.tp-nc a:hover .s{animation:tpSh2 .9s ease-out}}" +
    "@media (prefers-reduced-motion:reduce){.tp-nc a,.tp-nc .i{transition:none}}" +
    "@keyframes tpUp{from{opacity:0;transform:translateY(36px) scale(.96)}}@keyframes tpSh{0%{left:-45%;opacity:1}100%{left:120%;opacity:1}}@keyframes tpSh2{0%{left:-45%;opacity:1}100%{left:120%;opacity:1}}" +
    ".tp-lang{position:absolute;top:32px;z-index:5;display:flex;height:36px;border-radius:999px;background:rgba(20,20,20,.72);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);backdrop-filter:blur(10px);overflow:hidden}" +
    ".tp-lang button{all:unset;cursor:pointer;display:grid;place-items:center;height:36px;padding:0 14px;font:600 13px/1 'DM Sans',sans-serif;color:rgba(250,250,250,.6)}" +
    ".tp-lang button[aria-pressed=true]{background:#fafafa;color:#121212;border-radius:999px}.tp-lang button:focus-visible{outline:2px solid #c9b8ff;outline-offset:-2px}" +
    ".tp-nc-th,.tp-nc-th .tp-nc a{font-family:'DM Sans','Google Sans','Noto Sans Thai',sans-serif}.tp-nc-th .tp-nc b{letter-spacing:-.4px}";

  // เลย์เอาต์ตามจำนวน: auto = เลขคี่ ใบแรกเต็มแถว (1 · 1+2 · 1+2×2) เลขคู่เป็นคู่ (2 · 2×2) · one = แถวละใบ · two = แถวละ 2 (ใบสุดท้ายที่เหลือเดี่ยวเต็มแถว)
  function full(layout, i, n) {
    if (layout === "one") return true;
    if (layout === "two") return n % 2 === 1 && i === n - 1;
    return n % 2 === 1 && i === 0;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  // ภาษา: ปุ่ม TH/EN (แบบ myfolio) · จำค่าใน localStorage tp-lang · ไม่เคยเลือก = ตามภาษาเครื่อง · ช่องไทยว่าง = ใช้อังกฤษ (api เติมให้แล้ว)
  var lang = localStorage.getItem("tp-lang") || (/^th/i.test(navigator.language) ? "th" : "en");
  function txt(it) { return lang === "th" && it.th ? it.th : it; }
  // ข้อความหัวหน้าเดิมจาก Framer: จับตามข้อความ (Framer อาจมีหลายชุดตาม breakpoint จึงเก็บทุกตัว)
  function find(t) { return [].filter.call(document.querySelectorAll("h1,h2,h3,p"), function (e) { return e.textContent.trim() === t && !e.children.length; }); }
  var slots = { name: find("Natpakan S."), fullname: [].slice.call(document.querySelectorAll(".framer-fullname p")), role: find("Product Designer | AI Builder."), index: find("Index"), schedule: find("Schedule") };
  var calA = [].slice.call(document.querySelectorAll('a[href*="cal.com"]'));
  var photos = [].slice.call(document.querySelectorAll('img[src*="WTtVLMyClCJCwWnNWYf8usVFlIo"]'));
  // โผล่ครั้งแรกครั้งเดียว สลับภาษาแล้ววาดใหม่ไม่เล่นซ้ำ · ไม่มี IntersectionObserver = เห็นเลย
  var shown = !window.IntersectionObserver;
  var io = !shown && new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.remove("wait"); e.target.classList.add("in"); } }); }, { threshold: 0.12 });
  function grid(g, d) {
    var el = document.createElement("div");
    el.className = "tp-nc tp-nc--" + g.theme + (shown ? "" : " wait");
    el.innerHTML = g.items.map(function (it, i) {
      var ext = /^https?:/.test(it.url) ? ' target="_blank" rel="noopener"' : "";
      return '<a href="' + esc(it.url) + '"' + ext + ' class="' + (full(g.layout, i, g.items.length) ? "full " : "") + (it.stack ? "stack" : "") + '" style="--n:' + i + ";--c:" + (TONE[it.tone] || TONE.amber) + '"><i class="s" aria-hidden="true"></i>' +
        '<span class="i" style="background:' + (TONE[it.tone] || TONE.amber) + '" aria-hidden="true">' + ((d.icons && d.icons[it.icon] && d.icons[it.icon].svg) || svg[it.icon] || svg.globe || "") + "</span>" +
        '<span class="t"><b>' + esc(txt(it).label) + "</b>" + (txt(it).desc ? "<span>" + esc(txt(it).desc) + "</span>" : "") + "</span>" +
        '<span class="g" aria-hidden="true">' + go + "</span></a>";
    }).join("");
    return el;
  }

  fetch(CMS + "/api/site/namecard").then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (!d || !d.groups || !d.groups.some(function (g) { return g.items.length; })) return;
    document.head.appendChild(css);
    // กลุ่ม 1 → ส่วน Links (เก็บหัว "Index" + Schedule) · กลุ่ม 2 → ส่วน Social Links · กลุ่มถัดไป → ต่อท้าย
    [].slice.call(links.children, 1).forEach(function (c) { c.style.display = "none"; });
    [].slice.call(social.children).forEach(function (c) { c.style.display = "none"; });
    var made = [], social0 = social;
    function render() {
      made.forEach(function (x) { x.remove(); }); made = []; social = social0;
      var t = d.text && (d.text[lang] || d.text.en);
      if (t) Object.keys(slots).forEach(function (k) { var v = (k !== "name" && t[k]) || (d.text.en && d.text.en[k]); /* ponytail: ชื่อหัวเพจใช้อังกฤษเสมอ — บรรทัดล่างมีชื่อไทยแล้ว (ผู้ใช้ 13 ธ.ค. 2026) */ if (v) slots[k].forEach(function (e) { e.textContent = v; }); });
      // ปุ่มนัดคุย: url จากหลังบ้าน · ว่าง (ปิดไว้) = ซ่อนทั้งปุ่มและคำ · รูปโปรไฟล์ + alt ตามภาษา
      if (typeof d.schedule === "string") {
        calA.forEach(function (a) { if (d.schedule) a.href = d.schedule; a.style.display = d.schedule ? "" : "none"; });
        slots.schedule.forEach(function (e) { e.style.visibility = d.schedule ? "" : "hidden"; });
      }
      var ph = d.photo && d.photo.charAt(0) === "/" ? CMS + d.photo : d.photo;  // รูปที่อัปโหลดตอนเก็บในเครื่อง = /api/media/… ของหลังบ้าน
      photos.forEach(function (im) { if (ph && im.getAttribute("src") !== ph) { im.removeAttribute("srcset"); im.src = ph; } if (t && t.alt) im.alt = t.alt; });
      document.documentElement.lang = lang === "th" ? "th-TH" : "en";
      document.documentElement.classList.toggle("tp-nc-th", lang === "th");
      d.groups.forEach(function (g, i) {
        if (!g.items.length) return;  // กลุ่มว่าง (ซ่อนทุกใบ) = ไม่แสดง แต่ยังนับลำดับ
        var x = grid(g, d); made.push(x); if (!shown) io.observe(x);
        if (i === 0) links.appendChild(x);
        else if (i === 1) social.appendChild(x);
        else { x.style.marginTop = "50px"; social.parentNode.insertBefore(x, social.nextSibling); social = x; }
      });
      shown = true;
      if (made.length) made[made.length - 1].style.marginBottom = "48px";  // เว้นจากหัวตัวละครท้ายหน้า
      [].forEach.call(document.querySelectorAll(".tp-lang button"), function (b) { b.setAttribute("aria-pressed", b.dataset.l === lang); });
    }
    // ปุ่มภาษาอยู่ในกริดเดียวกับเนื้อหา: วางใน Hero section (Content ตัดขอบ overflow) แล้วชิดขอบขวาของคอลัมน์ Bio · Framer มีชุดตาม breakpoint จึงใส่ทุกชุด
    var bios = [].filter.call(document.querySelectorAll('[data-framer-name="Bio"]'), function (b) { return b.closest('[data-framer-name="Hero section"]'); });
    var sw = document.createElement("div");
    sw.className = "tp-lang"; sw.setAttribute("role", "group"); sw.setAttribute("aria-label", "ภาษา / Language");
    sw.innerHTML = '<button type="button" data-l="th" lang="th">TH</button><button type="button" data-l="en" lang="en">EN</button>';
    sw.onclickL = function (e) { var l = e.target.dataset && e.target.dataset.l; if (!l || l === lang) return; lang = l; localStorage.setItem("tp-lang", l); render(); };
    sw.addEventListener("click", sw.onclickL);
    var pairs = bios.map(function (b, i) { var x = i ? sw.cloneNode(true) : sw; if (i) x.addEventListener("click", sw.onclickL); b.closest('[data-framer-name="Hero section"]').appendChild(x); return [b, x]; });
    function place() { pairs.forEach(function (p) { var h = p[1].parentNode.getBoundingClientRect(), r = p[0].getBoundingClientRect(); p[1].style.left = (r.right - h.left - p[1].offsetWidth) + "px"; }); }
    addEventListener("resize", place); setTimeout(place, 600); setTimeout(place, 1600);  // Framer เลื่อน Bio เข้ามาด้วยแอนิเมชันตอนโหลด
    render(); place();
  }).catch(function () {});
})();
