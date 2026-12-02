// 글자 폭 보정: HTML 화면의 줄바꿈을 한글(rhwp 조판)과 같게 만든다.
// 한글 글꼴(HY견고딕·한컴바탕·맑은 고딕)이 없는 PC에서는 대체 글꼴이 쓰이는데, 글자 폭이 다르다
// (예: 맥 Apple SD Gothic Neo 한글 0.865em·공백 0.26em ↔ rhwp 한글 1em·공백 0.5em).
// build_report 가 넣어 주는 window.__RHWP_METRICS(scripts/rhwp_metrics.mjs로 잰 rhwp 글자 폭)를 기준으로
// 글자마다 (rhwp 폭 − 화면 폭)만큼 자간을 주어 같은 폭이 되게 한다.
// 자간은 <span data-mf> 로만 넣으므로 HWPX 변환기에는 영향이 없다(같은 서식의 span은 풀어서 옮김).
// 주소에 ?raw 를 붙이면 보정을 끈다(비교용).
(function () {
  if (/[?&]raw\b/.test(location.search)) return;
  var M = window.__RHWP_METRICS;
  if (!M) return;
  var ctx = document.createElement('canvas').getContext('2d');
  var cache = {};
  var first = function (f) { return f.split(',')[0].trim().replace(/^["']|["']$/g, ''); };
  var isSyl = function (c) { return c >= '가' && c <= '힣'; };
  var stats = { nodes: 0, spans: 0 };

  function delta(cs, ch) {
    var table = M[first(cs.fontFamily)];
    if (!table) return 0;
    var target = isSyl(ch) ? table['가'] : table[ch];
    if (target === undefined) return 0;
    var key = cs.fontWeight + '|' + cs.fontFamily + '|' + ch;
    if (!(key in cache)) {
      ctx.font = cs.fontStyle + ' ' + cs.fontWeight + ' 100px ' + cs.fontFamily;
      cache[key] = ctx.measureText(ch).width / 100;
    }
    return target - cache[key];
  }

  var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  var nodes = [];
  for (var n = walker.nextNode(); n; n = walker.nextNode()) {
    var p = n.parentElement;
    if (!p || !p.closest('section.page') || p.closest('svg') || !n.textContent.trim()) continue;
    nodes.push(n);
  }
  // 한글의 '어절' 줄나눔은 띄어쓰기에서만 줄을 바꾼다. 브라우저 keep-all은 괄호·하이픈 앞뒤에서도 끊으므로,
  // 한글 음절이 아닌 글자가 섞인 어절은 nowrap으로 묶어 같은 자리에서만 끊기게 한다.
  var mixed = /[^가-힣\s]/;
  nodes.forEach(function (node) {
    var cs = getComputedStyle(node.parentElement);
    var base = cs.letterSpacing === 'normal' ? 0 : parseFloat(cs.letterSpacing) / parseFloat(cs.fontSize);
    var keep = cs.wordBreak === 'keep-all' && cs.whiteSpace !== 'nowrap' && cs.whiteSpace !== 'pre';
    var text = node.textContent.replace(/[\n\t\r]+/g, ' ');
    var changed = false;
    var frag = document.createDocumentFragment();
    text.split(/( +)/).forEach(function (tok) {
      if (!tok) return;
      var runs = [], cur = null;
      for (var i = 0; i < tok.length; i++) {
        var ch = tok[i];
        var d = Math.round(delta(cs, ch) * 200) / 200; // 0.005em 단위
        if (cur && cur.d === d) cur.t += ch; else { cur = { d: d, t: ch }; runs.push(cur); }
      }
      var host = frag;
      if (keep && tok.trim() && tok.length > 1 && mixed.test(tok)) {
        host = document.createElement('span');
        host.setAttribute('data-mf', '');
        host.style.whiteSpace = 'nowrap';
        frag.appendChild(host);
        changed = true;
      }
      runs.forEach(function (r) {
        if (r.d === 0) { host.appendChild(document.createTextNode(r.t)); return; }
        var sp = document.createElement('span');
        sp.setAttribute('data-mf', '');
        sp.style.letterSpacing = (base + r.d).toFixed(3) + 'em';
        sp.textContent = r.t;
        host.appendChild(sp);
        stats.spans++;
        changed = true;
      });
    });
    if (!changed) return;
    node.parentNode.replaceChild(frag, node);
    stats.nodes++;
  });
  document.documentElement.setAttribute('data-metric-fix', JSON.stringify(stats));
})();
