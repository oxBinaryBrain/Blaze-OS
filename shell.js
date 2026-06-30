/* ============================================================
   Blaze OS — shell.js
   Menu bar, dock, spotlight, control center, launchpad, mission control.
   ============================================================ */

/* ---------- WALLPAPER / THEME / ACCENT ---------- */
function setWallpaper(i) {
  STORE.wallpaper = i;
  const css = WALLPAPERS[i].css;
  $('#wallpaper').style.background = css;
  $('#lock').style.background = css;
}
function setAccent(c) {
  STORE.accent = c;
  const rgb = [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)].join(', ');
  document.documentElement.style.setProperty('--accent', c);
  document.documentElement.style.setProperty('--accent-rgb', rgb);
}

/* ============================================================
   MENU BAR
   ============================================================ */
const Menu = {
  open: null,
  appMenus: {
    blaze: [
      { label: 'About This Blaze', act: () => WM.open('about') },
      { sep: 1 },
      { label: 'System Settings…', act: () => WM.open('settings'), shortcut: '⌘,' },
      { label: 'App Store…', act: () => WM.open('appstore') },
      { sep: 1 },
      { label: 'Sleep', act: () => Shell.lock() },
      { label: 'Restart…', act: () => Shell.restart() },
      { label: 'Shut Down…', act: () => Shell.shutdown() },
      { sep: 1 },
      { label: 'Lock Screen', act: () => Shell.lock(), shortcut: '⌃⌘Q' },
    ],
  },
  // generic per-app menus
  appMenuDefs(app) {
    const name = app.title;
    const common = {
      File: [{ label: 'New Window', act: () => WM.open(app.id) }, { sep: 1 }, { label: 'Close', act: () => WM.focused && WM.close(WM.focused), shortcut: '⌘W' }],
      Edit: [{ label: 'Undo', shortcut: '⌘Z' }, { label: 'Redo', shortcut: '⇧⌘Z' }, { sep: 1 }, { label: 'Cut', shortcut: '⌘X' }, { label: 'Copy', shortcut: '⌘C' }, { label: 'Paste', shortcut: '⌘V' }, { label: 'Select All', shortcut: '⌘A' }],
      View: [{ label: 'Enter Full Screen', act: () => WM.focused && WM.toggleMax(WM.focused) }],
    };
    return common;
  },

  setApp(app) {
    if (!app) return;
    $('#mb-app-name').textContent = app.title;
    const menus = $('#mb-menus');
    menus.innerHTML = '';
    const defs = this.appMenuDefs(app);
    const names = app.menus || ['File', 'Edit', 'View'];
    names.forEach(n => {
      const item = el('div', 'mb-item');
      item.textContent = n;
      item.dataset.menu = n;
      menus.appendChild(item);
    });
    this._currentApp = app;
  },

  showDropdown(items, anchor) {
    this.close();
    const dd = el('div', 'dropdown');
    items.forEach(it => {
      if (it.sep) { dd.appendChild(el('div', 'dd-sep')); return; }
      const row = el('div', 'dd-item' + (it.act ? '' : ' disabled'));
      row.innerHTML = `<span>${it.label}</span>${it.shortcut ? `<span class="shortcut">${it.shortcut}</span>` : ''}`;
      if (it.act) row.onclick = () => { this.close(); it.act(); };
      dd.appendChild(row);
    });
    const r = anchor.getBoundingClientRect();
    dd.style.left = Math.min(r.left, window.innerWidth - 230) + 'px';
    dd.style.top = r.bottom + 'px';
    document.body.appendChild(dd);
    this.open = dd; anchor.classList.add('active');
    this._anchor = anchor;
  },
  close() {
    if (this.open) { this.open.remove(); this.open = null; }
    $$('.mb-item.active').forEach(i => i.classList.remove('active'));
  },

  init() {
    $('#menubar').addEventListener('click', e => {
      const item = e.target.closest('.mb-item');
      if (!item) return;
      const menu = item.dataset.menu;
      if (item.classList.contains('mb-clock')) { Widgets.toggle(); return; }
      if (!menu) return;
      if (this.open && this._anchor === item) { this.close(); return; }
      if (menu === 'blaze') this.showDropdown(this.appMenus.blaze, item);
      else {
        const defs = this.appMenuDefs(this._currentApp || APPS.finder);
        // app-name bold item -> app menu
        if (item.classList.contains('mb-app-name')) {
          this.showDropdown([{ label: `About ${this._currentApp?.title || 'App'}`, act: () => WM.open('about') }, { sep: 1 }, { label: `Quit ${this._currentApp?.title || 'App'}`, act: () => WM.focused && WM.close(WM.focused), shortcut: '⌘Q' }], item);
        } else this.showDropdown(defs[menu] || [{ label: '(no items)' }], item);
      }
    });
    // hover-switch between open menus
    $('#menubar').addEventListener('mouseover', e => {
      if (!this.open) return;
      const item = e.target.closest('.mb-item[data-menu]');
      if (item && item !== this._anchor) item.click();
    });
    document.addEventListener('click', e => { if (this.open && !e.target.closest('.dropdown') && !e.target.closest('#menubar')) this.close(); });

    // clock
    const tick = () => { const d = new Date(); $('#mb-clock').textContent = fmtDay(d) + '  ' + fmtTime(d); };
    tick(); setInterval(tick, 1000);

    $('#mb-control').onclick = e => { e.stopPropagation(); ControlCenter.toggle(); };
    $('#mb-wifi').onclick = e => { e.stopPropagation(); notify('Wi-Fi', 'Connected to “Blaze-5G”', 'settings'); };
  }
};

/* About app */
APPS.about = { id: 'about', title: 'About This Blaze', width: 360, height: 420, minW: 360, minH: 420,
  render(body) {
    body.innerHTML = `<div class="about"><div class="about-logo"><svg viewBox="0 0 100 100" width="84" height="84"><defs><linearGradient id="ab2" x1="0" y1="1" x2="0.4" y2="0"><stop offset="0" stop-color="#ff5e3a"/><stop offset="0.5" stop-color="#ff9500"/><stop offset="1" stop-color="#ffd60a"/></linearGradient></defs><path d="M50 6 C58 28 78 34 74 58 C71 78 58 90 50 94 C42 90 29 78 26 58 C22 34 42 28 50 6 Z M50 40 C54 52 64 55 61 68 C59 80 54 86 50 88 C46 86 41 80 39 68 C36 55 46 52 50 40 Z" fill="url(#ab2)" fill-rule="evenodd"/></svg></div>
    <h1>Blaze<span>OS</span></h1><div class="ver">Version 1.0 "Ember"</div>
    <div class="row"><b>Chip</b> Blaze M1 (virtual)</div><div class="row"><b>Memory</b> 16 GB</div>
    <div class="row"><b>Startup Disk</b> Blaze SSD</div><div class="row"><b>Serial</b> BLZ-0000-0001</div>
    <div class="row" style="margin-top:16px"><div class="tbtn active" style="background:var(--accent);color:#fff;padding:6px 18px" onclick="WM.open('settings')">More Info…</div></div>
    <div class="row" style="margin-top:10px;color:var(--text-faint)">© 2026 Blaze OS Project</div></div>`;
  }
};

/* ============================================================
   DOCK
   ============================================================ */
const Dock = {
  items: ['finder', 'launchpad', 'browser', 'mail', 'notes', 'markdown', 'code', 'calendar', 'clock', 'weather', 'photos', 'music', 'terminal', 'calculator', 'appstore', 'settings'],
  minimized: [],
  opts: { magnify: true, autohide: false },
  el: null,

  init() {
    this.el = $('#dock');
    this.render();
    this.applyOpts();
    if (this.opts.magnify) this.wireMagnify();
  },

  render() {
    this.el.innerHTML = '';
    this.items.forEach(id => {
      const app = APPS[id]; if (!app) return;
      const item = el('div', 'dock-item');
      item.dataset.app = id;
      item.tabIndex = 0; item.setAttribute('role', 'button'); item.setAttribute('aria-label', app.title);
      item.innerHTML = `<div class="di-icon">${app.icon || ICONS.file}</div><div class="dock-dot"></div><div class="dock-tip">${app.title}</div>`;
      item.onclick = () => this.launch(id);
      item.ondragover = e => { e.preventDefault(); e.dataTransfer.dropEffect = 'open'; item.classList.add('drag-hover'); };
      item.ondragleave = () => { item.classList.remove('drag-hover'); };
      item.ondrop = e => { e.preventDefault(); item.classList.remove('drag-hover');
        const srcPath = e.dataTransfer.getData('text/plain');
        if (!srcPath || !FS[srcPath]) return;
        const node = FS[srcPath];
        const name = srcPath.split('/').pop();
        if (id === 'code' || id === 'textedit' || id === 'markdown') {
          WM.open(id, { file: { name, path: srcPath, node } });
        } else if (id === 'finder') {
          if (node.type === 'dir') WM.open('finder', { path: srcPath });
          else WM.open('finder', { path: srcPath.split('/').slice(0, -1).join('/') || '/' });
        } else {
          notify(APPS[id]?.title || 'App', `Opened "${name}"`, id);
        }
      };
      item.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.launch(id); } };
      item.oncontextmenu = e => { e.preventDefault(); this.dockMenu(id, e.clientX, e.clientY); };
      this.el.appendChild(item);
    });
    // separator + minimized + trash
    this.el.appendChild(el('div', 'dock-sep'));
    this.minWrap = el('div'); this.minWrap.style.cssText = 'display:flex;align-items:flex-end;gap:7px';
    this.el.appendChild(this.minWrap);
    const trash = el('div', 'dock-item');
    trash.dataset.app = 'trash';
    trash.tabIndex = 0; trash.setAttribute('role', 'button'); trash.setAttribute('aria-label', 'Trash');
    trash.innerHTML = `<div class="di-icon">${ICONS.trash}</div><div class="dock-tip">Trash</div>`;
    trash.onclick = () => {
      const trashFiles = FS['/Trash']?.children || [];
      if (trashFiles.length) WM.open('finder', { path: '/Trash' });
      else notify('Trash', 'Trash is empty.', 'trash');
    };
    trash.oncontextmenu = e => { e.preventDefault();
      const items = [{ label: 'Open Trash', act: () => WM.open('finder', { path: '/Trash' }) }];
      if (FS['/Trash']?.children?.length) {
        items.push({ label: 'Empty Trash…', act: () => {
          if (confirm('Permanently delete all items in Trash?')) { fsEmptyTrash(); Sound.play('trash'); notify('Trash', 'Trash emptied.', 'trash'); }
        }});
      }
      ContextMenu.show(e.clientX, e.clientY, items);
    };
    this.el.appendChild(trash);
    this.renderMinimized();
  },

  dockMenu(id, x, y) {
    const running = WM.byApp(id);
    const items = [];
    if (running.length) {
      items.push({ label: 'Show All Windows', act: () => running.forEach(o => { if (o.minimized) WM.restore(o.id); else WM.focus(o.id); }) });
      items.push({ label: 'New Window', act: () => WM.open(id) });
      items.push({ sep: 1 });
      items.push({ label: 'Quit', act: () => running.forEach(o => WM.close(o.id)) });
    } else {
      items.push({ label: 'Open', act: () => this.launch(id) });
    }
    items.push({ sep: 1 });
    items.push({ label: this.items.includes(id) ? 'Remove from Dock' : 'Keep in Dock', act: () => { const idx = this.items.indexOf(id); if (idx >= 0) { this.items.splice(idx, 1); } else { this.items.push(id); } this.render(); Persist.save(); } });
    ContextMenu.show(x, y, items);
  },

  launch(id) {
    const running = WM.byApp(id);
    if (id === 'launchpad') return Launchpad.toggle();
    if (running.length) {
      // restore minimized or focus; move to current space if needed
      const min = running.find(w => w.minimized);
      if (min) WM.restore(min.id);
      else {
        const here = running.filter(w => w.spaceId === Spaces.current);
        if (here.length) WM.focus(here[here.length - 1].id);
        else { running[running.length - 1].spaceId = Spaces.current; Spaces.apply(); WM.focus(running[running.length - 1].id); }
      }
      return;
    }
    const item = this.el.querySelector(`[data-app="${id}"]`);
    if (item) { item.classList.add('bounce'); setTimeout(() => item.classList.remove('bounce'), 600); }
    WM.open(id);
  },

  setRunning(id, on) {
    const item = this.el.querySelector(`.dock-item[data-app="${id}"]`);
    if (item) item.classList.toggle('running', on);
  },

  addMinimized(o) { if (!this.minimized.find(m => m.id === o.id)) { this.minimized.push(o); this.renderMinimized(); } },
  removeMinimized(id) { this.minimized = this.minimized.filter(m => m.id !== id); this.renderMinimized(); },
  renderMinimized() {
    if (!this.minWrap) return;
    this.minWrap.innerHTML = '';
    this.minimized.forEach(o => {
      const item = el('div', 'dock-item');
      item.innerHTML = `<div class="di-icon" style="border-radius:9px;overflow:hidden">${o.app.icon || ICONS.file}</div><div class="dock-tip">${o.title}</div>`;
      item.onclick = () => WM.restore(o.id);
      this.minWrap.appendChild(item);
    });
    this.el.querySelector('.dock-sep').style.display = this.minimized.length ? '' : 'none';
  },

  applyOpts() {
    if (this.opts.autohide) document.body.classList.add('dock-autohide'); else document.body.classList.remove('dock-autohide');
  },

  wireMagnify() {
    const dock = this.el;
    dock.addEventListener('pointermove', e => {
      if (!this.opts.magnify || e.pointerType === 'touch') return;
      const items = $$('.dock-item', dock);
      items.forEach(item => {
        const icon = $('.di-icon', item);
        if (!icon) return;
        const r = item.getBoundingClientRect();
        const center = r.left + r.width / 2;
        const dist = Math.abs(e.clientX - center);
        const scale = dist < 110 ? 1 + 0.55 * Math.pow(1 - dist / 110, 2) : 1;
        icon.style.transform = `scale(${scale}) translateY(${-(scale - 1) * 16}px)`;
        item.style.margin = `0 ${(scale - 1) * 5}px`;
      });
    });
    dock.addEventListener('pointerleave', () => {
      $$('.di-icon', dock).forEach(i => i.style.transform = '');
      $$('.dock-item', dock).forEach(i => i.style.margin = '');
    });
  }
};

/* ============================================================
   SPOTLIGHT
   ============================================================ */
const Spotlight = {
  open: false, results: [], sel: 0, _t: null,
  init() {
    this.box = $('#spotlight'); this.input = $('#spotlight-input'); this.list = $('#spotlight-results');
    this.input.addEventListener('input', () => { clearTimeout(this._t); this._t = setTimeout(() => this.search(), 150); });
    this.input.addEventListener('keydown', e => {
      if (e.key === 'Escape') this.hide();
      else if (e.key === 'ArrowDown') { this.sel = Math.min(this.sel + 1, this.results.length - 1); this.highlight(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { this.sel = Math.max(this.sel - 1, 0); this.highlight(); e.preventDefault(); }
      else if (e.key === 'Enter') { this.activate(this.results[this.sel]); }
    });
    this.box.addEventListener('click', e => { if (e.target === this.box) this.hide(); });
  },
  toggle() { this.open ? this.hide() : this.show(); },
  show() { this.open = true; this.box.classList.remove('hidden'); this.input.value = ''; this.list.innerHTML = ''; setTimeout(() => this.input.focus(), 30); },
  hide() { this.open = false; this.box.classList.add('hidden'); },
  search() {
    const q = this.input.value.trim().toLowerCase();
    this.list.innerHTML = ''; this.results = []; this.sel = 0;
    if (!q) return;
    // apps
    const apps = Object.values(APPS).filter(a => a.title && !a.noChrome && a.icon && a.title.toLowerCase().includes(q));
    apps.forEach(a => this.results.push({ type: 'app', title: a.title, sub: 'Application', icon: a.icon, act: () => WM.open(a.id) }));
    // files
    Object.keys(FS).forEach(path => {
      const name = path.split('/').pop();
      if (name && name.toLowerCase().includes(q) && FS[path].type === 'file') this.results.push({ type: 'file', title: name, sub: path, icon: fileIcon(name, FS[path]), act: () => WM.open('textedit', { file: { name, path, node: FS[path] } }) });
    });
    // calc
    if (/^[\d\s+\-*/().]+$/.test(q) && /\d/.test(q)) { try { const r = Function('"use strict";return (' + q + ')')(); if (typeof r === 'number' && isFinite(r)) this.results.unshift({ type: 'calc', title: String(r), sub: q + ' =', icon: ICONS.calculator, act: () => WM.open('calculator') }); } catch {} }
    // web fallback
    this.results.push({ type: 'web', title: `Search the web for “${this.input.value}”`, sub: 'BlazeSearch', icon: ICONS.browser, act: () => { WM.open('browser'); setTimeout(() => { const b = WM.byApp('browser')[0]; if (b && b._obj) { b._obj.state.navigateTo('blazesearch.com/?q=' + encodeURIComponent(this.input.value)); } }, 150); } });

    this.results = this.results.slice(0, 8);
    let lastCat = '';
    this.results.forEach((r, i) => {
      const catName = { app: 'Applications', file: 'Documents', calc: 'Calculator', web: 'Web Search' }[r.type];
      if (catName !== lastCat) { this.list.appendChild(el('div', 'sl-cat', catName)); lastCat = catName; }
      const row = el('div', 'sl-row' + (i === this.sel ? ' sel' : ''));
      row.dataset.i = i;
      row.innerHTML = `<div class="sl-ic">${r.icon}</div><div class="sl-txt"><div class="sl-title">${esc(r.title)}</div><div class="sl-sub">${esc(r.sub)}</div></div>`;
      row.onclick = () => this.activate(r);
      row.onmouseenter = () => { this.sel = i; this.highlight(); };
      this.list.appendChild(row);
    });
  },
  highlight() { $$('.sl-row', this.list).forEach(r => r.classList.toggle('sel', +r.dataset.i === this.sel)); },
  activate(r) { if (!r) return; this.hide(); r.act && r.act(); }
};

/* ============================================================
   CONTROL CENTER
   ============================================================ */
const ControlCenter = {
  open: false,
  init() { this.el = $('#control-center'); document.addEventListener('click', e => { if (this.open && !e.target.closest('#control-center') && !e.target.closest('#mb-control')) this.hide(); }); },
  toggle() { this.open ? this.hide() : this.show(); },
  toggleNotif() { notify('Today', fmtFullDate(new Date()), 'calendar'); },
  hide() { this.open = false; this.el.classList.add('hidden'); },
  show() {
    this.open = true; this.el.classList.remove('hidden');
    const toggles = [
      { k: 'wifi', name: 'Wi-Fi', sub: 'Blaze-5G', on: true, ic: $('#mb-wifi').innerHTML },
      { k: 'bt', name: 'Bluetooth', sub: 'On', on: true, ic: 'B' },
      { k: 'air', name: 'AirDrop', sub: 'Contacts', on: false, ic: '◎' },
      { k: 'dnd', name: 'Focus', sub: 'Off', on: false, ic: '☾' },
    ];
    this.el.innerHTML = '';
    const tw = el('div', 'cc-tile tall');
    toggles.forEach(t => {
      const row = el('div', 'cc-toggle-row');
      row.innerHTML = `<div class="cc-toggle-ic ${t.on ? 'on' : ''}">${t.ic}</div><div class="cc-toggle-txt"><b>${t.name}</b><span>${t.on ? t.sub : 'Off'}</span></div>`;
      row.onclick = () => { t.on = !t.on; const ic = $('.cc-toggle-ic', row); ic.classList.toggle('on', t.on); $('.cc-toggle-txt span', row).textContent = t.on ? t.sub : 'Off'; };
      tw.appendChild(row);
    });
    this.el.appendChild(tw);

    // theme tile
    const dm = el('div', 'cc-tile');
    dm.innerHTML = `<div class="cc-slider-label">Display</div>`;
    const themeBtn = el('div', 'cc-toggle-row');
    themeBtn.style.cursor = 'default';
    themeBtn.innerHTML = `<div class="cc-toggle-ic ${STORE.theme === 'dark' ? 'on' : ''}">${STORE.theme === 'dark' ? '☾' : '☀'}</div><div class="cc-toggle-txt"><b>${STORE.theme === 'dark' ? 'Dark' : 'Light'}</b><span>Tap to switch</span></div>`;
    themeBtn.onclick = () => { STORE.theme = STORE.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = STORE.theme; this.show(); };
    dm.appendChild(themeBtn);
    this.el.appendChild(dm);

    // sliders
    const mk = (label, icon, val) => {
      const t = el('div', 'cc-tile wide');
      t.style.flexDirection = 'column'; t.style.alignItems = 'stretch'; t.style.gap = '8px';
      t.innerHTML = `<div class="cc-slider-label">${icon} ${label}</div>`;
      const s = el('input'); s.type = 'range'; s.min = 0; s.max = 100; s.value = val; s.className = 'cc-slider';
      if (label === 'Display') s.oninput = () => { STORE.brightness = +s.value; document.documentElement.style.filter = `brightness(${0.5 + s.value / 100})`; Persist._debounced(); };
      if (label === 'Sound') s.oninput = () => { Sound.volume = s.value / 100; Persist._debounced(); };
      t.appendChild(s); return t;
    };
    this.el.appendChild(mk('Display', '🔆', STORE.brightness ?? 90));
    this.el.appendChild(mk('Sound', '🔊', Math.round(Sound.volume * 100)));
  }
};

/* ============================================================
   LAUNCHPAD
   ============================================================ */
const Launchpad = {
  open: false,
  init() {
    this.el = el('div'); this.el.id = 'launchpad';
    this.el.style.cssText = 'position:absolute;inset:0;z-index:7200;display:none;flex-direction:column;align-items:center;padding-top:70px;gap:40px';
    $('#desktop').appendChild(this.el);
    this.el.addEventListener('click', e => { if (e.target === this.el || e.target.id === 'lp-grid') this.hide(); });
  },
  toggle() { this.open ? this.hide() : this.show(); },
  hide() { this.open = false; this.el.style.opacity = '0'; setTimeout(() => { this.el.style.display = 'none'; }, 200); },
  show() {
    this.open = true;
    this.el.style.cssText += ';background:rgba(0,0,0,0.32);backdrop-filter:blur(40px);-webkit-backdrop-filter:blur(40px);display:flex;opacity:0;transition:opacity 0.25s';
    const search = el('input'); search.placeholder = 'Search'; search.className = 'bh-search'; search.style.cssText = 'width:280px;height:40px;text-align:center;font-size:15px;background:rgba(255,255,255,0.18);color:#fff;border:none';
    const grid = el('div'); grid.id = 'lp-grid';
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(6,1fr);gap:30px 50px;max-width:780px;animation:slpop 0.3s var(--ease-out)';
    const apps = Object.values(APPS).filter(a => a.icon && !a.noChrome && a.id !== 'about' && a.id !== 'textedit' && a.id !== 'preview');
    const paint = (filter = '') => {
      grid.innerHTML = '';
      apps.filter(a => a.title.toLowerCase().includes(filter.toLowerCase())).forEach(a => {
        const item = el('div');
        item.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:9px;cursor:default;width:100px';
        item.innerHTML = `<div style="width:66px;height:66px">${a.icon}</div><div style="color:#fff;font-size:13px;text-shadow:0 1px 4px rgba(0,0,0,0.6)">${a.title}</div>`;
        item.onclick = e => { e.stopPropagation(); this.hide(); WM.open(a.id); };
        grid.appendChild(item);
      });
    };
    search.oninput = () => paint(search.value);
    this.el.innerHTML = ''; this.el.append(search, grid); paint();
    requestAnimationFrame(() => this.el.style.opacity = '1');
    setTimeout(() => search.focus(), 60);
  }
};

/* ============================================================
   MISSION CONTROL — live thumbnails + spaces bar
   ============================================================ */
const MissionControl = {
  open: false,
  init() { this.el = $('#mission-control'); this.el.addEventListener('click', e => { if (e.target === this.el || e.target.classList.contains('mc-grid-wrap')) this.hide(); }); },
  toggle() { this.open ? this.hide() : this.show(); },
  hide() { this.open = false; this.el.classList.add('hidden'); this.el.innerHTML = ''; },
  show() {
    this.open = true; this.el.classList.remove('hidden'); this.el.innerHTML = '';

    // --- spaces bar ---
    const sbar = el('div', 'mc-spaces');
    for (let i = 0; i < Spaces.count; i++) {
      const sp = el('div', 'mc-space' + (i === Spaces.current ? ' active' : ''));
      sp.style.background = WALLPAPERS[STORE.wallpaper].css;
      const count = [...WM.wins.values()].filter(w => w._obj.spaceId === i && !w._obj.minimized).length;
      sp.innerHTML = `<div class="mc-space-label">Desktop ${i + 1}${count ? ` · ${count}` : ''}</div>`;
      sp.onclick = e => { e.stopPropagation(); Spaces.switchTo(i); this.hide(); };
      sbar.appendChild(sp);
    }
    if (Spaces.count < 6) {
      const add = el('div', 'mc-space'); add.innerHTML = `<div class="mc-space-add">+</div>`;
      add.onclick = e => { e.stopPropagation(); Spaces.add(); this.show(); };
      sbar.appendChild(add);
    }
    this.el.appendChild(sbar);

    // --- window thumbnails for current space ---
    const wrap = el('div', 'mc-grid-wrap');
    const wins = [...WM.wins.values()].map(w => w._obj).filter(o => !o.minimized && o.spaceId === Spaces.current);
    if (!wins.length) {
      wrap.innerHTML = `<div style="color:rgba(255,255,255,0.6);font-size:15px;margin-top:40px">No open windows on this desktop</div>`;
    }
    wins.forEach(o => {
      const thumb = el('div', 'mc-thumb');
      const bar = el('div', 'mc-thumb-bar'); bar.innerHTML = `<div style="width:14px;height:14px">${o.app.icon || ''}</div>${o.title}`;
      const bodyBox = el('div', 'mc-thumb-body live');
      // clone the live window body, scaled to fit
      const srcW = o.el.offsetWidth || 600;
      const scale = 320 / srcW;
      const clone = o.body.cloneNode(true);
      clone.style.cssText = `width:${srcW}px;transform:scale(${scale});transform-origin:top left;pointer-events:none`;
      // strip live inputs to avoid id clashes
      $$('input,textarea,canvas', clone).forEach(n => n.removeAttribute('id'));
      bodyBox.appendChild(clone);
      thumb.append(bar, bodyBox);
      thumb.onclick = e => { e.stopPropagation(); this.hide(); WM.focus(o.id); };
      // drag-to-space: right-click moves to next space
      thumb.oncontextmenu = e => { e.preventDefault(); e.stopPropagation(); const opts = []; for (let i = 0; i < Spaces.count; i++) if (i !== o.spaceId) opts.push({ label: `Move to Desktop ${i + 1}`, act: () => { Spaces.moveWindow(o.id, i); this.show(); } }); ContextMenu.show(e.clientX, e.clientY, opts); };
      wrap.appendChild(thumb);
    });
    this.el.appendChild(wrap);
  }
};

/* ============================================================
   STAGE MANAGER — macOS-style window grouping sidebar
   ============================================================ */
const StageManager = {
  open: false,
  init() {
    this.el = el('div'); this.el.id = 'stage-manager'; this.el.className = 'stage-manager';
    this.el.classList.add('hidden');
    $('#desktop').parentNode.insertBefore(this.el, $('#desktop'));
    document.addEventListener('click', e => { if (this.open && !e.target.closest('#stage-manager') && !e.target.closest('.window')) this.hide(); });
  },
  toggle() { this.open ? this.hide() : this.show(); },
  hide() { this.open = false; this.el.classList.add('hidden'); },
  show() {
    this.open = true; this.el.classList.remove('hidden'); this.render();
  },
  render() {
    this.el.innerHTML = '<div class="sm-title">Recent</div>';
    const grouped = {};
    [...WM.wins.values()].forEach(w => {
      const appId = w._obj.appId;
      if (!grouped[appId]) grouped[appId] = [];
      grouped[appId].push(w);
    });
    Object.entries(grouped).forEach(([appId, wins]) => {
      const app = APPS[appId]; if (!app) return;
      const stack = el('div', 'sm-stack');
      stack.innerHTML = `<div class="sm-label">${app.title} (${wins.length})</div>`;
      wins.forEach(w => {
        const btn = el('div', 'sm-item');
        btn.innerHTML = `<div style="width:20px;height:20px">${app.icon || ''}</div><div style="font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${w.title}</div>`;
        btn.onclick = () => { this.hide(); WM.focus(w.id); };
        stack.appendChild(btn);
      });
      this.el.appendChild(stack);
    });
  }
};

/* ============================================================
   CONTEXT MENU (desktop right-click)
   ============================================================ */
const ContextMenu = {
  init() {
    this.el = $('#context-menu');
    $('#desktop').addEventListener('contextmenu', e => {
      if (e.target.closest('.window') || e.target.closest('.dock') || e.target.closest('.menubar')) return;
      e.preventDefault();
      this.show(e.clientX, e.clientY, [
        { label: 'New Folder', act: () => { const p = fsCreate('/Users/blaze/Desktop', 'untitled folder', { type: 'dir', children: [] }); renderDesktopIcons(); notify('Finder', 'New folder created.', 'finder'); } },
        { label: 'New File', act: () => { fsCreate('/Users/blaze/Desktop', 'untitled.txt', { type: 'file', kind: 'text', content: '' }); renderDesktopIcons(); notify('Finder', 'New file created.', 'finder'); } },
        { sep: 1 },
        { label: 'Get Info', act: () => WM.open('about') },
        { sep: 1 },
        { label: 'Change Wallpaper…', act: () => { WM.open('settings'); } },
        { label: 'Use Stacks', act: () => notify('Stacks', 'Stacks organized your Desktop.', 'finder') },
        { sep: 1 },
        { label: 'Clean Up', act: () => notify('Desktop', 'Desktop cleaned up.', 'finder') },
      ]);
    });
    document.addEventListener('click', () => this.hide());
    document.addEventListener('mousedown', e => { if (!e.target.closest('#context-menu')) this.hide(); });
  },
  show(x, y, items) {
    this.el.innerHTML = '';
    items.forEach(it => {
      if (it.sep) return this.el.appendChild(el('div', 'dd-sep'));
      const row = el('div', 'dd-item' + (it.act ? '' : ' disabled'));
      row.innerHTML = `<span>${it.label}</span>`;
      if (it.act) row.onclick = () => { this.hide(); it.act(); };
      this.el.appendChild(row);
    });
    this.el.classList.remove('hidden');
    this.el.style.left = Math.min(x, window.innerWidth - 200) + 'px';
    this.el.style.top = Math.min(y, window.innerHeight - this.el.offsetHeight - 20) + 'px';
  },
  hide() { this.el.classList.add('hidden'); }
};

/* ============================================================
   DESKTOP ICONS
   ============================================================ */
function renderDesktopIcons() {
  const wrap = $('#desktop-icons');
  wrap.innerHTML = '';
  const items = [
    { name: 'Blaze SSD', icon: ICONS.folder, act: () => WM.open('finder', { x: 80, y: 60 }) },
    ...fsList('/Users/blaze/Desktop').map(f => ({ name: f.name, icon: fileIcon(f.name, f.node), act: () => f.node.type === 'dir' ? WM.open('finder') : WM.open('textedit', { file: { name: f.name, path: f.path, node: f.node } }) })),
  ];
  items.forEach(it => {
    const d = el('div', 'desk-icon');
    d.innerHTML = `<div class="di-img">${it.icon}</div><div class="di-label">${it.name}</div>`;
    d.ondblclick = it.act;
    d.onclick = () => { $$('.desk-icon', wrap).forEach(x => x.classList.remove('sel')); d.classList.add('sel'); };
    wrap.appendChild(d);
  });
  $('#desktop').onclick = e => { if (e.target.id === 'desktop' || e.target.id === 'wallpaper') $$('.desk-icon', wrap).forEach(x => x.classList.remove('sel')); };
}
