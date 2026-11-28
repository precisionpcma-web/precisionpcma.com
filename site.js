/* Precision PC site script (v8.0.0 redesign).
   Form and quiz logic is carried over from v7.5.0 unchanged.
   PREVIEW = true stops anything being emailed (test copies only). */
var PREVIEW = false;
var WEB3FORMS_KEY = 'b2d3553d-df17-41ff-9ce2-e11c1f78308b';
var REDUCE = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- header height (sticky offsets) ---------- */
(function () {
  var h = document.querySelector('.hdr'); if (!h) return;
  function set() { document.documentElement.style.setProperty('--hdr', h.offsetHeight + 'px'); }
  set(); window.addEventListener('resize', set);
  if (window.ResizeObserver) new ResizeObserver(set).observe(h);
})();

/* ---------- Services menu panel ---------- */
(function () {
  var li = document.querySelector('.has-panel'); if (!li) return;
  var btn = li.querySelector('button.top');
  function set(open) { li.classList.toggle('open', open); btn.setAttribute('aria-expanded', open ? 'true' : 'false'); }
  btn.addEventListener('click', function (e) { e.stopPropagation(); set(!li.classList.contains('open')); });
  document.addEventListener('click', function (e) { if (!li.contains(e.target)) set(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && li.classList.contains('open')) { set(false); btn.focus(); } });
  li.addEventListener('focusout', function (e) { if (!li.contains(e.relatedTarget)) set(false); });
})();

/* ---------- reveal once ---------- */
(function () {
  var els = document.querySelectorAll('.rv');
  if (REDUCE || !('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); }); return; }
  var revealObs = new IntersectionObserver(function (es) {
    es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); revealObs.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -6% 0px' });
  els.forEach(function (e) { revealObs.observe(e); });
  setTimeout(function () { els.forEach(function (e) { e.classList.add('in'); }); }, 3500);
})();

/* ---------- home: service index drives the viewer ---------- */
(function () {
  var rows = document.querySelectorAll('.svc-row'), slides = document.querySelectorAll('.viewer .slide');
  if (!rows.length || !slides.length) return;
  function show(i) {
    rows.forEach(function (r, k) { r.classList.toggle('on', k === i); });
    slides.forEach(function (s, k) { s.classList.toggle('on', k === i); });
  }
  rows.forEach(function (r, i) { r.addEventListener('mouseenter', function () { show(i); }); r.addEventListener('focus', function () { show(i); }); });
  show(0);
})();

/* ---------- request form: live service call price for the town ---------- */
(function () {
  var sel = document.getElementById('r-town'), out = document.getElementById('r-town-price');
  if (!sel || !out) return;
  sel.addEventListener('change', function () {
    var v = sel.value, b = out.querySelector('b'), t = out.querySelector('span');
    if (!v) { out.hidden = true; return; }
    out.hidden = false;
    if (v === 'Greenfield') { t.textContent = 'Service call in Greenfield'; b.textContent = 'Free'; }
    else if (v === 'Outside Franklin County') { t.textContent = 'Outside Franklin County: quoted case by case'; b.textContent = 'From $65'; }
    else { t.textContent = 'Service call in ' + v; b.textContent = '$45'; }
  });
})();

/* ---------- shared form helpers (live logic) ---------- */
async function ppcSend(payload) {
  if (PREVIEW) { await new Promise(function (r) { setTimeout(r, 700); }); return; }
  var res = await fetch('https://api.web3forms.com/submit', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(Object.assign({ access_key: WEB3FORMS_KEY, from_name: 'Precision PC Website' }, payload))
  });
  var data = await res.json();
  if (!data.success) throw new Error(data.message || 'failed');
}
var PPC_FAIL = 'That didn\'t go through. Check your connection and try again, or email precisionpcma@gmail.com.';
function ppcPreviewNote(box) {
  if (!PREVIEW || !box || box.querySelector('.preview-note')) return;
  var n = document.createElement('span'); n.className = 'preview-note';
  n.textContent = 'Preview only: nothing was sent. On the live site this emails Ben.'; box.appendChild(n);
}

/* ---------- service request form (home) — live logic ---------- */
(function () {
  var form = document.getElementById('request-form');
  if (!form) return;
  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    var v = function (id) { return document.getElementById(id).value.trim(); };
    var err = document.getElementById('r-err'), btn = document.getElementById('r-btn');
    var show = function (m) { err.textContent = m; err.style.display = 'block'; };
    err.style.display = 'none';
    var name = v('r-name'), phone = v('r-phone'), email = v('r-email'), town = v('r-town'), device = v('r-device'), msg = v('r-msg');
    if (!name) { show('Add your name so we know who to reach.'); return; }
    if (phone.replace(/\D/g, '').length < 10) { show('Enter a 10-digit phone number, including area code.'); return; }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { show('That email address doesn\'t look right. Check it, or leave it blank.'); return; }
    if (!town) { show('Choose your town so we can tell you the service call price.'); return; }
    if (!msg) { show('Tell us a little about what\'s going on.'); return; }
    if (document.getElementById('r-bot').value) return;
    btn.disabled = true; btn.textContent = 'Sending…';
    try {
      await ppcSend({ subject: 'New Precision PC request from ' + name + ' (' + town + ')', name: name, phone: phone, email: email || '(none)', town: town, computer: device || '(not given)', message: msg });
      form.style.display = 'none';
      var sent = document.getElementById('r-sent'); sent.style.display = 'block'; ppcPreviewNote(sent);
      document.getElementById('r-sent-title').focus();
    } catch (x) { show(PPC_FAIL); btn.disabled = false; btn.textContent = 'Send request'; }
  });
})();

/* ---------- custom build planner (v8): 5 steps, follow-up questions, full build specification email ---------- */
(function () {
  var form = document.getElementById('quiz');
  if (!form) return;
  var stage = document.getElementById('q-stage'), err = document.getElementById('q-err');
  var back = document.getElementById('q-back'), next = document.getElementById('q-next'), stepLbl = document.getElementById('q-step');
  var pads = form.querySelectorAll('.qpads li');
  var reduce = REDUCE;
  var A = {};          // answers: arrays for choices, strings for text
  var step = 0, N = 5;
  var STEPS = ['Your uses', 'Performance and budget', 'Your ideal PC', 'Setup and future', 'Review and send'];

  /* ---- helpers ---- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function v(id) { var x = A[id]; return Array.isArray(x) ? x : (x ? [x] : []); }
  function has(id, val) { return v(id).indexOf(val) > -1; }
  function any(id) { return v(id).length > 0 && v(id).join('').trim() !== ''; }
  function txt(id) { return (typeof A[id] === 'string' ? A[id] : '').trim(); }
  function uses(u) { return has('uses', u); }
  var EXCL = /^(Not sure|No preference|None|Your recommendation|Recommend for me)/;
  function ico(n) { return '<span class="ico-tile"><svg class="ico" aria-hidden="true"><use href="#i-' + n + '"/></svg></span>'; }

  /* ---- the questions ----
     t: cards | chips | text | area | money. single: pick one. max: pick up to n. when: show only if true.
     sec: section number in the email. lbl: label in the email and summary. */
  var Q = {
    uses: { t: 'cards', sec: 2, lbl: 'Uses', opts: [
      ['Gaming', 'game', 'Games you play, at the resolution you want'], ['Video editing', 'video', 'Premiere, Resolve, After Effects'],
      ['Photo editing', 'photo', 'Lightroom, Photoshop'], ['3D modeling and rendering', 'cube', 'Blender, Cinema 4D, Maya'],
      ['CAD and engineering', 'cad', 'SolidWorks, AutoCAD, Fusion'], ['Programming and development', 'code', 'Code, builds, virtual machines'],
      ['AI on your own PC', 'ai', 'Local LLMs and image generation'], ['Music production', 'music', 'FL Studio, Ableton, Pro Tools'],
      ['Business work', 'briefcase', 'Your business software and tasks'], ['Everyday use', 'school', 'Browsing, Office, school, email'],
      ['Something else', 'plus', 'Tell us in a few words']] },
    uses_other: { t: 'text', sec: 2, lbl: 'Something else', ph: 'For example: streaming, flight sims, home server', when: function () { return uses('Something else'); } },
    main_use: { t: 'chips', single: 1, sec: 2, lbl: 'Main use', when: function () { return v('uses').length > 1; }, opts: function () { return v('uses').concat(['Equal mix']); } },
    // gaming
    g_games: { t: 'area', sec: 3, lbl: 'Games', grp: 'Gaming', ph: 'For example: Fortnite, Cyberpunk 2077, Microsoft Flight Simulator', when: function () { return uses('Gaming'); } },
    g_res: { t: 'chips', single: 1, sec: 4, lbl: 'Gaming resolution', grp: 'Gaming', opts: ['1080p', '1440p', '4K', 'Ultrawide', 'Not sure'], when: function () { return uses('Gaming'); } },
    g_fps: { t: 'chips', single: 1, sec: 4, lbl: 'Gaming frame rate goal', grp: 'Gaming', opts: ['Smooth 60 fps', 'High refresh, 120 to 165 fps', 'Competitive, 240 fps or more', 'Not sure'], when: function () { return uses('Gaming'); } },
    g_set: { t: 'chips', single: 1, sec: 4, lbl: 'Gaming graphics settings', grp: 'Gaming', opts: ['High or ultra', 'Medium is fine', 'Not sure'], when: function () { return uses('Gaming'); } },
    g_also: { t: 'chips', sec: 3, lbl: 'Also does while gaming', grp: 'Gaming', opts: ['Streams', 'Records gameplay', 'VR', 'None of these'], when: function () { return uses('Gaming'); } },
    // video
    v_sw: { t: 'chips', sec: 3, lbl: 'Video software', grp: 'Video editing', opts: ['Premiere Pro', 'DaVinci Resolve', 'After Effects', 'CapCut', 'Other', 'Not sure'], when: function () { return uses('Video editing'); } },
    v_sw_other: { t: 'text', sec: 3, lbl: 'Other video software', grp: 'Video editing', ph: 'Which one?', when: function () { return uses('Video editing') && has('v_sw', 'Other'); } },
    v_foot: { t: 'chips', single: 1, sec: 4, lbl: 'Video footage', grp: 'Video editing', opts: ['1080p', '4K', '6K or more, or RAW', 'Not sure'], when: function () { return uses('Video editing'); } },
    v_cam: { t: 'text', sec: 4, lbl: 'Camera or footage type', grp: 'Video editing', opt: 1, ph: 'For example: iPhone, Sony a7 IV, GoPro, drone, screen recordings', when: function () { return uses('Video editing'); } },
    // photo
    p_sw: { t: 'chips', sec: 3, lbl: 'Photo software', grp: 'Photo editing', opts: ['Lightroom Classic', 'Photoshop', 'Capture One', 'Affinity Photo', 'Other', 'Not sure'], when: function () { return uses('Photo editing'); } },
    p_vol: { t: 'chips', single: 1, sec: 4, lbl: 'Typical photo job', grp: 'Photo editing', opts: ['A few photos at a time', 'Hundreds per shoot', 'Thousands per shoot', 'Big panoramas or many layers', 'Not sure'], when: function () { return uses('Photo editing'); } },
    // 3D
    r_sw: { t: 'chips', sec: 3, lbl: '3D software', grp: '3D modeling and rendering', opts: ['Blender', 'Cinema 4D', 'Maya', '3ds Max', 'ZBrush', 'Unreal or Unity', 'Other', 'Not sure'], when: function () { return uses('3D modeling and rendering'); } },
    r_rend: { t: 'chips', single: 1, sec: 4, lbl: '3D rendering', grp: '3D modeling and rendering', opts: ['On the graphics card (Cycles, Octane, Redshift)', 'On the processor', 'Mostly modeling, little rendering', 'Not sure'], when: function () { return uses('3D modeling and rendering'); } },
    // CAD
    c_sw: { t: 'chips', sec: 3, lbl: 'CAD software', grp: 'CAD and engineering', opts: ['SolidWorks', 'AutoCAD', 'Fusion', 'Revit', 'Inventor', 'Rhino', 'Other', 'Not sure'], when: function () { return uses('CAD and engineering'); } },
    c_work: { t: 'chips', sec: 4, lbl: 'CAD work', grp: 'CAD and engineering', opts: ['Part modeling', 'Large assemblies', 'Simulation', 'Rendering', 'Not sure'], when: function () { return uses('CAD and engineering'); } },
    c_cert: { t: 'chips', single: 1, sec: 4, lbl: 'Certified graphics card required', grp: 'CAD and engineering', opts: ['Yes, my employer or school requires one', 'No', 'Not sure'], when: function () { return uses('CAD and engineering'); } },
    // programming
    d_kind: { t: 'chips', sec: 3, lbl: 'Development work', grp: 'Programming and development', opts: ['Web', 'Apps', 'Game development', 'Data science', 'Virtual machines or containers', 'Not sure'], when: function () { return uses('Programming and development'); } },
    d_tools: { t: 'text', sec: 3, lbl: 'Development tools', grp: 'Programming and development', opt: 1, ph: 'For example: Visual Studio, Docker, Android Studio, Unreal', when: function () { return uses('Programming and development'); } },
    // AI
    a_kind: { t: 'chips', sec: 3, lbl: 'AI work', grp: 'AI on your own PC', opts: ['Chat with local LLMs', 'Image generation', 'Video generation', 'Training or fine-tuning', 'Not sure'], when: function () { return uses('AI on your own PC'); } },
    a_size: { t: 'chips', single: 1, sec: 4, lbl: 'AI model size', grp: 'AI on your own PC', opts: ['Small, 7 to 8B', 'Medium, 13 to 34B', 'Large, 70B or more', 'Not sure'], when: function () { return uses('AI on your own PC'); } },
    a_tools: { t: 'text', sec: 3, lbl: 'AI tools', grp: 'AI on your own PC', opt: 1, ph: 'For example: Ollama, LM Studio, ComfyUI, Stable Diffusion', when: function () { return uses('AI on your own PC'); } },
    // music
    m_daw: { t: 'chips', sec: 3, lbl: 'Music software', grp: 'Music production', opts: ['FL Studio', 'Ableton Live', 'Pro Tools', 'Cubase', 'Reaper', 'Other', 'Not sure'], when: function () { return uses('Music production'); } },
    m_load: { t: 'chips', single: 1, sec: 4, lbl: 'Music project size', grp: 'Music production', opts: ['Small projects', 'Lots of plugins and tracks', 'Big orchestral libraries', 'Not sure'], when: function () { return uses('Music production'); } },
    m_iface: { t: 'text', sec: 8, lbl: 'Audio interface', grp: 'Music production', opt: 1, ph: 'Model, if you have one', when: function () { return uses('Music production'); } },
    // business / everyday / other
    b_what: { t: 'area', sec: 3, lbl: 'Business software and tasks', grp: 'Business work', ph: 'For example: QuickBooks, large Excel files, Teams, client video calls', when: function () { return uses('Business work'); } },
    e_heavy: { t: 'chips', sec: 3, lbl: 'Everyday load', grp: 'Everyday use', opts: ['Lots of browser tabs', 'Video calls', 'Two or more monitors', 'Light use only', 'Not sure'], when: function () { return uses('Everyday use'); } },
    other_apps: { t: 'text', sec: 3, lbl: 'Other programs', opt: 1, ph: 'Anything else it needs to run', when: function () { return v('uses').length > 0; } },

    // step 2
    budget: { t: 'cards', single: 1, sec: 5, lbl: 'Parts budget', opts: [['Under $800', '', ''], ['$800 to $1,200', '', ''], ['$1,200 to $1,800', '', ''], ['$1,800 to $2,500', '', ''], ['$2,500 or more', '', ''], ['Not sure, recommend one', '', '']] },
    budget_max: { t: 'money', sec: 5, lbl: 'Most they\'d spend on parts', opt: 1, ph: 'For example: 1,500' },
    multi: { t: 'chips', single: 1, sec: 4, lbl: 'Multitasking', opts: ['One thing at a time', 'A few apps plus a browser', 'Lots at once, like a game, stream and browser', 'Not sure'] },
    flex: { t: 'chips', single: 1, sec: 5, lbl: 'Budget flexibility', opts: ['Firm', 'A little flexible', 'Flexible for the right upgrade', 'Not sure'] },
    level: { t: 'chips', single: 1, sec: 4, lbl: 'Performance level', opts: ['Solid for everyday work', 'High performance', 'As fast as the budget allows', 'Not sure'] },
    prio: { t: 'chips', max: 2, sec: 6, lbl: 'Top priorities', opts: ['Performance', 'Value', 'Reliability', 'Quiet', 'Longevity'] },
    life: { t: 'chips', single: 1, sec: 11, lbl: 'How long they want it to last', opts: ['About 3 years', 'About 5 years', '7 years or more', 'Not sure'] },
    win: { t: 'chips', single: 1, sec: 5, lbl: 'Windows license', opts: ['I have one', 'I need one', 'Not sure'] },
    periph: { t: 'chips', sec: 8, lbl: 'Also needs', opts: ['Monitor', 'Keyboard and mouse', 'Headset or speakers', 'Webcam or microphone', 'None', 'Not sure'] },
    periph_in: { t: 'chips', single: 1, sec: 5, lbl: 'Peripherals in the budget', opts: ['Yes, inside the budget above', 'No, separate', 'Not sure'], when: function () { return v('periph').some(function (x) { return !EXCL.test(x); }); } },

    // step 3
    style: { t: 'look', single: 1, sec: 7, lbl: 'Overall look', opts: [['Clean and minimal', 'min'], ['Gaming showcase', 'show'], ['Stealth, all black', 'stealth'], ['White and bright', 'white'], ['Not sure', 'none']] },
    color: { t: 'chips', sec: 7, lbl: 'Color', opts: [['Black', '#111'], ['White', '#f2f2f2'], ['Gray', '#8a8d93'], ['Pink', '#f4a7c3'], ['Blue', '#3d7bf0'], ['Green', '#3fae6a'], ['Red', '#d93a3a'], ['Purple', '#8b5cf6'], ['No preference', '']] },
    light: { t: 'chips', single: 1, sec: 7, lbl: 'Lighting', opts: ['No lights', 'One color', 'Full RGB', 'Not sure'] },
    light_c: { t: 'chips', single: 1, sec: 7, lbl: 'Light color', opt: 1, opts: [['Orange', '#ff5818'], ['White', '#f4f1ea'], ['Red', '#ff2d3a'], ['Pink', '#ff5fa8'], ['Purple', '#9b5cff'], ['Blue', '#3d8bff'], ['Cyan', '#2fd6e8'], ['Green', '#2fd47a'], ['Match the case', '']], when: function () { return has('light', 'One color'); } },
    glass: { t: 'chips', single: 1, sec: 7, lbl: 'Glass side panel', opts: ['Yes, show the parts', 'No, solid panel', 'Not sure'] },
    size: { t: 'chips', single: 1, sec: 7, lbl: 'Case size', opts: ['Full tower', 'Mid tower', 'Compact', 'Your recommendation'] },
    spot: { t: 'chips', single: 1, sec: 7, lbl: 'Where it will sit', opts: ['On the desk', 'Under the desk', 'In a cabinet or shelf', 'Not sure'] },
    space: { t: 'text', sec: 7, lbl: 'Space limits', ph: 'For example: shelf is 18 in tall, 9 in wide, 20 in deep', when: function () { return has('size', 'Compact') || has('spot', 'In a cabinet or shelf'); } },
    noise: { t: 'chips', single: 1, sec: 7, lbl: 'Noise', opts: ['Quiet matters a lot', 'Normal is fine', 'Fan noise doesn\'t bother me', 'Not sure'] },
    noise_why: { t: 'chips', sec: 7, lbl: 'Why quiet matters', opt: 1, opts: ['Bedroom or living room', 'Recording or streaming with a microphone', 'Shared office', 'Just like it quiet'], when: function () { return has('noise', 'Quiet matters a lot') || has('prio', 'Quiet'); } },
    cool: { t: 'chips', single: 1, sec: 7, lbl: 'Cooling', opts: ['Air cooler', 'Liquid cooler', 'Your recommendation'] },
    refs: { t: 'area', sec: 7, lbl: 'Builds or cases they like', opt: 1, ph: 'Paste links to builds, cases or pictures you like. You can also email pictures to precisionpcma@gmail.com.' },

    // step 4
    mon_n: { t: 'chips', single: 1, sec: 8, lbl: 'Monitors', opts: ['1', '2', '3 or more', 'Not sure'] },
    mon_res: { t: 'chips', single: 1, sec: 8, lbl: 'Main monitor resolution', opts: ['1080p', '1440p', '4K', 'Ultrawide', 'Not sure'], when: function () { return !uses('Gaming'); } },
    mon_hz: { t: 'chips', single: 1, sec: 8, lbl: 'Main monitor refresh rate', opts: ['60 Hz', '120 to 165 Hz', '240 Hz or more', 'Not sure'] },
    mon_have: { t: 'chips', single: 1, sec: 8, lbl: 'Monitor status', opts: ['I have them', 'Buying new', 'Some of each', 'Not sure'] },
    mon_model: { t: 'text', sec: 8, lbl: 'Monitor models', opt: 1, ph: 'If you know them, for example: LG 27GP850 (1440p, 165 Hz)', when: function () { return has('mon_have', 'I have them') || has('mon_have', 'Some of each'); } },
    reuse: { t: 'chips', single: 1, sec: 10, lbl: 'Reusing parts', opts: ['Yes', 'No, all new', 'Not sure'] },
    reuse_parts: { t: 'chips', sec: 10, lbl: 'Parts to reuse', opts: ['Graphics card', 'Storage drives', 'Case', 'Power supply', 'Memory', 'CPU cooler', 'Fans', 'Other'], when: function () { return has('reuse', 'Yes'); } },
    reuse_models: { t: 'area', sec: 10, lbl: 'Reused part models', ph: 'Model numbers if you know them, for example: RTX 3070, Samsung 980 Pro 1 TB, Corsair RM750. If not, describe them or say what PC they came from.', when: function () { return has('reuse', 'Yes'); } },
    net: { t: 'chips', sec: 9, lbl: 'Internet and wireless', opts: ['Wi-Fi', 'Bluetooth', 'Wired ethernet is fine', 'Not sure'] },
    ports: { t: 'chips', sec: 9, lbl: 'Ports and drives', opts: ['Front USB-C', 'Lots of USB ports', 'Thunderbolt', 'SD card reader', 'Disc drive (DVD or Blu-ray)', 'None of these', 'Not sure'] },
    store: { t: 'chips', single: 1, sec: 9, lbl: 'Storage needed', opts: ['1 TB', '2 TB', '4 TB or more', 'Not sure'] },
    gear: { t: 'text', sec: 8, lbl: 'Special gear', opt: 1, ph: 'For example: VR headset, capture card, drawing tablet, racing wheel, printer' },
    upg: { t: 'chips', single: 1, sec: 11, lbl: 'Upgrades later', opts: ['Yes, leave room to upgrade', 'Probably not', 'Not sure'] },
    upg_what: { t: 'chips', sec: 11, lbl: 'Likely upgrades', opt: 1, opts: ['Graphics card', 'More memory', 'More storage', 'Faster processor', 'Not sure'], when: function () { return has('upg', 'Yes, leave room to upgrade'); } },

    // step 5
    name: { t: 'text', sec: 1, lbl: 'Name', auto: 'name' },
    email: { t: 'text', sec: 1, lbl: 'Email', auto: 'email', type: 'email', ph: 'you@example.com' },
    phone: { t: 'text', sec: 1, lbl: 'Phone', auto: 'tel', type: 'tel', opt: 1 },
    reach: { t: 'chips', sec: 1, lbl: 'Best way to reach them', opts: ['Email', 'Text', 'Phone call'] },
    biz: { t: 'text', sec: 1, lbl: 'Business name', auto: 'organization', opt: 1 },
    musts: { t: 'area', sec: 12, lbl: 'Must-haves or deal-breakers', opt: 1, ph: 'For example: must fit under my desk, no glass, has to be ready by March 1' },
    notes: { t: 'area', sec: 12, lbl: 'Anything else', opt: 1, ph: 'Anything else you want us to know' }
  };
  A.reach = ['Email'];

  /* steps: blocks of questions. Blocks with a heading group follow-ups under each use. */
  var LAYOUT = [
    [{ h: 'What will you use it for?', p: 'Pick everything that applies. A few quick follow-ups appear for each one.', q: ['uses', 'uses_other', 'main_use'] },
     { g: 'Gaming', q: ['g_games', 'g_res', 'g_fps', 'g_set', 'g_also'] },
     { g: 'Video editing', q: ['v_sw', 'v_sw_other', 'v_foot', 'v_cam'] },
     { g: 'Photo editing', q: ['p_sw', 'p_vol'] },
     { g: '3D modeling and rendering', q: ['r_sw', 'r_rend'] },
     { g: 'CAD and engineering', q: ['c_sw', 'c_work', 'c_cert'] },
     { g: 'Programming and development', q: ['d_kind', 'd_tools'] },
     { g: 'AI on your own PC', q: ['a_kind', 'a_size', 'a_tools'] },
     { g: 'Music production', q: ['m_daw', 'm_load', 'm_iface'] },
     { g: 'Business work', q: ['b_what'] },
     { g: 'Everyday use', q: ['e_heavy'] },
     { q: ['other_apps'] }],
    [{ h: 'Performance and budget', p: 'Parts only. Build labor is listed separately on your build sheet.', q: ['budget', 'budget_max', 'flex', 'level', 'multi', 'prio', 'life', 'win', 'periph', 'periph_in'] }],
    [{ h: 'Your ideal PC', p: 'All optional. Pick what you like, or leave it to us.', q: ['style', 'color', 'light', 'light_c', 'glass', 'size', 'spot', 'space', 'noise', 'noise_why', 'cool', 'refs'] }],
    [{ h: 'Setup and future', p: 'Model numbers help if you know them, but they\'re never required.', q: ['mon_n', 'mon_res', 'mon_hz', 'mon_have', 'mon_model', 'reuse', 'reuse_parts', 'reuse_models', 'net', 'ports', 'store', 'gear', 'upg', 'upg_what'] }],
    [{ review: 1 }]
  ];
  // question text shown in the form (the email uses lbl)
  var ASK = {
    uses_other: 'What else will it do?', main_use: 'Which one matters most?',
    g_games: 'Which games?', g_res: 'What resolution will you play at?', g_fps: 'What frame rate are you after?', g_set: 'Graphics settings', g_also: 'Do you also…',
    v_sw: 'Which editing software?', v_sw_other: 'Other software', v_foot: 'What footage do you edit?', v_cam: 'Camera or footage type',
    p_sw: 'Which photo software?', p_vol: 'A typical job', r_sw: 'Which 3D software?', r_rend: 'How do you render?',
    c_sw: 'Which CAD software?', c_work: 'What kind of work?', c_cert: 'Does your employer or school require a certified graphics card?',
    d_kind: 'What kind of development?', d_tools: 'Main tools', a_kind: 'What will you run?', a_size: 'How big are the models?', a_tools: 'Tools you use',
    m_daw: 'Which music software?', m_load: 'How big do projects get?', m_iface: 'Audio interface', b_what: 'What software and tasks?', e_heavy: 'Anything heavier than browsing?',
    other_apps: 'Any other programs it needs to run?',
    budget: 'Parts budget', budget_max: 'Most you\'d spend on parts', flex: 'How flexible is that?', level: 'How fast does it need to be?',
    prio: 'What matters most?', multi: 'How much do you run at once?', mon_hz: 'Main monitor refresh rate', life: 'How long do you want it to last?', win: 'Windows license', periph: 'Do you also need…', periph_in: 'Are those inside the budget above?',
    style: 'Overall look', color: 'Color', light: 'Lighting', light_c: 'Which light color?', glass: 'Glass side panel?', size: 'Case size', spot: 'Where will it sit?',
    space: 'How much room is there?', noise: 'How much does noise matter?', noise_why: 'Where will it be?', cool: 'Cooling', refs: 'Builds or cases you like',
    mon_n: 'How many monitors?', mon_res: 'Main monitor resolution', mon_have: 'Do you have the monitors?', mon_model: 'Monitor models',
    reuse: 'Reusing any parts from an old PC?', reuse_parts: 'Which parts?', reuse_models: 'What are they?', net: 'Internet and wireless', ports: 'Ports and drives',
    store: 'How much storage?', gear: 'Any special gear to connect?', upg: 'Planning upgrades later?', upg_what: 'What might you add?',
    name: 'Name', email: 'Email', phone: 'Phone', reach: 'Best way to reach you', biz: 'Business name', musts: 'Must-haves or deal-breakers', notes: 'Anything else?'
  };
  var HELP = {
    g_res: 'Not sure? Pick "Not sure" and tell us your monitor model in step 4.',
    g_fps: 'Higher frame rates need a faster graphics card and a monitor that can show them.',
    a_size: 'Model size decides how much graphics memory you need. Not sure? Tell us the tools or models you use.',
    c_cert: 'Some companies and schools require a card from the software maker\'s tested list.',
    budget_max: 'Helps us know whether a worthwhile upgrade is an option.',
    mon_hz: 'It\'s on the box or in the monitor\'s settings, like 60 Hz or 144 Hz.',
    reuse: 'Recent parts from an old PC can save money. We\'ll check whether they fit and are worth keeping.',
    cool: 'Liquid coolers look clean and run cool. Air coolers have no pump to wear out. Not sure? We\'ll pick.',
    glass: 'A glass side shows the parts and lighting. A solid panel is plainer and a little quieter.'
  };
  var HINT = { prio: 'Pick up to 2.', budget_max: 'Optional', color: 'Pick any.', g_also: '', ports: 'Pick any.' };

  function help(id) { return HELP[id] ? '<p class="qhelp">' + esc(HELP[id]) + '</p>' : ''; }
  function shown(id) { var q = Q[id]; return !q.when || q.when(); }
  function opts(q) { return typeof q.opts === 'function' ? q.opts() : q.opts; }

  /* ---- rendering ---- */
  function field(id) {
    var q = Q[id], label = ASK[id] || q.lbl, val = A[id], h = HINT[id] ? ' <small>(' + HINT[id].replace(/\.$/, '').toLowerCase() + ')</small>' : (q.opt ? ' <small>(optional)</small>' : '');
    var body = '';
    if (q.t === 'cards') {
      body = '<div class="qrows' + (id === 'budget' ? ' bud' : '') + '" role="group" aria-label="' + esc(label) + '">' + opts(q).map(function (o) {
        var sel = has(id, o[0]);
        return '<label class="qrow' + (sel ? ' sel' : '') + (q.single ? ' one' : '') + '"><input type="checkbox" name="' + id + '" value="' + esc(o[0]) + '"' + (sel ? ' checked' : '') + ' /><span class="qm" aria-hidden="true"></span><span class="qc-t">' + esc(o[0]) + '</span>' + (o[2] ? '<span class="qc-h">' + esc(o[2]) + '</span>' : '') + '</label>';
      }).join('') + '</div>';
      return '<div class="qq" data-q="' + id + '">' + (id === 'uses' ? '' : '<h3 class="qsub">' + esc(label) + h + '</h3>' + help(id)) + body + '</div>';
    }
    if (q.t === 'look') {
      body = '<div class="qlooks" role="group" aria-label="' + esc(label) + '">' + opts(q).map(function (o) {
        var sel = has(id, o[0]);
        return '<label class="qlook' + (sel ? ' sel' : '') + '" data-look="' + o[1] + '"><input type="checkbox" name="' + id + '" value="' + esc(o[0]) + '"' + (sel ? ' checked' : '') + ' /><span class="lk" aria-hidden="true"><i></i><b></b><b></b><b></b></span><span class="qc-t">' + esc(o[0]) + '</span></label>';
      }).join('') + '</div>';
    } else if (q.t === 'chips') {
      body = '<div class="qchips" role="group" aria-label="' + esc(label) + '">' + opts(q).map(function (o) {
        var vv = Array.isArray(o) ? o[0] : o, sw = Array.isArray(o) && o[1] ? '<i class="sw" style="background:' + o[1] + '"></i>' : '', sel = has(id, vv);
        return '<label class="' + (sel ? 'sel' : '') + '"><input type="checkbox" name="' + id + '" value="' + esc(vv) + '"' + (sel ? ' checked' : '') + ' />' + sw + '<span>' + esc(vv) + '</span></label>';
      }).join('') + '</div>';
    } else {
      var tag = q.t === 'area' ? 'textarea' : 'input';
      var attrs = ' id="q-' + id + '" data-k="' + id + '"' + (q.ph ? ' placeholder="' + esc(q.ph) + '"' : '') + (q.auto ? ' autocomplete="' + q.auto + '"' : '');
      if (q.t === 'money') body = '<div class="qmoney"><span aria-hidden="true">$</span><input' + attrs + ' inputmode="numeric" value="' + esc(val) + '" /></div>';
      else if (tag === 'textarea') body = '<textarea' + attrs + ' rows="3">' + esc(val) + '</textarea>';
      else body = '<input' + attrs + ' type="' + (q.type || 'text') + '" value="' + esc(val) + '" />';
      return '<div class="qq field" data-q="' + id + '"><label for="q-' + id + '">' + esc(label) + h + '</label>' + help(id) + body + '</div>';
    }
    return '<div class="qq" data-q="' + id + '"><h3 class="qsub">' + esc(label) + h + '</h3>' + help(id) + body + '</div>';
  }
  function screen(i) {
    if (LAYOUT[i][0].review) return review();
    return LAYOUT[i].map(function (b) {
      var head = b.h ? '<h2 class="qh">' + esc(b.h) + '</h2>' + (b.p ? '<p class="qp">' + esc(b.p) + '</p>' : '') : '';
      var inner = b.q.map(field).join('');
      if (b.g) return '<section class="qfollow" data-grp="' + esc(b.g) + '"><p class="qf-h">' + esc(b.g) + ': a few more questions</p>' + inner + '</section>';
      return head + inner;
    }).join('');
  }
  function sync() {
    // show or hide follow-ups without re-rendering what the customer is typing in
    stage.querySelectorAll('[data-q]').forEach(function (el) {
      var on = shown(el.dataset.q);
      if (on && el.hidden) { el.hidden = false; el.classList.add('qreveal'); }
      if (!on) el.hidden = true;
    });
    stage.querySelectorAll('.qfollow').forEach(function (el) {
      var on = uses(el.dataset.grp);
      if (on && el.hidden) { el.hidden = false; el.classList.add('qreveal'); }
      if (!on) el.hidden = true;
    });
    // main_use options follow the chosen uses
    var mu = stage.querySelector('[data-q="main_use"]');
    if (mu && !mu.hidden) {
      var want = opts(Q.main_use).join('|'), have = Array.prototype.map.call(mu.querySelectorAll('input'), function (x) { return x.value; }).join('|');
      if (want !== have) { A.main_use = v('main_use').filter(function (x) { return opts(Q.main_use).indexOf(x) > -1; }); mu.outerHTML = field('main_use'); }
    }
  }

  /* ---- summary, hints, review ---- */
  function answer(id) {
    var q = Q[id], x = v(id).filter(function (s) { return String(s).trim(); });
    if (!x.length) return '';
    if (q.t === 'money') return '$' + x[0].replace(/^\$/, '');
    if (id === 'light_c' && x[0] === 'Match the case') return 'Match the case';
    return x.join(', ');
  }
  function missing() {
    var m = [];
    function need(cond, msg, s, note) { if (cond) m.push([msg, s, note]); }
    need(uses('Gaming') && !txt('g_games'), 'Which games you play helps us size the graphics card.', 0, 'Games not listed.');
    need(uses('Gaming') && !any('g_res'), 'Your gaming resolution (1080p, 1440p or 4K) matters more than anything else for the graphics card.', 0, 'Gaming resolution not given.');
    need(uses('Video editing') && !any('v_sw'), 'Which editing software you use changes which parts matter most.', 0, 'Video software not given.');
    need(uses('Video editing') && !any('v_foot'), 'The footage you edit (1080p, 4K, RAW) helps us size the processor, memory and storage.', 0, 'Footage resolution or type not given.');
    need(uses('Photo editing') && !any('p_sw'), 'Which photo software you use helps us pick the processor.', 0, 'Photo software not given.');
    need(uses('3D modeling and rendering') && !any('r_sw'), 'Which 3D software you use tells us whether to favor the processor or the graphics card.', 0, '3D software not given.');
    need(uses('CAD and engineering') && !any('c_sw'), 'Which CAD software you use matters, since some only support certain graphics cards.', 0, 'CAD software not given.');
    need(uses('AI on your own PC') && !any('a_size'), 'The size of the AI models you want to run decides how much video memory you need.', 0, 'AI model size not given.');
    need(uses('Music production') && !any('m_daw'), 'Which music software you use helps us plan around it.', 0, 'Music software not given.');
    need(uses('Business work') && !txt('b_what'), 'A few words about your business software helps us size the build.', 0, 'Business software and tasks not described.');
    need(uses('Something else') && !txt('uses_other'), 'Tell us what else it will do.', 0, '"Something else" use not described.');
    need(has('size', 'Compact') && !txt('space'), 'If space is tight, a rough size of the spot it goes in saves a back-and-forth.', 2, 'Compact case picked, but no space limits given.');
    need(has('spot', 'In a cabinet or shelf') && !has('size', 'Compact') && !txt('space'), 'A cabinet or shelf can trap heat. The space\'s size helps us pick the case and cooling.', 2, 'Cabinet or shelf, but no dimensions given.');
    need(has('reuse', 'Yes') && !any('reuse_parts'), 'Tell us which parts you want to reuse.', 3, 'Reusing parts, but which ones is not given.');
    need(has('reuse', 'Yes') && any('reuse_parts') && !txt('reuse_models'), 'Model numbers or a description of the parts you\'re reusing help us check they\'ll work.', 3, 'Reused part models not given.');
    need(uses('Gaming') && !any('mon_hz') && !has('g_fps', 'Smooth 60 fps'), 'Your monitor\'s refresh rate tells us how many frames per second are worth paying for.', 3, 'Gaming, but monitor refresh rate not given.');
    need(!any('mon_n'), 'How many monitors you\'ll connect helps us check the ports.', 3, 'Number of monitors not given.');
    need(!any('win'), 'Let us know whether you already have a Windows license.', 1, 'Windows license status not given.');
    need(!any('flex') && !txt('budget_max'), 'How flexible your budget is helps us know whether to suggest worthwhile upgrades.', 1, 'Budget flexibility and maximum not given.');
    return m;
  }
  function rowsFor(i) {
    var out = [];
    LAYOUT[i].forEach(function (b) { if (b.q) b.q.forEach(function (id) { if (shown(id) && (!Q[id].grp || uses(Q[id].grp))) out.push(id); }); });
    return out;
  }
  function review() {
    var hints = missing();
    var h = '<h2 class="qh">Review and send</h2><p class="qp">Check your answers, then tell us where to send your build sheet.</p>';
    if (hints.length) h += '<div class="qhint" role="note"><p><b>A few things that would help</b> (all optional)</p><ul>' + hints.map(function (x) { return '<li>' + esc(x[0]) + ' <button type="button" class="link qedit" data-go="' + x[1] + '">Add it</button></li>'; }).join('') + '</ul></div>';
    for (var i = 0; i < 4; i++) {
      var ids = rowsFor(i);
      h += '<div class="qrev"><div class="qrev-h"><h3>' + STEPS[i] + '</h3><button type="button" class="link qedit" data-go="' + i + '">Edit</button></div><dl class="brief">' +
        ids.map(function (id) { var a = answer(id); return '<div><dt>' + esc(Q[id].lbl) + '</dt><dd' + (a ? '' : ' class="na"') + '>' + esc(a || 'Not answered') + '</dd></div>'; }).join('') + '</dl></div>';
    }
    h += '<h3 class="qsub" style="margin-top:28px">Where should we send your build sheet?</h3>' +
      '<div class="row">' + field('name') + field('email') + '</div><div class="row">' + field('phone') + field('biz') + '</div>' + field('reach') + field('musts') + field('notes') +
      '<p class="fine">Free, no obligation. Nothing is ordered until you approve your build sheet.</p>';
    return h;
  }

  /* ---- step flow ---- */
  function check() {
    if (step === 0) {
      if (!any('uses')) return 'Pick at least one thing this PC is for.';
      if (uses('Something else') && !txt('uses_other')) return 'Tell us what else it will do, in a few words.';
    }
    if (step === 1 && !any('budget')) return 'Choose a budget range, or "Not sure, recommend one".';
    if (step === 1 && txt('budget_max') && !/^\$?[\d,\s.]+k?$/i.test(txt('budget_max'))) return 'Enter the most you\'d spend as a number, like 1,500, or leave it blank.';
    if (step === 1 && txt('budget_max')) {
      var mx = parseFloat(txt('budget_max').replace(/[$,\s]/g, '')) * (/k$/i.test(txt('budget_max')) ? 1000 : 1);
      var lo = { '$800 to $1,200': 800, '$1,200 to $1,800': 1200, '$1,800 to $2,500': 1800, '$2,500 or more': 2500 }[v('budget')[0]];
      if (lo && mx < lo) return 'The most you\'d spend ($' + txt('budget_max').replace(/^\$/, '') + ') is below the range you picked (' + v('budget')[0] + '). Change one of them.';
    }
    if (step === 2) {
      var cols = v('color').filter(function (c) { return c !== 'No preference'; });
      if (has('style', 'Stealth, all black') && cols.some(function (c) { return c !== 'Black'; })) return 'Stealth means all black. Change the look or the color.';
      if (has('style', 'Stealth, all black') && (has('light', 'One color') || has('light', 'Full RGB'))) return 'Stealth means no lights. Change the look or the lighting.';
      if (has('style', 'White and bright') && cols.length && cols.indexOf('White') < 0) return 'You picked a white look but not white as a color. Change one of them.';
    }
    if (step === 3 && has('reuse', 'Yes') && !any('reuse_parts')) return 'Pick which parts you want to reuse, or change "Reusing parts" to Not sure.';
    if (step === 4) {
      if (!txt('name')) return 'Add your name.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(txt('email'))) return 'Enter a valid email so we can send your build sheet.';
      if (!any('reach')) return 'Choose the best way to reach you.';
      var ph = txt('phone').replace(/\D/g, '');
      if ((has('reach', 'Text') || has('reach', 'Phone call')) && ph.length < 10) return 'Add a 10-digit phone number so we can text or call you, or choose email.';
      if (ph && ph.length < 10) return 'Enter a 10-digit phone number, including area code, or leave it blank.';
    }
    return '';
  }
  function show(dir) {
    stage.innerHTML = '<div class="qscreen' + (reduce || !dir ? '' : (dir < 0 ? ' in-back' : ' in')) + '">' + screen(step) + '</div>';
    sync();
    stage.querySelectorAll('.qreveal').forEach(function (x) { x.classList.remove('qreveal'); });
    err.style.display = 'none';
    back.style.visibility = step ? 'visible' : 'hidden';
    next.textContent = step === N - 1 ? 'Send my build request' : step === N - 2 ? 'Review my answers' : 'Next';
    stepLbl.innerHTML = 'Step ' + (step + 1) + ' of ' + N + '<span class="qsn">: ' + STEPS[step] + '</span>';
    pads.forEach(function (p, i) { p.className = i < step ? 'done' : (i === step ? 'now' : ''); p.setAttribute('data-n', ['Uses', 'Budget', 'Look', 'Setup', 'Review'][i]); p.title = i < step ? 'Back to ' + STEPS[i] : STEPS[i]; });
  }
  function go(to) {
    if (to > step) { var m = check(); if (m) { err.textContent = m; err.style.display = 'block'; err.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); return; } }
    var d = to > step ? 1 : -1; step = to; show(d);
    var top = form.getBoundingClientRect().top; if (top < 0) form.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }
  stage.addEventListener('change', function (e) {
    var t = e.target; if (t.type !== 'checkbox' || !Q[t.name]) return;
    var q = Q[t.name], a = A[t.name] = v(t.name).slice(), i = a.indexOf(t.value);
    if (t.checked && i < 0) {
      if (q.max && a.length >= q.max) { t.checked = false; err.textContent = 'Pick up to ' + q.max + '. Unselect one to change it.'; err.style.display = 'block'; return; }
      a.push(t.value);
      stage.querySelectorAll('input[name="' + t.name + '"]').forEach(function (o) {
        if (o !== t && o.checked && (q.single || EXCL.test(t.value) || EXCL.test(o.value))) {
          o.checked = false; o.closest('label').classList.remove('sel');
          var k = a.indexOf(o.value); if (k >= 0) a.splice(k, 1);
        }
      });
    }
    if (!t.checked && i >= 0) a.splice(i, 1);
    t.closest('label').classList.toggle('sel', t.checked);
    err.style.display = 'none';
    sync();
  });
  stage.addEventListener('input', function (e) { var k = e.target.dataset && e.target.dataset.k; if (k) { A[k] = e.target.value.replace(/[<>]/g, ''); if (Q[k] && /budget_max/.test(k)) err.style.display = 'none'; } });
  stage.addEventListener('click', function (e) { var b = e.target.closest('.qedit'); if (b) go(+b.dataset.go); });
  back.addEventListener('click', function () { if (step) go(step - 1); });
  pads.forEach(function (p, i) { p.addEventListener('click', function () { if (i < step) go(i); }); });

  /* ---- the email: customer answers, then automatic checks ---- */
  var SECTIONS = ['', 'Customer information', 'Primary and secondary workloads', 'Programs and games', 'Performance expectations', 'Budget and flexibility', 'Performance priorities',
    'Appearance and physical requirements', 'Monitors and peripherals', 'Connectivity', 'Existing hardware', 'Upgradeability and longevity', 'Additional notes'];
  function specText() {
    var by = {}; for (var s = 1; s <= 12; s++) by[s] = [];
    Object.keys(Q).forEach(function (id) {
      var q = Q[id];
      if (q.grp && !uses(q.grp)) return;      // follow-ups for uses they didn't pick
      if (!shown(id)) return;                 // follow-ups that never appeared
      var label = q.lbl;
      by[q.sec].push(label + ': ' + (answer(id) || 'Not answered'));
    });
    var g = [];
    function gl(k, val) { if (val) g.push('  ' + k + ': ' + val); }
    gl('Uses', v('uses').map(function (x) { return x === 'Something else' && txt('uses_other') ? txt('uses_other') : x; }).join(', ') + (any('main_use') ? ' (main: ' + answer('main_use') + ')' : ''));
    gl('Budget', (answer('budget') || 'Not answered') + (txt('budget_max') ? ', max $' + txt('budget_max').replace(/^\$/, '') : '') + (any('flex') ? ', ' + answer('flex').toLowerCase() : ''));
    if (uses('Gaming')) gl('Gaming target', [answer('g_res'), answer('g_fps'), answer('g_set')].filter(Boolean).join(', ') || 'Not answered');
    gl('Priorities', answer('prio'));
    gl('Look', [any('size') ? answer('size') + (has('size', 'Your recommendation') ? ' on size' : ' case') : '', answer('style'), any('color') ? answer('color') + ' color' : '', any('light') ? answer('light') + (any('light_c') ? ' (' + answer('light_c') + ')' : '') + ' lighting' : '', has('glass', 'Yes, show the parts') ? 'glass side' : has('glass', 'No, solid panel') ? 'solid side' : ''].filter(Boolean).join(', '));
    gl('Monitors', [answer('mon_n'), answer('g_res') || answer('mon_res'), answer('mon_hz')].filter(Boolean).join(', '));
    if (has('reuse', 'Yes')) gl('Reusing', answer('reuse_parts') + (txt('reuse_models') ? ' (' + txt('reuse_models') + ')' : ''));
    gl('Must-haves', txt('musts'));
    var out = ['AT A GLANCE', g.join('\n'), '', 'CUSTOMER ANSWERS (exactly as submitted)', ''];
    for (var n = 1; n <= 12; n++) { out.push(n + '. ' + SECTIONS[n].toUpperCase()); by[n].forEach(function (l) { out.push('  - ' + l); }); out.push(''); }
    return out.join('\n');
  }
  function considerations() {
    var c = [], u = function (x) { return uses(x); };
    function add(s) { c.push('  - ' + s); }
    var rp = v('reuse_parts');
    if (has('reuse', 'Yes')) {
      if (rp.indexOf('Power supply') > -1) add('Reusing a power supply: check its wattage, age, efficiency rating and connectors (including 12V-2x6 for newer graphics cards) against the planned parts.');
      if (rp.indexOf('Case') > -1) add('Reusing a case: check graphics card length, cooler height, radiator support and motherboard size against it.');
      if (rp.indexOf('Graphics card') > -1) add('Reusing a graphics card: confirm the model and whether it meets the stated performance goals; budget may shift to other parts.');
      if (rp.indexOf('Memory') > -1) add('Reusing memory: check its type (DDR4 or DDR5) against the platform before choosing a motherboard.');
      if (rp.indexOf('Storage drives') > -1) add('Reusing drives: check the interface (M.2 NVMe, SATA) and plan enough M.2 slots or SATA ports.');
      if (!txt('reuse_models')) add('Reused parts have no model numbers yet. Ask before selecting parts.');
    }
    if (has('size', 'Compact') && (u('Gaming') || u('AI on your own PC') || u('3D modeling and rendering') || u('Video editing'))) add('Compact case with a demanding workload: check graphics card length, cooler clearance, power supply form factor and cooling headroom.');
    if (has('spot', 'In a cabinet or shelf')) add('PC will sit in a cabinet or shelf: plan for airflow and heat; check dimensions' + (txt('space') ? ' (' + txt('space') + ').' : ', which were not given.'));
    if (u('Gaming') && (has('g_res', '4K') || has('g_fps', 'Competitive, 240 fps or more')) && (has('budget', 'Under $800') || has('budget', '$800 to $1,200'))) add('Gaming target (' + answer('g_res') + (any('g_fps') ? ', ' + answer('g_fps') : '') + ') may be hard to reach on a ' + answer('budget') + ' parts budget. Set expectations or discuss the budget.');
    if (u('AI on your own PC') && has('a_size', 'Large, 70B or more')) add('Large (70B+) models: these generally need more video memory than one consumer graphics card has. Discuss quantized models, offloading to system memory, or a higher budget.');
    if (u('AI on your own PC') && has('a_kind', 'Training or fine-tuning')) add('Training or fine-tuning: confirm model size and dataset; video memory and cooling for long runs matter most.');
    if (u('CAD and engineering') && has('c_cert', 'Yes, my employer or school requires one')) add('A certified graphics card is required: check the software vendor\'s certified hardware list for ' + (answer('c_sw') || 'their CAD software') + '.');
    if (u('CAD and engineering') && has('c_sw', 'SolidWorks')) add('SolidWorks modeling runs mostly on one core: favor processor clock speed; check its certified graphics card list.');
    if (u('Video editing') && has('v_sw', 'DaVinci Resolve')) add('DaVinci Resolve leans heavily on the graphics card.');
    if (u('Video editing') && has('v_foot', '6K or more, or RAW')) add('6K or RAW footage: plan memory, fast storage for projects and cache, and archive capacity.');
    if (u('Photo editing') && has('p_sw', 'Lightroom Classic')) add('Lightroom Classic runs mostly on the processor; a mid-range graphics card is usually enough unless other apps need more.');
    if (u('3D modeling and rendering') && has('r_rend', 'On the graphics card (Cycles, Octane, Redshift)')) add('GPU rendering: the graphics card and its video memory are the priority; check renderer support (NVIDIA CUDA/OptiX for some engines).');
    if (u('Programming and development') && has('d_kind', 'Virtual machines or containers')) add('Virtual machines or containers: plan extra memory and cores.');
    if ((has('noise', 'Quiet matters a lot') || has('prio', 'Quiet'))) add('Quiet build requested' + (any('noise_why') ? ' (' + answer('noise_why') + ')' : '') + ': favor larger, slower fans, a quiet graphics card model and a case with sound dampening or good airflow.');
    if (has('noise_why', 'Recording or streaming with a microphone') || has('g_also', 'Streams')) add('Microphone in the room: fan noise will be picked up; keep noise low under load.');
    if (has('net', 'Wi-Fi') || has('net', 'Bluetooth')) add('Needs ' + v('net').filter(function (x) { return x === 'Wi-Fi' || x === 'Bluetooth'; }).join(' and ') + ': pick a motherboard with it built in, or plan an add-in card.');
    if (has('ports', 'Thunderbolt')) add('Thunderbolt requested: needs a motherboard with Thunderbolt or USB4 support (or a compatible add-in card).');
    if (has('ports', 'Disc drive (DVD or Blu-ray)')) add('Disc drive requested: most current cases have no 5.25-inch bay; plan an external USB drive or a case with a bay.');
    if (has('ports', 'SD card reader')) add('SD card reader: plan a front-panel or USB reader; few cases include one.');
    if (has('ports', 'Front USB-C')) add('Front USB-C: check the case has the port and the motherboard has the matching header.');
    if (has('mon_n', '3 or more')) add('Three or more monitors: check the graphics card has enough outputs of the right type' + (txt('mon_model') ? ' for ' + txt('mon_model') : '') + '.');
    if (has('win', 'I need one')) add('Windows license needed: include it in the quote.');
    if (has('win', 'I have one')) add('Customer has a Windows license: check whether it is a retail license (transferable) or tied to an old PC.');
    if (has('periph_in', 'Yes, inside the budget above')) add('Peripherals (' + v('periph').filter(function (x) { return !EXCL.test(x); }).join(', ') + ') come out of the stated budget: split the budget before choosing parts.');
    if (has('upg', 'Yes, leave room to upgrade')) {
      if (has('upg_what', 'Graphics card')) add('Graphics card upgrade later: leave power supply headroom and case clearance for a larger card.');
      if (has('upg_what', 'More memory')) add('Memory upgrade later: consider 2 sticks with free slots, or larger sticks now.');
      if (has('upg_what', 'More storage')) add('Storage upgrade later: pick a motherboard with spare M.2 slots.');
    }
    if (txt('budget_max')) add('Stated maximum: $' + txt('budget_max').replace(/^\$/, '') + ' on parts (target: ' + (answer('budget') || 'not given') + ').');
    if (has('budget', 'Not sure, recommend one')) add('No budget picked: propose a range with the build sheet.');
    var miss = missing();
    var out = ['BUILDER\'S CONSIDERATIONS (automatic checks from the answers above. Nothing here is verified, and no parts have been chosen.)', ''];
    out.push('Things to check:');
    out = out.concat(c.length ? c : ['  - Nothing flagged.']);
    out.push('', 'Missing or unclear:');
    out = out.concat(miss.length ? miss.map(function (x) { return '  - ' + x[2]; }) : ['  - Nothing obvious.']);
    return out.join('\n');
  }
  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (step < N - 1) { go(step + 1); return; }
    var m = check(); if (m) { err.textContent = m; err.style.display = 'block'; return; }
    if (document.getElementById('q-bot').value || form.dataset.sending) return; form.dataset.sending = '1';
    next.disabled = true; next.textContent = 'Sending…';
    try {
      var useList = v('uses').map(function (x) { return x === 'Something else' && txt('uses_other') ? txt('uses_other') : x; });
      await ppcSend({
        subject: 'Build request: ' + txt('name') + (txt('biz') ? ' (' + txt('biz') + ')' : '') + ', ' + useList.join(', ') + ', ' + (answer('budget') || 'no budget given'),
        name: txt('name'), email: txt('email'), phone: txt('phone') || '(not given)', preferred_contact: answer('reach'), business_name: txt('biz') || '(not a business)',
        uses: useList.join(', '), parts_budget: answer('budget') || 'Not answered',
        build_specification: specText(), builders_considerations: considerations()
      });
      form.style.display = 'none';
      var sent = document.getElementById('q-sent'); sent.style.display = 'block'; ppcPreviewNote(sent);
      document.getElementById('q-sent-title').focus();
    } catch (x) { delete form.dataset.sending; err.textContent = PPC_FAIL; err.style.display = 'block'; next.disabled = false; next.textContent = 'Send my build request'; }
  });
  window.ppcSpec = function () { return specText() + '\n' + considerations(); };   // used by the test script
  show(0);
})();

/* ---------- services: one group at a time (live behaviour, new tab bar) ---------- */
(function () {
  var bar = document.querySelector('.tabs');
  if (!bar) return;
  var links = Array.prototype.slice.call(bar.querySelectorAll('a'));
  var secs = links.map(function (a) { return document.querySelector(a.getAttribute('href')); }).filter(Boolean);
  var cur = null;
  function stuckTop() { var h = document.querySelector('.hdr'); return h ? h.offsetHeight : 0; }
  function open(t, a, animate) {
    var wasStuck = bar.getBoundingClientRect().top <= stuckTop() + 1;
    cur = t;
    secs.forEach(function (s) { s.hidden = s !== t; s.classList.remove('pop'); });
    links.forEach(function (l) { var on = l === a; l.classList.toggle('on', on); l.setAttribute('aria-selected', on ? 'true' : 'false'); l.tabIndex = on ? 0 : -1; });
    if (t) { void t.offsetWidth; if (animate && !REDUCE) t.classList.add('pop'); t.querySelectorAll('.rv').forEach(function (el) { el.classList.add('in'); }); }
    if (wasStuck) window.scrollTo({ top: bar.offsetTop - stuckTop() + 1, behavior: 'instant' });
    if (a) { var row = bar.querySelector('.wrap'), r = a.getBoundingClientRect(), rr = row.getBoundingClientRect(); if (r.left < rr.left || r.right > rr.right) row.scrollTo({ left: row.scrollLeft + r.left - rr.left - 16, behavior: REDUCE ? 'auto' : 'smooth' }); }
    history.replaceState(null, '', a ? a.getAttribute('href') : location.pathname);
  }
  var hash0 = location.hash;
  var start = links.filter(function (l) { return l.getAttribute('href') === hash0; })[0] || links[0];
  open(document.querySelector(start.getAttribute('href')), start, false);
  if (hash0 && start.getAttribute('href') === hash0) setTimeout(function () { window.scrollTo({ top: bar.offsetTop - stuckTop() + 1, behavior: 'instant' }); }, 30);
  links.forEach(function (a, i) {
    a.addEventListener('click', function (e) {
      var t = document.querySelector(a.getAttribute('href')); if (!t) return;
      e.preventDefault(); open(t, a, cur !== t);
    });
    a.addEventListener('keydown', function (e) {
      var k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!k) return;
      e.preventDefault(); var n = links[(i + k + links.length) % links.length]; n.focus(); n.click();
    });
  });
  /* in-page links to a tab (like "see the towns") open that tab */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a || bar.contains(a)) return;
    var tab = links.filter(function (l) { return l.getAttribute('href') === a.getAttribute('href'); })[0]; if (!tab) return;
    e.preventDefault(); var t = document.querySelector(tab.getAttribute('href'));
    open(t, tab, true); window.scrollTo({ top: bar.offsetTop - stuckTop() + 1, behavior: REDUCE ? 'auto' : 'smooth' });
  });
  window.addEventListener('hashchange', function () { var tab = links.filter(function (l) { return l.getAttribute('href') === location.hash; })[0]; if (tab) open(document.querySelector(location.hash), tab, true); });
})();

/* ---------- FAQ: search (live behaviour) + topic index + open from link ---------- */
(function () {
  var box = document.getElementById('faq-search');
  if (!box) return;
  var groups = document.querySelectorAll('.faq-group'), none = document.querySelector('.no-results');
  var nav = Array.prototype.slice.call(document.querySelectorAll('.faq-nav a'));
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
      var n = nav.filter(function (a) { return a.getAttribute('href') === '#' + g.id; })[0];
      if (n) { n.querySelector('small').textContent = shown; n.style.opacity = shown ? '' : '.4'; }
    });
    none.style.display = any ? 'none' : 'block';
  });
  function openHash() {
    var id = location.hash.slice(1); if (!id) return;
    var d = document.getElementById(id);
    if (d && d.tagName === 'DETAILS') { d.open = true; setTimeout(function () { d.scrollIntoView({ block: 'start' }); }, 30); }
  }
  openHash(); window.addEventListener('hashchange', openHash);
  if ('IntersectionObserver' in window && nav.length) {
    var faqSpy = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (!en.isIntersecting) return; nav.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + en.target.id); }); });
    }, { rootMargin: '-30% 0px -60% 0px' });
    groups.forEach(function (g) { faqSpy.observe(g); });
  }
})();



/* ---------- cursor glow (fine pointers only; kept from the live site) ---------- */
(function () {
  if (REDUCE || !(window.matchMedia && window.matchMedia('(pointer: fine)').matches)) return;
  var glow = document.createElement('div'); glow.className = 'cursor-glow'; glow.setAttribute('aria-hidden', 'true'); document.body.appendChild(glow);
  var gx = 0, gy = 0, q = false;
  document.addEventListener('pointermove', function (e) {
    gx = e.clientX; gy = e.clientY;
    if (!q) { q = true; requestAnimationFrame(function () { glow.style.transform = 'translate(' + (gx - 170) + 'px,' + (gy - 170) + 'px)'; glow.style.opacity = '1'; q = false; }); }
  }, { passive: true });
  document.documentElement.addEventListener('mouseleave', function () { glow.style.opacity = '0'; });
})();
