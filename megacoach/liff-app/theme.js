/* ธีม: ค่าเริ่มต้นมืด · เลือกได้ในเมนู ⋯ (mc_theme = dark | light | system) — ตั้งก่อนวาดหน้า กันกระพริบ */
try { var t = localStorage.getItem("mc_theme") || "dark"; if (t !== "system") document.documentElement.dataset.theme = t; } catch (e) { document.documentElement.dataset.theme = "dark"; }
