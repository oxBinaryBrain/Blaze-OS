/* ============================================================
   Blaze OS — boot.js
   Boot sequence, lock screen, global shortcuts, startup wiring.
   ============================================================ */

const Shell = {
  booted: false,

  boot() {
    const fill = document.querySelector('.boot-bar-fill');
    let p = 0;
    const iv = setInterval(() => {
      p += 8 + Math.random() * 14;
      fill.style.width = Math.min(p, 100) + '%';
      if (p >= 100) {
        clearInterval(iv);
        setTimeout(() => {
          $('#boot').classList.add('fade');
          setTimeout(() => { $('#boot').classList.add('hidden'); this.showLock(); }, 600);
        }, 250);
      }
    }, 180);
  },

  showLock() {
    const lock = $('#lock');
    lock.classList.remove('hidden', 'fade');
    setWallpaper(STORE.wallpaper);
    const tickLock = () => {
      const d = new Date();
      $('#lock-time').textContent = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }).replace(/^0/, '');
      $('#lock-date').textContent = fmtFullDate(d);
    };
    tickLock(); this._lockTimer = setInterval(tickLock, 1000);
    const input = $('#lock-input');
    setTimeout(() => input.focus(), 200);
    const hintEl = $('#lock-hint');
    if (hintEl) hintEl.textContent = STORE.lockPassword ? 'Enter your password' : 'Press Enter to log in';
    const unlock = () => {
      const pw = input.value;
      if (STORE.lockPassword && pw !== STORE.lockPassword) {
        input.value = ''; input.style.borderColor = '#ff453a';
        setTimeout(() => { input.style.borderColor = ''; }, 800);
        return;
      }
      clearInterval(this._lockTimer);
      lock.classList.add('fade');
      setTimeout(() => { lock.classList.add('hidden'); this.enterDesktop(); }, 500);
    };
    input.onkeydown = e => { if (e.key === 'Enter') unlock(); };
    // any password works (or empty)
    lock.onclick = e => { if (e.target === lock || e.target.closest('.lock-clock')) input.focus(); };
  },

  enterDesktop() {
    if (this.booted) { $('#desktop').classList.remove('hidden'); return; }
    this.booted = true;
    $('#desktop').classList.remove('hidden');
    // init subsystems
    WM.init();
    Menu.init();
    Dock.init();
    Spotlight.init();
    ControlCenter.init();
    Launchpad.init();
    MissionControl.init();
    StageManager.init();
    ContextMenu.init();
    Switcher.init();
    Spaces.init();
    Widgets.init();
    setWallpaper(STORE.wallpaper);
    setAccent(STORE.accent);
    document.documentElement.dataset.theme = STORE.theme;
    if (STORE.brightness && STORE.brightness !== 90) document.documentElement.style.filter = `brightness(${0.5 + STORE.brightness / 100})`;
    renderDesktopIcons();
    Menu.setApp(APPS.finder);
    this.wireShortcuts();
    Sound.chime();
    // restore previous session if any, else open Finder + welcome
    if (Persist._session && Persist._session.length) {
      setTimeout(() => Persist.restoreSession(), 300);
    } else {
      setTimeout(() => WM.open('finder'), 350);
      setTimeout(() => notify('Welcome to Blaze OS 🔥', 'Cmd/Ctrl+Space: Spotlight · Cmd/Ctrl+Tab: switch apps · drag windows to screen edges to snap.', 'finder'), 1400);
    }
  },

  lock() {
    $('#desktop').classList.add('hidden');
    Menu.close(); ControlCenter.hide(); Spotlight.hide();
    this.showLock();
  },
  restart() {
    if (!confirm('Restart Blaze OS?')) return;
    location.reload();
  },
  shutdown() {
    if (!confirm('Shut down Blaze OS?')) return;
    [...WM.wins.keys()].forEach(id => WM.close(id));
    $('#desktop').classList.add('hidden');
    const off = el('div'); off.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#000;display:flex;align-items:center;justify-content:center;color:#444;font-size:14px;flex-direction:column;gap:20px';
    off.innerHTML = `<div style="font-size:30px;color:#666;font-weight:600">Blaze<span style="color:#ff9500">OS</span></div><div>Goodbye.</div><div class="tbtn" style="border:1px solid #333;padding:8px 20px;color:#888" onclick="location.reload()">Power On</div>`;
    document.body.appendChild(off);
  },

  wireShortcuts() {
    document.addEventListener('keydown', e => {
      const meta = e.metaKey || e.ctrlKey;
      // App switcher: Cmd/Ctrl + Tab
      if (meta && e.key === 'Tab') { e.preventDefault(); Switcher.show(!e.shiftKey); return; }
      // Spotlight: Cmd/Ctrl + Space
      if (meta && e.code === 'Space') { e.preventDefault(); Spotlight.toggle(); return; }
      // Cmd/Ctrl + , -> settings
      if (meta && e.key === ',') { e.preventDefault(); WM.open('settings'); return; }
      // Spaces: Ctrl + Left/Right to switch, Ctrl+1..6 to jump
      if (e.ctrlKey && e.key === 'ArrowLeft') { e.preventDefault(); Spaces.switchTo((Spaces.current - 1 + Spaces.count) % Spaces.count); return; }
      if (e.ctrlKey && e.key === 'ArrowRight') { e.preventDefault(); Spaces.switchTo((Spaces.current + 1) % Spaces.count); return; }
      if (e.ctrlKey && /^[1-6]$/.test(e.key)) { const i = +e.key - 1; if (i < Spaces.count) { e.preventDefault(); Spaces.switchTo(i); } return; }
      // Ctrl+Shift+Left/Right → move focused window to adjacent space
      if (e.ctrlKey && e.shiftKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        if (WM.focused) { const w = WM.wins.get(WM.focused); if (w) { const newSpace = Math.max(0, w._obj.spaceId - 1); Spaces.moveWindow(WM.focused, newSpace); notify('Spaces', `Window moved to Desktop ${newSpace + 1}`, 'settings'); } }
        return;
      }
      if (e.ctrlKey && e.shiftKey && e.key === 'ArrowRight') {
        e.preventDefault();
        if (WM.focused) { const w = WM.wins.get(WM.focused); if (w) { const newSpace = Math.min(Spaces.count - 1, w._obj.spaceId + 1); Spaces.moveWindow(WM.focused, newSpace); notify('Spaces', `Window moved to Desktop ${newSpace + 1}`, 'settings'); } }
        return;
      }
      // Ctrl+Shift+Up/Down → snap window to half-screen (left/right)
      if (e.ctrlKey && e.shiftKey && e.key === 'ArrowUp') {
        e.preventDefault();
        if (WM.focused) { const w = WM.wins.get(WM.focused); if (w) WM._applySnap(w._obj, 'left'); }
        return;
      }
      if (e.ctrlKey && e.shiftKey && e.key === 'ArrowDown') {
        e.preventDefault();
        if (WM.focused) { const w = WM.wins.get(WM.focused); if (w) WM._applySnap(w._obj, 'right'); }
        return;
      }
      // Cmd/Ctrl + W -> close focused
      if (meta && (e.key === 'w' || e.key === 'W')) {
        if (Spotlight.open) { Spotlight.hide(); return; }
        if (WM.focused) { e.preventDefault(); WM.close(WM.focused); } return;
      }
      // Cmd/Ctrl + M -> minimize
      if (meta && (e.key === 'm' || e.key === 'M')) { if (WM.focused) { e.preventDefault(); WM.minimize(WM.focused); } return; }
      // Cmd/Ctrl + N -> new window of focused app (or Finder)
      if (meta && (e.key === 'n' || e.key === 'N')) { e.preventDefault(); const app = WM.focused ? WM.wins.get(WM.focused)._obj.appId : 'finder'; WM.open(['textedit','preview','about'].includes(app) ? 'finder' : app); return; }
      // Cmd/Ctrl + Q -> quit (close all of focused app)
      if (meta && (e.key === 'q' || e.key === 'Q')) {
        if (WM.focused) { e.preventDefault(); const app = WM.wins.get(WM.focused)._obj.appId; WM.byApp(app).forEach(o => WM.close(o.id)); }
        return;
      }
      // Cmd/Ctrl + Z -> undo in Finder/text editors; skip if user is typing in an input
      if (meta && (e.key === 'z' || e.key === 'Z')) {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) return;
        e.preventDefault(); UndoStack.undo(); return;
      }
      // Mission Control: F3 or Ctrl+Up
      if (e.key === 'F3' || (e.ctrlKey && e.key === 'ArrowUp')) { e.preventDefault(); MissionControl.toggle(); return; }
      // Launchpad: F4
      if (e.key === 'F4') { e.preventDefault(); Launchpad.toggle(); return; }
      // Stage Manager: F5 or Ctrl+Shift+S
      if (e.key === 'F5' || (e.ctrlKey && e.shiftKey && (e.key === 's' || e.key === 'S'))) { e.preventDefault(); StageManager.toggle(); return; }
      // Escape closes overlays
      if (e.key === 'Escape') {
        if (Switcher.open) Switcher.hide();
        else if (Launchpad.open) Launchpad.hide();
        else if (MissionControl.open) MissionControl.hide();
        else if (StageManager.open) StageManager.hide();
        else if (Widgets.open) Widgets.hide();
        else if (ControlCenter.open) ControlCenter.hide();
        else if (Menu.open) Menu.close();
      }
    });
    // commit app switcher when Cmd/Ctrl released
    document.addEventListener('keyup', e => {
      if ((e.key === 'Meta' || e.key === 'Control') && Switcher.open) Switcher.commit();
    });
    // save session before unload
    window.addEventListener('beforeunload', () => Persist.save());
  }
};

/* ---------- GO ---------- */
window.addEventListener('DOMContentLoaded', () => {
  Persist.load();
  document.documentElement.dataset.theme = STORE.theme;
  setAccent(STORE.accent);
  Shell.boot();
});

/* prevent native context menu globally except where we handle it */
window.addEventListener('contextmenu', e => {
  if (!e.target.closest('.terminal') && !e.target.closest('input') && !e.target.closest('textarea')) {
    // allow our desktop handler to run; block elsewhere
    if (!e.target.closest('#desktop-icons') && !e.target.closest('#wallpaper') && !e.target.closest('#desktop')) e.preventDefault();
  }
});
