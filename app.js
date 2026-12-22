// Ahmet Karakoc — Engineering Workbench (ahmetkarakoch.github.io)
// Zero external dependencies. Ready for static hosting anywhere.

(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);

  // ─── Toast Notification ───────────────────────────────────────────────────
  let toastTimer = null;
  function toast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2000);
  }

  // ─── Live DFW Local Clock & Footer Year ───────────────────────────────────
  $('year').textContent = new Date().getFullYear();
  function updateClock() {
    try {
      const fmt = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Chicago',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
      $('clock-tag').textContent = `DFW ${fmt.format(new Date())} CT`;
    } catch {
      $('clock-tag').textContent = 'DFW · TX';
    }
  }
  updateClock();
  setInterval(updateClock, 15000);

  // ─── Boredom Level Coupled Mode ───────────────────────────────────────────
  // "the more bored the better performing"
  const BOREDOM_LEVELS = [
    { label: 'LOW',      output: '42%',  freq: 1.2, amp: 0.48, trig: 'IDLE',   crit: false },
    { label: 'MED',      output: '68%',  freq: 1.9, amp: 0.68, trig: 'AUTO',   crit: false },
    { label: 'HIGH',     output: '84%',  freq: 2.4, amp: 0.82, trig: 'AUTO',   crit: false },
    { label: 'CRITICAL', output: '117%', freq: 4.1, amp: 0.98, trig: 'LOCKED', crit: true  },
  ];
  let boredomIdx = 2;
  let waveMode = 'sine';
  let pulseBoost = 0;

  function applyBoredom() {
    const b = BOREDOM_LEVELS[boredomIdx];
    $('boredom-val').textContent = b.label;
    $('boredom-pill').classList.toggle('critical', b.crit);
    $('scope-output').textContent = b.output;
    $('scope-trig').textContent = b.trig;
  }

  function cycleBoredom() {
    boredomIdx = (boredomIdx + 1) % BOREDOM_LEVELS.length;
    pulseBoost = 1.0;
    applyBoredom();
    const b = BOREDOM_LEVELS[boredomIdx];
    toast(b.crit ? 'CRITICAL boredom — peak shipping mode engaged' : `Boredom: ${b.label} · Output ${b.output}`);
  }

  $('boredom-pill').addEventListener('click', cycleBoredom);
  $('boredom-pill').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cycleBoredom(); }
  });
  $('btn-bore-me').addEventListener('click', () => {
    boredomIdx = 3;
    pulseBoost = 1.25;
    applyBoredom();
    toast('⚡ Boredom maxed — spinning up another weekend project');
  });

  // ─── Interactive Oscilloscope Canvas ──────────────────────────────────────
  const scopeCanvas = $('scope-canvas');
  const sCtx = scopeCanvas.getContext('2d');
  let scopeTime = 0;
  let pointerX = 0.5;
  let pointerY = 0.5;

  scopeCanvas.addEventListener('pointermove', (e) => {
    const r = scopeCanvas.getBoundingClientRect();
    pointerX = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    pointerY = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
  });

  document.querySelectorAll('[data-wave]').forEach((btn) => {
    btn.addEventListener('click', () => {
      waveMode = btn.dataset.wave;
      document.querySelectorAll('[data-wave]').forEach((b) => b.classList.toggle('active', b === btn));
      pulseBoost = 0.65;
    });
  });

  function drawScope() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = scopeCanvas.clientWidth;
    const h = scopeCanvas.clientHeight;
    if (scopeCanvas.width !== Math.round(w * dpr) || scopeCanvas.height !== Math.round(h * dpr)) {
      scopeCanvas.width = Math.round(w * dpr);
      scopeCanvas.height = Math.round(h * dpr);
    }
    const cw = scopeCanvas.width;
    const ch = scopeCanvas.height;

    const b = BOREDOM_LEVELS[boredomIdx];
    const freq = b.freq + (pointerX - 0.5) * 0.9 + pulseBoost * 1.1;
    const amp = (ch * 0.34) * (b.amp + pulseBoost * 0.14);
    const duty = 0.25 + pointerY * 0.5;
    scopeTime += 0.032 + freq * 0.008;
    pulseBoost *= 0.94;

    $('scope-readout').textContent = `${freq.toFixed(1)} Hz · ${(b.amp * 1.2 + pulseBoost * 0.4).toFixed(2)} V`;

    // Phosphor persistence clear
    sCtx.fillStyle = '#060a0d';
    sCtx.fillRect(0, 0, cw, ch);

    // Graticule grid
    sCtx.strokeStyle = 'rgba(78, 240, 154, 0.09)';
    sCtx.lineWidth = 1;
    for (let i = 1; i < 8; i++) {
      const gx = (cw / 8) * i;
      sCtx.beginPath(); sCtx.moveTo(gx, 0); sCtx.lineTo(gx, ch); sCtx.stroke();
    }
    for (let j = 1; j < 4; j++) {
      const gy = (ch / 4) * j;
      sCtx.beginPath(); sCtx.moveTo(0, gy); sCtx.lineTo(cw, gy); sCtx.stroke();
    }

    // Center baseline
    sCtx.strokeStyle = 'rgba(78, 240, 154, 0.2)';
    sCtx.beginPath(); sCtx.moveTo(0, ch * 0.5); sCtx.lineTo(cw, ch * 0.5); sCtx.stroke();

    // Waveform generator
    const sample = (phase) => {
      if (waveMode === 'sine') return Math.sin(phase);
      if (waveMode === 'square') return Math.sin(phase) >= 0 ? 0.88 : -0.88;
      if (waveMode === 'pwm') {
        const p = ((phase / (Math.PI * 2)) % 1 + 1) % 1;
        return p < duty ? 0.9 : -0.7;
      }
      // RF / noisy burst
      return Math.sin(phase) * 0.6 + Math.sin(phase * 3.7 + scopeTime * 2) * 0.28 + Math.sin(phase * 9.3) * 0.16;
    };

    const drawTrace = (col, lineW, phaseShift, scaleY = 1) => {
      sCtx.beginPath();
      const steps = 180;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = u * cw;
        const phase = u * Math.PI * 2 * (1.8 + freq * 0.55) - scopeTime + phaseShift;
        const y = ch * 0.5 - sample(phase) * amp * scaleY;
        if (i === 0) sCtx.moveTo(x, y);
        else sCtx.lineTo(x, y);
      }
      sCtx.strokeStyle = col;
      sCtx.lineWidth = lineW * dpr;
      sCtx.lineJoin = 'round';
      sCtx.stroke();
    };

    // Secondary amber reference trace
    drawTrace('rgba(255, 156, 66, 0.34)', 1.25, 1.35, 0.58);
    // Glow pass + crisp primary green trace
    drawTrace(b.crit ? 'rgba(255, 156, 66, 0.28)' : 'rgba(78, 240, 154, 0.25)', 6.5, 0, 1);
    drawTrace(b.crit ? '#ff9c42' : '#4ef09a', 2.1, 0, 1);

    requestAnimationFrame(drawScope);
  }
  applyBoredom();
  requestAnimationFrame(drawScope);

  // ─── Project Schematic Modal ──────────────────────────────────────────────
  const PROJECT_DETAILS = {
    pocketgoggins: {
      badge: 'UNIT-01 · SWIFTUI / IOS / MACOS',
      badgeClass: 'badge-green',
      title: 'Pocket Goggins',
      summary: 'A cross-device accountability enforcer that refuses to let distractions slide. Built in two flavors: a zero-server SwiftUI BYOK app (Gemini) and a full Dockerized home-server version with Telegram + jailbroken iOS tweaks.',
      arch: [
        'SwiftUI apps for iOS & macOS menu bar with read-only macOS distraction watching (NSWorkspace + Accessibility)',
        'iPhone Shortcuts AppIntents (Check / Closed Distraction) for 1-automation multi-app gatekeeping',
        'Vision Proof-of-Work uploads with SHA-256 duplicate-hash and same-task anti-farming checks',
        'Built-in offline 197-country Natural Earth vector map quiz + Capitals/Flags modes + native Wordle',
        'Optional self-hosted FastAPI + Telegram + rootless SpringBoard watcher dylib backend',
      ],
      tradeoff: 'Strict enforcement vs. convenience — keeping macOS read-only avoided killing work apps while letting iOS stay ruthless.',
      url: 'https://github.com/ahmetkarakoch/pocketgoggins',
    },
    sillygoose: {
      badge: 'UNIT-02 · PYTHON / MEDIAPIPE / SWIFT',
      badgeClass: 'badge-amber',
      title: 'Silly Goose (Meme Tracker)',
      summary: 'Turns any webcam into a 100% local AI meme-flash virtual camera for Zoom, Discord, Google Meet, FaceTime, or OBS — no cloud APIs, no laggy SaaS.',
      arch: [
        'Google MediaPipe face, hand, and pose landmarkers + OpenCV running locally in real time',
        'Custom expression calibration + MemeStabilizer so normal talking never triggers false flashes',
        'Composites webcam feed + full-screen meme pulse/hold overlays straight into OBS Virtual Camera via pyvirtualcam',
        'WebSocket + HTTP control UI (127.0.0.1:18420) plus transparent OBS Browser Source overlay mode',
        'Lightweight native Swift/AppKit macOS menu-bar wrapper so no Terminal window stays open',
      ],
      tradeoff: 'One-time OBS virtual camera extension setup traded for zero-cost, privacy-first, sub-frame local detection.',
      url: 'https://github.com/ahmetkarakoch/sillygoose',
    },
    homelab: {
      badge: 'UNIT-03 · INFRA / DOCKER',
      badgeClass: 'badge-dim',
      title: '24/7 Self-Hosted Home Server',
      summary: 'Always-on personal infrastructure running Docker (via OrbStack) on an M1 Air to replace recurring subscriptions with hardware I own and control.',
      arch: [
        'Private cloud storage, automated photo backups, and local media streaming',
        'Hosted game servers and lightweight personal web services',
        'FastAPI + Telegram bot backends powering accountability & automation scripts',
        'Tight security boundary: scripts never hand raw shell access to LLMs — explicit allowlists only',
      ],
      tradeoff: 'Upfront setup & occasional debugging traded for total ownership, privacy, and zero monthly cloud bills.',
      url: null,
    },
  };

  const modal = $('proj-modal');
  function openProject(key) {
    const p = PROJECT_DETAILS[key];
    if (!p) return;
    $('modal-badge').textContent = p.badge;
    $('modal-badge').className = `proj-badge ${p.badgeClass}`;
    $('modal-title').textContent = p.title;
    $('modal-body').innerHTML = `
      <p>${p.summary}</p>
      <div class="modal-section-title">Architecture &amp; Key Pieces</div>
      <ul class="modal-list">${p.arch.map((a) => `<li>${a}</li>`).join('')}</ul>
      <div class="modal-section-title">Core Trade-Off</div>
      <p style="color:var(--text);font-family:var(--font-mono);font-size:12px;border-left:2px solid var(--amber);padding-left:12px">${p.tradeoff}</p>
    `;
    $('modal-foot').innerHTML = p.url
      ? `<a href="${p.url}" target="_blank" rel="noopener" class="btn btn-primary">View on GitHub ↗</a><button class="btn btn-ghost" id="modal-dismiss">Close</button>`
      : `<button class="btn btn-ghost" id="modal-dismiss">Close</button>`;
    modal.classList.remove('hidden');
    $('modal-dismiss').addEventListener('click', closeModal);
  }
  function closeModal() { modal.classList.add('hidden'); }

  document.querySelectorAll('.proj-card').forEach((card) => {
    card.addEventListener('click', () => openProject(card.dataset.project));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openProject(card.dataset.project); }
    });
  });
  $('modal-close').addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

  // ─── Trade-Off Engine (Coupled Budget Solver) ─────────────────────────────
  const sSpeed = $('tr-speed');
  const sRel = $('tr-rel');
  const sScope = $('tr-scope');
  const BUDGET = 200;

  function rebalance(changed) {
    let a = parseInt(sSpeed.value, 10);
    let b = parseInt(sRel.value, 10);
    let c = parseInt(sScope.value, 10);
    const excess = a + b + c - BUDGET;
    if (excess !== 0) {
      const others = ['speed', 'rel', 'scope'].filter((k) => k !== changed);
      const map = { speed: a, rel: b, scope: c };
      for (const k of others) {
        map[k] = Math.max(15, Math.min(100, Math.round(map[k] - excess / 2)));
      }
      a = map.speed; b = map.rel; c = map.scope;
      sSpeed.value = a; sRel.value = b; sScope.value = c;
    }

    $('tv-speed').textContent = `${a}%`;
    $('tv-rel').textContent = `${b}%`;
    $('tv-scope').textContent = `${c}%`;

    const timeCost = Math.round(Math.min(100, (b * 0.55 + c * 0.55) * (1.2 - a / 260)));
    $('tb-time').style.width = `${timeCost}%`;
    $('tb-stab').style.width = `${b}%`;

    let title = 'Solid Weekend Build';
    let desc = 'Balanced trade-off: ships fast enough to actually use, clean enough that you will not hate debugging it next month.';
    if (a >= 82 && c >= 68) {
      title = 'Duct-Tape Prototype';
      desc = 'Ships tonight with every feature you wanted. Holds together via sheer willpower, Docker restarts, and optimistic error handling.';
    } else if (a >= 82 && b >= 68) {
      title = 'Razor-Sharp MVP';
      desc = 'Tiny scope, bulletproof core. Gets out the door fast and refuses to crash when it actually matters.';
    } else if (b >= 82 && c >= 68) {
      title = 'Sleep-Sacrifice Edition';
      desc = 'Zero shortcuts, full features, rock-solid engineering. Paid for strictly with time, coffee, and stubbornness.';
    } else if (b >= 84) {
      title = 'Over-Engineered Tank';
      desc = 'Simple feature set, absurdly reliable. Will probably still be running untouched on the home server five years from now.';
    } else if (c >= 84) {
      title = 'Feature Creep Lab';
      desc = 'Ambitious, chaotic, and super fun to build. Every tweak spawns three new ideas — classic peak-boredom energy.';
    }
    $('trade-title').textContent = title;
    $('trade-desc').textContent = desc;
  }

  sSpeed.addEventListener('input', () => rebalance('speed'));
  sRel.addEventListener('input', () => rebalance('rel'));
  sScope.addEventListener('input', () => rebalance('scope'));
  rebalance('speed');

  // ─── Quotes I Keep (English default, TR toggle for Turkish-origin quotes) ─
  const QUOTES = [
    {
      id: 'vaiz',
      lang: 'tr',
      tag: 'CHILDREN OF DUNE',
      tr: '“İnsan bir şeyin zıttına sahip olmadan o şeye sahip olamaz.”',
      en: '“One cannot have a single thing without its opposite.”',
      author: '— The Preacher',
      authorTr: '— Vaiz',
      note: null,
      wide: false,
    },
    {
      id: 'mohiam',
      lang: 'tr',
      tag: 'CHILDREN OF DUNE',
      tr: '“Tüm dikkatini sadece kendi haklılığına odaklarsan, karşıt güçlerin seni yenmesine davetiye çıkarmış olursun.”',
      en: '“If you focus your awareness only upon your own rightness, then you invite the forces of opposition to overwhelm you.”',
      author: '— Reverend Mother Gaius Helen Mohiam',
      authorTr: '— Rahibe Ana Gaius Helen Mohiam',
      note: null,
      wide: false,
    },
    {
      id: 'harvey',
      lang: 'en',
      tag: 'SUITS',
      en: '“Success is like being pregnant, everyone says congratulations but nobody knows how many times you’ve been fucked.”',
      author: '— Harvey Specter',
      note: null,
      wide: false,
    },
    {
      id: 'batman',
      lang: 'en',
      tag: 'BATMAN',
      en: '“It’s not who I am underneath, but what I do that defines me.”',
      author: '— Batman',
      note: null,
      wide: false,
    },
    {
      id: 'faradn',
      lang: 'tr',
      tag: 'CHILDREN OF DUNE',
      tr: '“Bir sistemin tamamının daha iyi işlemesi uğruna içindeki bilinçli öğelere saldırmak tehlikeli bir cehaletin göstergesidir. Kendine bilim insanı ya da teknolojist diyen cahiller genellikle bu yöntemi kullanır.”',
      en: '“The assumption that a whole system can be made to work better through an assault on its conscious elements betrays a dangerous ignorance. This has often been the approach of those who call themselves scientists and technologists.”',
      author: '— Farad’n',
      authorTr: '— Farad’n',
      note: null,
      wide: true,
    },
    {
      id: 'tars',
      lang: 'en',
      tag: 'INTERSTELLAR',
      en: '“Absolute honesty isn’t always the most diplomatic nor the safest form of communication with emotional beings.”',
      author: '— TARS',
      note: null,
      wide: false,
    },
    {
      id: 'indecision',
      lang: 'tr',
      tag: 'NOTEPAD',
      tr: '“Kararsızlık tuzağına düşüp hiçbir şey yapmamaktansa harekete geçip hata yapma riski almak daha iyidir.”',
      en: '“It’s better to take action and risk making a mistake than to fall into the trap of indecision and do nothing.”',
      author: '— Notepad',
      authorTr: '— Notepad',
      note: null,
      wide: false,
    },
  ];

  const qGrid = $('quote-grid');
  let qFilter = 'all';
  const qShowTr = new Set();
  let qHighlightId = null;

  function renderQuotes() {
    const list = QUOTES.filter((q) => qFilter === 'all' || q.lang === qFilter);
    qGrid.innerHTML = list.map((q) => {
      const showingTr = q.lang === 'tr' && qShowTr.has(q.id);
      const body = showingTr ? q.tr : q.en;
      const author = showingTr && q.authorTr ? q.authorTr : q.author;
      const canToggle = q.lang === 'tr' && !!q.tr;
      return `
        <article class="q-card ${q.wide ? 'wide' : ''} ${q.id === qHighlightId ? 'highlight' : ''}" data-qid="${q.id}">
          <div>
            <div class="q-top" style="margin-bottom:10px">
              <span class="q-tag ${q.id === 'duo' ? 'amber' : ''}">${q.tag}</span>
            </div>
            <p class="q-text">${body}</p>
            ${q.note ? `<div class="q-note">${q.note}</div>` : ''}
          </div>
          <div class="q-foot">
            <span class="q-author">${author}</span>
            <div class="q-actions">
              ${canToggle ? `<button class="q-btn ${showingTr ? 'active' : ''}" data-qtoggle="${q.id}">${showingTr ? 'EN' : 'TR'}</button>` : ''}
              <button class="q-btn" data-qcopy="${q.id}">COPY</button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    qGrid.querySelectorAll('[data-qtoggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.qtoggle;
        if (qShowTr.has(id)) qShowTr.delete(id);
        else qShowTr.add(id);
        renderQuotes();
      });
    });

    qGrid.querySelectorAll('[data-qcopy]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const q = QUOTES.find((x) => x.id === btn.dataset.qcopy);
        if (!q) return;
        const showingTr = q.lang === 'tr' && qShowTr.has(q.id);
        const txt = `${showingTr ? q.tr : q.en} ${showingTr && q.authorTr ? q.authorTr : q.author}`;
        try { await navigator.clipboard.writeText(txt); } catch {}
        toast('Quote copied to clipboard');
      });
    });
  }

  document.querySelectorAll('[data-qfilter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      qFilter = btn.dataset.qfilter;
      document.querySelectorAll('[data-qfilter]').forEach((b) => b.classList.toggle('active', b === btn));
      renderQuotes();
    });
  });

  $('btn-q-random').addEventListener('click', () => {
    qFilter = 'all';
    document.querySelectorAll('[data-qfilter]').forEach((b) => b.classList.toggle('active', b.dataset.qfilter === 'all'));
    const pick = QUOTES[Math.floor(Math.random() * QUOTES.length)];
    qHighlightId = pick.id;
    renderQuotes();
    const el = qGrid.querySelector(`[data-qid="${pick.id}"]`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    toast(`Pulled: ${pick.author.replace(/^—\s*/, '')}`);
  });

  renderQuotes();

  // ─── Interactive Shell Terminal ───────────────────────────────────────────
  const termOut = $('term-out');
  const termForm = $('term-form');
  const termIn = $('term-input');

  function termPrint(text, cls = '') {
    const div = document.createElement('div');
    div.className = `term-line ${cls}`;
    div.textContent = text;
    termOut.appendChild(div);
    termOut.scrollTop = termOut.scrollHeight;
  }

  const COMMANDS = {
    help: () => [
      ['Available commands:', 'amb'],
      ['  whoami     — quick intro', 'dim'],
      ['  projects   — shipped builds & links', 'dim'],
      ['  homelab    — 24/7 Docker setup', 'dim'],
      ['  stack      — tools on the bench', 'dim'],
      ['  teardown   — current mindset', 'dim'],
      ['  quote      — engineering philosophy', 'dim'],
      ['  bore       — crank boredom to CRITICAL', 'dim'],
      ['  contact    — where to find me', 'dim'],
      ['  clear      — wipe terminal', 'dim'],
    ],
    whoami: () => [
      ['Ahmet Karakoc (ahmetkarakoch) · DFW, TX', ''],
      ['Future Electrical Engineering transfer student. Hardware tinkerer.', 'dim'],
      ['Builds practical tools, tears down anything, runs a 24/7 home server.', 'dim'],
    ],
    projects: () => [
      ['[01] Pocket Goggins  — SwiftUI iOS/macOS AI accountability enforcer', ''],
      ['     → github.com/ahmetkarakoch/pocketgoggins', 'dim'],
      ['[02] Silly Goose     — Real-time MediaPipe meme virtual camera (Python/Swift)', ''],
      ['     → github.com/ahmetkarakoch/sillygoose', 'dim'],
      ['[03] Home Server     — 24/7 Docker (OrbStack) private cloud & automation', ''],
    ],
    homelab: () => [
      ['HOST:    M1 Air // OrbStack Docker', ''],
      ['UPTIME:  24/7 (unless I am tinkering with it)', 'dim'],
      ['RUNS:    private cloud, photo backups, media, game servers, FastAPI bots', 'dim'],
    ],
    stack: () => [
      ['HARDWARE:  Custom PC builds · Teardowns · OS recovery · Firmware · iOS tweaks', ''],
      ['SOFTWARE:  Swift / SwiftUI / AppKit · Python · MediaPipe · OpenCV · FastAPI', 'dim'],
      ['INFRA:     Docker · OrbStack · WebSockets · SSH · Telegram Bots', 'dim'],
    ],
    teardown: () => [
      ['Rule #1: If it has screws, it is getting opened.', 'amb'],
      ['Rule #2: There is no giving up until it works (or I learn why it broke).', 'dim'],
    ],
    quote: () => {
      const q = QUOTES[Math.floor(Math.random() * QUOTES.length)];
      return [[q.en, 'amb'], [`  ${q.author}`, 'dim']];
    },
    contact: () => [
      ['GitHub:    https://github.com/ahmetkarakoch', ''],
      ['LinkedIn:  https://linkedin.com/in/ahmetkarakoch', ''],
    ],
    bore: () => {
      boredomIdx = 3;
      pulseBoost = 1.3;
      applyBoredom();
      return [['BOREDOM -> CRITICAL. Peak performance unlocked. ⚡', 'amb']];
    },
    'sudo rm -rf boredom': () => {
      boredomIdx = 3;
      pulseBoost = 1.5;
      applyBoredom();
      return [['Error: boredom is load-bearing. Output boosted to 117% instead.', 'amb']];
    },
  };

  function runCmd(raw) {
    const cmd = raw.trim().toLowerCase();
    if (!cmd) return;
    termPrint(`ahmet@dfw:~$ ${raw}`, 'cmd');
    if (cmd === 'clear') {
      termOut.innerHTML = '';
      return;
    }
    const fn = COMMANDS[cmd];
    if (fn) {
      for (const [line, cls] of fn()) termPrint(line, cls);
    } else {
      termPrint(`zsh: command not found: ${cmd}  (try 'help')`, 'dim');
    }
  }

  // Boot message
  termPrint('booting ahmetkarakoch.github.io ... ok', 'dim');
  termPrint('Type `help` or tap a command above.', 'amb');

  termForm.addEventListener('submit', (e) => {
    e.preventDefault();
    runCmd(termIn.value);
    termIn.value = '';
  });
  document.querySelectorAll('[data-cmd]').forEach((b) => {
    b.addEventListener('click', () => runCmd(b.dataset.cmd));
  });

  // ─── Copy Handle Button ───────────────────────────────────────────────────
  $('btn-copy-handle').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText('ahmetkarakoch');
      toast('Copied @ahmetkarakoch');
    } catch {
      toast('Handle: @ahmetkarakoch');
    }
  });

  // ─── Live Public GitHub Repo Count (graceful offline fallback) ────────────
  fetch('https://api.github.com/users/ahmetkarakoch')
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      if (d && typeof d.public_repos === 'number') {
        $('stat-repos').textContent = String(d.public_repos);
      }
    })
    .catch(() => { /* keep static verified snapshot */ });
})();
