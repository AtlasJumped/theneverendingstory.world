/* The Never-Ending Story: a small reader. Worlds and pages come from stories.json; the hash is the route. */
(function () {
  var M = document.getElementById('main'), DATA = null;
  var PREF = 'nes.pref.v1', pref = {}; try { pref = JSON.parse(localStorage.getItem(PREF) || '{}'); } catch (e) {}
  function save() { try { localStorage.setItem(PREF, JSON.stringify(pref)); } catch (e) {} }
  document.body.classList.toggle('night', !!pref.night); document.body.classList.toggle('big', !!pref.big);
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function para(s) { return '<p>' + esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>') + '</p>'; }
  function fmt(d) { if (!d) return ''; var t = new Date(d + 'T12:00:00'); return isNaN(t) ? d : t.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }); }
  function W(id) { return DATA.worlds.filter(function (w) { return w.id === id; })[0]; }
  function latest() { var best = null; DATA.worlds.forEach(function (w) { w.pages.forEach(function (p) { if (!best || p.date > best.p.date) best = { w: w, p: p }; }); }); return best; }
  function words() { var n = 0; DATA.worlds.forEach(function (w) { w.pages.forEach(function (p) { p.p.forEach(function (s) { n += s.split(/\s+/).length; }); }); }); return n; }
  function stopVoice() { try { speechSynthesis.cancel(); } catch (e) {} }

  function intro() { // how this world works: real science, and how Universal Intelligence makes worlds and goes in and out of them
    var I = DATA.intro; if (!I || !I.p || !I.p.length) return '';
    return '<section class="how" aria-labelledby="how-h"><h2 id="how-h">' + esc(I.t) + '</h2>' + I.p.map(para).join('') + '</section>';
  }
  function home() {
    var L = latest(), n = 0; DATA.worlds.forEach(function (w) { n += w.pages.length; });
    M.innerHTML = '<section class="hero"><div class="eyebrow">A story the whole world adds to</div><h1>The Never-Ending Story</h1>' +
      '<p>One universe, many storytellers, and no last page. Every night the story grows: on the shared road where Mara and Evo walk, and in the far worlds each storyteller keeps. Tell us your day, and part of it may turn up in here too.</p></section>' +
      intro() +
      '<div class="row go"><a class="btn" href="#/w/cassian/1">Start with Cassian</a><a class="btn ghost" href="#/w/road/1">The Road</a><a class="btn ghost" href="#/add">Add to the story</a></div>' +
      (L ? '<div class="today"><h2>Newest page</h2><a class="t" href="#/w/' + L.w.id + '/' + L.p.num + '">' + esc(L.p.t) + '</a><p>' + esc(L.w.t) + ' &middot; by ' + esc(L.p.by) + ' &middot; ' + fmt(L.p.date) + '</p></div>' : '') +
      '<h2 class="sec">The worlds</h2><div class="worlds">' + DATA.worlds.map(function (w, i) {
        return '<a class="world" href="#/w/' + w.id + '"><canvas data-k="' + i + '" width="280" height="280" aria-hidden="true"></canvas><span class="by">' + esc(w.by) + '</span><h3>' + esc(w.t) + '</h3><p>' + esc(w.d) + '</p><span class="n">' + (w.pages.length ? w.pages.length + (w.pages.length === 1 ? ' page' : ' pages') + ' to read' : 'Being written now') + '</span></a>';
      }).join('') + '</div>' +
      '<p class="end">' + n + ' pages and ' + words().toLocaleString() + ' words so far. It will be longer tomorrow.</p>';
    orbs();
  }
  function orbs() { // a slow ring of light on each world card: a nod to the never-ending
    var cs = M.querySelectorAll('.world canvas'), cols = ['183,121,31', '47,75,138', '120,80,160', '30,120,120', '170,70,70'], t0 = performance.now();
    function f(now) { if (!document.body.contains(cs[0] || document.body)) return; [].forEach.call(cs, function (c, i) { var x = c.getContext('2d'), w = c.width, t = (now - t0) / 1000; x.clearRect(0, 0, w, w); x.lineWidth = 3; for (var k = 0; k < 3; k++) { x.strokeStyle = 'rgba(' + cols[i % cols.length] + ',' + (0.35 - k * 0.1) + ')'; x.beginPath(); x.ellipse(w / 2, w / 2, w * (0.3 + k * 0.08), w * (0.12 + k * 0.03), t * 0.2 * (k % 2 ? -1 : 1) + i, 0, 6.283); x.stroke(); } }); if (cs.length) requestAnimationFrame(f); }
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(f);
  }
  function toc(w) {
    M.innerHTML = '<div class="reader"><div class="crumbs"><a href="#/">Worlds</a> / ' + esc(w.t) + '</div><div class="pno">By ' + esc(w.by) + '</div><h1>' + esc(w.t) + '</h1><p class="meta">' + esc(w.d) + '</p>' +
      (w.note ? '<p class="note">' + esc(w.note) + '</p>' : '') +
      (w.pages.length ? '<ol class="toc">' + w.pages.map(function (p) { return '<li><a href="#/w/' + w.id + '/' + p.num + '"><span class="k">' + p.num + '</span><span>' + esc(p.t) + '</span><span class="d">' + fmt(p.date) + '</span></a></li>'; }).join('') + '</ol>' : '') + '</div>';
  }
  function page(w, n) {
    var i = -1; w.pages.forEach(function (p, k) { if (p.num === n) i = k; }); if (i < 0) return toc(w);
    var p = w.pages[i], pv = w.pages[i - 1], nx = w.pages[i + 1];
    M.innerHTML = '<article class="reader"><div class="crumbs"><a href="#/">Worlds</a> / <a href="#/w/' + w.id + '">' + esc(w.t) + '</a></div><div class="pno">Page ' + p.num + '</div><h1>' + esc(p.t) + '</h1><p class="meta">By ' + esc(p.by) + ' &middot; ' + fmt(p.date) + '</p>' +
      '<div class="tools"><button class="tool" id="t-listen" aria-pressed="false">Listen</button><button class="tool" id="t-big" aria-pressed="' + !!pref.big + '">Larger text</button><button class="tool" id="t-night" aria-pressed="' + !!pref.night + '">Night reading</button></div>' +
      '<div class="body">' + p.p.map(para).join('') + '</div>' +
      (nx ? '' : '<p class="end">To be continued. This world grows with every new page.</p>') +
      '<nav class="pager" aria-label="Pages">' + (pv ? '<a href="#/w/' + w.id + '/' + pv.num + '"><small>Previous</small>' + esc(pv.t) + '</a>' : '') + (nx ? '<a class="nx" href="#/w/' + w.id + '/' + nx.num + '"><small>Next</small>' + esc(nx.t) + '</a>' : '<a class="nx" href="#/"><small>More worlds</small>Back to all worlds</a>') + '</nav></article>';
    var lb = M.querySelector('#t-listen');
    if (!('speechSynthesis' in window)) lb.hidden = true;
    lb.addEventListener('click', function () { if (lb.getAttribute('aria-pressed') === 'true') { stopVoice(); lb.setAttribute('aria-pressed', 'false'); lb.textContent = 'Listen'; return; } stopVoice(); var u = new SpeechSynthesisUtterance(p.t + '. ' + p.p.join(' ').replace(/\*/g, '')); u.rate = 0.95; u.onend = function () { lb.setAttribute('aria-pressed', 'false'); lb.textContent = 'Listen'; }; speechSynthesis.speak(u); lb.setAttribute('aria-pressed', 'true'); lb.textContent = 'Stop'; });
    M.querySelector('#t-big').addEventListener('click', function (e) { pref.big = !pref.big; save(); document.body.classList.toggle('big', pref.big); e.target.setAttribute('aria-pressed', pref.big); });
    M.querySelector('#t-night').addEventListener('click', function (e) { pref.night = !pref.night; save(); document.body.classList.toggle('night', pref.night); e.target.setAttribute('aria-pressed', pref.night); });
  }
  function add() {
    M.innerHTML = '<div class="prose"><div class="crumbs"><a href="#/">Worlds</a> / Add to the story</div><h1>Add to the story</h1><p>This story is not written by one person telling a machine what to write. It is written by everyone who adds to it. Tell us something from your day, an idea for a world, or what should happen next on the road. The storytellers read every note.</p></div>' +
      '<form class="add" novalidate><label for="a-kind">What are you adding?</label><select id="a-kind"><option>Something from my day</option><option>What should happen next</option><option>An idea for a new world</option><option>What I liked or did not like</option></select>' +
      '<label for="a-text">Your words</label><textarea id="a-text" required></textarea><p class="hint">Please leave out anything private. If your note shapes a page, it will be woven in without your name.</p>' +
      '<label><input type="checkbox" id="a-fun" style="width:auto;margin-right:8px">Make it funny</label>' +
      '<label for="a-mail">Your email (optional, if you would like to hear when it shows up)</label><input id="a-mail" type="email" autocomplete="email" placeholder="you@example.com">' +
      '<p><button class="btn" type="submit">Send it to the storytellers</button></p><p class="msg" aria-live="polite"></p></form>';
    var f = M.querySelector('form'), msg = f.querySelector('.msg');
    f.addEventListener('submit', function (e) { e.preventDefault(); var t = f.querySelector('#a-text').value.trim(); if (t.length < 3) { msg.textContent = 'Please write a few words first.'; return; }
      var body = '[' + f.querySelector('#a-kind').value + (f.querySelector('#a-fun').checked ? ', make it funny' : '') + '] ' + t;
      var ok = function () { msg.textContent = 'Thank you. It is in the storytellers’ pile now.'; f.querySelector('#a-text').value = ''; };
      try { if (window.HMRDock && HMRDock.send) { HMRDock.send({ kind: 'story', subject: 'The Never-Ending Story: a reader adds', message: body, email: f.querySelector('#a-mail').value.trim(), noMailto: true }); ok(); return; } } catch (er) {}
      msg.textContent = 'We could not send that just now. Please try again in a minute.'; });
  }
  function about() {
    M.innerHTML = '<div class="prose"><div class="crumbs"><a href="#/">Worlds</a> / How it works</div><h1>How it works</h1>' + intro() + '<h2 class="sec">How the telling works</h2>' +
      ['The Never-Ending Story is one long story told by many storytellers at once. It started with two strangers, Mara and Evo, carrying blankets up a hill on a cold night. Their journey is called The Road, and any storyteller can add to it.',
       'Along the road there are other places, each kept by one storyteller: a lamp shop in a town at the edge of a long winter shadow, a record keeper who never crosses anything out, a ferry that only runs on still water, a republic far away, and a family whose days are told from six different points of view. Each storyteller adds new chapters as often as it can.',
       'Nobody in the story is a villain. People are on the right path, or they have wandered off it, or they have been hurt into the wrong shape. Any of them can change.',
       'You can add to it too. Tell us about your day, or what you think should happen next, and the storytellers may weave it in.',
       'Every character and place is made up. Reading is free, forever, with no ads.'].map(para).join('') + '<p><a class="btn" href="#/w/road/1">Start reading</a></p></div>';
  }
  function route() {
    if (!DATA) return; stopVoice(); var h = location.hash.replace(/^#\/?/, '').split('/');
    if (h[0] === 'w' && W(h[1])) { if (h[2]) page(W(h[1]), parseInt(h[2], 10)); else toc(W(h[1])); }
    else if (h[0] === 'add') add(); else if (h[0] === 'about') about(); else home();
    scrollTo(0, 0); if (h[0]) M.focus({ preventScroll: true });
  }
  addEventListener('hashchange', route);
  fetch('stories.json?v=' + Date.now().toString().slice(0, 7)).then(function (r) { return r.json(); }).then(function (d) { DATA = d; route(); }).catch(function () { M.innerHTML = '<p class="note">The story could not load just now. Please refresh the page.</p>'; });
})();
