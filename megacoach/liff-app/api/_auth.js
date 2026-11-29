// _auth.js — ไฟล์ขึ้นต้น _ = Vercel ไม่ทำเป็น endpoint · ใช้ร่วมใน API ที่เสียเงิน/แตะข้อมูล
// key (MC_API_KEY) อยู่ใน payload เข้ารหัส North Star → ได้มาเมื่อปลดล็อกแอปเท่านั้น · ส่งมาใน header x-mc-key
// ไม่ได้ตั้ง env = ปฏิเสธทุกคำขอ (fail closed) ไม่ใช่เปิดโล่ง
import { timingSafeEqual } from "node:crypto";

const KEY = process.env.MC_API_KEY || "";

export function authed(req) {
  const got = Buffer.from(String(req.headers["x-mc-key"] || "")), want = Buffer.from(KEY);
  return KEY.length >= 32 && got.length === want.length && timingSafeEqual(got, want);
}

// คืน true = ผ่าน · false = ตอบ 401 ไปแล้ว
export function guard(req, res) {
  if (authed(req)) return true;
  res.status(401).json({ error: "unauthorized" });
  return false;
}
