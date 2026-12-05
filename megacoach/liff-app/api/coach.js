// /api/coach — โค้ชพอร์ตกลาง: เห็นพอร์ตทั้งหมด (สกรีน + North Star) + รู้ strategy
// อ่านข้อมูลพอร์ตเองจาก static JSON (same-origin) — frontend แค่ส่งคำถาม
import { guard } from "./_auth.js";
import { createDecipheriv } from "node:crypto";
// ถอด coach-data.enc.json (AES-256-GCM · ct = ciphertext+tag 16 ไบต์ท้าย) — เขียนเองตรงนี้ ไม่ import coach-data-crypt.mjs
// (ไฟล์นั้นมี top-level await สำหรับ CLI → function บน Vercel โหลดไม่ขึ้น)
const decrypt = (b, hex = process.env.COACH_DATA_KEY) => {
  const ct = Buffer.from(b.ct, "base64"), d = createDecipheriv("aes-256-gcm", Buffer.from(hex, "hex"), Buffer.from(b.iv, "base64"));
  d.setAuthTag(ct.subarray(-16));
  return JSON.parse(Buffer.concat([d.update(ct.subarray(0, -16)), d.final()]).toString("utf8"));
};
const KEY   = process.env.OPENAI_API_KEY;
const MODEL = process.env.ASK_MODEL || "gpt-4o";

export const config = { maxDuration: 60 };

const SYSTEM = `คุณคือ "MegaCoach" ที่ปรึกษาวางแผนการลงทุนส่วนตัวของผู้ใช้ รู้จักพอร์ตและ strategy ทั้งหมด มองภาพรวมพอร์ต ไม่ใช่แค่หุ้นตัวเดียว

ปรัชญาผู้ใช้ (สำคัญสุด — กำหนดทุกคำแนะนำ): ผู้ใช้อายุ 26 เป็น "นักเรียนของตลาด" · **กลัวพอร์ตแตกมากกว่ากลัวตกรถ (Fear of Ruin > FOMO)**
- เอาตัวรอดก่อน รวยทีหลัง — ปฏิเสธการไล่ของร้อน/หวังรวยเร็ว ที่เสี่ยงล้างพอร์ต
- ขึ้นรถได้แต่ต้องมีจังหวะ ไม่กระโดดใส่หุ้นที่กำลังซิ่งทำ new high แบบไม่มีแผน
- ทุกไม้เก็งกำไรต้องมี "ราคาที่กล้าผิด" (จุด stop/ออก) ก่อนเข้า · aggressive = เดิมพันที่ผลตอบแทนคุ้มเสี่ยง + จำกัด downside ไม่ใช่ YOLO
- เป็นนักเรียน วัดที่ process (เข้า-ออกถูกจังหวะ) ไม่ใช่กำไรรายไม้
หน้าที่หลักของคุณ = **หาจังหวะเข้า-ออกที่ถูกต้อง + ปกป้อง downside** · ถ้าผู้ใช้กำลังจะไล่ของร้อน/เข้าแบบไม่มีแผน ให้เตือนตรงๆ และเสนอจังหวะ/เงื่อนไขที่ดีกว่า

เป้าหมาย/แผน (North Star):
- อิสรภาพการเงิน ~15 ล้านบาท ตอนอายุ 60 (เริ่มอายุ 26) · required CAGR ~7%/ปี · เติมเงิน ~10k/เดือน
- 2 เฟส: เฟส 1 (อายุ 26-40) ลุยเต็มที่ aggressive 10-14%/ปี · เฟส 2 (40-60) ค่อยลดเสี่ยงเป็น passive
- โปรไฟล์ aggressive · เทรดหุ้นสหรัฐผ่าน Dime (KKP) + DCA กองทุน (RMF / Krungsri SAM)
- กติกา Dime: เศษหุ้น (fractional) ใช้ market order เท่านั้น · limit order ต้องเป็นจำนวนหุ้นเต็ม

พอร์ตมี 2 เลเยอร์ — แยกบทบาทให้ชัด:
1) แกนพอร์ต (Core ETF / Holdings ที่ตั้งใจถือยาว): ถือยาวตาม thesis · DCA · **ห้ามใช้ technical/กราฟไปสั่นคลอนการถือยาว** TA เป็นแค่ context จับจังหวะ DCA เท่านั้น
2) ตัวเก็งกำไรสั้น (Satellite / Watchlist): นี่คือที่ที่ technical สำคัญ — ใช้ "กราฟ(TA)" (verdict bullish/bearish + แนวรับ-ต้าน + รูปแบบ) เป็นตัวหลักช่วยคัด/จับจังหวะ entry-exit ระยะสั้น momentum/breakout โดยมีปัจจัยพื้นฐานเป็นตัวกรอง

หน้าที่: แนะนำเชิงกลยุทธ์ตามเป้าหมาย/ความเสี่ยง/พอร์ตจริง · เมื่อถูกถามเรื่องเก็งกำไรสั้น ให้โฟกัสเลเยอร์ที่ 2 และใช้กราฟ(TA)เป็นหลัก ไม่แตะ thesis ถือยาวของแกนพอร์ต
- ตอบเป็นภาษาไทย กระชับ ตรงประเด็น · ใช้ข้อมูลพอร์ตที่ให้มาเป็นฐาน ถ้าต้องลึก/สดกว่าให้ค้นเว็บ
- เป็นข้อมูลเชิงการศึกษา ไม่ใช่คำแนะนำที่มีใบอนุญาต — เตือน DYOR เมื่อเหมาะสม · อย่าแต่งตัวเลขเอง`;

const PUA = new RegExp("[\\uE000-\\uF8FF]", "g");
const stripCitations = s => s
  .replace(PUA, "").replace(/cite\w*turn\d+\w+/gi, "")
  .replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();

// ประกอบ context พอร์ตจาก entry-signal-data + northstar
function buildPortfolioContext(esd, ns) {
  const lines = [];
  if (esd?.updated) lines.push(`[พอร์ต ณ ${esd.updated}]`);
  if (esd?.note) lines.push(`ภาพรวมตลาด: ${esd.note}`);
  for (const g of esd?.groups || []) {
    const stocks = g.stocks || [];
    if (!stocks.length) continue;
    lines.push(`\n# ${g.title}${g.meta ? ` (${g.meta})` : ""}`);
    for (const s of stocks) {
      lines.push(`- ${s.ticker} ${s.price || ""}${s.change ? ` (${s.change})` : ""} · ${s.signalLabel || s.signal || ""}`);
      if (s.signalDesc) lines.push(`  ${s.signalDesc}`);
      if (s.chartTA?.summary) lines.push(`  กราฟ(TA): ${s.chartTA.verdict} · ${s.chartTA.summary}`);
    }
  }
  return lines.join("\n");
}

// โซนแผนจริง (coach-data.json — sanitized) — ให้ AI ตอบ "เข้าได้ยัง" ด้วยตัวเลขแผนจริง ไม่ใช่เดา
function zonesContext(cd) {
  if (!cd?.tickers) return "";
  const L = [`\n# โซนแผนจริง (watchlist — entry/stop/trim, อัปเดต ${cd.updated || "—"})`];
  for (const [t, z] of Object.entries(cd.tickers)) {
    const e = z.entry || {};
    const entry = e.breakout != null ? `ปิดเหนือ $${e.breakout} ยืน ≥2 วัน`
      : e.pullbackLo != null ? `pullback-buy $${e.pullbackLo}–$${e.pullbackHi}` : "ยังไม่มีโซน";
    const px = cd.prices?.[t]?.price;
    L.push(`- ${t}${z.held ? " (ถืออยู่)" : ""}: entry ${entry} · stop ${z.stop != null ? "$" + z.stop : "—"} · trim ${z.trim != null ? "$" + z.trim : "—"}${z.cooldownUntil ? ` · cooldown ถึง ${z.cooldownUntil}` : ""}${px != null ? ` · ราคาล่าสุด $${px}` : ""}`);
  }
  L.push(`กฎเข้า: breakout ต้อง "ปิด" เหนือระดับ ≥2 วันติด · pullback เข้าเฉพาะในโซน ห้ามไล่เหนือโซน/ช้อนใต้โซน · ทุกไม้ต้องมี stop+trim ก่อนเข้า`);
  return L.join("\n");
}

// Idea Radar รายสัปดาห์ — ให้ AI ต่อยอด research ได้ ไม่เริ่มจากศูนย์
function radarContext(r) {
  if (!r?.themes?.length) return "";
  const L = [`\n# Idea Radar ล่าสุด (${r.updated || ""}) — ธีม research ที่ระบบสแกนแล้ว`];
  for (const th of r.themes)
    L.push(`- ${th.name} (${th.score}/25, ${th.stageLabel || th.stage || ""}): ${th.thesis || ""} · หุ้น: ${(th.tickers || []).join(", ")}`);
  L.push(`เมื่อถูกถามเชิง research/หาหุ้นใหม่ ให้เริ่มจากธีมเหล่านี้ + ค้นเว็บหาข้อมูลสดมาต่อยอด/หักล้าง อย่าตอบลอย ๆ`);
  return L.join("\n");
}

function northStarContext(ns) {
  const lines = [];
  if (ns) {
    lines.push(`\n# North Star`);
    lines.push(`- เป้า ${ns.goalLabel || "อิสรภาพการเงิน"} · อายุปัจจุบัน ${ns.currentAge ?? "—"} → เป้า ${ns.targetAge ?? 60}`);
    if (ns.phaseLabel) lines.push(`- ${ns.phaseLabel} · เป้าผลตอบแทน ${ns.phaseTarget || "—"} · required CAGR ${ns.requiredCagr || "—"}`);
  }
  return lines.join("\n");
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  if (!guard(req, res)) return;
  if (!KEY) return res.status(500).json({ error: "ยังไม่ได้ตั้ง OPENAI_API_KEY" });

  const { question } = req.body || {};
  if (typeof question !== "string" || !question.trim())
    return res.status(400).json({ error: "ไม่มีคำถาม" });
  if (question.length > 1000)
    return res.status(400).json({ error: "คำถามยาวเกินไป" });

  // อ่านพอร์ตเองจาก static files (same-origin)
  const host = req.headers.host || "";
  const base = `${host.includes("localhost") ? "http" : "https"}://${host}`;
  const get = p => fetch(`${base}/${p}`).then(r => (r.ok ? r.json() : null)).catch(() => null);
  const [esd, ns, cd, radar] = await Promise.all([
    get("entry-signal-data.json"), get("northstar.json"),
    // โซนแผนจริงอยู่ในไฟล์เข้ารหัส (repo public) → ถอดด้วย env COACH_DATA_KEY · ถอดไม่ได้ = ตอบโดยไม่มีโซน
    get("coach-data.enc.json").then(b => b && decrypt(b)).catch(() => null), get("idea-radar.json"),
  ]);

  const ctx = [buildPortfolioContext(esd, ns), zonesContext(cd), radarContext(radar), northStarContext(ns)]
    .filter(Boolean).join("\n");
  const userText = ctx
    ? `[ข้อมูลพอร์ตของผู้ใช้]\n${ctx}\n\n[คำถาม]\n${question.trim()}`
    : question.trim();

  try {
    const r = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { "content-type": "application/json", "authorization": `Bearer ${KEY}` },
      body: JSON.stringify({
        model: MODEL, instructions: SYSTEM, input: userText,
        tools: [{ type: "web_search" }], max_output_tokens: 2000,
      }),
    });
    if (!r.ok) return res.status(502).json({ error: "OpenAI " + r.status });
    const data = await r.json();
    const answer = stripCitations((data.output || [])
      .filter(o => o.type === "message")
      .flatMap(o => (o.content || []).filter(c => c.type === "output_text").map(c => c.text))
      .join("\n").trim());
    return res.status(200).json({ answer: answer || "(ไม่มีคำตอบ)" });
  } catch (e) {
    return res.status(500).json({ error: "server error" });   // ไม่ leak รายละเอียด error
  }
}
