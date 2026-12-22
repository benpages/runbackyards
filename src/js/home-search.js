// Home search: every race and every runner, from /search.json (loaded on first focus).
(function () {
  var q = document.getElementById('hs-q'), out = document.getElementById('hs-res'); if (!q) return;
  var data = null;
  function load() { if (data) return; data = []; fetch('/search.json').then(function (r) { return r.json(); }).then(function (d) { data = d; run(); }); }
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function run() {
    var v = q.value.trim().toLowerCase();
    if (v.length < 2 || !data.length) { out.hidden = true; return; }
    var hits = data.filter(function (x) { return (x.n + ' ' + (x.k || '')).toLowerCase().indexOf(v) > -1; })
      .sort(function (a, b) { return (a.t === 'race' ? 0 : 1) - (b.t === 'race' ? 0 : 1); }).slice(0, 8);
    out.innerHTML = hits.length ? hits.map(function (x) {
      return '<li><a href="' + x.u + '"><b>' + esc(x.n) + '</b><span>' + esc(x.s) + '</span></a></li>';
    }).join('') : '<li class="none">No race or runner by that name yet</li>';
    out.hidden = false;
  }
  q.addEventListener('focus', load);
  q.addEventListener('input', function () { load(); run(); });
  q.form.addEventListener('submit', function (e) { e.preventDefault(); var a = out.querySelector('a'); if (a) location.href = a.href; });
})();
