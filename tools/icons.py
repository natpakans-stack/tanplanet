"""ไอคอน SVG ชุดเดียวของเว็บ (เส้นแบบ Lucide · ขนาด 1em · สีตาม currentColor) — ห้ามใช้ตัวอักษร ← → ↗ แทนไอคอน"""
_S = '<svg class="ic" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
CHEV_L = _S + '<path d="m15 18-6-6 6-6"/></svg>'   # ลิงก์ย้อนในเว็บ (ก่อนหน้า)
CHEV_R = _S + '<path d="m9 18 6-6-6-6"/></svg>'    # ลิงก์ไปหน้าถัดไปในเว็บ
EXT = _S + '<path d="M7 7h10v10"/><path d="M7 17 17 7"/></svg>'  # ลิงก์ออกนอกเว็บ (arrow-up-right)
