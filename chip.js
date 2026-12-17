/* Home page: the Precision PC logo as a 3D processor. Shapes come straight from the logo file.
   Drag to spin or turn over, click to open, double-click or double-tap to flip. Stays still when motion is turned off. */
(function () {
  var cv = document.getElementById('chip'); if (!cv) return;
  var c = cv.getContext('2d'), hero = cv.closest('.hero'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = 0, H = 0, S = 1, yaw = 0, pit = 0, sy, cy, sp, cp, D = 1500, Z0 = 0;
  var OR = '255,88,24';
  function sh(a) { return a.map(function (p) { return [p[0] - 200, p[1] - 200]; }); }
  function sq(x, y, w, h) { return sh([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]); }
  var LID0 = sh([[116.84,92],[156.8,92],[156.8,122.24],[243.2,122.24],[243.2,92],[283.16,92],[308,116.84],[308,156.8],[277.76,156.8],[277.76,243.2],[308,243.2],[308,283.16],[283.16,308],[243.2,308],[243.2,277.76],[156.8,277.76],[156.8,308],[116.84,308],[92,283.16],[92,243.2],[122.24,243.2],[122.24,156.8],[92,156.8],[92,116.84]]);
  var CAPS = [[170.62,97.62],[215.98,97.62],[170.62,288.99],[215.98,288.99],[97.62,170.62],[97.62,215.98],[288.99,170.62],[288.99,215.98]].map(function (p) { return sq(p[0], p[1], 13.39, 13.39); });
  var PIN = sh([[62,62],[116,62],[62,116]]), DIE = sq(156, 148, 88, 104);
  var SUB = (function () { var o = [], r = 24; [[326,74,-90],[326,326,0],[74,326,90],[74,74,180]].forEach(function (q) { for (var i = 0; i <= 8; i++) { var a = (q[2] + i * 11.25) * Math.PI / 180; o.push([q[0] + r * Math.cos(a) - 200, q[1] + r * Math.sin(a) - 200]); } }); return o; })();
  function inset(P, d) { /* move every edge inward by d */
    return P.map(function (b, i) { var a = P[(i + P.length - 1) % P.length], e = P[(i + 1) % P.length];
      function n(u, v) { var x = v[0] - u[0], y = v[1] - u[1], l = Math.hypot(x, y); return [-y / l, x / l]; }
      var p = n(a, b), q = n(b, e), k = d / (1 + p[0] * q[0] + p[1] * q[1]); return [b[0] + (p[0] + q[0]) * k, b[1] + (p[1] + q[1]) * k]; }); }
  var LIDT0 = inset(LID0, 5), SP = [], turn = 0;
  /* traces on the floor: start far out, end under the chip */
  var TR = []; for (var s = 0; s < 4; s++) for (var i = 0; i < 6; i++) { var o = -100 + i * 40, b = (i < 3 ? -1 : 1) * (40 + Math.abs(i - 2.5) * 26), L = [[o, 130], [o, 185 + (i % 3) * 16], [o + b, 185 + (i % 3) * 16 + Math.abs(b)], [o + b, 520]]; TR.push({ p: L.map(function (q) { var a = s * Math.PI / 2, C = Math.round(Math.cos(a)), N = Math.round(Math.sin(a)); return [q[0] * C - q[1] * N, q[0] * N + q[1] * C]; }), o: (i * 0.37 + s * 0.23) % 1 }); }

  function P(x, y, z) { var X = x * cy - y * sy, Y = x * sy + y * cy, up = z * cp - Y * sp, dep = Y * cp + z * sp, k = D / (D - dep); return [W / 2 + X * k * S, Z0 - up * k * S, k]; }
  function path(pts, z) { c.beginPath(); pts.forEach(function (p, i) { var q = P(p[0], p[1], z); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.closePath(); }
  function walls(A, za, B, zb, rgb, gain, rim) { /* sides facing the viewer, far to near */
    var f = []; for (var i = 0; i < A.length; i++) { var j = (i + 1) % A.length, a = A[i], b = A[j], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = dy / l, ny = -dx / l, Ny = nx * sy + ny * cy, Nx = nx * cy - ny * sy;
      var sg = cp < 0 ? -1 : 1; if (Math.abs(A[i][0] - B[i][0]) < .01 ? Ny * sg <= 0 : sp <= 0) continue; Ny *= sg;
      f.push([((a[0] + b[0]) * sy + (a[1] + b[1]) * cy) * sg, i, j, Nx, Ny]); }
    f.sort(function (m, n) { return m[0] - n[0]; }).forEach(function (w) { var q = [P(A[w[1]][0], A[w[1]][1], za), P(A[w[2]][0], A[w[2]][1], za), P(B[w[2]][0], B[w[2]][1], zb), P(B[w[1]][0], B[w[1]][1], zb)];
      var lit = gain * (.42 + .38 * Math.max(0, -w[3]) + .3 * Math.max(0, w[4]) + .5 * Math.max(0, -w[4])), col = rgb.map(function (v) { return Math.min(255, v * lit) | 0; });
      c.beginPath(); q.forEach(function (p, i) { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath();
      c.fillStyle = c.strokeStyle = 'rgb(' + col + ')'; c.lineWidth = .7; c.fill(); c.stroke();
      if (rim) { var g = c.createLinearGradient(0, Math.min(q[2][1], q[3][1]), 0, Math.max(q[0][1], q[1][1])); g.addColorStop(0, 'rgba(' + OR + ',0)'); g.addColorStop(1, 'rgba(' + OR + ',' + rim + ')'); c.fillStyle = g; c.fill(); } }); }
  function grad(r, st, sweep) { var a = P(-r, -r, 0), b = P(r, r, 0), g = c.createLinearGradient(a[0], Z0 - r * S, b[0], Z0 + r * S); st.forEach(function (q) { g.addColorStop(q[0], q[1]); }); return g; }
  function glowAt(x, y, r, a) { var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(' + OR + ',' + a + ')'); g.addColorStop(1, 'rgba(' + OR + ',0)'); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(v) { v = cl(v); return v * v * (3 - 2 * v); }

  function draw(t, open, power, flash, bob) {
    sy = Math.sin(yaw); cy = Math.cos(yaw); sp = Math.sin(pit); cp = Math.cos(pit);
    c.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); c.clearRect(0, 0, W, H); c.lineJoin = 'round';
    var flr = sp, LAY = [], top, F = -130, base = bob - 34 * open - 16 * flash * Math.sin(flash * 9), J = c.globalCompositeOperation;
    /* floor */
    c.lineCap = 'round';
    TR.forEach(function (r) { c.beginPath(); r.p.forEach(function (p, i) { var q = P(p[0], p[1], F); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.strokeStyle = 'rgba(255,255,255,.085)'; c.lineWidth = 1.5 * S; c.stroke();
      if (!power) return; var v = (t * .32 + r.o) % 1, seg = 3; for (var n = 0; n < 9; n++) { var u = cl(1 - v * 1.15 + n * .014) * seg, k = Math.min(seg - 1, u | 0), w = u - k, a = r.p[k], b = r.p[k + 1], q = P(a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, F); c.beginPath(); c.arc(q[0], q[1], (2.5 - n * .2) * S, 0, 7); c.fillStyle = 'rgba(' + (n ? OR : '255,170,120') + ',' + (power * (1 - n / 9) * .85 * Math.min(1, v * 5)) + ')'; c.fill(); } });
    var m = P(0, 0, F); c.save(); c.translate(m[0], m[1]); c.scale(1, sp); glowAt(0, 0, 250 * S, .34 + .25 * power + .4 * flash);
    var g = c.createRadialGradient(0, 0, 30 * S, 0, 0, 185 * S); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 185 * S, 0, 7); c.fill(); c.restore();
    if (flash > .02) { c.globalCompositeOperation = 'lighter'; [0, .22].forEach(function (d) { var u = 1 - flash - d; if (u <= 0) return; c.beginPath(); for (var n = 0; n <= 60; n++) { var a = n / 60 * 6.2832, q = P(Math.cos(a) * (110 + u * 330), Math.sin(a) * (110 + u * 330), F); n ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } c.strokeStyle = 'rgba(' + OR + ',' + flash * .9 + ')'; c.lineWidth = (2 + 9 * flash) * S; c.stroke(); }); c.globalCompositeOperation = J; }
    /* chip: turned over by the flip angle, then drawn from the far layer to the near one */
    sp = Math.sin(pit + fl); cp = Math.cos(pit + fl); top = sp > 0;
    var b0 = base - 18, b1 = base;
    var lz = b1 + 5 + open * 178, LID = spin(LID0, turn), LIDT = spin(LIDT0, turn);
    LAY.push(function () { if (top && sp < .8) pins(b0, t, 1); });
    LAY.push(function () {
    walls(SUB, b0, SUB, b1, [226, 224, 218], .95, .5);
    if (!top) { path(SUB, b0); c.fillStyle = grad(190, [[0, '#f4f2ec'], [1, '#b9b6ae']]); c.fill(); under(inset(SUB, 7), b0); pins(b0, t, 1); return; }
    path(SUB, b1); c.fillStyle = grad(190, [[0, '#ffffff'], [.5, '#eeece6'], [1, '#c9c7c1']]); c.fill(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1; c.stroke();
    /* orange corner */
    path(PIN, b1 + .5); c.save(); c.shadowColor = 'rgba(' + OR + ',' + (.35 + .6 * power) + ')'; c.shadowBlur = (8 + 22 * power + 30 * flash) * S * (cv.width / W); c.fillStyle = '#ff5818'; c.fill(); c.restore();
    if (flash > .01) { var q = P(-120, -120, b1); glowAt(q[0], q[1], 150 * S, .8 * flash); }
    /* shadow of the lid */
    c.save(); path(SUB, b1); c.clip(); c.translate(0, 0); path(spin(inset(LID0, -3 - 10 * open), turn), b1 + .3); c.fillStyle = 'rgba(0,0,0,' + (.34 - .2 * open) + ')'; c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = (8 + 22 * open) * S * 2; c.fill(); c.restore();
    });
    LAY.push(function () {
    /* small parts, far to near */
    CAPS.slice().sort(function (a, b) { return ((a[0][0] * sy + a[0][1] * cy) - (b[0][0] * sy + b[0][1] * cy)) * cp; }).forEach(function (p, i) { var z = b1 + 1 + Math.max(0, open - .25) * 14; walls(p, z, p, z + 8, [70, 70, 76], 1, .3); path(p, top ? z + 8 : z); c.fillStyle = '#17171a'; c.fill(); });
    });
    LAY.push(function () {
    /* the silicon under the lid */
    if (open > .02) { var dz = b1 + 22 * open; walls(DIE, dz, DIE, dz + 8, [110, 100, 110], 1.1, .9); path(DIE, dz + 8); c.fillStyle = '#1a0d09'; c.fill();
      for (var gx = 0; gx < 8; gx++) for (var gy = 0; gy < 9; gy++) { var x = -41 + gx * 10.4, y = -49 + gy * 11, v = .5 + .5 * Math.sin(Math.hypot(gx - 3.5, gy - 4) * 1.25 - t * 4.5), v2 = v * v; path([[x, y], [x + 8.6, y], [x + 8.6, y + 9], [x, y + 9]], dz + 8.5); c.fillStyle = 'rgb(' + (70 + 185 * v | 0) + ',' + (22 + 150 * v2 | 0) + ',' + (12 + 95 * v2 * v | 0) + ')'; c.fill(); }
      c.globalCompositeOperation = 'lighter'; var d = P(0, 0, dz + 10); glowAt(d[0], d[1], 140 * S, .4 * open);
      /* light column up to the lid */
      for (var n = 0; n < 4; n++) { var B = inset(DIE, -2 + n * 11), T2 = inset(DIE, -22 + n * 14), a = P(0, 0, dz + 8), e = P(0, 0, lz); for (var k = 0; k < 4; k++) { var m = (k + 1) % 4, q = [P(B[k][0], B[k][1], dz + 8), P(B[m][0], B[m][1], dz + 8), P(T2[m][0], T2[m][1], lz), P(T2[k][0], T2[k][1], lz)]; c.beginPath(); q.forEach(function (p, i) { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); g = c.createLinearGradient(0, a[1], 0, e[1]); g.addColorStop(0, 'rgba(255,120,50,' + .2 * open + ')'); g.addColorStop(1, 'rgba(' + OR + ',.02)'); c.fillStyle = g; c.fill(); } }
      /* arcs between the silicon and the lid */
      if (open > .45) for (n = 0; n < 5; n++) { var A0 = n * 1.2566 + t * .7, x0 = Math.cos(A0) * 34, y0 = Math.sin(A0) * 40, x1 = Math.cos(A0 + .5) * 72, y1 = Math.sin(A0 + .5) * 72, al = (.35 + .65 * Math.pow(.5 + .5 * Math.sin(t * 2.3 + n * 2.1), 2)) * (open - .45) / .55; c.beginPath(); for (k = 0; k <= 12; k++) { var u = k / 12, j = Math.sin(u * Math.PI) * 11, q = P(x0 + (x1 - x0) * u + j * Math.sin(k * 2.7 + t * 13 + n), y0 + (y1 - y0) * u + j * Math.cos(k * 3.9 - t * 11 + n * 3), dz + 8 + (lz - dz - 8) * u); k ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } c.strokeStyle = 'rgba(' + OR + ',' + al * .5 + ')'; c.lineWidth = 6 * S; c.stroke(); c.strokeStyle = 'rgba(255,225,200,' + al + ')'; c.lineWidth = 1.5 * S; c.stroke(); }
      c.globalCompositeOperation = J; }
    });
    LAY.push(function () {
    /* lid */
    walls(LID, lz, LID, lz + 18, [58, 59, 65], 1.05, .3 + .35 * open);
    if (!top) { path(LID, lz); c.fillStyle = grad(125, [[0, '#4a3026'], [1, '#1b1b1f']]); c.fill(); return; } path(LID, lz + 18); c.fillStyle = '#4a4b52'; c.fill(); walls(LID, lz + 18, LIDT, lz + 23, [96, 97, 105], 1.1, 0);
    path(LIDT, lz + 23); c.fillStyle = grad(125, [[0, '#2b2c31'], [.5, '#17181b'], [1, '#0e0f11']]); c.fill();
    c.save(); c.clip(); c.lineWidth = 1; for (n = -108; n < 108; n += 3) { var e1 = P(-108, n, lz + 23), e2 = P(108, n, lz + 23); c.strokeStyle = 'rgba(255,255,255,' + (.012 + .016 * ((n * 7919 & 7) / 7)) + ')'; c.beginPath(); c.moveTo(e1[0], e1[1]); c.lineTo(e2[0], e2[1]); c.stroke(); }
    var mid = P(0, 0, lz + 23), off = Math.sin(yaw * 1.6 + .75) * 150 * S; g = c.createLinearGradient(mid[0] + off - 90 * S, mid[1] - 50 * S, mid[0] + off + 90 * S, mid[1] + 50 * S); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.2)'); g.addColorStop(.52, 'rgba(255,255,255,.07)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore();
    path(LIDT, lz + 23); c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 1; c.stroke();
    });
    if (!top) LAY.reverse(); LAY.forEach(function (f) { f(); });
    if (top) runner(LIDT, lz + 23, t * .22, .26, 3.6, power); if (top) runner(LIDT, lz + 23, t * .22 + .5, .26, 3.6, power);
    /* sparks */
    c.globalCompositeOperation = 'lighter'; SP.forEach(function (p) { var a = P(p.x, p.y, p.z), b = P(p.x - p.vx * .035, p.y - p.vy * .035, p.z - p.vz * .035), l = cl(p.l); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.strokeStyle = 'rgba(255,' + (90 + 130 * l | 0) + ',' + (30 + 110 * l | 0) + ',' + l + ')'; c.lineWidth = (1 + 1.6 * l) * S; c.stroke(); }); c.globalCompositeOperation = J;
    /* soft round fade at the edges (was a CSS mask; same result, less work for the browser) */
    c.save(); c.globalCompositeOperation = 'destination-in'; c.translate(W / 2, H / 2); c.scale(W / 2, H / 2); g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(.62, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore();
  }
  function spin(Q, a) { var C = Math.cos(a), N = Math.sin(a); return Q.map(function (p) { return [p[0] * C - p[1] * N, p[0] * N + p[1] * C]; }); }
  function runner(Q, z, head, len, w, al) { /* a light that runs around an edge */
    if (al < .02) return; var L = [0], i; for (i = 0; i < Q.length; i++) { var n = Q[(i + 1) % Q.length]; L.push(L[i] + Math.hypot(n[0] - Q[i][0], n[1] - Q[i][1])); }
    var tot = L[Q.length], dir = head < 0 ? 1 : -1; function at(u) { u = ((u % 1) + 1) % 1 * tot; for (var i = 0; L[i + 1] < u; i++); var a = Q[i], b = Q[(i + 1) % Q.length], k = (u - L[i]) / (L[i + 1] - L[i] || 1); return P(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, z); }
    var op = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter'; for (i = 0; i < 40; i++) { var f = 1 - i / 40, a = at(head + dir * len * i / 40), b = at(head + dir * len * (i + 1) / 40); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.strokeStyle = 'rgba(' + OR + ',' + f * f * .55 * al + ')'; c.lineWidth = w * 2.6 * S; c.stroke(); c.strokeStyle = 'rgba(255,' + (120 + 110 * f | 0) + ',' + (60 + 130 * f | 0) + ',' + f * f * al + ')'; c.lineWidth = w * .6 * S; c.stroke(); } c.globalCompositeOperation = op; }
  function burst(n, v) { for (var i = 0; i < n; i++) { var a = Math.random() * 6.2832, k = v * (.35 + Math.random()); SP.push({ x: Math.cos(a) * 112, y: Math.sin(a) * 112, z: 4, vx: Math.cos(a) * k, vy: Math.sin(a) * k, vz: 90 + Math.random() * 260, l: 1 + Math.random() * .5 }); } }

  function under(Q, z) {
    path(Q, z); c.fillStyle = grad(150, [[0, '#24362c'], [.5, '#16231c'], [1, '#0d1511']]); c.fill();
  }
  function pins(z, t, live) {
    var sh = Math.sin(yaw * 1.3 + fl) * 130;
    var PN = [];
    for (var x = -14; x <= 14; x++) for (var y = -14; y <= 14; y++) { var ax = Math.abs(x), ay = Math.abs(y); /* pins everywhere, except the keyed corners and four tiny key gaps */ if (x + y < -25 || ax + ay > 27 || (ax === 7 && y === 0) || (ay === 7 && x === 0)) continue; var X = x * 9.2, Y = y * 9.2, b = .55 + .45 * Math.exp(-Math.pow((X + Y * .5 - sh) / 60, 2)); if (live) b = Math.min(1.15, b + .4 * Math.pow(.5 + .5 * Math.sin(Math.hypot(x, y) * .55 - t * 4), 3)); PN.push([X, Y, b, (X * sy + Y * cy) * cp]); }
    c.lineCap = 'butt'; PN.sort(function (m, n) { return m[3] - n[3]; }).forEach(function (p) { var a = P(p[0], p[1], z), e = P(p[0], p[1], z - 6.5), b = p[2], w = 3.7 * S * e[2], lx = w * .22;
      c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(e[0], e[1]); c.strokeStyle = 'rgb(' + (150 * b | 0) + ',' + (98 * b | 0) + ',' + (34 * b | 0) + ')'; c.lineWidth = w; c.stroke();
      c.beginPath(); c.moveTo(a[0] - lx, a[1]); c.lineTo(e[0] - lx, e[1]); c.strokeStyle = 'rgb(' + Math.min(255, 236 * b | 0) + ',' + (178 * b | 0) + ',' + (84 * b | 0) + ')'; c.lineWidth = w * .3; c.stroke();
      c.beginPath(); c.ellipse(e[0], e[1], w / 2, w / 2 * Math.max(.15, Math.abs(sp)), 0, 0, 7); c.fillStyle = 'rgb(' + Math.min(255, 255 * b | 0) + ',' + Math.min(255, 214 * b | 0) + ',' + Math.min(255, 130 * b | 0) + ')'; c.fill(); }); c.lineCap = 'round';
  }
  function size() { var r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; if (!W) return; cv.width = W * d; cv.height = H * d; S = Math.min(W / 560, H / 500); Z0 = H * .5; }
  var t0 = null, tx = 0, ty = 0, mx = 0, my = 0, openAt = -99, on = false, raf = 0, last = 0, hitA = 0, dy = 0, vel = 0, drag = null, moved = 0, tapAt = 0, fl = 0, flT = 0, flAt = 0;
  function pose(t) { /* open: 1 = apart, 0 = together */
    var k = t - openAt, a = 1 - ease((t - .5) / 1.3), o = k < 5 ? Math.min(ease(k / .9), 1 - Math.pow(cl((k - 3.8) / .55), 3)) : 0; if (o < 0) o = 0;
    var hit = Math.max(t > 1.75 ? Math.exp(-(t - 1.75) * 2.4) : 0, k > 4.35 && k < 9 ? Math.exp(-(k - 4.35) * 2.4) : 0);
    return [Math.max(a, o), ease((t - 1.75) / .6), hit]; }
  function frame(ms) { raf = 0; if (t0 === null) t0 = ms; var t = (ms - t0) / 1000; if (t - openAt > 30 && t > 14) openAt = t; 
    var p = pose(t), dt = Math.min(.04, Math.max(0, t - last)); last = t; var k = t - openAt, f = 1 - Math.exp(-dt * 3.7); mx += (tx - mx) * f; my += (ty - my) * f;
    if (p[2] > .8 && !hitA) { hitA = 1; burst(90, 260); } if (p[2] < .1) hitA = 0; if (p[0] > .6 && Math.random() < dt * 21) SP.push({ x: Math.random() * 60 - 30, y: Math.random() * 70 - 35, z: 20, vx: Math.random() * 60 - 30, vy: Math.random() * 60 - 30, vz: 150 + Math.random() * 120, l: .9 });
    SP.forEach(function (s) { s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.vz -= 420 * dt; s.l -= dt * 1.05; }); SP = SP.filter(function (s) { return s.l > 0 && s.z > -130; });
    turn = k < 5 ? Math.PI * ease((k - .35) / 3.5) : Math.PI * ease(t / 1.75);
    if (!drag) { dy += vel * dt; vel *= Math.pow(.12, dt); if (Math.abs(vel) < .5) { var home = Math.round(dy / 6.28318) * 6.28318; dy += (home - dy) * Math.min(1, dt * 1.6); } }
    if (!drag) { if (flT && performance.now() - flAt > 15000) flT = Math.round(flT / 6.28318) * 6.28318 || 0; fl += (flT - fl) * (1 - Math.exp(-dt * 5)); if (!flT && Math.abs(fl) < .001) fl = 0; }
    yaw = dy + -.42 + Math.sin(t * .45) * .2 + mx * .5 - (1 - ease(t / 2.2)) * 2.2; pit = .92 + Math.sin(t * .6) * .04 - my * .2 - p[0] * .24;
    draw(t, p[0], p[1], p[2], Math.sin(t * .9) * 7); if (on && !document.hidden) raf = requestAnimationFrame(frame); }
  function go() { if (still) { yaw = -.42; pit = .92; draw(0, 0, 1, 0, 0); } else if (on && !raf) raf = requestAnimationFrame(frame); }
  window.chipOpen = function () { if (!still && t0 !== null && performance.now() - t0 > 2500) { var t = (performance.now() - t0) / 1000; if (t - openAt > 5.4) openAt = t; } };
  cv.style.touchAction = 'pan-y';
  cv.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY, t: performance.now() }; moved = 0; vel = 0; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', function (e) { if (!drag) return; var d = e.clientX - drag.x, n = performance.now(); moved += Math.abs(d) + Math.abs(e.clientY - drag.y); if (e.pointerType === 'mouse') { fl += (e.clientY - drag.y) * .0105; flAt = n; } if (sp < 0) d = -d; dy -= d * .009; vel = vel * .6 - .4 * d * .009 / Math.max(.008, (n - drag.t) / 1000); vel = Math.max(-14, Math.min(14, vel)); drag = { x: e.clientX, y: e.clientY, t: n }; });
  ['pointerup', 'pointercancel'].forEach(function (k) { cv.addEventListener(k, function () { if (!drag) return; if (performance.now() - drag.t > 90) vel = 0; flT = Math.round(fl / Math.PI) * Math.PI; flAt = performance.now(); drag = null; }); });
  cv.addEventListener('click', function () { if (moved >= 8) return; var n = performance.now(); if (n - tapAt < 380) { tapAt = 0; flip(); } else { tapAt = n; window.chipOpen(); } });
  hero.addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; var r = hero.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width * 2 - 1; ty = (e.clientY - r.top) / r.height * 2 - 1; });
  hero.addEventListener('pointerleave', function () { tx = ty = 0; });
  addEventListener('resize', function () { size(); go(); }); document.addEventListener('visibilitychange', go);
  new IntersectionObserver(function (x) { on = x[0].isIntersecting; if (on) go(); }).observe(cv);
  size(); if (still) go();
  function flip() { var e = Math.round(flT / Math.PI); flT = (e % 2 ? e - 1 : e + 1) * Math.PI; flAt = performance.now(); if (still) { fl = flT; go(); } }
})();