// Shared engine: neural background, synthesized sound, boot loader, status bar, contact form.
// No external libraries and no audio files: every sound is generated with the Web Audio API.
(() => {
  const $ = s => document.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
    sget: k => { try { return sessionStorage.getItem(k); } catch { return null; } },
    sset: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} },
  };

  // ---------------- neural-network background ----------------
  function net() {
    const c = $('#net'); if (!c || reduce) return;
    const ctx = c.getContext('2d'), dpr = devicePixelRatio || 1;
    let W, H, nodes = [], t = 0;
    const resize = () => {
      W = c.width = innerWidth * dpr; H = c.height = innerHeight * dpr;
      const n = Math.min(70, Math.floor(innerWidth * innerHeight / 22000));
      nodes = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - .5) * .25 * dpr, vy: (Math.random() - .5) * .25 * dpr, p: Math.random() * 6.28 }));
    };
    resize(); addEventListener('resize', resize);
    const D = 150 * dpr;
    (function frame() {
      t += .016; ctx.clearRect(0, 0, W, H);
      for (const n of nodes) { n.x += n.vx; n.y += n.vy; if (n.x < 0 || n.x > W) n.vx *= -1; if (n.y < 0 || n.y > H) n.vy *= -1; }
      for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
        const A = nodes[i], B = nodes[j], d = Math.hypot(A.x - B.x, A.y - B.y);
        if (d < D) { const w = 1 - d / D, pulse = .5 + .5 * Math.sin(t * 2 + A.p + B.p);
          ctx.strokeStyle = `rgba(${pulse > .82 ? '255,107,139' : '34,211,197'},${w * (.12 + .25 * pulse)})`;
          ctx.lineWidth = dpr * .8; ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke(); }
      }
      for (const n of nodes) { ctx.fillStyle = 'rgba(157,140,255,.7)'; ctx.beginPath(); ctx.arc(n.x, n.y, 1.6 * dpr, 0, 6.28); ctx.fill(); }
      requestAnimationFrame(frame);
    })();
  }

  // ---------------- sound engine (Web Audio, synthesized) ----------------
  const Sfx = {
    on: store.get('ktk-sound') !== 'off', ctx: null, master: null, amb: null,
    unlock() { // must run inside a user gesture (browser autoplay rules)
      if (!this.on) return;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) { this.on = false; return; }
        this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = .55; this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
    },
    tone(freq, dur = .08, type = 'sine', vol = .12, when = 0, glide = 0) {
      if (!this.on || !this.ctx) return;
      const t = this.ctx.currentTime + when, o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (glide) o.frequency.exponentialRampToValueAtTime(freq * glide, t + dur);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + .02);
    },
    noise(dur = .03, vol = .05, hp = 2000) {
      if (!this.on || !this.ctx) return;
      const n = this.ctx.sampleRate * dur, buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
      f.type = 'highpass'; f.frequency.value = hp; g.gain.value = vol;
      s.buffer = buf; s.connect(f); f.connect(g); g.connect(this.master); s.start();
    },
    ambient() { // low cyber drone with a slowly moving filter
      if (!this.on || !this.ctx || this.amb) return;
      const c = this.ctx, out = c.createGain(); out.gain.value = 0; out.connect(this.master);
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; f.Q.value = 6; f.connect(out);
      [55, 82.4, 110.3].forEach((hz, i) => { const o = c.createOscillator(); o.type = i === 1 ? 'triangle' : 'sawtooth'; o.frequency.value = hz; o.detune.value = (i - 1) * 7;
        const g = c.createGain(); g.gain.value = i === 1 ? .5 : .22; o.connect(g); g.connect(f); o.start(); });
      const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = .07; lg.gain.value = 260; lfo.connect(lg); lg.connect(f.frequency); lfo.start();
      out.gain.linearRampToValueAtTime(.05, c.currentTime + 3);
      this.amb = out;
    },
    stopAmbient() { if (this.amb && this.ctx) { this.amb.gain.linearRampToValueAtTime(0, this.ctx.currentTime + .4); const a = this.amb; setTimeout(() => a.disconnect(), 600); this.amb = null; } },
    // named effects
    boot() { this.tone(110, .9, 'sawtooth', .07, 0, 4); this.tone(220, .6, 'sine', .06, .25, 2); },
    line() { this.tone(900 + Math.random() * 700, .035, 'square', .03); },
    tick() { this.tone(1800, .02, 'square', .02); },
    ok() { this.tone(1320, .05, 'square', .035); this.tone(1760, .06, 'square', .03, .05); },
    granted() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, .28, 'triangle', .09, i * .09)); },
    key() { this.noise(.018, .035, 3500); },
    click() { this.tone(1200, .04, 'sine', .07, 0, .6); },
    open() { this.tone(500, .12, 'sine', .07, 0, 2); },
    error() { this.tone(160, .22, 'sawtooth', .07, 0, .7); },
    scroll() { this.tone(2400, .015, 'sine', .015); },
    send() { [660, 880, 1320].forEach((f, i) => this.tone(f, .12, 'sine', .08, i * .07)); },
    speak(text) {
      if (!this.on || !('speechSynthesis' in window)) return;
      try { const u = new SpeechSynthesisUtterance(text); u.rate = 1; u.pitch = .85; u.volume = .8; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch {}
    },
    toggle() {
      this.on = !this.on; store.set('ktk-sound', this.on ? 'on' : 'off');
      if (this.on) { this.unlock(); this.ambient(); this.click(); } else { this.stopAmbient(); try { speechSynthesis.cancel(); } catch {} }
      paintSound();
    },
  };
  function paintSound() { const b = $('#snd'); if (b) { b.textContent = Sfx.on ? 'sound: on' : 'sound: off'; b.setAttribute('aria-pressed', String(Sfx.on)); } }

  // interaction sounds: clicks, typing, scrolling
  function wireSounds() {
    document.addEventListener('pointerdown', () => { Sfx.unlock(); Sfx.ambient(); }, { once: true });
    document.addEventListener('click', e => { if (e.target.closest('button, a, .chip')) { Sfx.unlock(); Sfx.click(); } });
    document.addEventListener('keydown', e => { if (e.target.matches('input, textarea') && e.key.length === 1) Sfx.key(); });
    let last = 0; addEventListener('scroll', () => { const n = performance.now(); if (n - last > 120) { last = n; Sfx.scroll(); } }, { passive: true });
    const b = $('#snd'); if (b) b.addEventListener('click', e => { e.stopPropagation(); Sfx.toggle(); });
    paintSound();
  }

  // ---------------- contact form ----------------
  // Sends through FormSubmit (free, no account): the first message triggers a one-time
  // activation email to the owner; after that, messages arrive as a formatted table.
  function contactForm(host) {
    const K = window.KTK;
    host.innerHTML = `<form class="cform" novalidate>
      <div class="two">
        <label>Full name<input name="name" required autocomplete="name" maxlength="80"></label>
        <label>Email<input name="email" type="email" required autocomplete="email" maxlength="120"></label>
      </div>
      <div class="two">
        <label>Organisation (optional)<input name="organisation" autocomplete="organization" maxlength="100"></label>
        <label>Purpose<select name="purpose" required>
          <option value="">Select one</option><option>Job or internship opportunity</option><option>Hackathon or collaboration</option>
          <option>Freelance or consulting</option><option>Security or AI research</option><option>Other</option></select></label>
      </div>
      <label>Message<textarea name="message" required maxlength="3000" placeholder="Hi Krishna, ..."></textarea></label>
      <input class="hp" type="text" name="_honey" tabindex="-1" autocomplete="off" aria-hidden="true">
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
        <button class="btn primary" type="submit">transmit message</button>
        <span class="cmt" style="font-size:12px">or email <a href="mailto:${K.contact.email}">${K.contact.email}</a> · <a href="${K.contact.phoneHref}">${K.contact.phone}</a></span>
      </div>
      <div class="msg" role="status" aria-live="polite"></div>
    </form>`;
    const f = host.querySelector('form'), msg = f.querySelector('.msg');
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(f).entries());
      if (d._honey) return; // bot
      if (!d.name || !d.email || !d.purpose || !d.message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) {
        msg.innerHTML = '<span class="err">Please fill in your name, a valid email, a purpose and a message.</span>'; Sfx.error(); return;
      }
      const btn = f.querySelector('button'); btn.disabled = true; msg.innerHTML = '<span class="cmt">encrypting and transmitting ...</span>';
      const payload = {
        'Full name': d.name, 'Email': d.email, 'Organisation': d.organisation || 'Not provided', 'Purpose': d.purpose, 'Message': d.message,
        'Sent from': location.href, 'Sent at (UTC)': new Date().toISOString().replace('T', ' ').slice(0, 19),
        _subject: `Portfolio inquiry: ${d.purpose} from ${d.name}`,
        _replyto: d.email, _template: 'table', _captcha: 'false',
        _autoresponse: `Dear ${d.name},\n\nThank you for reaching out through my portfolio regarding "${d.purpose}". I have received your message and will respond within two working days.\n\nKind regards,\nKrishna Teja K\nAI/ML Engineer · CyberAI\n${K.contact.email} · ${K.contact.phone}`,
      };
      try {
        const r = await fetch(`https://formsubmit.co/ajax/${K.contact.email}`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || String(j.success) === 'false') throw new Error(j.message || 'send failed');
        msg.innerHTML = '<span class="ok">Message transmitted. A confirmation is on its way to your inbox.</span>'; Sfx.send(); f.reset();
      } catch (err) {
        const body = encodeURIComponent(`Name: ${d.name}\nEmail: ${d.email}\nOrganisation: ${d.organisation || 'Not provided'}\nPurpose: ${d.purpose}\n\n${d.message}`);
        msg.innerHTML = `<span class="err">Couldn't send right now.</span> <a href="mailto:${K.contact.email}?subject=${encodeURIComponent('Portfolio inquiry: ' + d.purpose)}&body=${body}">Send it from your email app instead</a>.`;
        Sfx.error();
      } finally { btn.disabled = false; }
    });
  }
  function openContact() {
    let m = $('#contactModal');
    if (!m) {
      m = document.createElement('div'); m.id = 'contactModal'; m.className = 'modal';
      m.innerHTML = `<div class="panel" role="dialog" aria-modal="true" aria-labelledby="cmT"><button class="x" aria-label="Close">×</button>
        <div class="k" id="cmT" style="font-weight:700">secure channel // message Krishna</div><div class="cmt" style="font-size:12px;margin:2px 0 14px">Delivered to his inbox as a formatted email.</div><div class="host"></div></div>`;
      document.body.appendChild(m); contactForm(m.querySelector('.host'));
      m.addEventListener('click', e => { if (e.target === m || e.target.closest('.x')) m.classList.remove('on'); });
      addEventListener('keydown', e => { if (e.key === 'Escape') m.classList.remove('on'); });
    }
    m.classList.add('on'); Sfx.open(); setTimeout(() => m.querySelector('input').focus(), 30);
  }

  // ---------------- boot loader (landing page) ----------------
  function boot(onDone) {
    const el = $('#boot'); const params = new URLSearchParams(location.search);
    if (!el) return onDone();
    if (params.has('skip') || params.has('cmd') || store.sget('ktk-booted')) { el.remove(); return onDone(); }
    el.innerHTML = `<div class="gate">
      <div class="logo">KTK</div>
      <div class="os">CyberAI OS · v1.0</div>
      <div class="sub" style="font-size:13.5px">AI/ML Engineer · RL environments · verifiers · security</div>
      <button class="go" id="goBtn">[ initialize system ]</button>
      <div class="alt"><button id="silentBtn">boot silently</button><a href="index.html?skip">skip intro</a><a href="cv.html">open cv</a></div>
      <div class="hint">press Enter to initialize · sound can be turned off from the status bar</div></div>`;
    let started = false;
    const start = silent => {
      if (started) return; started = true;
      if (silent) { Sfx.on = false; store.set('ktk-sound', 'off'); paintSound(); }
      Sfx.unlock(); Sfx.boot(); run();
    };
    el.querySelector('#goBtn').addEventListener('click', () => start(false));
    el.querySelector('#silentBtn').addEventListener('click', () => start(true));
    const onKey = e => { if (!started && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); start(false); } };
    addEventListener('keydown', onKey);
    setTimeout(() => el.querySelector('#goBtn')?.focus(), 50);

    const sleep = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
    async function run() {
      removeEventListener('keydown', onKey);
      el.innerHTML = '<div class="bootlog" id="bl"></div>';
      const bl = el.querySelector('#bl');
      const L = [
        ['cmt', 'CyberAI OS v1.0 · secure boot · (c) 2026 Krishna Teja K'],
        ['', ''],
        ['acc', '[ ai ]  loading tokenizer ........................ <span class="ok">OK</span>'],
        ['acc', '[ ai ]  mounting model weights: ktk-v1 ........... <span class="ok">OK</span>'],
        ['k', '[ ml ]  initialising RL environments (6 tasks) ... <span class="ok">OK</span>'],
        ['k', '[ ml ]  binary reward channel 1|0 ................ <span class="ok">OK</span>'],
        ['warn', '[genai]  retrieval index (BM25 + pgvector) ........ <span class="ok">OK</span>'],
        ['err', '[ sec ]  firewall rules loaded .................... <span class="ok">OK</span>'],
        ['err', '[ sec ]  verifier guard armed (AST checks) ......... <span class="ok">OK</span>'],
        ['err', '[ sec ]  red-team suite: 8/8 reward hacks blocked .. <span class="ok">OK</span>'],
        ['', ''],
        ['sub', 'decrypting profile <span class="bootbar"><i id="bbar"></i></span><span id="bpct">0%</span>'],
      ];
      for (const [cls, txt] of L) {
        const d = document.createElement('div');
        d.innerHTML = txt ? (cls ? `<span class="${cls}">${txt}</span>` : txt) : '&nbsp;';
        bl.appendChild(d); if (txt) Sfx.line(); await sleep(txt ? 140 : 60);
      }
      for (let p = 0; p <= 100; p += 5) { el.querySelector('#bbar').style.width = p + '%'; el.querySelector('#bpct').textContent = p + '%'; if (p % 10 === 0) Sfx.tick(); await sleep(35); }
      Sfx.ok();
      const g = document.createElement('div'); g.className = 'granted'; g.textContent = 'ACCESS GRANTED'; bl.appendChild(g);
      const w = document.createElement('div'); w.className = 'sub'; w.style.marginTop = '6px'; w.textContent = 'Welcome to Krishna Teja K\'s portfolio.'; bl.appendChild(w);
      Sfx.granted(); Sfx.speak('Access granted. Welcome to Krishna Teja\'s portfolio.');
      await sleep(1300);
      Sfx.ambient(); store.sset('ktk-booted', '1');
      el.classList.add('done'); setTimeout(() => el.remove(), 700);
      onDone();
    }
  }

  // ---------------- shared header ----------------
  function header(host) {
    const P = window.KTK.profile;
    host.innerHTML = `<div class="meta"><span>model: <b>ktk-v1</b></span><span>base: <b>${P.base}</b></span><span>region: <b>${P.location}</b></span><span class="hide-sm">focus: <b>RL gyms · verifiers · red-teaming</b></span></div>
      <h1 class="name">${P.name}<span class="cur">_</span></h1>
      <div class="role">${P.role}</div>
      <div class="tracks">${P.tracks.map(([t, c]) => `<span class="track t-${c}"><i>◆</i>${t}</span>`).join('')}</div>
      <div class="oneliner">${P.oneLiner}</div>`;
  }

  window.KTKCore = { net, Sfx, wireSounds, boot, header, contactForm, openContact, store };
})();
