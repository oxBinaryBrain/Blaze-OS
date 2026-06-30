/* ============================================================
   Blaze OS — features.js
   Sound, Persistence, App Switcher, Spaces, Widgets, Accessibility.
   ============================================================ */

/* ============================================================
   SOUND — Web Audio, synthesized (no asset files)
   ============================================================ */
const Sound = {
  ctx: null, enabled: true, volume: 0.5,
  ensure() { if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch {} } return this.ctx; },
  blip(freq, dur, type = 'sine', gain = 0.12, slideTo = null) {
    if (!this.enabled) return;
    const ctx = this.ensure(); if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    g.gain.value = gain * this.volume;
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + dur);
  },
  play(kind) {
    if (!this.enabled) return;
    switch (kind) {
      case 'open': this.blip(440, 0.13, 'sine', 0.08, 660); break;
      case 'close': this.blip(420, 0.12, 'sine', 0.07, 280); break;
      case 'min': this.blip(520, 0.1, 'triangle', 0.07, 300); break;
      case 'snap': this.blip(600, 0.07, 'sine', 0.07, 720); break;
      case 'notify': this.blip(880, 0.09, 'sine', 0.09, 1100); setTimeout(() => this.blip(1320, 0.12, 'sine', 0.07), 70); break;
      case 'click': this.blip(1200, 0.03, 'square', 0.025); break;
      case 'trash': this.blip(300, 0.18, 'sawtooth', 0.06, 120); break;
    }
  },
  chime() {
    if (!this.enabled) return;
    const ctx = this.ensure(); if (!ctx) return;
    // warm startup chord (Csus-ish), gentle attack/decay
    [261.6, 392.0, 523.3, 659.3].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      const t0 = ctx.currentTime + i * 0.06;
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(0.13 * this.volume, t0 + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.8);
      o.connect(g); g.connect(ctx.destination);
      o.start(t0); o.stop(t0 + 1.9);
    });
  }
};

/* ============================================================
   PERSISTENCE — localStorage
   ============================================================ */
const Persist = {
  KEY: 'blazeos.v1',
  loaded: false, _t: null, _session: null, _st: null,

  save() {
    try {
      const data = {
        store: { notes: STORE.notes, notesSeq: STORE.notesSeq, wallpaper: STORE.wallpaper, theme: STORE.theme, accent: STORE.accent, lockPassword: STORE.lockPassword, brightness: STORE.brightness, fileTypes: STORE.fileTypes, photoFavorites: STORE.photoFavorites, photoAlbums: STORE.photoAlbums, photoAlbumData: STORE.photoAlbumData, bookmarks: STORE.bookmarks, calendarEvents: STORE.calendarEvents, eventSeq: STORE.eventSeq, alarms: STORE.alarms, mailInbox: STORE.mailInbox, mailSent: STORE.mailSent, mailTrash: STORE.mailTrash, mailDrafts: STORE.mailDrafts, mailSeq: STORE.mailSeq },
        fs: this._serializeFS(),
        dock: { opts: Dock.opts, items: Dock.items },
        sound: { enabled: Sound.enabled, volume: Sound.volume },
        spaces: { count: Spaces.count, current: Spaces.current },
        session: this._session,
      };
      localStorage.setItem(this.KEY, JSON.stringify(data));
    } catch (e) { /* quota / private mode — ignore */ }
  },
  _debounced() { clearTimeout(this._t); this._t = setTimeout(() => this.save(), 400); },
  saveFS() { this._debounced(); },
  saveSession() {
    if (!this.loaded) return;
    clearTimeout(this._st);
    this._st = setTimeout(() => {
      this._session = [...WM.wins.values()].map(w => {
        const o = w._obj;
        // for maximized windows, store the pre-maximize dimensions from o.prev
        let ww, wh;
        if (o.maximized && o.prev) {
          ww = parseFloat(o.prev.width); wh = parseFloat(o.prev.height);
        } else {
          ww = parseFloat(w.style.width); wh = parseFloat(w.style.height);
          // fall back to rendered size if style had non-px values (e.g. snapped)
          if (isNaN(ww) || isNaN(wh)) { ww = w.offsetWidth; wh = w.offsetHeight; }
        }
        return { appId: o.appId, spaceId: o.spaceId, minimized: o.minimized, maximized: o.maximized, snapped: o.snapped,
          x: parseFloat(w.style.left), y: parseFloat(w.style.top), w: ww || 720, h: wh || 480 };
      }).filter(s => !['launchpad'].includes(s.appId));
      this._debounced();
    }, 500);
  },

  _serializeFS() {
    // only persist user-area changes (keep it small): store the whole FS tree as-is
    const out = {};
    for (const k in FS) out[k] = FS[k];
    return out;
  },
  load() {
    let data;
    try { data = JSON.parse(localStorage.getItem(this.KEY)); } catch { data = null; }
    if (data) {
      if (data.store) Object.assign(STORE, data.store);
      if (data.fs) { for (const k in FS) delete FS[k]; Object.assign(FS, data.fs); }
      if (data.dock) {
        if (data.dock.opts) Object.assign(Dock.opts, data.dock.opts);
        if (data.dock.items) Dock.items = data.dock.items;
        // legacy: data.dock was just opts object
        else if (!data.dock.opts) Object.assign(Dock.opts, data.dock);
      }
      if (data.sound) { Sound.enabled = data.sound.enabled; Sound.volume = data.sound.volume; }
      if (data.spaces) {
        const sp = typeof data.spaces === 'number' ? { count: data.spaces, current: 0 } : data.spaces;
        Spaces.count = clamp(sp.count, 1, 6);
        Spaces.current = clamp(sp.current || 0, 0, Spaces.count - 1);
      }
      this._session = data.session || null;
    }
    this.loaded = true;
  },
  restoreSession() {
    if (!this._session || !this._session.length) return;
    this._session.forEach(s => {
      const o = WM.open(s.appId, { x: s.x, y: s.y });
      if (!o) return;
      o.spaceId = s.spaceId ?? 0;
      if (s.w) o.el.style.width = s.w + 'px';
      if (s.h) o.el.style.height = s.h + 'px';
      if (s.maximized) WM.toggleMax(o.id);
      else if (s.snapped) WM._applySnap(o, s.snapped);
      if (s.minimized) WM.minimize(o.id);
    });
    Spaces.apply();
  },
  reset() { localStorage.removeItem(this.KEY); location.reload(); }
};

/* ============================================================
   APP SWITCHER — Cmd/Ctrl + Tab
   ============================================================ */
const Switcher = {
  open: false, sel: 0, list: [],
  init() { this.el = $('#switcher'); },
  _apps() {
    // unique running apps, most-recently-focused first
    const seen = new Set(), out = [];
    [...WM.wins.values()].sort((a, b) => b.style.zIndex - a.style.zIndex).forEach(w => {
      const id = w._obj.appId; if (seen.has(id)) return; seen.add(id);
      out.push(w._obj.app);
    });
    return out;
  },
  show(forward = true) {
    this.list = this._apps();
    if (this.list.length < 1) return;
    if (!this.open) { this.open = true; this.sel = this.list.length > 1 ? 1 : 0; }
    else this.sel = (this.sel + (forward ? 1 : -1) + this.list.length) % this.list.length;
    this.render();
  },
  render() {
    this.el.classList.remove('hidden');
    const box = el('div', 'switcher-box');
    this.list.forEach((app, i) => {
      const item = el('div', 'sw-item' + (i === this.sel ? ' sel' : ''));
      item.innerHTML = `<div class="sw-ic">${app.icon || ICONS.file}</div><div class="sw-label">${app.title}</div>`;
      item.onmouseenter = () => { this.sel = i; this.render(); };
      item.onclick = () => this.commit();
      box.appendChild(item);
    });
    this.el.innerHTML = ''; this.el.appendChild(box);
  },
  commit() {
    if (!this.open) return;
    const app = this.list[this.sel];
    this.hide();
    if (app) {
      const wins = WM.byApp(app.id);
      const min = wins.find(w => w.minimized);
      if (min) WM.restore(min.id);
      else if (wins.length) {
        // bring all of app's windows up, focus topmost
        WM.focus(wins.sort((a, b) => b.el.style.zIndex - a.el.style.zIndex)[0].id);
      }
    }
  },
  hide() { this.open = false; this.el.classList.add('hidden'); }
};

/* ============================================================
   SPACES (virtual desktops)
   ============================================================ */
const Spaces = {
  current: 0, count: 2,
  init() {
    this.renderIndicator();
    $('#mb-spaces').onclick = () => this.switchTo((this.current + 1) % this.count);
  },
  renderIndicator() {
    const ind = $('#mb-spaces');
    ind.innerHTML = '';
    for (let i = 0; i < this.count; i++) {
      const d = el('div', 'space-dot' + (i === this.current ? ' active' : ''));
      d.onclick = e => { e.stopPropagation(); this.switchTo(i); };
      ind.appendChild(d);
    }
  },
  add() { if (this.count >= 6) return; this.count++; this.renderIndicator(); Persist.save(); return this.count - 1; },
  switchTo(i) {
    if (i === this.current || i < 0 || i >= this.count) return;
    this.current = i;
    this.apply();
    this.renderIndicator();
    Sound.play('snap');
    // focus topmost window in this space
    const top = [...WM.wins.values()].filter(w => w._obj.spaceId === i && !w._obj.minimized).sort((a, b) => b.style.zIndex - a.style.zIndex)[0];
    if (top) WM.focus(top.dataset.id); else { WM.focused = null; Menu.setApp(APPS.finder); }
  },
  apply() {
    [...WM.wins.values()].forEach(w => {
      const show = w._obj.spaceId === this.current;
      if (!w._obj.minimized) w.style.display = show ? '' : 'none';
      else w.style.display = 'none';
    });
  },
  moveWindow(id, space) { const w = WM.wins.get(id); if (!w) return; w._obj.spaceId = space; this.apply(); Persist.saveSession(); }
};

/* ============================================================
   WIDGETS / NOTIFICATION CENTER (slide-in right panel)
   ============================================================ */
const Widgets = {
  open: false,
  init() {
    this.el = $('#widgets');
    document.addEventListener('click', e => {
      if (this.open && !e.target.closest('#widgets') && !e.target.closest('#mb-clock')) this.hide();
    });
  },
  toggle() { this.open ? this.hide() : this.show(); },
  hide() { this.open = false; this.el.classList.add('hidden'); if (this._t) clearInterval(this._t); this._t = null; },
  show() { this.open = true; this.el.classList.remove('hidden'); this.refresh(); if (this._t) clearInterval(this._t); this._t = setInterval(() => { if (this.open) this.refresh(); }, 2000); },
  refreshClock() { const t = $('.wc-time', this.el); if (t) t.textContent = fmtTime(new Date()); },
  refresh() {
    const d = new Date();
    // mini calendar
    const first = new Date(d.getFullYear(), d.getMonth(), 1), start = first.getDay();
    const days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    let calCells = ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(x => `<div class="wcg-d">${x}</div>`).join('');
    for (let i = 0; i < start; i++) calCells += `<div class="wcg-n dim"></div>`;
    for (let n = 1; n <= days; n++) calCells += `<div class="wcg-n${n === d.getDate() ? ' today' : ''}">${n}</div>`;
    // notifications
    const notifs = NOTIF_LOG.slice(0, 5).map(n =>
      `<div class="widget-notes-item"><b>${n.title}</b><span>${n.msg}</span></div>`).join('') || `<div class="widget-notes-item"><span>No notifications</span></div>`;
    // notes preview
    const notesPrev = STORE.notes.slice(0, 3).map(n =>
      `<div class="widget-notes-item"><b>${(n.title || 'Note').replace(/</g, '&lt;')}</b><span>${(n.body || '').split('\n').slice(1).join(' ').slice(0, 40).replace(/</g, '&lt;') || ' '}</span></div>`).join('');

    this.el.innerHTML = `
      <div class="widget widget-clock"><div class="wc-time">${fmtTime(d)}</div><div class="wc-date">${fmtFullDate(d)}</div></div>
      <div class="widget widget-weather">
        <div class="ww-top"><div><div class="ww-loc">Blaze City</div><div class="ww-cond">Sunny</div></div><div class="ww-temp">24°</div></div>
        <div class="ww-row"><div>Mon<b>25°</b></div><div>Tue<b>22°</b></div><div>Wed<b>26°</b></div><div>Thu<b>23°</b></div><div>Fri<b>27°</b></div></div>
      </div>
      <div class="widget"><div class="widget-cal-head"><span class="wch-month">${d.toLocaleDateString([], { month: 'long', year: 'numeric' })}</span><span class="wch-today">${d.toLocaleDateString([], { weekday: 'short' })}</span></div><div class="widget-cal-grid">${calCells}</div></div>
      <div class="widget"><div class="widget-title">Notifications</div>${notifs}</div>
      <div class="widget"><div class="widget-title">Notes</div>${notesPrev}</div>`;
  }
};
