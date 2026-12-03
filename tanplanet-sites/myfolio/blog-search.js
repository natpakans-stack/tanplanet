// ค้นหาบทความในหน้าบล็อก/หมวด: กรองการ์ด · ไฮไลต์คำในหัวข้อ/คำโปรย · หน้าว่างเมื่อไม่พบ · แบ่งหน้าละ PER การ์ด (?page=N)
(function () {
  var q = document.getElementById("bs-q"); if (!q) return;
  var items = [].slice.call(document.querySelectorAll(".blog-right .blog-posts-grid > .w-dyn-item"));
  var empty = document.querySelector(".bs-empty");
  var PER = 6, page = Math.max(1, parseInt(new URLSearchParams(location.search).get("page"), 10) || 1), match = items.slice();
  var grid = items.length && items[0].parentNode;
  var pager = document.createElement("nav"), en = document.documentElement.lang === "en";
  pager.className = "pj-pager"; pager.setAttribute("aria-label", en ? "Pages" : "หน้า");  // ปุ่มชุดเดียวกับหน้าผลงาน (components.css)
  if (grid) grid.parentNode.insertBefore(pager, grid.nextSibling);
  function render(scroll) {
    var pages = Math.ceil(match.length / PER) || 1, h = ""; page = Math.min(page, pages);
    items.forEach(function (it) { it.hidden = true; });
    match.slice((page - 1) * PER, page * PER).forEach(function (it) { it.hidden = false; });
    if (pages > 1) {
      h += '<button class="pj-pg pj-pg-nav" data-p="' + (page - 1) + '"' + (page === 1 ? " disabled" : "") + ' aria-label="' + (en ? "Previous" : "ก่อนหน้า") + '">‹</button>';
      for (var i = 1; i <= pages; i++) h += '<button class="pj-pg' + (i === page ? " on" : "") + '" data-p="' + i + '"' + (i === page ? ' aria-current="page"' : "") + ">" + i + "</button>";
      h += '<button class="pj-pg pj-pg-nav" data-p="' + (page + 1) + '"' + (page === pages ? " disabled" : "") + ' aria-label="' + (en ? "Next" : "ถัดไป") + '">›</button>';
    }
    pager.innerHTML = h;
    var u = new URL(location.href); if (page > 1) u.searchParams.set("page", page); else u.searchParams.delete("page");
    history.replaceState(null, "", u);
    if (scroll) q.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  pager.addEventListener("click", function (e) {
    var b = e.target.closest(".pj-pg"); if (!b || b.disabled) return;
    page = +b.dataset.p; render(true);
  });
  items.forEach(function (it) { it.querySelectorAll("h3, p").forEach(function (el) { el.dataset.raw = el.innerHTML; }); });
  function esc(w) { return w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  q.addEventListener("input", function () {
    var words = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    var re = words.length ? new RegExp("(" + words.map(esc).join("|") + ")", "gi") : null;
    match = items.filter(function (it) {
      var ok = words.every(function (w) { return it.textContent.toLowerCase().indexOf(w) > -1; });
      it.querySelectorAll("h3, p").forEach(function (el) {
        el.innerHTML = el.dataset.raw;
        if (!re || !ok) return;
        var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), ns = [], t;
        while ((t = w.nextNode())) ns.push(t);
        ns.forEach(function (t) {
          re.lastIndex = 0; if (!re.test(t.nodeValue)) return; re.lastIndex = 0;
          var span = document.createElement("span");
          span.innerHTML = t.nodeValue.replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }).replace(re, "<mark>$1</mark>");
          t.replaceWith.apply(t, [].slice.call(span.childNodes));
        });
      });
      return ok;
    });
    page = 1; render(false);
    if (empty) empty.hidden = match.length > 0 || !items.length;
  });
  render(false);
})();
