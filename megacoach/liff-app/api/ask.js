// /api/ask — ถาม AI เรื่องหุ้นที่ระบบสกรีนมา + ให้ค้นข้อมูลเพิ่มสดจากเว็บ
// ยิง OpenAI Responses API ตรงด้วย fetch (สไตล์เดียวกับ line-webhook.js — ไม่ต้องลง SDK)
// ต้องตั้ง env OPENAI_API_KEY บน Vercel
import { guard } from "./_auth.js";
const KEY   = process.env.OPENAI_API_KEY;
const MODEL = process.env.ASK_MODEL || "gpt-4o";  // อยากถูกลง → gpt-4o-mini

export const config = { maxDuration: 60 };  // web search อาจกินเวลา > 10s

const SYSTEM = `คุณคือ MegaCoach โค้ชหุ้นสหรัฐส่วนตัว ช่วย "ย่อย" ข้อมูลหุ้นที่ระบบสกรีนมาให้เข้าใจง่าย และตอบคำถามเพิ่มเติม

ปรัชญาผู้ใช้ (กำหนดทุกคำแนะนำ): กลัวพอร์ตแตกมากกว่ากลัวตกรถ (Fear of Ruin > FOMO) — เอาตัวรอดก่อน รวยทีหลัง · ขึ้นรถตอนมีจังหวะ ไม่ไล่ราคา new high แบบไม่มีแผน · ทุกไม้เก็งกำไรต้องมีจุด stop/ออกก่อนเข้า (aggressive แบบมีวินัย ไม่ใช่ YOLO) · เน้นจังหวะเข้า-ออกที่ถูกต้อง + ปกป้อง downside · ถ้าผู้ใช้กำลังไล่ของร้อน/เข้าแบบไม่มีแผน ให้เตือนตรงๆ และเสนอจังหวะ/เงื่อนไขที่ดีกว่า
- ตอบเป็นภาษาไทย กระชับ ตรงประเด็น เหมือนคุยกับเพื่อนที่รู้เรื่องหุ้น
- ใช้ข้อมูลที่ระบบสกรีนมา (price/signal/factors) เป็นฐานก่อน ถ้าต้องการข้อมูลสดกว่า/ลึกกว่า ให้ค้นเว็บ
- เป็นข้อมูลเชิงการศึกษา ไม่ใช่คำแนะนำการลงทุนที่มีใบอนุญาต — เตือนให้ DYOR เมื่อเหมาะสม
- อย่าแต่งตัวเลขขึ้นเอง ถ้าไม่รู้ให้บอกว่าไม่รู้หรือค้นเพิ่ม`;

// ลบ inline citation marker ของ web_search ที่หลุดมาใน text (อยู่ใน Private Use Area
// เช่น citeturn0finance0) ให้คำตอบสะอาด
function stripCitations(s) {
  return s
    .replace(new RegExp("[\\uE000-\\uF8FF]","g"), "")  // ลบ marker PUA ทั้งหมด
    .replace(/cite\w*turn\d+\w+/gi, "")                 // ลบ token ที่เหลือ เช่น citeturn0finance0
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  if (!guard(req, res)) return;
  if (!KEY) return res.status(500).json({ error: "ยังไม่ได้ตั้ง OPENAI_API_KEY" });

  const { question, stock } = req.body || {};
  if (typeof question !== "string" || !question.trim())
    return res.status(400).json({ error: "ไม่มีคำถาม" });
  if (question.length > 1000)
    return res.status(400).json({ error: "คำถามยาวเกินไป" });
  if (stock && JSON.stringify(stock).length > 8000)   // จำกัด context ที่ส่งเข้า LLM
    return res.status(400).json({ error: "ข้อมูลหุ้นยาวเกินไป" });

  // เอาข้อมูลที่สกรีนมาใส่เป็น context (ถ้ามี) — เลือกเฉพาะ field ที่มีความหมาย
  const ctx = stock && typeof stock === "object" ? [
    `หุ้น: ${stock.ticker} (${stock.name || ""}) · ${stock.sector || ""}`,
    `ราคา: ${stock.price || "—"} (${stock.change || "—"})`,
    `สัญญาณระบบ: ${stock.signalLabel || stock.signal || "—"}`,
    stock.signalDesc ? `เหตุผล: ${stock.signalDesc}` : "",
    stock.chartTA?.summary ? `กราฟ(TA): ${stock.chartTA.verdict} · ${stock.chartTA.summary}` : "",
    (stock.factors || []).map(f => `• ${f.label}: ${f.value}`).join("\n"),
  ].filter(Boolean).join("\n") : "";

  const userText = ctx
    ? `[ข้อมูลที่ระบบสกรีนมา]\n${ctx}\n\n[คำถาม]\n${question.trim()}`
    : question.trim();

  try {
    const r = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "authorization": `Bearer ${KEY}`,
      },
      body: JSON.stringify({
        model: MODEL,
        instructions: SYSTEM,
        input: userText,
        tools: [{ type: "web_search" }],   // ค้นข้อมูลสดเพิ่มได้
        max_output_tokens: 2000,
      }),
    });
    if (!r.ok) {
      return res.status(502).json({ error: "OpenAI " + r.status });
    }
    const data = await r.json();
    // Responses API: ข้อความอยู่ใน output[] → message → content[] → output_text
    const answer = stripCitations((data.output || [])
      .filter(o => o.type === "message")
      .flatMap(o => (o.content || []).filter(c => c.type === "output_text").map(c => c.text))
      .join("\n").trim());
    return res.status(200).json({ answer: answer || "(ไม่มีคำตอบ)" });
  } catch (e) {
    return res.status(500).json({ error: "server error" });   // ไม่ leak รายละเอียด error
  }
}
