// เติมมาสคอตครึ่งหน้า + ลิงก์กลับหน้ารวมให้ทุก .closing (ถ้าหน้าไหนใส่เองแล้วจะไม่ซ้ำ)
document.querySelectorAll('.closing').forEach(function (el) {
  if (!el.querySelector('.mascot-half')) {
    el.insertAdjacentHTML('afterbegin', '<div class="mascot-half"><img src="https://natpakans-stack.github.io/talk-to-figma-mcp/assets/aw-mascot.avif" alt="" width="180" height="180"></div>');
  }
  var hasBack = [].some.call(el.querySelectorAll('a'), function (a) { return /^(\/|https:\/\/projects\.tanplanet\.(work|info)\/?)$/.test(a.getAttribute('href')); });
  if (!hasBack) {
    var links = el.querySelector('.links') || el.appendChild(Object.assign(document.createElement('div'), { className: 'links' }));
    links.insertAdjacentHTML('beforeend', '<a href="https://projects.tanplanet.work/">&#8592; กลับหน้ารวมโปรเจกต์</a>');
  }
});
// ตาราง ledger บนมือถือ: ใส่ชื่อคอลัมน์ให้แต่ละช่อง (CSS โชว์เป็นหัวข้อเล็กตอนเรียงแถวเป็นการ์ด)
document.querySelectorAll('table.ledger').forEach(function (t) {
  var h = [].map.call(t.querySelectorAll('thead th'), function (th) { return th.textContent.trim(); });
  t.querySelectorAll('tbody tr').forEach(function (tr) { [].forEach.call(tr.children, function (td, i) { if (h[i]) td.setAttribute('data-label', h[i]); }); });
});
