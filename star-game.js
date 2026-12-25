/* ==========================================================================
   Star Light: a little game for the wait after ordering (Holland for now).

   Stars flash for 5 seconds; the customer guesses how many there were,
   then sees their guess among what a crowd would usually guess, and
   what share of people they beat. Every
   round is freshly made: a random count (6-150, never close to an
   earlier round in the same order) in a layout the order hasn't had yet
   (scatter, clumps, grid, mirror, giants). Each order gets 3 goes.
   The curve is a model from studies of judging counts at a glance (see
   typicalGuess); it isn't anyone's real guesses, as none are saved.

   Nothing is sent anywhere: the game runs entirely on the phone. Tries are
   remembered on the phone per order ref, so closing and reopening the
   confirmation doesn't hand out more.

   Opened from the "Play Star Light" button on the order confirmation:
     StarGame.open({ key: 'HR-1234', label: 'Ready around 3:45 PM' })
   Add tele: 'https://t.me/...' to show a Join our Telegram button with the score.
   The outlet page loads this file only where the game is switched on
   (STAR_GAME_OUTLETS in punggol/index.html, copied to holland/).
   ========================================================================== */
(function () {
  'use strict';

  var LOOK_SECONDS = 5;
  var MAX_TRIES = 3;
  var MIN_STARS = 6, MAX_STARS = 150;
  var TRIES_KEY = 'gm_star_game_tries_v1';
  var W = 400, H = 300;   // the picture's box
  var STAR_PATH = 'M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77 5.82 21l1.18-6.88-5-4.87 7.1-1.01z';
  // The background confetti's colours as the site shows them: the page draws
  // those stars at 50% see-through over cream, so these are that mix, solid.
  // (Confetti: #6FA5C9 #E8734A #C3D46A #E58AB0 #F0A04B #6FA96B.)
  var COLORS = ['#B7D1E0', '#F4B8A0', '#E1E8B0', '#F2C4D4', '#F8CEA1', '#B7D3B1'];

  var TELE_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM16.64 8.8C16.49 10.38 15.84 14.22 15.51 15.99C15.37 16.74 15.09 16.99 14.83 17.02C14.25 17.07 13.81 16.64 13.25 16.27C12.37 15.69 11.87 15.33 11.02 14.77C10.03 14.12 10.67 13.76 11.24 13.18C11.39 13.03 13.95 10.7 14 10.49C14.0069 10.4582 14.006 10.4252 13.9973 10.3938C13.9886 10.3624 13.9724 10.3337 13.95 10.31C13.89 10.26 13.81 10.28 13.74 10.29C13.65 10.31 12.25 11.24 9.52 13.08C9.12 13.35 8.76 13.49 8.44 13.48C8.08 13.47 7.4 13.28 6.89 13.11C6.26 12.91 5.77 12.8 5.81 12.45C5.83 12.27 6.08 12.09 6.55 11.9C9.47 10.63 11.41 9.79 12.38 9.39C15.16 8.23 15.73 8.03 16.11 8.03C16.19 8.03 16.38 8.05 16.5 8.15C16.6 8.23 16.63 8.34 16.64 8.42C16.63 8.48 16.65 8.66 16.64 8.8Z"/></svg>';

  // ---- styles ----------------------------------------------------------------
  var css = ''
    + '#sgOverlay{position:fixed;inset:0;z-index:9999;display:none;opacity:0;transition:opacity .25s ease;overflow:auto;'
    + 'background:rgba(255,253,247,.55);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);'
    + 'align-items:center;justify-content:center;padding:18px;overscroll-behavior:contain;}'
    + '#sgOverlay.is-open{opacity:1;}'
    + '#sgOverlay .sg-modal{background:var(--cream,#FFFDF7);border:1px solid var(--line,#E2D9C9);border-radius:4px;'
    + 'box-shadow:0 12px 36px rgba(74,51,36,.20);width:100%;max-width:400px;margin:auto;padding:20px 22px 22px;text-align:center;position:relative;}'
    + '#sgOverlay .sg-top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 14px;}'
    + '#sgOverlay .sg-label{font-size:13px;color:var(--green-soft,#5B7A63);text-align:left;}'
    + '#sgOverlay .sg-x{appearance:none;border:0;background:none;font:inherit;font-size:13px;font-weight:700;color:var(--green-soft,#5B7A63);cursor:pointer;padding:4px 0;white-space:nowrap;}'
    + '#sgOverlay .sg-x:hover{color:var(--green-deep,#1F3B2C);}'
    + '#sgOverlay .sg-head{font-size:22px;line-height:1.25;font-weight:700;color:var(--green-deep,#1F3B2C);margin:0 0 8px;}'
    + '#sgOverlay .sg-body{font-size:15px;line-height:1.5;color:var(--green-soft,#5B7A63);margin:0 0 18px;}'
    + '#sgOverlay .sg-body b{color:var(--green-deep,#1F3B2C);}'
    + '#sgOverlay .sg-tries{font-size:13px;color:var(--green-soft,#5B7A63);margin:10px 0 0;}'
    /* the dotted card the stars land on */
    + '#sgOverlay .sg-stage{position:relative;width:100%;aspect-ratio:4/3;margin:0 0 14px;border:1px solid var(--line,#E2D9C9);border-radius:3px;overflow:hidden;'
    + 'background:var(--cream,#FFFDF7) radial-gradient(circle,#E6E9EC 1.3px,transparent 1.5px) 0 0/18px 18px;}'
    + '#sgOverlay .sg-stage svg{display:block;width:100%;height:100%;transition:opacity .3s ease;}'
    + '#sgOverlay .sg-stage.is-hidden svg{opacity:0;}'
    + '#sgOverlay .sg-q{position:absolute;inset:0;display:none;align-items:center;justify-content:center;font-size:72px;font-weight:700;color:var(--line,#E2D9C9);}'
    + '#sgOverlay .sg-stage.is-hidden .sg-q{display:flex;}'
    + '#sgOverlay .sg-count{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;'
    + 'font-size:64px;font-weight:700;color:var(--green-deep,#1F3B2C);text-shadow:0 0 12px #fff,0 0 4px #fff;}'
    + '#sgOverlay .sg-star{transform-box:fill-box;transform-origin:center;animation:sgPop .28s cubic-bezier(.3,1.6,.6,1) both;}'
    + '@keyframes sgPop{from{transform:scale(0);}to{transform:scale(1);}}'
    + '#sgOverlay .sg-timer{height:8px;border-radius:999px;background:var(--tint,#EEF3EA);overflow:hidden;margin:0 0 8px;}'
    + '#sgOverlay .sg-timer i{display:block;height:100%;width:100%;background:var(--star,#F6E17E);border-radius:999px;transform-origin:left center;}'
    + '#sgOverlay .sg-secs{font-size:14px;color:var(--green-soft,#5B7A63);margin:0;min-height:21px;}'
    + '#sgOverlay .sg-secs b{color:var(--green-deep,#1F3B2C);font-size:18px;}'
    + '#sgOverlay .sg-row{display:flex;gap:10px;margin:0 0 10px;}'
    + '#sgOverlay .sg-input{flex:1;min-width:0;border:1px solid var(--green-deep,#1F3B2C);border-radius:3px;background:#fff;'
    + 'font:inherit;font-size:24px;font-weight:700;color:var(--green-deep,#1F3B2C);text-align:center;padding:10px 12px;}'
    + '#sgOverlay .sg-input:focus{outline:2px solid var(--star,#F6E17E);outline-offset:1px;}'
    + '#sgOverlay .sg-input::placeholder{font-size:16px;font-weight:400;color:var(--green-soft,#5B7A63);}'
    + '#sgOverlay .sg-btn{appearance:none;display:block;width:100%;background:var(--green-deep,#1F3B2C);border:1px solid var(--green-deep,#1F3B2C);'
    + 'border-radius:3px;padding:14px 20px;color:var(--cream,#FFFDF7);font-family:inherit;font-weight:700;font-size:16px;cursor:pointer;transition:filter .15s ease;}'
    + '#sgOverlay .sg-btn:hover{filter:brightness(1.15);}'
    + '#sgOverlay .sg-row .sg-btn{width:auto;flex:none;}'
    + '#sgOverlay .sg-btn.ghost{background:transparent;color:var(--green-deep,#1F3B2C);margin-top:10px;}'
    + '#sgOverlay .sg-btn.ghost:hover{filter:none;background:var(--tint,#EEF3EA);}'
    + '#sgOverlay .sg-tele{display:flex;align-items:center;justify-content:center;gap:9px;border:1px solid var(--green-deep,#1F3B2C);border-radius:3px;'
    + 'padding:13px 20px;margin:0 0 10px;color:var(--green-deep,#1F3B2C);font-weight:700;font-size:16px;line-height:1.4;text-decoration:none;}'
    + '#sgOverlay .sg-tele svg{width:22px;height:22px;flex:none;}'
    + '#sgOverlay .sg-tele:hover{background:var(--tint,#EEF3EA);}'
    + '#sgOverlay .sg-tele:focus-visible{outline:2px solid var(--brown,#4A3324);outline-offset:2px;}'
    + '#sgOverlay .sg-err{font-size:13px;color:#C98A6B;margin:0 0 4px;min-height:19px;}'
    + '#sgOverlay .sg-verdict{font-size:24px;line-height:1.2;font-weight:700;color:var(--brown,#4A3324);margin:0 0 4px;}'
    + '#sgOverlay .sg-facts{font-size:15px;line-height:1.45;color:var(--green-soft,#5B7A63);margin:0 0 14px;}'
    + '#sgOverlay .sg-facts b{color:var(--green-deep,#1F3B2C);}'
    + '#sgOverlay .sg-curve{background:var(--tint,#EEF3EA);border:1px solid var(--line,#E2D9C9);border-radius:3px;padding:12px 10px 10px;margin:0 0 16px;}'
    + '#sgOverlay .sg-curve svg{display:block;width:100%;height:auto;overflow:visible;}'
    + '#sgOverlay .sg-note{font-size:13px;line-height:1.45;color:var(--green-soft,#5B7A63);margin:6px 0 0;}'
    + '#sgOverlay .sg-note b{color:var(--green-deep,#1F3B2C);}'
    + '#sgOverlay .sg-overall{margin:0 0 14px;}'
    + '#sgOverlay .sg-level{font-size:13px;font-weight:700;color:var(--green-deep,#1F3B2C);white-space:nowrap;}'
    + '#sgOverlay .sg-again{margin:0 0 14px;font-size:14px;}'
    + '#sgOverlay .sg-rank{font-size:17px;font-weight:700;color:var(--green-deep,#1F3B2C);margin:8px 0 2px;}'
    + '#sgOverlay .sg-tries-list{margin:0 0 8px;text-align:left;}'
    + '#sgOverlay .sg-try{background:var(--tint,#EEF3EA);border:1px solid var(--line,#E2D9C9);border-radius:3px;padding:10px 10px 6px;margin:0 0 8px;}'
    + '#sgOverlay .sg-try.best{border-color:var(--green-deep,#1F3B2C);}'
    + '#sgOverlay .sg-try svg{display:block;width:100%;height:auto;overflow:visible;}'
    + '#sgOverlay .sg-try-line{display:flex;justify-content:space-between;gap:10px;font-size:14px;color:var(--green-soft,#5B7A63);margin:0 0 4px;}'
    + '#sgOverlay .sg-try-line b{color:var(--green-deep,#1F3B2C);}'
    + '#sgOverlay .sg-try-beat{font-weight:700;color:var(--green-deep,#1F3B2C);white-space:nowrap;}'
    + '#sgOverlay .sg-key{margin:0 0 14px;}'
    + '#sgOverlay .sg-list{list-style:none;padding:0;margin:0 0 16px;text-align:left;border-top:1px solid var(--line,#E2D9C9);}'
    + '#sgOverlay .sg-list li{display:flex;justify-content:space-between;gap:10px;padding:9px 2px;border-bottom:1px solid var(--line,#E2D9C9);font-size:15px;color:var(--green-soft,#5B7A63);}'
    + '#sgOverlay .sg-list li b{color:var(--green-deep,#1F3B2C);}'
    + '#sgOverlay .sg-list li.best{color:var(--brown,#4A3324);}'
    + '@media (prefers-reduced-motion:reduce){#sgOverlay .sg-star{animation:none;}#sgOverlay .sg-stage svg{transition:none;}}'
    /* the invitation on the order confirmation */
    + '#successOverlay .so-game{border:1px dashed var(--green-soft,#5B7A63);border-radius:3px;padding:14px 16px 18px;margin:0 0 16px;}'
    + '#successOverlay .so-game-title{font-size:15px;font-weight:700;color:var(--brown,#4A3324);margin:0 0 12px;}'
    /* the button is a patch of the outlet's plaid from the picker, with the
       words sewn on and a stitched line round the inside */
    + '#successOverlay .so-game-btn{appearance:none;position:relative;border:0;border-radius:2px;cursor:pointer;'
    + 'padding:15px 30px;font-family:inherit;font-weight:800;font-size:18px;letter-spacing:.04em;color:var(--ink);'
    + 'text-shadow:0 1px 0 var(--ink-glow),0 0 3px var(--ink-glow);'
    + 'box-shadow:0 4px 8px rgba(40,30,20,.22);'
    + '--cloth:#9479CF;--s1:rgba(255,255,255,.6);--s2:rgba(160,225,205,.75);--s3:rgba(70,40,130,.35);'
    + '--ink:#FFFDF7;--ink-glow:rgba(45,20,85,.7);'
    + 'background:repeating-linear-gradient(45deg,rgba(255,255,255,.06) 0 1px,transparent 1px 3px),'
    + 'repeating-linear-gradient(90deg,transparent 0 14px,var(--s1) 14px 16px,transparent 16px 26px,var(--s2) 26px 27px,transparent 27px 38px,var(--s3) 38px 50px,transparent 50px 62px),'
    + 'repeating-linear-gradient(0deg,transparent 0 14px,var(--s1) 14px 16px,transparent 16px 26px,var(--s2) 26px 27px,transparent 27px 38px,var(--s3) 38px 50px,transparent 50px 62px),'
    + 'var(--cloth);}'
    + '#successOverlay .so-game-btn::after{content:"";position:absolute;inset:5px;border:1.5px dashed var(--ink);border-radius:1px;opacity:.85;pointer-events:none;}'
    + '#successOverlay .so-game-btn[data-outlet="punggol"]{--cloth:#F8DC72;--s1:rgba(255,255,255,.75);--s2:rgba(236,140,165,.6);--s3:rgba(214,160,40,.32);--ink:#6B4A1E;--ink-glow:rgba(255,250,225,.8);}'
    + '#successOverlay .so-game-btn:focus-visible{outline:2px solid var(--green-deep,#1F3B2C);outline-offset:4px;}';

  var styleEl = document.createElement('style');
  styleEl.id = 'starGameStyle';
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  // ---- helpers -----------------------------------------------------------------------
  function el(html) { var d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; }
  function rand(a, b) { return a + Math.random() * (b - a); }

  // Tries per order, kept on the phone: { "HR-1234": [{ answer, guess }, ...] }
  function loadAll() {
    try { var v = JSON.parse(localStorage.getItem(TRIES_KEY) || '{}'); return v && typeof v === 'object' ? v : {}; }
    catch (e) { return {}; }
  }
  function getTries(key) { var a = loadAll()[key]; return Array.isArray(a) ? a : []; }
  function addTry(key, t) {
    var all = loadAll(), list = Array.isArray(all[key]) ? all[key] : [];
    list.push(t); all[key] = list;
    var keys = Object.keys(all);                    // keep only the last few orders
    if (keys.length > 20) keys.slice(0, keys.length - 20).forEach(function (k) { delete all[k]; });
    try { localStorage.setItem(TRIES_KEY, JSON.stringify(all)); } catch (e) {}
    return list;
  }

  // ---- Making a round ------------------------------------------------------------
  // How many: any number from MIN_STARS to MAX_STARS, but never close to a
  // count this order already had (within 6, or within 20% for big ones),
  // so the 3 tries don't feel alike.
  function pickCount(done) {
    for (var t = 0; t < 50; t++) {
      var n = MIN_STARS + Math.floor(Math.random() * (MAX_STARS - MIN_STARS + 1));
      if (!done.some(function (d) { return Math.abs(d.answer - n) < Math.max(6, 0.2 * Math.max(n, d.answer)); })) return n;
    }
    return MIN_STARS + Math.floor(Math.random() * (MAX_STARS - MIN_STARS + 1));
  }

  // How they're laid out. Each one fools the eye in its own way, and `bias`
  // is how much it moves the usual guess (see typicalGuess):
  //   scatter  plain random sprinkle (the baseline)
  //   clumps   bunched in same-colour groups: bunched and grouped stars
  //            look like fewer (Krueger 1972; grouping by proximity and colour)
  //   grid     evenly spaced: regular arrays look like more
  //            (the regular-random numerosity illusion, Ginsburg 1976)
  //   mirror   mirror-symmetric: symmetric arrays look like fewer
  //   giants   a few huge stars among tiny ones (no known pull either way,
  //            just harder to count)
  var LAYOUTS = {
    scatter: { bias: 1.00, note: '' },
    clumps:  { bias: 0.9, note: 'Bunched-up stars look like fewer, so' },
    grid:    { bias: 1.08, note: 'Neat, even spacing looks like more, so' },
    mirror:  { bias: 0.94, note: 'Mirror patterns look like fewer, so' },
    giants:  { bias: 1.00, note: '' }
  };
  var LAYOUT_IDS = Object.keys(LAYOUTS);

  // A layout this order hasn't had yet, picked at random.
  function pickLayout(done) {
    var used = done.map(function (d) { return d.layout; });
    var open = LAYOUT_IDS.filter(function (id) { return used.indexOf(id) === -1; });
    if (!open.length) open = LAYOUT_IDS;
    return open[Math.floor(Math.random() * open.length)];
  }

  function pickColor() { return COLORS[Math.floor(Math.random() * COLORS.length)]; }

  // Star sizes and the gap between stars shrink as the count grows, so up
  // to 150 still fit on the card without touching. K is set per round.
  var K = 1;
  function sizeFor(want) { return Math.min(1, Math.sqrt(26 / want)); }

  // Adds a star if it fits inside the card and touches no other star.
  function fits(stars, x, y, r) {
    var gap = Math.max(2.5, 6 * K), edge = Math.max(4, 8 * K);
    if (x < r + edge || x > W - r - edge || y < r + edge || y > H - r - edge) return false;
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i], dx = s.x - x, dy = s.y - y;
      if (dx * dx + dy * dy < Math.pow(s.r + r + gap, 2)) return false;
    }
    return true;
  }
  function put(stars, x, y, r, c) {
    if (!fits(stars, x, y, r)) return false;
    stars.push({ x: x, y: y, r: r, rot: Math.round(rand(-36, 36)), c: c || pickColor() });
    return true;
  }
  function gauss() { return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()); }

  // A fresh round of `want` stars in the given layout. The answer is however
  // many actually landed (almost always `want`).
  function makeRound(want, layout) {
    var stars = [], t = 0, small = want > 28;
    K = sizeFor(want);
    if (layout === 'clumps') {
      var k = Math.min(7, Math.max(2, Math.round(want / 8))), centres = [];
      while (centres.length < k && t++ < 500) {
        var cx = rand(70, W - 70), cy = rand(60, H - 60);
        if (centres.every(function (c) { return Math.hypot(c.x - cx, c.y - cy) > (k > 5 ? 95 : 120); })) centres.push({ x: cx, y: cy, c: COLORS[centres.length % COLORS.length] });
      }
      t = 0;
      while (stars.length < want && t++ < 30000) {
        var c = centres[stars.length % centres.length], spread = 18 + 3 * Math.sqrt(want / k) + t / 1500;
        put(stars, c.x + gauss() * spread, c.y + gauss() * spread, Math.max(3.5, rand(6, small ? 11 : 14) * K), c.c);
      }
    } else if (layout === 'grid') {
      var cols = Math.ceil(Math.sqrt(want * W / H)), rows = Math.ceil(want / cols);
      var cw = (W - 30) / cols, ch = (H - 30) / rows, r = Math.min(cw, ch) * 0.22, cells = [];
      for (var i = 0; i < cols * rows; i++) cells.push(i);
      cells.sort(function () { return Math.random() - 0.5; });
      cells.slice(0, want).forEach(function (i) {
        var gx = 15 + cw * (i % cols + 0.5), gy = 15 + ch * (Math.floor(i / cols) + 0.5);
        stars.push({ x: gx + rand(-4, 4), y: gy + rand(-4, 4), r: r * rand(0.85, 1.1), rot: Math.round(rand(-36, 36)), c: pickColor() });
      });
    } else if (layout === 'mirror') {
      var half = Math.floor(want / 2), mid = W / 2;
      if (want % 2) put(stars, mid, rand(30, H - 30), Math.max(3.5, rand(8, 13) * K));
      while (stars.length < want - 1 && t++ < 30000) {
        var r2 = Math.max(3.5, rand(7, small ? 14 : 18) * K), x = rand(r2 + 8, mid - r2 - 4), y = rand(r2 + 8, H - r2 - 8), mx = 2 * mid - x;
        if (fits(stars, x, y, r2) && fits(stars.concat([{ x: x, y: y, r: r2 }]), mx, y, r2)) {
          var col = pickColor(), rot = Math.round(rand(-36, 36));
          stars.push({ x: x, y: y, r: r2, rot: rot, c: col }, { x: mx, y: y, r: r2, rot: -rot, c: col });
        }
      }
      for (var u = 0; stars.length < want && u < 400; u++) put(stars, mid, rand(20, H - 20), Math.max(3.5, 7 * K));
    } else if (layout === 'giants') {
      var big = 2 + Math.floor(Math.random() * 3);
      while (stars.length < Math.min(big, want) && t++ < 2000) put(stars, rand(40, W - 40), rand(40, H - 40), rand(26, 34) * Math.max(0.7, K));
      t = 0;
      while (stars.length < want && t++ < 30000) put(stars, rand(0, W), rand(0, H), Math.max(3, rand(5, 8) * Math.max(0.6, K)));
    } else {
      while (stars.length < want && t++ < 30000) put(stars, rand(0, W), rand(0, H), Math.max(3.5, rand(7, small ? 15 : 19) * K));
    }
    return stars;
  }

  function sprinkleSvg(stars, animate) {
    var out = '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'
      + '<defs><path id="sgStarP" d="' + STAR_PATH + '"/></defs>';
    stars.forEach(function (s, i) {
      out += '<g transform="translate(' + s.x.toFixed(1) + ' ' + s.y.toFixed(1) + ') rotate(' + s.rot + ') scale(' + (s.r / 10).toFixed(3) + ') translate(-12 -12)">'
        + '<use href="#sgStarP" fill="' + s.c + '"'
        + (animate ? ' class="sg-star" style="animation-delay:' + Math.round(i / stars.length * 300) + 'ms"' : '')
        + '/></g>';
    });
    return out + '</svg>';
  }

  // The guess on a curve: the little Gens Matcha star (img/star.png, 88x80),
  // centred on the point.
  var MARKER_SRC = window.STAR_GAME_MARKER || '/img/star.png', MW = 26, MH = Math.round(26 * 80 / 88);
  function marker(x, y) {
    return '<image href="' + MARKER_SRC + '" width="' + MW + '" height="' + MH + '" x="' + (x - MW / 2).toFixed(1)
      + '" y="' + (y - MH / 2 - 2).toFixed(1) + '"/>';
  }

  // ---- How people usually guess -----------------------------------------------------
  // A model of what a crowd would guess for a round, built from studies of
  // judging counts at a glance, plus what 5 seconds of looking allows:
  //  - Some people simply count it. With 5 seconds that's most people for a
  //    handful, about half at a dozen, few past 20, almost nobody past 30
  //    (pExact). They all land exactly on the answer: the spike.
  //  - Everyone else estimates. Up to about 20 those estimates centre close
  //    to right; past 20 they run low, more so the bigger the round
  //    (Krueger 1972/1982; the "second elbow" at ~20, 2019). People here get
  //    5 seconds and usually count part of it first, so the drop is gentler
  //    than in a split-second flash: 88 -> ~72, 150 -> ~116.
  //  - Estimates spread in proportion to their size (Weber's law), on a
  //    log-normal shape, tight for small rounds and about +/-18% for big ones.
  //  - The layout nudges the estimates (LAYOUTS bias above).
  function pExact(n) { return 0.95 / (1 + Math.exp((n - 14) / 3.5)); }
  function typicalGuess(n, layout) {
    var m = n <= 20 ? Math.pow(n, 0.98) : Math.pow(20, 0.98) * Math.pow(n / 20, 0.9);
    var bias = (LAYOUTS[layout] || LAYOUTS.scatter).bias;
    var w = Math.min(1, Math.max(0, (n - 6) / 14));   // tiny rounds get counted whatever the layout
    return m * (1 + (bias - 1) * w);
  }
  function spreadLog(n) { return n <= 5 ? 0.05 : Math.min(0.18, 0.05 + 0.01 * (n - 5)); }

  function erf(x) {                                  // Abramowitz & Stegun 7.1.26
    var t = 1 / (1 + 0.3275911 * Math.abs(x));
    var y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return x >= 0 ? y : -y;
  }
  function logNormCdf(x, m, sd) { return x <= 0 ? 0 : 0.5 * (1 + erf((Math.log(x) - m) / (sd * Math.SQRT2))); }

  // The share of people who'd say exactly k, for a round of n stars.
  function makeCrowd(n, layout) {
    var pe = pExact(n), m = Math.log(typicalGuess(n, layout)), sd = spreadLog(n);
    function p(k) {
      if (k < 1) return 0;
      var est = logNormCdf(k + 0.5, m, sd) - logNormCdf(k - 0.5, m, sd);
      return (1 - pe) * est + (k === n ? pe : 0);
    }
    return { n: n, p: p, pe: pe, typical: Math.round(typicalGuess(n, layout)),
             top: Math.ceil(Math.exp(m + 3.2 * sd)) + 2, bottom: Math.max(1, Math.floor(Math.exp(m - 3.2 * sd)) - 2) };
  }

  // Krillion-style: the share of the crowd this guess beat (ties count half).
  function closerThan(crowd, guess) {
    var mine = Math.abs(guess - crowd.n), beat = 0, tie = 0, hi = Math.max(crowd.top, guess, crowd.n) * 2 + 10;
    for (var k = 1; k <= hi; k++) {
      var d = Math.abs(k - crowd.n), q = crowd.p(k);
      if (d > mine) beat += q; else if (d === mine) tie += q;
    }
    return Math.max(0, Math.min(99, Math.round(100 * (beat + tie / 2))));
  }

  // The crowd as bars, one per guess (grouped when the range is wide).
  // The answer's bar is dark green, the guess is the Gens Matcha star.
  function crowdSvg(crowd, guess, opts) {
    opts = opts || {};
    var CW = 320, CH = opts.small ? 74 : 124, base = CH - (opts.small ? 18 : 30), top = opts.small ? 16 : 22;
    var lo = Math.max(1, Math.min(crowd.bottom, crowd.n, guess) - 1), hi = Math.max(crowd.top, crowd.n, guess) + 1;
    var span = hi - lo + 1, step = Math.max(1, Math.ceil(span / 46)), bins = [];
    lo = Math.max(1, lo - ((lo - 1) % step));
    for (var x = lo; x <= hi; x += step) {
      var t = 0;
      for (var k = x; k < x + step; k++) t += crowd.p(k);
      bins.push({ a: x, b: x + step - 1, p: t });
    }
    var maxP = Math.max.apply(null, bins.map(function (b) { return b.p; })) || 1;
    var bw = (CW - 12) / bins.length;
    function binOf(v) { for (var i = 0; i < bins.length; i++) if (v >= bins[i].a && v <= bins[i].b) return i; return v < lo ? 0 : bins.length - 1; }
    var ai = binOf(crowd.n), gi = binOf(guess);
    var out = '<svg viewBox="0 0 ' + CW + ' ' + CH + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'
      + crowd.n + ' stars. You guessed ' + guess + '. Most people guess around ' + crowd.typical + '.">';
    bins.forEach(function (bn, i) {
      var h = Math.max(bn.p > 0.0005 ? 1.5 : 0, (base - top) * bn.p / maxP);
      out += '<rect x="' + (6 + i * bw + 0.6).toFixed(1) + '" y="' + (base - h).toFixed(1) + '" width="' + Math.max(1, bw - 1.2).toFixed(1)
        + '" height="' + h.toFixed(1) + '" rx="1" fill="' + (i === ai ? 'var(--green-deep,#1F3B2C)' : 'var(--green-soft,#5B7A63)') + '"'
        + (i === ai ? '' : ' fill-opacity=".45"') + '/>';
    });
    out += '<line x1="6" x2="' + (CW - 6) + '" y1="' + base + '" y2="' + base + '" stroke="var(--green-soft,#5B7A63)"/>';
    var gx = 6 + (gi + 0.5) * bw, gh = (base - top) * bins[gi].p / maxP;
    out += marker(gx, Math.max(top - 2, base - gh - 11));
    if (!opts.small) {
      var ax = 6 + (ai + 0.5) * bw, ly = base + 18;
      function anchor(x) { return x < 40 ? 'start' : x > CW - 40 ? 'end' : 'middle'; }
      if (ai === gi) {
        out += '<text x="' + ax + '" y="' + ly + '" text-anchor="' + anchor(ax) + '" font-size="13" font-weight="700" fill="var(--green-deep,#1F3B2C)">'
          + (guess === crowd.n ? 'Answer ' + crowd.n + ' · you' : 'Answer ' + crowd.n + ' · you ' + guess) + '</text>';
      } else {
        var close = Math.abs(ax - gx) < 78;
        out += '<text x="' + ax + '" y="' + ly + '" text-anchor="' + (close ? (ax > gx ? 'start' : 'end') : anchor(ax)) + '" font-size="13" font-weight="700" fill="var(--green-deep,#1F3B2C)">Answer ' + crowd.n + '</text>'
          + '<text x="' + gx + '" y="' + ly + '" text-anchor="' + (close ? (gx > ax ? 'start' : 'end') : anchor(gx)) + '" font-size="13" font-weight="700" fill="var(--brown,#4A3324)">You ' + guess + '</text>';
      }
    }
    return out + '</svg>';
  }

  // "Closer than 74% of people", or for an exact guess how many others
  // would also have nailed it.
  function rankLine(crowd, guess, beat) {
    if (guess !== crowd.n) return 'Better than ' + beat + '% of people';
    var share = Math.round(100 * crowd.p(crowd.n));
    return share >= 40 ? share + '% of people get this' : 'Only ' + Math.max(1, share) + '% of people get this';
  }



  function verdict(answer, mine) {
    var off = Math.abs(mine - answer), pct = off / answer;
    if (off === 0) return 'Bullseye!';
    if (off === 1 || pct <= 0.05) return 'So close!';
    if (pct <= 0.15) return 'Sharp eyes!';
    if (pct <= 0.30) return 'Not bad!';
    if (pct <= 0.50) return 'Ooh, a bit off';
    return 'Way off, but fun!';
  }

  // ---- the overlay -------------------------------------------------------------------
  var overlay, body, key = '', tele = '', stars = null, layout = 'scatter', tick = null, lastFocus = null;

  function build() {
    if (overlay) return;
    overlay = el('<div id="sgOverlay" aria-hidden="true"><div class="sg-modal" role="dialog" aria-modal="true" aria-label="Star Light game">'
      + '<div class="sg-top"><span class="sg-label" id="sgLabel"></span>'
      + '<button type="button" class="sg-x" id="sgClose">Back to my order</button></div>'
      + '<div id="sgBody"></div></div></div>');
    document.body.appendChild(overlay);
    body = overlay.querySelector('#sgBody');
    overlay.querySelector('#sgClose').addEventListener('click', close);
    overlay.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  }

  function stopTimer() { if (tick) { clearInterval(tick); tick = null; } }
  function left() { return Math.max(0, MAX_TRIES - getTries(key).length); }

  function showIntro() {
    stopTimer();
    if (!left()) return showSummary();
    var n = left();
    body.innerHTML = ''
      + '<p class="sg-head">Star Light</p>'
      + '<p class="sg-body">How many stars can you count in <b>' + LOOK_SECONDS + ' seconds</b>?</p>'
      + '<button type="button" class="sg-btn" id="sgGo">I’m ready</button>'
      + '<p class="sg-tries">' + (n + ' tr' + (n === 1 ? 'y' : 'ies') + ' left') + '</p>';
    var go = body.querySelector('#sgGo');
    go.addEventListener('click', showLook);
    go.focus();
  }

  function showLook() {
    stopTimer();
    if (!left()) return showSummary();
    var done = getTries(key);
    layout = pickLayout(done);
    stars = makeRound(pickCount(done), layout);
    var mine = stars;
    body.innerHTML = ''
      + '<p class="sg-head">Count!</p>'
      + '<div class="sg-stage" id="sgStage">' + sprinkleSvg(stars, true) + '<span class="sg-q" aria-hidden="true">?</span></div>'
      + '<div class="sg-timer"><i id="sgBar"></i></div>'
      + '<p class="sg-secs" id="sgSecs" aria-live="polite"><b>' + LOOK_SECONDS + '</b></p>';
    var bar = body.querySelector('#sgBar'), secs = body.querySelector('#sgSecs');
    setTimeout(function () {                      // the clock starts once every star has popped in
      if (stars !== mine) return;
      var t0 = Date.now(), total = LOOK_SECONDS * 1000;
      tick = setInterval(function () {
        var l = Math.max(0, total - (Date.now() - t0));
        bar.style.transform = 'scaleX(' + (l / total).toFixed(4) + ')';
        var s = Math.ceil(l / 1000);
        secs.innerHTML = '<b>' + s + '</b>';
        if (l <= 0) { stopTimer(); showGuess(); }
      }, 50);
    }, 600);
  }

  function showGuess() {
    var stage = body.querySelector('#sgStage');
    if (stage) stage.classList.add('is-hidden');
    body.querySelector('.sg-head').textContent = 'How many?';
    body.querySelector('.sg-timer').remove();
    var form = el('<form novalidate><div class="sg-row">'
      + '<input class="sg-input" id="sgIn" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off" placeholder="Your guess" aria-label="Your guess">'
      + '<button type="submit" class="sg-btn">Guess</button></div>'
      + '<p class="sg-err" aria-live="polite"></p></form>');
    body.querySelector('#sgSecs').replaceWith(form);
    var input = form.querySelector('#sgIn');
    input.addEventListener('input', function () { input.value = input.value.replace(/\D/g, '').slice(0, 3); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var g = parseInt(input.value, 10);
      if (!(g >= 0 && g <= 999) || input.value === '') { form.querySelector('.sg-err').textContent = 'Type a number.'; input.focus(); return; }
      showResult(g);
    });
    setTimeout(function () { input.focus(); }, 50);
  }

  function showResult(mine) {
    var answer = stars.length, off = Math.abs(mine - answer);
    var crowd = makeCrowd(answer, layout), beat = closerThan(crowd, mine);
    addTry(key, { answer: answer, guess: mine, layout: layout, beat: beat });
    var n = left();
    body.innerHTML = ''
      + '<p class="sg-verdict">' + verdict(answer, mine) + '</p>'
      + '<p class="sg-facts"><b>' + answer + '</b> stars · you said <b>' + mine + '</b></p>'
      + '<div class="sg-stage">' + sprinkleSvg(stars, false) + '<span class="sg-count">' + answer + '</span></div>'
      + '<div class="sg-curve">' + crowdSvg(crowd, mine)
      + '<p class="sg-rank">' + rankLine(crowd, mine, beat) + '</p>'
      + '</div>'
      + (n ? '<button type="button" class="sg-btn" id="sgAgain">Try again (' + n + ')</button>'
           : '<button type="button" class="sg-btn" id="sgAgain">See my score</button>')
      + '<button type="button" class="sg-btn ghost" id="sgBack">Back to my order</button>';
    body.querySelector('#sgAgain').addEventListener('click', n ? showLook : showSummary);
    body.querySelector('#sgBack').addEventListener('click', close);
  }

  // ---- The overall score -------------------------------------------------------------
  // How hard a round is = the share of people who don't get it exactly
  // (a 9-star round is ~0.15, anything past ~30 is ~1). Each round's
  // "beat X%" counts in proportion to that, so nailing an easy round is
  // worth little and a good guess on a big one is worth a lot.
  function difficulty(crowd) { return Math.max(0.05, 1 - crowd.p(crowd.n)); }
  function weighted(beats, ws) {
    var t = 0, w = 0;
    for (var i = 0; i < beats.length; i++) { t += beats[i] * ws[i]; w += ws[i]; }
    return w ? t / w : 0;
  }

  // Plays the same rounds with a pretend crowd of 4000: each person guesses
  // every round from that round's crowd, and gets the same weighted score.
  // Returns where the player lands among them, plus the crowd's scores.
  function overallVsCrowd(rounds, mine) {
    var tables = rounds.map(function (r) {
      var c = r.crowd, hi = Math.max(c.top, c.n) * 2 + 10, cdf = [], beat = [], run = 0;
      for (var k = 1; k <= hi; k++) { run += c.p(k); cdf.push(run); beat.push(closerThan(c, k)); }
      return { cdf: cdf, beat: beat };
    });
    var ws = rounds.map(function (r) { return r.w; }), seed = 12345, scores = [];
    function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }   // same crowd every time
    for (var i = 0; i < 4000; i++) {
      var b = tables.map(function (t) {
        var u = rnd() * t.cdf[t.cdf.length - 1], lo = 0, hi = t.cdf.length - 1;
        while (lo < hi) { var mid = (lo + hi) >> 1; if (t.cdf[mid] < u) lo = mid + 1; else hi = mid; }
        return t.beat[lo];
      });
      scores.push(weighted(b, ws));
    }
    var below = 0, tie = 0;
    scores.forEach(function (x) { if (x < mine - 0.25) below++; else if (x <= mine + 0.25) tie++; });
    return { better: Math.max(0, Math.min(99, Math.round(100 * (below + tie / 2) / scores.length))), scores: scores };
  }

  // The crowd's overall scores as bars (0-100), the player as the star.
  function overallSvg(scores, mine) {
    var CW = 320, CH = 116, base = CH - 22, top = 22, nb = 25, bins = [];
    for (var i = 0; i < nb; i++) bins.push(0);
    scores.forEach(function (x) { bins[Math.min(nb - 1, Math.floor(x / (100 / nb)))]++; });
    var maxB = Math.max.apply(null, bins) || 1, bw = (CW - 12) / nb, mi = Math.min(nb - 1, Math.floor(mine / (100 / nb)));
    var out = '<svg viewBox="0 0 ' + CW + ' ' + CH + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Your overall score among everyone’s">';
    bins.forEach(function (c, i) {
      var h = Math.max(c ? 1.5 : 0, (base - top) * c / maxB);
      out += '<rect x="' + (6 + i * bw + 0.7).toFixed(1) + '" y="' + (base - h).toFixed(1) + '" width="' + (bw - 1.4).toFixed(1) + '" height="' + h.toFixed(1)
        + '" rx="1" fill="' + (i === mi ? 'var(--green-deep,#1F3B2C)' : 'var(--green-soft,#5B7A63)') + '"' + (i === mi ? '' : ' fill-opacity=".45"') + '/>';
    });
    var mx = 6 + (mi + 0.5) * bw, mh = (base - top) * bins[mi] / maxB;
    out += '<line x1="6" x2="' + (CW - 6) + '" y1="' + base + '" y2="' + base + '" stroke="var(--green-soft,#5B7A63)"/>'
      + marker(mx, Math.max(top - 2, base - mh - 11))
      + '<text x="' + Math.min(CW - 40, Math.max(40, mx)) + '" y="' + (base + 17) + '" text-anchor="middle" font-size="13" font-weight="700" fill="var(--brown,#4A3324)">You</text>'
      ;
    return out + '</svg>';
  }

  function levelOf(w) { return w < 0.5 ? 'Easy' : w < 0.9 ? 'Medium' : 'Hard'; }

  // The 3-tries screen: one overall score, weighted by difficulty, on one
  // curve of how a crowd playing the same rounds would score.
  function showSummary() {
    stopTimer();
    var rounds = getTries(key).map(function (t) {
      var c = makeCrowd(t.answer, t.layout);
      return { t: t, crowd: c, w: difficulty(c), beat: closerThan(c, t.guess) };
    });
    if (!rounds.length) return showIntro();
    var mine = weighted(rounds.map(function (r) { return r.beat; }), rounds.map(function (r) { return r.w; }));
    var vs = overallVsCrowd(rounds, mine);
    body.innerHTML = ''
      + '<p class="sg-head">Your score</p>'
      + '<p class="sg-verdict sg-overall">Better than ' + vs.better + '% of people</p>'
      + '<div class="sg-curve">' + overallSvg(vs.scores, mine)
      + '</div>'
      + '<ul class="sg-list">' + rounds.map(function (r, i) {
          var o = Math.abs(r.t.guess - r.t.answer);
          return '<li><span><b>' + r.t.answer + '</b> stars · you said <b>' + r.t.guess + '</b>' + (o ? '' : ' ✔') + '</span>'
            + '<span class="sg-level">' + levelOf(r.w) + '</span></li>';
        }).join('') + '</ul>'
      + '<p class="sg-body sg-again">3 more tries with your next order</p>'
      + (tele ? '<a class="sg-tele" href="' + tele + '" target="_blank" rel="noopener noreferrer">' + TELE_ICON + 'Join our Telegram</a>' : '')
      + '<button type="button" class="sg-btn" id="sgBack">Back to my order</button>';
    body.querySelector('#sgBack').addEventListener('click', close);
  }

  function open(opts) {
    build();
    key = String((opts && opts.key) || 'no-ref');
    tele = (opts && opts.tele) || '';
    overlay.querySelector('#sgLabel').textContent = (opts && opts.label) || '';
    lastFocus = document.activeElement;
    overlay.style.display = 'flex';
    overlay.setAttribute('aria-hidden', 'false');
    void overlay.offsetWidth;
    overlay.classList.add('is-open');
    showIntro();
  }

  function close() {
    if (!overlay) return;
    stopTimer();
    stars = null;
    overlay.classList.remove('is-open');
    overlay.setAttribute('aria-hidden', 'true');
    setTimeout(function () { if (!overlay.classList.contains('is-open')) overlay.style.display = 'none'; }, 260);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  window.StarGame = { open: open, close: close };
})();
