/* Precision PC site behavior: scroll reveal, service tabs, build planner, FAQ filters, forms. */
document.documentElement.classList.add('js');
(function(){var h=document.querySelector('header');if(!h)return;function set(){document.documentElement.style.setProperty('--hh',h.offsetHeight+'px');}set();window.addEventListener('resize',set);})();
var WEB3FORMS_KEY = 'b2d3553d-df17-41ff-9ce2-e11c1f78308b';

/* ---------- scroll reveal ---------- */
(function () {
  var els = document.querySelectorAll('[data-reveal], .steps li, .trace');
  if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); }); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      var el = en.target, d = parseInt(el.getAttribute('data-delay') || '0', 10);
      setTimeout(function () { el.classList.add('in'); }, d);
      io.unobserve(el);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  els.forEach(function (e) { io.observe(e); });
  // safety net: never leave content hidden
  setTimeout(function () { els.forEach(function (e) { e.classList.add('in'); }); }, 4000);
})();

/* ---------- service tabs ---------- */
(function () {
  var root = document.querySelector('[data-tabs]');
  if (!root) return;
  var tabs = Array.prototype.slice.call(root.querySelectorAll('[role="tab"]'));
  function select(tab, focus, quiet) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
    if (!quiet && history.replaceState) history.replaceState(null, '', '#' + tab.id.replace('tab-', ''));
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { select(t); });
    t.addEventListener('keydown', function (e) {
      var k = e.key, n = null;
      if (k === 'ArrowDown' || k === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
      if (k === 'ArrowUp' || k === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
      if (k === 'Home') n = tabs[0];
      if (k === 'End') n = tabs[tabs.length - 1];
      if (n) { e.preventDefault(); select(n, true); }
    });
  });
  function fromHash() {
    var h = location.hash.slice(1), t = h && document.getElementById('tab-' + h);
    if (t) { select(t); root.scrollIntoView({ block: 'start' }); }
  }
  window.addEventListener('hashchange', fromHash);
  var initial = location.hash && document.getElementById('tab-' + location.hash.slice(1));
  if (!initial && /[?&]q=/.test(location.search)) initial = document.getElementById('tab-question');
  select(initial || tabs[0], false, true);
  if (initial) setTimeout(function () { root.scrollIntoView({ block: 'start' }); }, 50);
})();

/* ---------- FAQ filters ---------- */
(function () {
  var bar = document.querySelector('[data-filters]');
  if (!bar) return;
  var btns = bar.querySelectorAll('button'), items = document.querySelectorAll('.faq details[data-cat]');
  btns.forEach(function (b) {
    b.addEventListener('click', function () {
      var cat = b.getAttribute('data-filter');
      btns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      items.forEach(function (d) { d.hidden = cat !== 'all' && d.getAttribute('data-cat').split(' ').indexOf(cat) < 0; });
    });
  });
})();

/* ---------- shared form helpers ---------- */
function ppcValidContact(name1, name2, phone, email, show) {
  if (!name1 || !name2 || !phone || !email) { show('Fill in your name, phone and email so we can reach you.'); return false; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { show('That email address doesn\'t look right. Check it and try again.'); return false; }
  if (phone.replace(/\D/g, '').length < 10) { show('Enter a 10-digit phone number, including area code.'); return false; }
  return true;
}
async function ppcSend(payload) {
  var res = await fetch('https://api.web3forms.com/submit', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(Object.assign({ access_key: WEB3FORMS_KEY, from_name: 'Precision PC Website' }, payload))
  });
  var data = await res.json();
  if (!data.success) throw new Error(data.message || 'failed');
}
var PPC_FAIL = 'That didn\'t send. Check your internet and try again, or email precisionpcma@gmail.com.';

/* ---------- service request form (home) ---------- */
(function () {
  var form = document.getElementById('quote-form');
  if (!form) return;
  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    var v = function (id) { return document.getElementById(id).value.trim(); };
    var err = document.getElementById('f-err'), btn = document.getElementById('f-btn');
    var show = function (m) { err.textContent = m; err.style.display = 'block'; };
    err.style.display = 'none';
    var first = v('f-first'), last = v('f-last'), phone = v('f-phone'), email = v('f-email'), method = v('f-method');
    if (!ppcValidContact(first, last, phone, email, show)) return;
    if (!method) { show('Choose the best way to reach you.'); return; }
    if (document.getElementById('f-bot').value) return;
    btn.disabled = true; btn.textContent = 'Sending…';
    try {
      await ppcSend({ subject: 'New Precision PC request from ' + first + ' ' + last, name: first + ' ' + last, first_name: first, last_name: last,
        phone: phone, email: email, preferred_contact: method, service: v('f-service') || 'Not specified', message: v('f-msg') || '(no details provided)' });
      form.style.display = 'none';
      document.getElementById('success-msg').style.display = 'block';
      document.getElementById('sent-title').focus();
    } catch (x) { show(PPC_FAIL); btn.disabled = false; btn.textContent = 'Send request'; }
  });
})();

/* ---------- build planner wizard ---------- */
(function () {
  var wiz = document.getElementById('planner');
  if (!wiz) return;
  var qs = Array.prototype.slice.call(wiz.querySelectorAll('.q'));
  var bar = wiz.querySelector('.progress i'), count = wiz.querySelector('[data-count]');
  var back = wiz.querySelector('[data-back]'), next = wiz.querySelector('[data-next]'), nav = wiz.querySelector('.wiz-nav');
  var err = wiz.querySelector('.error'), i = 0;
  var show = function (m) { err.textContent = m; err.style.display = 'block'; };
  function picked(name) { return Array.prototype.map.call(wiz.querySelectorAll('input[name="' + name + '"]:checked'), function (x) { return x.value; }); }
  function go(n, dir) {
    err.style.display = 'none';
    qs[i].classList.remove('on', 'back');
    i = n;
    qs[i].classList.add('on'); if (dir < 0) qs[i].classList.add('back');
    bar.style.width = Math.round((i + 1) / qs.length * 100) + '%';
    count.textContent = 'Question ' + (i + 1) + ' of ' + qs.length;
    nav.classList.toggle('can-back', i > 0);
    var last = i === qs.length - 1;
    next.textContent = last ? 'Send build request' : 'Next';
    if (last) renderSummary();
    var f = qs[i].querySelector('input:checked, input, textarea');
    if (f && dir !== 0) setTimeout(function () { f.focus({ preventScroll: true }); }, 60);
  }
  function canLeave() {
    var req = qs[i].getAttribute('data-required');
    if (req && !picked(req).length) { show(qs[i].getAttribute('data-msg')); return false; }
    return true;
  }
  function renderSummary() {
    var box = wiz.querySelector('.summary'), bits = [];
    ['use', 'budget', 'monitor', 'reuse', 'look', 'extras', 'when'].forEach(function (n) { bits = bits.concat(picked(n)); });
    var apps = document.getElementById('b-apps').value.trim(); if (apps) bits.push(apps);
    box.innerHTML = '';
    bits.forEach(function (b) { var s = document.createElement('span'); s.textContent = b; box.appendChild(s); });
  }
  // single-choice questions move on by themselves
  wiz.querySelectorAll('.q[data-auto] input[type="radio"]').forEach(function (r) {
    r.addEventListener('change', function () { setTimeout(function () { if (qs[i].contains(r)) go(i + 1, 1); }, 260); });
  });
  back.addEventListener('click', function () { if (i > 0) go(i - 1, -1); });
  wiz.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (!canLeave()) return;
    if (i < qs.length - 1) { go(i + 1, 1); return; }
    var v = function (id) { return document.getElementById(id).value.trim(); };
    var first = v('b-first'), last = v('b-last'), phone = v('b-phone'), email = v('b-email');
    if (!ppcValidContact(first, last, phone, email, show)) return;
    if (document.getElementById('b-bot').value) return;
    var j = function (a) { return a.length ? a.join(', ') : 'Not specified'; };
    next.disabled = true; next.textContent = 'Sending…';
    try {
      await ppcSend({ subject: 'New build request from ' + first + ' ' + last, name: first + ' ' + last, phone: phone, email: email,
        use: j(picked('use')), budget: j(picked('budget')), monitor: j(picked('monitor')), reusing: j(picked('reuse')),
        look: j(picked('look')), extras: j(picked('extras')), timeline: j(picked('when')),
        games_apps: v('b-apps') || 'Not specified', notes: v('b-notes') || '(none)' });
      wiz.querySelector('.wiz-body').style.display = 'none';
      var done = document.getElementById('b-sent'); done.style.display = 'block';
      bar.style.width = '100%'; count.textContent = 'Done';
      document.getElementById('b-sent-title').focus();
    } catch (x) { show(PPC_FAIL); next.disabled = false; next.textContent = 'Send build request'; }
  });
  // Enter in a text box advances instead of submitting early
  wiz.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'radio' && e.target.type !== 'checkbox' && i < qs.length - 1) {
      e.preventDefault(); if (canLeave()) go(i + 1, 1);
    }
  });
  go(0, 0);
})();

/* ---------- jump chips scroll-spy (services) ---------- */
(function () {
  var bar = document.querySelector('.jump');
  if (!bar || !('IntersectionObserver' in window)) return;
  var links = Array.prototype.slice.call(bar.querySelectorAll('a'));
  var map = {};
  links.forEach(function (a) { var t = document.querySelector(a.getAttribute('href')); if (t) map[t.id] = a; });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      links.forEach(function (l) { l.classList.remove('on'); });
      var a = map[en.target.id]; if (a) { a.classList.add('on'); var row = a.parentNode; row.scrollTo({ left: a.offsetLeft - 16, behavior: 'smooth' }); }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  Object.keys(map).forEach(function (id) { io.observe(document.getElementById(id)); });
})();

/* ---------- FAQ search ---------- */
(function () {
  var box = document.getElementById('faq-search');
  if (!box) return;
  var groups = document.querySelectorAll('.faq-group'), none = document.querySelector('.no-results');
  box.addEventListener('input', function () {
    var q = box.value.trim().toLowerCase(), any = false;
    groups.forEach(function (g) {
      var shown = 0;
      g.querySelectorAll('details').forEach(function (d) {
        var hit = !q || d.textContent.toLowerCase().indexOf(q) > -1;
        d.hidden = !hit; if (hit) shown++;
        if (q && hit) d.open = true; if (!q) d.open = false;
      });
      g.hidden = shown === 0; if (shown) any = true;
    });
    none.style.display = any ? 'none' : 'block';
  });
})();

/* ---------- build board + estimate ---------- */
(function () {
  var form = document.getElementById('planner'), board = document.getElementById('board');
  if (!form || !board) return;
  var MAP = { use: 'cpu', budget: 'mb', monitor: 'gpu', reuse: 'ssd', look: 'case', when: 'cool' };
  function picked(n) { return Array.prototype.map.call(form.querySelectorAll('input[name="' + n + '"]:checked'), function (x) { return x.value; }); }
  function short(v) { return v.replace(/\s*\(\+\$\d+\)/, ''); }
  function money(n) { return '$' + n.toLocaleString('en-US'); }
  function update() {
    Object.keys(MAP).forEach(function (q) {
      var slot = board.querySelector('.s-' + MAP[q]), v = picked(q);
      slot.classList.toggle('lit', v.length > 0);
      slot.querySelector('small').textContent = v.length ? v.map(short).join(', ') : '';
    });
    var ex = picked('extras');
    var tuning = ex.some(function (e) { return /tuning/i.test(e); });
    var cables = ex.some(function (e) { return /cables/i.test(e); });
    board.querySelector('.s-ram').classList.toggle('lit', tuning || ex.length > 0);
    board.querySelector('.s-ram small').textContent = tuning ? 'Tuned timings' : (ex.length ? 'XMP or EXPO' : '');
    board.querySelector('.s-psu').classList.toggle('lit', cables || ex.length > 0);
    board.querySelector('.s-psu small').textContent = cables ? 'Sleeved cables' : (ex.length ? 'Sized to the build' : '');
    var total = 175, rows = '<div><span>Build labor</span><span>$175</span></div>';
    if (tuning) { total += 125; rows += '<div><span>Advanced tuning</span><span>from $125</span></div>'; }
    if (cables) { total += 15; rows += '<div><span>Sleeved or custom cables</span><span>$15</span></div>'; }
    var b = picked('budget');
    rows += '<div class="tot"><span>Labor and add-ons</span><span>' + (tuning ? 'from ' : '') + money(total) + '</span></div>';
    board.querySelector('.estimate').innerHTML = rows + '<p>Parts: ' + (b.length ? b[0] : 'your budget') + ', bought at cost. Exact parts and prices come on your build sheet.</p>';
  }
  form.addEventListener('change', update);
  form.addEventListener('input', update);
  update();
})();

/* ---------- custom build request form (builds) ---------- */
(function () {
  var form = document.getElementById('build-form');
  if (!form) return;
  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    var v = function (id) { return document.getElementById(id).value.trim(); };
    var err = document.getElementById('b-err'), btn = document.getElementById('b-btn');
    var show = function (m) { err.textContent = m; err.style.display = 'block'; };
    err.style.display = 'none';
    if (!v('b-for')) { show('Choose who the PC is for.'); return; }
    if (!v('b-use')) { show('Choose the main thing you\'ll use it for.'); return; }
    if (!v('b-budget')) { show('Choose a budget range, or "Not sure".'); return; }
    var first = v('b-first'), last = v('b-last'), phone = v('b-phone'), email = v('b-email'), method = v('b-method');
    if (!ppcValidContact(first, last, phone, email, show)) return;
    if (!method) { show('Choose the best way to reach you.'); return; }
    if (document.getElementById('b-bot').value) return;
    btn.disabled = true; btn.textContent = 'Sending…';
    try {
      await ppcSend({ subject: 'New custom build request from ' + first + ' ' + last, name: first + ' ' + last, phone: phone, email: email,
        preferred_contact: method, business_name: v('b-biz') || '(none)', build_for: v('b-for'), main_use: v('b-use'),
        monitor: v('b-res') || 'Not given', refresh_rate: v('b-hz') || 'Not given', parts_budget: v('b-budget'),
        case_size: v('b-case') || 'Not given', wifi_bluetooth: v('b-wifi') || 'Not given',
        parts_they_have: v('b-have') || 'None', notes: v('b-notes') || '(none)' });
      form.style.display = 'none';
      document.getElementById('b-sent').style.display = 'block';
      document.getElementById('b-sent-title').focus();
    } catch (x) { show(PPC_FAIL); btn.disabled = false; btn.textContent = 'Get my free build sheet'; }
  });
})();

/* ---------- short service request form (home v5) ---------- */
(function () {
  /* shared helpers for the request page forms */
  function val(id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; }
  function picked(name) { return Array.prototype.slice.call(document.querySelectorAll('input[name="' + name + '"]:checked')).map(function (i) { return i.value; }).join(', '); }
  function label(sel) { var el = document.getElementById(sel); return el && el.selectedIndex >= 0 ? el.options[el.selectedIndex].text : ''; }
  function clean(p) { Object.keys(p).forEach(function (k) { if (!p[k]) delete p[k]; }); return p; }
  var SHORT = { diag: 'Not sure', virus: 'Virus cleanup', windows: 'Windows install', ssd: 'SSD upgrade', onsite: 'Internet or printer', help: 'Computer help', part: 'Part replacement', other: 'Other repair', 'cpu-thermal': 'Desktop thermal', 'laptop-thermal': 'Laptop thermal', 'tune-basic': 'Basic tune-up', 'tune-adv': 'Advanced tune-up', newpc: 'New PC setup', buying: 'Buying advice', parts: 'Parts list', worth: 'Worth fixing', other_q: 'Other' };
  var okEmail = function (s) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s); };

  /* arrive with the right service or topic picked: request.html?s=ssd#repair, ?q=parts#question */
  try {
    var qs = new URLSearchParams(location.search), s = qs.get('s'), q = qs.get('q');
    var sv = document.getElementById('r-service'), tp = document.getElementById('a-topic');
    if (s && sv && sv.querySelector('option[value="' + s + '"]')) sv.value = s;
    if (q && tp && tp.querySelector('option[value="' + q + '"]')) tp.value = q;
  } catch (x) {}

  /* repair: the message is only required when we don't know the job yet */
  var svc = document.getElementById('r-service');
  function msgRule() {
    var l = document.getElementById('r-msg-l'); if (!l || !svc) return;
    var need = svc.value === 'diag' || svc.value === 'other' || svc.value === 'onsite' || svc.value === 'help' || svc.value === 'part';
    l.innerHTML = need ? 'What&#x27;s going on?' : 'Anything we should know? <small>(optional)</small>';
  }
  if (svc) { svc.addEventListener('change', msgRule); msgRule(); }

  var form = document.getElementById('request-form');
  if (form) form.addEventListener('submit', async function (e) {
    e.preventDefault();
    var err = document.getElementById('r-err'), btn = document.getElementById('r-btn');
    var show = function (m) { err.textContent = m; err.style.display = 'block'; };
    err.style.display = 'none';
    var first = val('r-first'), last = val('r-last'), phone = val('r-phone'), email = val('r-email'), town = val('r-town'), msg = val('r-msg');
    var key = svc ? svc.value : '', service = svc ? label('r-service') : 'Not given';
    if (!first || !last) { show('Add your first and last name.'); return; }
    if (phone.replace(/\D/g, '').length < 10) { show('Enter a 10-digit phone number, including area code.'); return; }
    if (email && !okEmail(email)) { show('That email address doesn\'t look right. Check it, or leave it blank.'); return; }
    if (!town) { show('Add your town.'); return; }
    if (!email && picked('r-reach').indexOf('Email') >= 0) { show('Add your email, or pick another way to reach you.'); return; }
    if (!msg && (key === 'diag' || key === 'other' || key === 'onsite' || key === 'help' || key === 'part' || !svc)) { show('Tell us a little about what\'s going on.'); return; }
    if (document.getElementById('r-bot').value || form.dataset.sending) return; form.dataset.sending = '1';
    btn.disabled = true; btn.textContent = 'Sending…';
    try {
      /* the job first, contact details last; blank answers are left out */
      await ppcSend(clean({ subject: 'Repair request: ' + (SHORT[key] || 'Repair') + ', ' + first + ' ' + last + ', ' + town,
        service: service, computer: val('r-device'), message: msg, best_times: picked('r-times'),
        first_name: first, last_name: last, town: town, phone: phone, email: email, preferred_contact: picked('r-reach') }));
      form.style.display = 'none';
      document.getElementById('r-sent').style.display = 'block';
      document.getElementById('r-sent-title').focus();
    } catch (x) { delete form.dataset.sending; show(PPC_FAIL); btn.disabled = false; btn.textContent = 'Send request'; }
  });

  var ask = document.getElementById('ask-form');
  if (ask) ask.addEventListener('submit', async function (e) {
    e.preventDefault();
    var err = document.getElementById('a-err'), btn = document.getElementById('a-btn');
    var show = function (m) { err.textContent = m; err.style.display = 'block'; };
    err.style.display = 'none';
    var first = val('a-first'), last = val('a-last'), email = val('a-email'), msg = val('a-msg'), topic = label('a-topic'), tk = val('a-topic');
    if (!first || !last) { show('Add your first and last name.'); return; }
    if (!okEmail(email)) { show('Add your email so we can answer you.'); return; }
    if (!msg) { show('Type your question.'); return; }
    if (document.getElementById('a-bot').value || ask.dataset.sending) return; ask.dataset.sending = '1';
    btn.disabled = true; btn.textContent = 'Sending…';
    try {
      await ppcSend(clean({ subject: 'Website question: ' + (SHORT[tk === 'other' ? 'other_q' : tk] || 'Question') + ', ' + first + ' ' + last,
        topic: topic, question: msg, first_name: first, last_name: last, town: val('a-town'), email: email }));
      ask.style.display = 'none';
      document.getElementById('a-sent').style.display = 'block';
      document.getElementById('a-sent-title').focus();
    } catch (x) { delete ask.dataset.sending; show(PPC_FAIL); btn.disabled = false; btn.textContent = 'Send question'; }
  });
})();

/* ---------- quiz stat bars (shared) ---------- */
function statsHTML(rows, empty) {
  if (!rows.length) return '<p class="ro-empty-stats">' + empty + '</p>';
  return rows.map(function (r) {
    var bars = ''; for (var k = 0; k < 5; k++) bars += '<i' + (k < r[1] ? ' class="' + (r[3] ? 'warn' : 'on') + '"' : '') + '></i>';
    return '<div class="ro-meter"><span>' + r[0] + (r[2] ? ' <b>' + r[2] + '</b>' : '') + '</span>' + bars + '</div>';
  }).join('');
}

/* ---------- custom build planner (v2.0.1: 3 steps, typed total budget with a live split, quick picks, town; cleaner email) ---------- */
(function () {
  var form = document.getElementById('quiz');
  if (!form) return;
  var stage = document.getElementById('q-stage'), err = document.getElementById('q-err');
  var back = document.getElementById('q-back'), next = document.getElementById('q-next'), stepLbl = document.getElementById('q-step');
  var pads = form.querySelectorAll('.qpads li');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var A = { uses: [], apps: '', gear: '', budget: '', win: [], store: [], storeother: '', own: [], ownparts: '', xfer: [], size: [], usbc: [], style: '', more: '', reach: [], first: '', last: '', name: '', bizname: '', town: '', phone: '', email: '' };
  var USES = [['Gaming','game','Fortnite, Warzone, modded Minecraft, whatever you\'re into'],['Streaming','stream','Go live without your game stuttering'],['Photo or video editing','video','Smooth timelines, fast exports'],['Music and audio','music','Big sessions, no crackles or dropouts'],['3D, CAD or engineering','cube','Renders that don\'t take all night'],['AI on your own PC','ai','Your own chatbots and image tools, at home'],['Office or school','school','Quick, quiet and fine with 40 open tabs'],['Something else','other','Tell us what you\'re up to']];
  var WIN = [['I\'ll bring my own', 0, 'We install Windows 11 and you enter your own key'], ['Windows 11 Home', 140, 'Adds $140. We supply the license and activate it'], ['Windows 11 Pro', 175, 'Adds $175. Includes Remote Desktop and BitLocker']];
  var PICKS = [
    ['store', 'Storage', ['500 GB', '1 TB', '2 TB', 'Something else']],
    ['own', 'Parts you already have', ['Yes', 'No']],
    ['xfer', 'Move files from your old PC (costs extra, shown on your build sheet)', ['Yes', 'No']],
    ['size', 'Case size', ['Full size', 'Mid size', 'Compact']],
    ['usbc', 'USB-C ports', ['Need them', 'Don\'t care']]
  ];
  var LABOR = 175;
  /* internal only: usual starting point per use, all in. Never shown to customers; flags low budgets in Ben's email */
  var START = { 'Gaming': 1200, 'Streaming': 1400, 'Photo or video editing': 1400, 'Music and audio': 1100, '3D, CAD or engineering': 1600, 'AI on your own PC': 2000, 'Office or school': 800 };
  var BASE = 800;
  var UICON = {'game': '<path d="M7 8h10a4 4 0 0 1 3.9 3.1l.9 4.3a2.5 2.5 0 0 1-4.3 2.2L15.6 16H8.4l-1.9 1.6a2.5 2.5 0 0 1-4.3-2.2l.9-4.3A4 4 0 0 1 7 8z"/><path d="M7 10.5v3.5M5.25 12.25h3.5"/><circle class="a" cx="15.8" cy="11.3" r="1"/><circle class="a" cx="18" cy="13.3" r="1"/>', 'stream': '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/><circle class="a" cx="19.6" cy="4.6" r="1.7"/>', 'video': '<path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h2L9 4h6l1.5 2h2A2.5 2.5 0 0 1 21 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/><circle cx="12" cy="13" r="3.6"/><circle class="a" cx="12" cy="13" r="1.4"/>', 'music': '<path d="M4 15.5V12a8 8 0 0 1 16 0v3.5"/><rect x="3" y="14" width="4.2" height="6.5" rx="1.6"/><rect x="16.8" y="14" width="4.2" height="6.5" rx="1.6"/><path class="as" d="M10 17.5v-2M12 18.5v-4M14 17.5v-2"/>', 'cube': '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/><circle class="a" cx="12" cy="12" r="1.4"/>', 'ai': '<rect x="6" y="6" width="12" height="12" rx="2.5"/><path d="M9.5 3v3M14.5 3v3M9.5 18v3M14.5 18v3M3 9.5h3M3 14.5h3M18 9.5h3M18 14.5h3"/><path class="a" d="M12 8.8l.95 2.25 2.25.95-2.25.95L12 15.2l-.95-2.25L8.8 12l2.25-.95z"/>', 'school': '<rect x="5" y="5" width="14" height="10" rx="1.6"/><path d="M2.5 18.5h19l-1.2 1.7H3.7z"/><path class="as" d="M8 8.8h8M8 11.5h5"/>', 'other': '<circle cx="12" cy="12" r="8.5" stroke-dasharray="2.6 2.4"/><path class="as" d="M12 8.3v7.4M8.3 12h7.4"/>'};
  var SHORTU = { 'Gaming': 'Gaming', 'Streaming': 'Streaming', 'Photo or video editing': 'Photo and video editing', 'Music and audio': 'Music', '3D, CAD or engineering': '3D and CAD', 'AI on your own PC': 'AI', 'Office or school': 'Office and school' };
  /* slider stops: $50 steps to $1,500, $100 to $3,000, $250 to $6,000 (shown as $6,000+) */
  var STOPS = (function () { var a = [], v; for (v = 500; v < 1500; v += 50) a.push(v); for (v = 1500; v < 3000; v += 100) a.push(v); for (v = 3000; v <= 6000; v += 250) a.push(v); return a; })();
  var TOP = STOPS[STOPS.length - 1];
  function need() { var n = BASE, who = []; A.uses.forEach(function (u) { if (START[u] > n) n = START[u]; }); A.uses.forEach(function (u) { if (START[u] === n) who.push(u); }); return { n: n, who: who }; }
  function stopIndex(v) { var i = 0; STOPS.forEach(function (s, k) { if (s <= v) i = k; }); return i; }
  var REACH = [['Text','chat'],['Phone call','phone'],['Email','mail']];
  var step = 0, N = 3;
  try { var pu = new URLSearchParams(location.search).get('use'); USES.forEach(function (u) { if (u[1] === pu) A.uses = [u[0]]; }); } catch (x) {}

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ico(n) { return '<span class="ico-tile"><svg class="ico" aria-hidden="true"><use href="#i-' + n + '"/></svg></span>'; }
  function isSel(name, val) { return A[name].indexOf(val) >= 0; }
  function card(name, val, title, hint, icon) {
    var sel = isSel(name, val);
    return '<label class="qcard' + (sel ? ' sel' : '') + '"><input type="checkbox" name="' + name + '" value="' + esc(val) + '"' + (sel ? ' checked' : '') + ' />' + (icon ? ico(icon) : '') + '<span class="qc-t">' + esc(title) + '</span>' + (hint ? '<span class="qc-h">' + esc(hint) + '</span>' : '') + '</label>';
  }
  function chips(name, opts, lbl) {
    return '<div class="qchips" role="group" aria-label="' + esc(lbl) + '">' + opts.map(function (v) { var s = isSel(name, v); return '<label class="' + (s ? 'sel' : '') + '"><input type="checkbox" name="' + name + '" value="' + esc(v) + '"' + (s ? ' checked' : '') + ' /><span>' + esc(v) + '</span></label>'; }).join('') + '</div>';
  }
  function list(a) { return a.join(', '); }
  function money(n) { return '$' + Math.round(n).toLocaleString('en-US') + (n >= TOP ? '+' : ''); }
  function budgetNum() { var n = parseInt(String(A.budget).replace(/[^\d]/g, ''), 10); return isNaN(n) ? 0 : n; }
  function winCost() { var w = WIN.filter(function (x) { return x[0] === A.win[0]; })[0]; return w ? w[1] : 0; }

  /* live budget split: labor, Windows, and what's left for parts and tax */
  function split() {
    var box = document.getElementById('q-split'); if (!box) return;
    var t = budgetNum(), w = winCost(), parts = Math.max(t - LABOR - w, 0), sum = Math.max(t, LABOR + w, 1);
    box.querySelector('.s-labor').style.width = (LABOR / sum * 100) + '%';
    box.querySelector('.s-win').style.width = (w / sum * 100) + '%';
    box.querySelector('.s-parts').style.width = (parts / sum * 100) + '%';
    box.querySelector('.k-win').style.display = w ? '' : 'none';
    box.querySelector('.k-win b').textContent = money(w);
    box.querySelector('.k-parts b').textContent = t ? money(parts) : '$0';
    var note = box.querySelector('.qnote'), nd = need(), low = t > 0 && t < nd.n;
    box.classList.toggle('is-empty', !t);
    box.classList.toggle('is-low', low);
    var out = document.getElementById('q-budget-out'), sl = document.getElementById('q-budget');
    if (out) out.textContent = t ? money(t) : 'Move the slider';
    if (sl) { sl.style.setProperty('--p', (sl.value / (STOPS.length - 1) * 100) + '%'); sl.classList.toggle('is-set', !!t); sl.setAttribute('aria-valuetext', t ? money(t) + ' all in' : 'Not set'); }
    note.textContent = !t ? 'Slide to see where your money goes.' : low
      ? 'Heads up: ' + 'that could be tight' + (nd.who.length ? ' for ' + list(nd.who.map(function (u) { return SHORTU[u] || u; })) : '') + '. Send it anyway, and we\'ll show you the lowest price that will do the job well.'
      : 'Your build sheet will show two options: the one we recommend, and the cheapest one that still runs everything well.';
  }

  var screens = [
    function () {
      return '<div class="q-s1"><p class="qkick"><span class="qdot" aria-hidden="true"></span>Build planner &middot; 2 minutes</p>' +
        '<h2 class="qh" id="qh-uses">Let&#x27;s build your PC.</h2><p class="qp">Start here: what will you do on it? Pick all that fit.</p>' +
        '<div class="qcards uses" role="group" aria-labelledby="qh-uses">' + USES.map(function (u, i) {
          var sel = isSel('uses', u[0]);
          return '<label class="qcard ucard' + (sel ? ' sel' : '') + '"><input type="checkbox" name="uses" value="' + esc(u[0]) + '"' + (sel ? ' checked' : '') + ' /><span class="uc-i" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + (UICON[u[1]] || '') + '</svg></span><span class="qc-t">' + esc(u[0]) + '</span><span class="qc-h">' + esc(u[2]) + '</span></label>';
        }).join('') + '</div>' +
        '<div class="field qcon" style="margin-top:22px"><label for="q-apps">Programs and games you&#x27;ll use</label><div class="qcon-box"><span class="qcon-p" aria-hidden="true">&rsaquo;</span><textarea id="q-apps" rows="2" placeholder="Cubase, Photoshop, Fortnite, Microsoft Teams...">' + esc(A.apps) + '</textarea></div></div>' +
        '<div class="field qcon"><label for="q-gear">What will you plug into it? <small>(optional)</small></label><div class="qcon-box"><span class="qcon-p" aria-hidden="true">&rsaquo;</span><input id="q-gear" value="' + esc(A.gear) + '" placeholder="Two monitors, an audio interface, a VR headset..." /></div></div></div>';
    },
    function () {
      return '<h2 class="qh">Budget and setup</h2>' +
        '<div class="field qbudget"><label for="q-budget">Your total budget</label><p class="qp">Everything included: parts, our $175 labor, Windows and tax.</p><div class="qmoney"><output id="q-budget-out" for="q-budget">Move the slider</output><span class="qall">total</span></div><input type="range" class="qslider" id="q-budget" min="0" max="' + (STOPS.length - 1) + '" step="1" value="' + (A.budget ? stopIndex(budgetNum()) : stopIndex(1200)) + '" /><div class="qends" aria-hidden="true"><span>$500</span><span>$6,000+</span></div></div>' +
        '<div class="qsplit is-empty" id="q-split" aria-live="polite"><div class="qbar" aria-hidden="true"><i class="s-labor"></i><i class="s-win"></i><i class="s-parts"></i></div>' +
        '<ul class="qkey"><li class="k-labor"><i></i>Labor <b>$175</b></li><li class="k-win"><i></i>Windows <b></b></li><li class="k-parts"><i></i>Parts and tax <b></b></li></ul><p class="qnote"></p></div>' +
        '<h3 class="qsub" id="qh-win">Windows 11</h3><p class="qp">Bring your own key, or we supply a genuine license and activate it for you.</p><div class="qcards win" role="group" aria-labelledby="qh-win">' + WIN.map(function (x) { return card('win', x[0], x[0], x[2]); }).join('') + '</div>' +
        '<h3 class="qsub">A few quick choices <small>(skip any you\'re not sure about)</small></h3><div class="qrows">' +
        PICKS.map(function (p) { return '<div class="qrow"><span class="qrow-l">' + p[1] + '</span>' + chips(p[0], p[2], p[1]) + '</div>' +
          (p[0] === 'store' ? '<div class="field qother"' + (isSel('store', 'Something else') ? '' : ' hidden') + '><label for="q-storeother">How much storage?</label><input id="q-storeother" value="' + esc(A.storeother) + '" placeholder="For example: 4 TB, or 1 TB fast plus 4 TB for files" /></div>' : '') +
          (p[0] === 'own' ? '<div class="field qother qown"' + (isSel('own', 'Yes') ? '' : ' hidden') + '><label for="q-ownparts">List them, as exactly as you can</label><p class="qp">Brand and model for each one, so we can check they work together. We test used parts before ordering the rest.</p><textarea id="q-ownparts" rows="3" placeholder="For example: NVIDIA RTX 3070 Founders Edition, Corsair RM750x power supply, Samsung 990 Pro 2 TB">' + esc(A.ownparts) + '</textarea></div>' : ''); }).join('') + '</div>' +
        '<div class="field" style="margin-top:18px"><label for="q-style">Look and lighting <small>(optional)</small></label><input id="q-style" value="' + esc(A.style) + '" placeholder="For example: all black, no RGB. Or RGB in a blue and white theme" /></div>';
    },
    function () {
      return '<h2 class="qh">Where should we send your build sheet?</h2>' +
        '<div class="row"><div class="field"><label for="q-first">First name</label><input id="q-first" autocomplete="given-name" value="' + esc(A.first) + '" /></div><div class="field"><label for="q-last">Last name</label><input id="q-last" autocomplete="family-name" value="' + esc(A.last) + '" /></div></div>' +
        '<div class="row"><div class="field"><label for="q-town">Town <small>(so we can plan delivery)</small></label><input id="q-town" autocomplete="address-level2" placeholder="For example: Greenfield" value="' + esc(A.town) + '" /></div></div>' +
        '<div class="row"><div class="field"><label for="q-phone">Phone</label><input id="q-phone" type="tel" autocomplete="tel" value="' + esc(A.phone) + '" /></div><div class="field"><label for="q-email">Email</label><input id="q-email" type="email" autocomplete="email" placeholder="you@example.com" value="' + esc(A.email) + '" /></div></div>' +
        '<h3 class="qsub">Best way to reach you <small>(pick any)</small></h3>' + chips('reach', REACH.map(function (r) { return r[0]; }), 'Best way to reach you') +
        '<div class="field" style="margin-top:20px"><label for="q-more">Tell us more <small>(optional)</small></label><textarea id="q-more" rows="3" placeholder="A deadline, parts you already have, anything else">' + esc(A.more) + '</textarea></div>' +
        '<div class="field"><label for="q-bizname">Business name <small>(only if it\'s for a business)</small></label><input id="q-bizname" autocomplete="organization" value="' + esc(A.bizname) + '" /></div>' +
        '<p class="fine">The build sheet is free, and you don\'t have to buy anything.</p>';
    }
  ];
  function grab() {
    ['apps', 'gear', 'storeother', 'ownparts', 'style', 'more', 'first', 'last', 'bizname', 'town', 'phone', 'email'].forEach(function (k) { var el = document.getElementById('q-' + k); if (el) A[k] = el.value.replace(/[<>]/g, '').trim(); });
    A.name = (A.first + ' ' + A.last).trim();
  }
  function check() {
    if (step === 0 && !A.apps) return 'Type a few programs or games you use.';
    if (step === 1 && budgetNum() < 1) return 'Move the slider to set your total budget.';
    if (step === 1 && isSel('own', 'Yes') && !A.ownparts) return 'List the parts you already have, with brand and model.';
    if (step === 2) {
      if (!A.first || !A.last) return 'Add your first and last name.';
      if (!A.town) return 'Add your town so we can work out delivery.';
      if (A.phone.replace(/\D/g, '').length < 10) return 'Enter a 10-digit phone number, including area code.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(A.email)) return 'Enter a valid email so we can send your build sheet.';
      if (!A.reach.length) return 'Pick at least one way to reach you.';
    }
    return '';
  }
  function show(dir) {
    stage.innerHTML = '<div class="qscreen' + (reduce || !dir ? '' : (dir < 0 ? ' in-back' : ' in')) + '">' + screens[step]() + '</div>';
    err.style.display = 'none';
    back.style.display = step ? '' : 'none';
    next.textContent = step === N - 1 ? 'Send my build request' : 'Next';
    stepLbl.textContent = 'Step ' + (step + 1) + ' of ' + N;
    pads.forEach(function (p, i) { p.className = i < step ? 'done' : (i === step ? 'now' : ''); });
    split();
  }
  function go(to) {
    grab();
    if (to > step) { var m = check(); if (m) { err.textContent = m; err.style.display = 'block'; err.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); return; } }
    var d = to > step ? 1 : -1; step = to; show(d);
    var top = form.getBoundingClientRect().top; if (top < 0) form.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }
  stage.addEventListener('input', function (e) {
    if (e.target.id !== 'q-budget') return;
    A.budget = String(STOPS[+e.target.value]); err.style.display = 'none'; split();
  });
  stage.addEventListener('click', function (e) {
    if (e.target.id !== 'q-budget') return;
    A.budget = String(STOPS[+e.target.value]); err.style.display = 'none'; split();
  });
  stage.addEventListener('change', function (e) {
    var t = e.target; if (t.type !== 'checkbox' || !A[t.name]) return;
    var a = A[t.name], i = a.indexOf(t.value), multi = t.name === 'uses' || t.name === 'reach';
    if (t.checked && i < 0) {
      a.push(t.value);
      if (!multi) stage.querySelectorAll('input[name="' + t.name + '"]').forEach(function (o) {
        if (o !== t && o.checked) { o.checked = false; o.parentNode.classList.remove('sel'); var k = a.indexOf(o.value); if (k >= 0) a.splice(k, 1); }
      });
    }
    if (!t.checked && i >= 0) a.splice(i, 1);
    t.parentNode.classList.toggle('sel', t.checked);
    err.style.display = 'none';
    if (t.name === 'win') split();
    if (t.name === 'store') { var o = stage.querySelector('.qother:not(.qown)'); if (o) o.hidden = !isSel('store', 'Something else'); }
    if (t.name === 'own') { var q = stage.querySelector('.qown'); if (q) q.hidden = !isSel('own', 'Yes'); }
  });
  document.addEventListener('click', function (e) {
    var u = e.target.closest('[data-use]'); if (!u) return;
    grab(); A.uses = u.getAttribute('data-use').split('|'); step = 0; show(0);
  });
  back.addEventListener('click', function () { if (step) go(step - 1); });
  form.querySelectorAll('.qpads li').forEach(function (p, i) { p.addEventListener('click', function () { if (i < step) go(i); }); });
  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (step < N - 1) { go(step + 1); return; }
    grab(); var m = check(); if (m) { err.textContent = m; err.style.display = 'block'; return; }
    if (document.getElementById('q-bot').value || form.dataset.sending) return; form.dataset.sending = '1';
    next.disabled = true; next.textContent = 'Sending…';
    /* email order: the job first, contact details last; blank answers are left out */
    var w = winCost(), t = budgetNum();
    var storage = A.store[0] === 'Something else' ? (A.storeother || 'Something else') : A.store[0];
    var p = { subject: 'Build request: ' + A.name + ', ' + A.town + ', ' + money(t),
      programs_and_games: A.apps, uses: list(A.uses), plugs_into_it: A.gear,
      total_budget: money(t) + ' all in (about ' + money(Math.max(t - LABOR - w, 0)) + ' for parts and tax)' + (t < need().n ? '. BELOW the usual starting point for ' + (need().who.length ? list(need().who) : 'a new build') + ' (' + money(need().n) + '): shown the heads-up' : ''),
      parts_they_already_have: isSel('own', 'Yes') ? (A.ownparts || 'Yes, not listed') : (A.own[0] === 'No' ? 'None' : ''), windows: A.win[0], storage: storage, move_files_from_old_pc: A.xfer[0], usb_c_ports: A.usbc[0],
      case_size: A.size[0], look_and_lighting: A.style, tell_us_more: A.more,
      first_name: A.first, last_name: A.last, town: A.town, phone: A.phone, email: A.email, preferred_contact: list(A.reach), business_name: A.bizname };
    Object.keys(p).forEach(function (k) { if (!p[k]) delete p[k]; });
    try {
      await ppcSend(p);
      form.style.display = 'none';
      document.getElementById('q-sent').style.display = 'block';
      var al = document.querySelector('#plan .also'); if (al) al.style.display = 'none';
      document.getElementById('q-sent-title').focus();
    } catch (x) { delete form.dataset.sending; err.textContent = PPC_FAIL; err.style.display = 'block'; next.disabled = false; next.textContent = 'Send my build request'; }
  });
  show(0);
})();

/* ---------- home die map: cycling part callouts ---------- */
(function () {
  var g = document.getElementById('die-note');
  if (!g) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var cap = document.getElementById('die-cap'), lead = document.getElementById('die-lead'), dot = document.getElementById('die-dot'), t1 = document.getElementById('die-t1'), t2 = document.getElementById('die-t2');
  /* [x, y of the part, label line 1, line 2, side] */
  var F = [
    [300, 236, 'THERMAL INTERFACE', 'PASTE ON A DESKTOP CPU', 'r', 'Thermal interface', 'Thermal paste carries heat from a desktop processor to its cooler. On laptops, we use a long-lasting thermal pad instead.'],
    [268, 252, 'HOT SPOT', 'HEAT BUILDS UP HERE', 'r', 'Hot spot', 'Where heat builds up first, and where throttling starts'],
    [330, 162, 'HEAT SPREADER', 'MOVES HEAT TO COOLER', 'r', 'Heat spreader', 'The metal lid that carries heat up to the cooler'],
    [132, 132, 'PIN 1 MARKER', 'LINES THE CHIP UP IN ITS SOCKET', 'l', 'Pin 1 marker', 'Lines the chip up the right way in its socket'],
    [250, 112, 'SUBSTRATE', 'LINKS CHIP TO BOARD', 'r', 'Substrate', 'The board under the chip that connects it to the motherboard']
  ];
  var i = 0;
  function place(f) {
    var x = f[0], y = f[1], d, tx, ty, anchor;
    if (f[4] === 'l') { d = 'M' + x + ' ' + y + 'L90 90H20'; tx = 20; ty = 64; anchor = 'start'; }
    else { var ey = Math.max(y - 70, 36); d = 'M' + x + ' ' + y + 'L372 ' + ey + 'h80'; tx = 374; ty = ey - 22; anchor = 'start'; }
    lead.setAttribute('d', d); dot.setAttribute('cx', x); dot.setAttribute('cy', y);
    t1.setAttribute('x', tx); t1.setAttribute('y', ty); t2.setAttribute('x', tx); t2.setAttribute('y', ty + 14);
    t1.textContent = f[2]; t2.textContent = f[3];
    if (cap) { cap.querySelector('b').textContent = f[5]; cap.querySelector('span').textContent = f[6]; }
  }
  setInterval(function () {
    g.classList.add('fade');
    setTimeout(function () { i = (i + 1) % F.length; place(F[i]); g.classList.remove('fade'); }, 450);
  }, 3800);
})();


/* ---------- v6.0 flare layer ---------- */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
  // scroll progress
  var bar = document.createElement('div'); bar.className = 'scroll-prog'; bar.setAttribute('aria-hidden', 'true'); document.body.appendChild(bar);
  var tick = false;
  function prog() { var h = document.documentElement, max = h.scrollHeight - h.clientHeight; bar.style.transform = 'scaleX(' + (max > 0 ? h.scrollTop / max : 0) + ')'; tick = false; }
  window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(prog); } }, { passive: true }); prog();
  // staggered reveal for repeated items
  if (!reduce && 'IntersectionObserver' in window) {
    var groups = new Map();
    document.querySelectorAll('.goal, .fact, .line, .faq, .faq-group').forEach(function (el) {
      if (el.closest('[data-reveal]') || el.closest('form') || el.closest('svg')) return;
      var p = el.parentNode, k = groups.get(p) || 0;
      el.classList.add('stg'); el.style.setProperty('--d', Math.min(k, 8) * 0.06 + 's'); groups.set(p, k + 1);
    });
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.stg').forEach(function (el) { io.observe(el); });
  }
  if (!fine) return;
  var glow = null, gx = 0, gy = 0, gq = false;
  if (!reduce) { glow = document.createElement('div'); glow.className = 'cursor-glow'; glow.setAttribute('aria-hidden', 'true'); document.body.appendChild(glow);
    document.documentElement.addEventListener('mouseleave', function () { glow.style.opacity = '0'; }); }
  // cursor spotlight + gentle tilt
  document.addEventListener('pointermove', function (e) {
    var c = e.target.closest && e.target.closest('.goal, .fact, .qcard');
    if (c) { var r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; c.style.setProperty('--mx', x + 'px'); c.style.setProperty('--my', y + 'px');
      if (!reduce && c.classList.contains('goal')) c.style.transform = 'perspective(700px) rotateX(' + ((r.height / 2 - y) / r.height * 5).toFixed(2) + 'deg) rotateY(' + ((x - r.width / 2) / r.width * 6).toFixed(2) + 'deg) translateY(-3px)'; }
    if (glow) { gx = e.clientX; gy = e.clientY; if (!gq) { gq = true; requestAnimationFrame(function () { glow.style.transform = 'translate(' + (gx - 170) + 'px,' + (gy - 170) + 'px)'; glow.style.opacity = '1'; gq = false; }); } }
  }, { passive: true });
  document.addEventListener('pointerout', function (e) { var c = e.target.closest && e.target.closest('.goal'); if (c && !c.contains(e.relatedTarget)) c.style.transform = ''; });
})();

/* ---------- Services hover menu: closes after a click or Esc ---------- */
(function () {
  var li = document.querySelector('.has-menu'); if (!li) return;
  function shut() { li.classList.add('shut'); if (li.contains(document.activeElement)) document.activeElement.blur(); }
  li.querySelectorAll('.svc-in a').forEach(function (a) { a.addEventListener('click', shut); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') shut(); });
  li.addEventListener('mouseenter', function () { li.classList.remove('shut'); });
  li.addEventListener('focusin', function () { li.classList.remove('shut'); });
})();
