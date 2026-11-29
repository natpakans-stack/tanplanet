// coach-data-crypt.mjs — เข้ารหัส/ถอดรหัส coach-data.json (โซนราคา · หุ้นที่ถือ · จุดคุ้มทุน) และ line-outbox.json (การ์ดที่ส่ง Telegram)
// repo เป็น public → ขึ้น git/เว็บได้แค่ coach-data.enc.json · ตัวเต็มอยู่ในเครื่องที่มี key เท่านั้น (gitignore)
// key = COACH_DATA_KEY (hex 64 ตัว · AES-256-GCM) อยู่ที่: Keychain Mac megacoach-coachdata · box .env · Vercel env · GitHub secret · cloud routine
// รูปแบบเดียวกับ WebCrypto ในเบราว์เซอร์ (ct = ciphertext+tag) → แอปถอดเองได้หลังปลดล็อก
//   node coach-data-crypt.mjs encrypt [ชื่อ]   <ชื่อ>.json → <ชื่อ>.enc.json   (ชื่อ = coach-data (ค่าเริ่มต้น) | line-outbox)
//   node coach-data-crypt.mjs decrypt [ชื่อ]   <ชื่อ>.enc.json → <ชื่อ>.json
import { webcrypto as C } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const b64 = u => Buffer.from(u).toString("base64"), unb64 = s => new Uint8Array(Buffer.from(s, "base64"));
const keyOf = hex => {
  if (!/^[0-9a-f]{64}$/i.test(hex || "")) throw new Error("COACH_DATA_KEY ไม่มีหรือไม่ใช่ hex 64 ตัว");
  return C.subtle.importKey("raw", Buffer.from(hex, "hex"), "AES-GCM", false, ["encrypt", "decrypt"]);
};
export async function encrypt(obj, hex = process.env.COACH_DATA_KEY) {
  const iv = C.getRandomValues(new Uint8Array(12));
  const ct = await C.subtle.encrypt({ name: "AES-GCM", iv }, await keyOf(hex), new TextEncoder().encode(JSON.stringify(obj)));
  return { v: 1, alg: "A256GCM", iv: b64(iv), ct: b64(new Uint8Array(ct)) };
}
export async function decrypt(blob, hex = process.env.COACH_DATA_KEY) {
  const pt = await C.subtle.decrypt({ name: "AES-GCM", iv: unb64(blob.iv) }, await keyOf(hex), unb64(blob.ct));
  return JSON.parse(new TextDecoder().decode(pt));
}

const DIR = decodeURIComponent(new URL(".", import.meta.url).pathname), cmd = process.argv[2];
const name = process.argv[3] || "coach-data";
if ((cmd === "encrypt" || cmd === "decrypt") && !["coach-data", "line-outbox"].includes(name)) throw new Error("ชื่อไฟล์ต้องเป็น coach-data หรือ line-outbox");
if (cmd === "encrypt") {
  writeFileSync(DIR + name + ".enc.json", JSON.stringify(await encrypt(JSON.parse(readFileSync(DIR + name + ".json", "utf8")))) + "\n");
  console.log(`✅ ${name}.enc.json`);
} else if (cmd === "decrypt") {
  writeFileSync(DIR + name + ".json", JSON.stringify(await decrypt(JSON.parse(readFileSync(DIR + name + ".enc.json", "utf8"))), null, 2) + "\n");
  console.log(`✅ ${name}.json (ถอดจาก .enc · ห้าม git add)`);
} else if (cmd === "--test") {
  const k = Buffer.from(C.getRandomValues(new Uint8Array(32))).toString("hex"), o = { tickers: { X: { held: true, be: 1.5 } } };
  const back = await decrypt(await encrypt(o, k), k);
  console.assert(JSON.stringify(back) === JSON.stringify(o), "round-trip");
  let bad = false; try { await decrypt(await encrypt(o, k), "0".repeat(64)); } catch { bad = true; }
  console.assert(bad, "wrong key must fail");
  console.log("coach-data-crypt ok");
}
