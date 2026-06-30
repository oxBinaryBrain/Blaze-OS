/* ============================================================
   Blaze OS — core.js
   Icons, filesystem, window manager, utilities.
   ============================================================ */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const esc = s => s?.replace?.(/&/g,'&').replace(/</g,'<').replace(/>/g,'>').replace(/"/g,'"').replace(/'/g,'&#39;') ?? '';

/* ---------- ICON LIBRARY (inline SVG, gradient app icons) ---------- */
const ICONS = {
  finder: `<svg viewBox="0 0 64 64" width="100%" height="100%"><defs><linearGradient id="g-finder" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3fd0ff"/><stop offset="1" stop-color="#0a84ff"/></linearGradient></defs><rect width="64" height="64" rx="15" fill="url(#g-finder)"/><path d="M32 12c-9 0-15 7-15 7v26s6 7 15 7 15-7 15-7V19s-6-7-15-7z" fill="#fff" opacity="0.96"/><path d="M24 26v8M40 26v8" stroke="#0a84ff" stroke-width="3.2" stroke-linecap="round"/><path d="M26 40c2 2.4 9.5 2.4 12 0" stroke="#0a84ff" stroke-width="3" stroke-linecap="round" fill="none"/></svg>`,
  terminal: `<svg viewBox="0 0 64 64" width="100%" height="100%"><rect width="64" height="64" rx="15" fill="#1b1b1f"/><rect x="4" y="4" width="56" height="56" rx="12" fill="#0c0c0e"/><path d="M16 22l9 8-9 8" stroke="#3fd66e" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M30 40h16" stroke="#3fd66e" stroke-width="3.4" stroke-linecap="round"/></svg>`,
  notes: `<svg viewBox="0 0 64 64" width="100%" height="100%"><defs><linearGradient id="g-notes" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe27a"/><stop offset="1" stop-color="#ffcb2e"/></linearGradient></defs><rect width="64" height="64" rx="15" fill="url(#g-notes)"/><rect x="14" y="12" width="36" height="40" rx="4" fill="#fff"/><path d="M21 24h22M21 31h22M21 38h14" stroke="#e0a800" stroke-width="2.6" stroke-linecap="round"/></svg>`,
  calculator: `<svg viewBox="0 0 64 64" width="100%" height="100%"><rect width="64" height="64" rx="15" fill="#2c2c2e"/><rect x="12" y="11" width="40" height="13" rx="3" fill="#1c1c1e"/><g fill="#5a5a5e"><rect x="12" y="28" width="11" height="9" rx="2.5"/><rect x="26.5" y="28" width="11" height="9" rx="2.5"/><rect x="41" y="28" width="11" height="9" rx="2.5"/><rect x="12" y="40" width="11" height="9" rx="2.5"/><rect x="26.5" y="40" width="11" height="9" rx="2.5"/></g><g fill="#ff9500"><rect x="41" y="40" width="11" height="21" rx="2.5"/></g><g fill="#5a5a5e"><rect x="12" y="52" width="25.5" height="9" rx="2.5"/></g></svg>`,
  settings: `<svg viewBox="0 0 64 64" width="100%" height="100%"><defs><linearGradient id="g-set" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9aab0"/><stop offset="1" stop-color="#6e7078"/></linearGradient></defs><rect width="64" height="64" rx="15" fill="url(#g-set)"/><path fill="#fff" d="M32 20a12 12 0 100 24 12 12 0 000-24zm0 7a5 5 0 110 10 5 5 0 010-10z"/><g fill="#fff"><circle cx="32" cy="14" r="2.6"/><circle cx="32" cy="50" r="2.6"/><circle cx="14" cy="32" r="2.6"/><circle cx="50" cy="32" r="2.6"/><circle cx="19" cy="19" r="2.6"/><circle cx="45" cy="45" r="2.6"/><circle cx="45" cy="19" r="2.6"/><circle cx="19" cy="45" r="2.6"/></g></svg>`,
  browser: `<svg viewBox="0 0 64 64" width="100%" height="100%"><defs><linearGradient id="g-br" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4aa3ff"/><stop offset="1" stop-color="#1f6dff"/></linearGradient></defs><rect width="64" height="64" rx="15" fill="url(#g-br)"/><circle cx="32" cy="32" r="19" fill="none" stroke="#fff" stroke-width="2.4" opacity="0.85"/><path d="M32 13v38M13 32h38M32 13c6 5 6 33 0 38M32 13c-6 5-6 33 0 38" stroke="#fff" stroke-width="1.8" opacity="0.7" fill="none"/><path d="M40 24l-4 12-12 4 4-12z" fill="#ff5e3a"/><circle cx="32" cy="32" r="3" fill="#fff"/></svg>`,
  calendar: `<svg viewBox="0 0 64 64" width="100%" height="100%"><rect width="64" height="64" rx="15" fill="#fff"/><rect width="64" height="16" rx="0" fill="#ff453a"/><rect width="64" height="15" fill="#ff453a"/><text x="32" y="46" font-family="Inter,sans-serif" font-size="30" font-weight="700" fill="#1d1d1f" text-anchor="middle">27</text><text x="32" y="12.5" font-family="Inter,sans-serif" font-size="9" font-weight="700" fill="#fff" text-anchor="middle">SAT</text></svg>`,
  photos: `<svg viewBox="0 0 64 64" width="100%" height="100%"><rect width="64" height="64" rx="15" fill="#fff"/><g transform="translate(32 32)"><circle r="9" fill="#ffd60a"/><g fill="none"><ellipse rx="7" ry="16" fill="#ff453a" opacity="0.85" transform="rotate(0)"/><ellipse rx="7" ry="16" fill="#30d158" opacity="0.85" transform="rotate(60)"/><ellipse rx="7" ry="16" fill="#0a84ff" opacity="0.85" transform="rotate(120)"/></g><circle r="6" fill="#ffd60a"/></g></svg>`,
  music: `<svg viewBox="0 0 64 64" width="100%" height="100%"><defs><linearGradient id="g-mu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fc5c7d"/><stop offset="1" stop-color="#fa2d6e"/></linearGradient></defs><rect width="64" height="64" rx="15" fill="url(#g-mu)"/><path d="M44 16l-20 4v22.5" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M44 16v22" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><circle cx="20" cy="43" r="5.5" fill="#fff"/><circle cx="40" cy="38" r="5.5" fill="#fff"/></svg>`,
  mail: `<svg viewBox="0 0 64 64" width="100%" height="100%"><defs><linearGradient id="g-mail" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#54b3ff"/><stop offset="1" stop-color="#1f8bff"/></linearGradient></defs><rect width="64" height="64" rx="15" fill="url(#g-mail)"/><rect x="12" y="18" width="40" height="28" rx="5" fill="#fff"/><path d="M14 21l18 14 18-14" fill="none" stroke="#1f8bff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  trash: `<svg viewBox="0 0 64 64" width="100%" height="100%"><rect width="64" height="64" rx="15" fill="#48484a"/><path d="M22 24h20l-2 26a3 3 0 01-3 3H27a3 3 0 01-3-3z" fill="none" stroke="#fff" stroke-width="2.6"/><path d="M18 24h28M27 22a3 3 0 016 0M29 31v15M35 31v15" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>`,
  folder: `<svg viewBox="0 0 64 64" width="100%" height="100%"><defs><linearGradient id="g-fold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#82d4ff"/><stop offset="1" stop-color="#3ba7f0"/></linearGradient></defs><path d="M8 20a5 5 0 015-5h13l5 5h20a5 5 0 015 5v22a5 5 0 01-5 5H13a5 5 0 01-5-5z" fill="url(#g-fold)"/><path d="M8 24h48v-1a5 5 0 00-5-4H31l-5-5H13a5 5 0 00-5 5z" fill="#fff" opacity="0.18"/></svg>`,
  file: `<svg viewBox="0 0 64 64" width="100%" height="100%"><path d="M18 8h20l12 12v34a2 2 0 01-2 2H18a2 2 0 01-2-2V10a2 2 0 012-2z" fill="#fff"/><path d="M38 8v12h12z" fill="#cfd2d8"/><path d="M24 30h16M24 37h16M24 44h11" stroke="#9aa0a8" stroke-width="2.4" stroke-linecap="round"/></svg>`,
  image: `<svg viewBox="0 0 64 64" width="100%" height="100%"><rect x="12" y="14" width="40" height="36" rx="4" fill="#fff"/><circle cx="24" cy="26" r="4" fill="#ffcb2e"/><path d="M16 44l11-11 8 7 7-6 10 10v2H16z" fill="#3ba7f0"/></svg>`,
  appstore: `<svg viewBox="0 0 64 64" width="100%" height="100%"><defs><linearGradient id="g-as" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#21b8ff"/><stop offset="1" stop-color="#0a6dff"/></linearGradient></defs><rect width="64" height="64" rx="15" fill="url(#g-as)"/><path d="M32 16l9 16M32 16l-9 16M18 40h28M26 40l-3 6M38 40l3 6M28 32h8" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`,
  launchpad: `<svg viewBox="0 0 64 64" width="100%" height="100%"><rect width="64" height="64" rx="15" fill="#3a3a3e"/><g fill="#fff"><circle cx="22" cy="22" r="5"/><circle cx="32" cy="22" r="5"/><circle cx="42" cy="22" r="5"/><circle cx="22" cy="32" r="5"/><circle cx="32" cy="32" r="5"/><circle cx="42" cy="32" r="5"/><circle cx="22" cy="42" r="5"/><circle cx="32" cy="42" r="5"/><circle cx="42" cy="42" r="5"/></g></svg>`,
  clock: `<svg viewBox="0 0 64 64" width="100%" height="100%"><rect width="64" height="64" rx="15" fill="#1c1c1e"/><circle cx="32" cy="32" r="22" fill="#fff"/><circle cx="32" cy="32" r="22" fill="none" stroke="#0a0a0c" stroke-width="1"/><path d="M32 32V16" stroke="#1c1c1e" stroke-width="2.6" stroke-linecap="round"/><path d="M32 32l11 6" stroke="#1c1c1e" stroke-width="2.6" stroke-linecap="round"/><path d="M32 32l-7 4" stroke="#ff9500" stroke-width="2" stroke-linecap="round"/><circle cx="32" cy="32" r="2.5" fill="#ff9500"/></svg>`,
  weather: `<svg viewBox="0 0 64 64" width="100%" height="100%"><defs><linearGradient id="g-wx" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5ab9ff"/><stop offset="1" stop-color="#1f7fe0"/></linearGradient></defs><rect width="64" height="64" rx="15" fill="url(#g-wx)"/><circle cx="26" cy="26" r="10" fill="#ffd60a"/><path d="M40 46a9 9 0 00-1-17.9A12 12 0 0017 34a8 8 0 001 12z" fill="#fff"/></svg>`,
  markdown: `<svg viewBox="0 0 64 64" width="100%" height="100%"><rect width="64" height="64" rx="15" fill="#2b2f36"/><rect x="10" y="20" width="44" height="24" rx="4" fill="none" stroke="#fff" stroke-width="2.6"/><path d="M16 38V26l6 6 6-6v12M40 26v9M40 35l-4-4M40 35l4-4" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`,
  code: `<svg viewBox="0 0 64 64" width="100%" height="100%"><defs><linearGradient id="g-code" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3f4b"/><stop offset="1" stop-color="#1e2229"/></linearGradient></defs><rect width="64" height="64" rx="15" fill="url(#g-code)"/><path d="M24 22L14 32l10 10" stroke="#6bd6ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M40 22l10 10-10 10" stroke="#9affc1" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M35 18l-6 28" stroke="#ff9f6b" stroke-width="3" stroke-linecap="round"/></svg>`,
};

/* line icons for sidebars / toolbars */
const LI = {
  back: `<svg width="16" height="16" viewBox="0 0 16 16"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  fwd: `<svg width="16" height="16" viewBox="0 0 16 16"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  reload: `<svg width="15" height="15" viewBox="0 0 16 16"><path d="M13 8a5 5 0 11-1.5-3.5M13 2v3h-3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  home: `<svg width="16" height="16" viewBox="0 0 16 16"><path d="M2 7l6-5 6 5M4 6v7h8V6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  desktop: `<svg width="16" height="16" viewBox="0 0 16 16"><rect x="2" y="3" width="12" height="8" rx="1" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M6 14h4M8 11v3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`,
  docs: `<svg width="16" height="16" viewBox="0 0 16 16"><path d="M4 2h5l3 3v9H4z" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>`,
  download: `<svg width="16" height="16" viewBox="0 0 16 16"><path d="M8 2v8m0 0L5 7m3 3l3-3M3 13h10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  apps: `<svg width="16" height="16" viewBox="0 0 16 16"><rect x="2" y="2" width="5" height="5" rx="1" fill="currentColor"/><rect x="9" y="2" width="5" height="5" rx="1" fill="currentColor"/><rect x="2" y="9" width="5" height="5" rx="1" fill="currentColor"/><rect x="9" y="9" width="5" height="5" rx="1" fill="currentColor"/></svg>`,
  star: `<svg width="16" height="16" viewBox="0 0 16 16"><path d="M8 1.5l1.9 4 4.3.5-3.2 2.9.9 4.3L8 11.9 4.1 13.2l.9-4.3L1.8 6l4.3-.5z" fill="currentColor"/></svg>`,
  music: `<svg width="16" height="16" viewBox="0 0 16 16"><path d="M13 3L6 4.5V11" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="4.5" cy="11.5" r="1.8" fill="currentColor"/><circle cx="11.5" cy="9.5" r="1.8" fill="currentColor"/></svg>`,
  clock: `<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M8 5v3.5l2.2 1.3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" fill="none"/></svg>`,
  plus: `<svg width="16" height="16" viewBox="0 0 16 16"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  trash: `<svg width="15" height="15" viewBox="0 0 16 16"><path d="M3 4h10M5.5 4V3a1 1 0 011-1h3a1 1 0 011 1v1M4.5 4l.6 9a1 1 0 001 .9h3.8a1 1 0 001-.9l.6-9" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>`,
  image: `<svg width="16" height="16" viewBox="0 0 16 16"><rect x="2" y="3" width="12" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.3"/><circle cx="5.5" cy="6.5" r="1.5" fill="currentColor"/><path d="M2 11l3-3 2 2 3-3 4 4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};

const fav = c => `<svg width="14" height="14" viewBox="0 0 14 14"><circle cx="7" cy="7" r="6" fill="${c}"/></svg>`;

/* ---------- SIMULATED NETWORK LAYER ---------- */
const Net = {
  latency: [200, 800], // min/max ms
  online: true,
  _id: 0,
  _requests: {},

  // Simulate a fetch with configurable latency
  async fetch(url, opts = {}) {
    if (!this.online) return Promise.reject(new Error('Network offline'));
    const id = ++this._id;
    const delay = this.latency[0] + Math.random() * (this.latency[1] - this.latency[0]);
    this._requests[id] = { url, status: 'pending', start: Date.now() };

    return new Promise((resolve, reject) => {
      setTimeout(() => {
        // Simulate responses based on URL
        if (url.includes('weather') || url.includes('api.weather')) {
          resolve({ ok: true, json: () => Promise.resolve(this._mockWeather()) });
        } else if (url.includes('mail') || url.includes('smtp')) {
          resolve({ ok: true, json: () => Promise.resolve({ status: 'sent' }) });
        } else if (url.startsWith('http')) {
          resolve({ ok: true, status: 200, text: () => Promise.resolve(`<html><body><h1>${url}</h1><p>Page loaded via simulated network.</p></body></html>`) });
        } else {
          resolve({ ok: true, json: () => Promise.resolve({ data: 'Simulated response', url }) });
        }
        this._requests[id].status = 'complete';
        this._requests[id].end = Date.now();
        this._requests[id].duration = this._requests[id].end - this._requests[id].start;
      }, delay);
    });
  },

  _mockWeather() {
    const conditions = ['Sunny', 'Partly Cloudy', 'Cloudy', 'Light Rain', 'Clear'];
    const icons = ['☀️', '⛅', '☁️', '🌧️', '🌙'];
    const ci = Math.floor(Date.now() / 3600000) % conditions.length;
    const now = new Date();
    return {
      location: 'Blaze City',
      temp: 22 + Math.floor(Math.random() * 6),
      condition: conditions[ci],
      icon: icons[ci],
      hourly: Array.from({length: 8}, (_, i) => ({
        hour: `${(now.getHours() + i) % 24}:00`,
        temp: 20 + Math.floor(Math.random() * 8),
        icon: icons[(ci + i) % icons.length]
      })),
      daily: Array.from({length: 7}, (_, i) => {
        const d = new Date(now); d.setDate(d.getDate() + i);
        return {
          day: i === 0 ? 'Today' : d.toLocaleDateString([], {weekday: 'short'}),
          icon: icons[(ci + i) % icons.length],
          high: 25 + Math.floor(Math.random() * 5),
          low: 15 + Math.floor(Math.random() * 5)
        };
      })
    };
  },

  // Request history
  history() { return Object.values(this._requests).sort((a, b) => b.start - a.start).slice(0, 10); },

  // Toggle online/offline
  setOnline(v) { this.online = v; }
};

/* ---------- MOCK FILESYSTEM ---------- */
const FS = {
  '/': { type: 'dir', children: ['Users', 'Applications', 'System'] },
  '/Users': { type: 'dir', children: ['blaze'] },
  '/Users/blaze': { type: 'dir', children: ['Desktop', 'Documents', 'Downloads', 'Pictures', 'Music'] },
  '/Users/blaze/Desktop': { type: 'dir', children: ['Welcome.txt', 'Projects'] },
  '/Users/blaze/Desktop/Projects': { type: 'dir', children: ['blaze-os', 'ideas.md'] },
  '/Users/blaze/Desktop/Projects/blaze-os': { type: 'dir', children: ['README.md'] },
  '/Users/blaze/Desktop/Projects/blaze-os/README.md': { type: 'file', kind: 'text', content: '# Blaze OS\n\nA fast, beautiful desktop environment.\nBuilt for speed and clarity.' },
  '/Users/blaze/Desktop/Projects/ideas.md': { type: 'file', kind: 'text', content: '- Ship it\n- Make it fast\n- Make it beautiful' },
  '/Users/blaze/Desktop/Welcome.txt': { type: 'file', kind: 'text', content: 'Welcome to Blaze OS!\n\nClick around. Try Spotlight (Cmd/Ctrl+Space), open the Terminal, drag windows, resize them.\n\nEverything here is live.' },
  '/Users/blaze/Documents': { type: 'dir', children: ['Resume.txt', 'budget.txt', 'Notes'] },
  '/Users/blaze/Documents/Resume.txt': { type: 'file', kind: 'text', content: 'Blaze User\nSoftware Engineer\n\nExperience: building beautiful things.' },
  '/Users/blaze/Documents/budget.txt': { type: 'file', kind: 'text', content: 'Coffee: $4\nServer: $20\nDomain: $12\nTotal: $36' },
  '/Users/blaze/Documents/Notes': { type: 'dir', children: [] },
  '/Users/blaze/Downloads': { type: 'dir', children: ['blaze-installer.dmg', 'wallpaper.jpg'] },
  '/Users/blaze/Downloads/blaze-installer.dmg': { type: 'file', kind: 'binary', content: '' },
  '/Users/blaze/Downloads/wallpaper.jpg': { type: 'file', kind: 'image', content: '' },
  '/Users/blaze/Pictures': { type: 'dir', children: [] },
  '/Users/blaze/Music': { type: 'dir', children: [] },
  '/Applications': { type: 'dir', children: [] },
  '/System': { type: 'dir', children: [] },
};
function fsList(path) {
  const node = FS[path];
  if (!node || node.type !== 'dir') return [];
  return node.children.map(name => {
    const child = path === '/' ? '/' + name : path + '/' + name;
    return { name, path: child, node: FS[child] || { type: 'file', kind: 'text', content: '' } };
  });
}
function fileIcon(name, node) {
  if (node.type === 'dir') return ICONS.folder;
  if (node.kind === 'image' || /\.(jpg|jpeg|png|gif)$/i.test(name)) return ICONS.image;
  return ICONS.file;
}
/* ---- FS subtree move helper (extracted for reuse) ---- */
function fsMoveSubtree(oldPath, newPath) {
  const keys = Object.keys(FS).filter(k => k === oldPath || k.startsWith(oldPath + '/'));
  keys.sort().forEach(k => { const nk = newPath + k.slice(oldPath.length); FS[nk] = FS[k]; if (k !== nk) delete FS[k]; });
}
/* ---- FS mutations (used by Finder ops + persistence) ---- */
function fsParent(path) { return path.split('/').slice(0, -1).join('/') || '/'; }
function fsUnique(parent, name) {
  const sib = FS[parent]?.children || [];
  if (!sib.includes(name)) return name;
  const dot = name.lastIndexOf('.');
  const base = dot > 0 ? name.slice(0, dot) : name, ext = dot > 0 ? name.slice(dot) : '';
  let i = 2; while (sib.includes(`${base} ${i}${ext}`)) i++;
  return `${base} ${i}${ext}`;
}
function fsCreate(parent, name, node) {
  if (FS[parent]?.type !== 'dir') return null;
  const uniq = fsUnique(parent, name);
  const path = parent === '/' ? '/' + uniq : parent + '/' + uniq;
  FS[path] = node; FS[parent].children.push(uniq);
  if (!node.created) node.created = Date.now();
  node.modified = Date.now();
  Persist.saveFS(); return path;
}
function fsDelete(path, _skipUndo) {
  const parent = fsParent(path), name = path.split('/').pop();
  if (!FS[parent]) return;
  // snapshot for undo (only at top level; recursive calls are covered by the parent snapshot)
  if (!_skipUndo) {
    const snap = { path, parent, name, node: FS[path] ? JSON.parse(JSON.stringify(FS[path])) : null };
    if (FS[path]?.type === 'dir') { snap.children = {}; Object.keys(FS).filter(k => k.startsWith(path + '/')).forEach(k => { snap.children[k] = JSON.parse(JSON.stringify(FS[k])); }); }
    UndoStack.push({ type: 'delete', ...snap });
  }
  // recurse for dirs (children are already snapshotted above)
  if (FS[path]?.type === 'dir') fsList(path).forEach(c => fsDelete(c.path, true));
  FS[parent].children = FS[parent].children.filter(n => n !== name);
  delete FS[path];
  Persist.saveFS();
}
function fsTrash(path) {
  const parent = fsParent(path), name = path.split('/').pop();
  if (!FS[path] || !FS[parent]) return;
  // ensure Trash directory exists
  if (!FS['/Trash']) { FS['/']?.children?.push('Trash'); FS['/Trash'] = { type: 'dir', children: [] }; }
  const uniq = fsUnique('/Trash', name);
  const trashPath = '/Trash/' + uniq;
  // move the node and its subtree to /Trash
  fsMoveSubtree(path, trashPath);
  FS[parent].children = FS[parent].children.filter(n => n !== name);
  // record original parent so fsRestore can put the file back
  if (FS[trashPath]) FS[trashPath]._originalParent = parent;
  Persist.saveFS();
}
function fsEmptyTrash() {
  if (!FS['/Trash']) return;
  // delete all items in Trash
  [...FS['/Trash'].children].forEach(name => {
    const p = '/Trash/' + name;
    if (FS[p]?.type === 'dir') fsList(p).forEach(c => fsDelete(c.path, true));
    delete FS[p];
  });
  FS['/Trash'].children = [];
  Persist.saveFS();
}
function fsRestore(path) {
  if (!FS[path]) return;
  const node = FS[path];
  const name = path.split('/').pop();
  // use recorded original parent if available, otherwise fall back to home
  const parent = (node._originalParent && FS[node._originalParent]?.type === 'dir') ? node._originalParent : '/Users/blaze';
  const uniq = fsUnique(parent, name);
  const newPath = parent === '/' ? '/' + uniq : parent + '/' + uniq;
  fsMoveSubtree(path, newPath);
  delete FS[newPath]._originalParent;
  FS['/Trash'].children = FS['/Trash'].children.filter(n => n !== name);
  Persist.saveFS();
  return newPath;
}
function fsRename(path, newName) {
  const parent = fsParent(path), old = path.split('/').pop();
  if (!FS[parent] || !newName || newName === old) return path;
  const uniq = fsUnique(parent, newName);
  const newPath = parent === '/' ? '/' + uniq : parent + '/' + uniq;
  // move node + descendants
  fsMoveSubtree(path, newPath);
  FS[parent].children = FS[parent].children.map(n => n === old ? uniq : n);
  if (FS[newPath]) FS[newPath].modified = Date.now();
  UndoStack.push({ type: 'rename', oldPath: path, newPath, oldName: old, parent });
  Persist.saveFS(); return newPath;
}
function fsMove(path, destParent) {
  const parent = fsParent(path), name = path.split('/').pop();
  if (!FS[path] || path === '/' || FS[destParent]?.type !== 'dir') return path;
  if (destParent === parent || destParent.startsWith(path + '/')) return path;
  const uniq = fsUnique(destParent, name);
  const newPath = destParent === '/' ? '/' + uniq : destParent + '/' + uniq;
  fsMoveSubtree(path, newPath);
  FS[parent].children = (FS[parent].children || []).filter(n => n !== name);
  if (!FS[destParent].children.includes(uniq)) FS[destParent].children.push(uniq);
  if (FS[newPath]) FS[newPath].modified = Date.now();
  UndoStack.push({ type: 'move', oldPath: path, newPath, oldParent: parent });
  Persist.saveFS(); return newPath;
}

/* ---------- UNDO STACK ---------- */
const UndoStack = {
  ops: [],
  push(op) { this.ops.push(op); if (this.ops.length > 50) this.ops.shift(); },
  undo() {
    const op = this.ops.pop();
    if (!op) return;
    if (op.type === 'delete') {
      FS[op.path] = op.node;
      if (op.children) { for (const [k, v] of Object.entries(op.children)) FS[k] = v; }
      const p = FS[op.parent];
      if (p && !p.children.includes(op.name)) p.children.push(op.name);
    } else if (op.type === 'rename') {
      const restorePath = op.parent === '/' ? '/' + op.oldName : op.parent + '/' + op.oldName;
      fsMoveSubtree(op.newPath, restorePath);
      // undo the parent.children rename: swap new name back to old name
      const p = FS[op.parent];
      if (p) { const newName = op.newPath.split('/').pop(); p.children = p.children.map(n => n === newName ? op.oldName : n); }
    } else if (op.type === 'move') {
      fsMoveSubtree(op.newPath, op.oldPath);
      // undo the parent.children move: re-add to old parent, remove from new parent
      const newParent = fsParent(op.newPath), oldParent = fsParent(op.oldPath);
      const movedName = op.oldPath.split('/').pop(), destName = op.newPath.split('/').pop();
      if (FS[newParent]) FS[newParent].children = FS[newParent].children.filter(n => n !== destName);
      if (FS[oldParent] && !FS[oldParent].children.includes(movedName)) FS[oldParent].children.push(movedName);
    }
    Persist.saveFS();
    notify('Undo', 'Last action undone.', 'settings');
  }
};

function fsCopy(path, destParent) {
  if (!FS[path] || FS[destParent]?.type !== 'dir') return null;
  const name = path.split('/').pop();
  const uniq = fsUnique(destParent, name);
  const newPath = destParent === '/' ? '/' + uniq : destParent + '/' + uniq;
  const keys = Object.keys(FS).filter(k => k === path || k.startsWith(path + '/'));
  keys.sort().forEach(k => {
    const nk = newPath + k.slice(path.length);
    if (!FS[nk]) FS[nk] = JSON.parse(JSON.stringify(FS[k]));
  });
  if (!FS[destParent].children.includes(uniq)) FS[destParent].children.push(uniq);
  Persist.saveFS();
  return newPath;
}

/* ---------- WINDOW MANAGER ---------- */
const WM = {
  wins: new Map(),
  z: 100,
  focused: null,
  _lastPos: {},
  layer: null,
  init() { this.layer = $('#windows'); },

  open(appId, opts = {}) {
    const app = APPS[appId];
    if (!app) return;
    // singleton apps: focus existing
    if (app.singleton) {
      for (const w of this.wins.values()) if (w._obj.appId === appId) { this.focus(w._obj.id); return w._obj; }
    }
    const id = 'win-' + Math.round(performance.now()) + '-' + this.z;
    const w = el('div', 'window');
    w.dataset.id = id;
    const dw = app.width || 720, dh = app.height || 480;
    const maxW = window.innerWidth - 40, maxH = window.innerHeight - 60;
    const width = Math.min(dw, maxW), height = Math.min(dh, maxH);
    const offset = (this.wins.size % 6) * 28;
    const last = this._lastPos[app.id];
    const left = opts.x ?? last?.x ?? clamp((window.innerWidth - width) / 2 + offset - 80, 12, window.innerWidth - width - 12);
    const top = opts.y ?? last?.y ?? clamp((window.innerHeight - height) / 2 + offset - 60, 34, window.innerHeight - height - 80);
    Object.assign(w.style, { width: (opts.w ?? last?.w ?? width) + 'px', height: (opts.h ?? last?.h ?? height) + 'px', left: left + 'px', top: top + 'px', zIndex: ++this.z });

    w.innerHTML = `
      <div class="titlebar">
        <div class="traffic">
          <div class="tl tl-close" data-act="close"><svg width="7" height="7" viewBox="0 0 8 8"><path d="M1.5 1.5l5 5M6.5 1.5l-5 5" stroke="#5c0000" stroke-width="1.4" stroke-linecap="round"/></svg></div>
          <div class="tl tl-min" data-act="min"><svg width="8" height="8" viewBox="0 0 8 8"><path d="M1.5 4h5" stroke="#6b4d00" stroke-width="1.4" stroke-linecap="round"/></svg></div>
          <div class="tl tl-max" data-act="max"><svg width="8" height="8" viewBox="0 0 8 8"><path d="M2 6V2.5h3.5M6 2v3.5H2.5" stroke="#0a4d00" stroke-width="1.3" stroke-linecap="round" fill="none"/></svg></div>
        </div>
        <div class="titlebar-tools"></div>
        <div class="titlebar-title">${app.title}</div>
      </div>
      <div class="window-body"></div>
      <div class="rs rs-r"></div><div class="rs rs-l"></div><div class="rs rs-b"></div><div class="rs rs-t"></div>
      <div class="rs rs-br"></div><div class="rs rs-bl"></div><div class="rs rs-tr"></div><div class="rs rs-tl"></div>`;

    this.layer.appendChild(w);
    const body = $('.window-body', w);
    const winObj = { id, appId, el: w, body, app, title: app.title, state: {}, opts, prev: null, minimized: false, maximized: false, snapped: null, spaceId: (typeof Spaces !== 'undefined' ? Spaces.current : 0), tools: $('.titlebar-tools', w) };
    this.wins.set(id, w);
    w._obj = winObj;
    w.tabIndex = -1;
    w.setAttribute('role', 'dialog');
    w.setAttribute('aria-label', app.title);

    // mount app
    if (app.noChrome) { $('.titlebar', w).style.display = 'none'; }
    try { app.render(body, winObj); } catch (e) { body.innerHTML = `<div class="empty-state">Failed to load.<br><small>${e.message}</small></div>`; console.error(e); }

    this._wireWindow(winObj);
    requestAnimationFrame(() => w.classList.add('show'));
    this.focus(id);
    Dock.setRunning(appId, true);
    Sound.play('open');
    Persist.saveSession();
    return winObj;
  },

  _wireWindow(o) {
    const w = o.el, tb = $('.titlebar', w);
    // focus on pointerdown
    w.addEventListener('pointerdown', () => this.focus(o.id), true);
    // traffic lights
    $$('.tl', w).forEach(b => b.addEventListener('click', e => {
      e.stopPropagation();
      const act = b.dataset.act;
      if (act === 'close') this.close(o.id);
      else if (act === 'min') this.minimize(o.id);
      else if (act === 'max') this.toggleMax(o.id);
    }));

    let drag = null, rsz = null;
    // drag
    tb.addEventListener('pointerdown', e => {
      if (e.target.closest('.traffic') || e.target.closest('.titlebar-tools')) return;
      if (e.button === 2) return;
      if (o.maximized) this.toggleMax(o.id);
      if (o.snapped) { this._unsnapForDrag(o, e); }
      drag = { sx: e.clientX, sy: e.clientY, l: parseFloat(w.style.left), t: parseFloat(w.style.top), zone: null };
      w.setPointerCapture?.(e.pointerId);
      e.preventDefault();
    });
    tb.addEventListener('dblclick', e => { if (!e.target.closest('.traffic') && !e.target.closest('.titlebar-tools')) this.toggleMax(o.id); });
    // resize
    $$('.rs', w).forEach(h => h.addEventListener('pointerdown', e => {
      if (o.maximized) return;
      const dir = [...h.classList].find(c => c.startsWith('rs-')).slice(3);
      rsz = { dir, sx: e.clientX, sy: e.clientY, l: parseFloat(w.style.left), t: parseFloat(w.style.top), wd: w.offsetWidth, ht: w.offsetHeight };
      if (o.snapped) { o.snapped = null; w.classList.remove('snapped'); }
      h.setPointerCapture?.(e.pointerId);
      e.preventDefault(); e.stopPropagation();
    }));

    const move = e => {
      if (drag) {
        const nl = clamp(drag.l + e.clientX - drag.sx, -w.offsetWidth + 90, window.innerWidth - 90);
        const nt = clamp(drag.t + e.clientY - drag.sy, 26, window.innerHeight - 40);
        w.style.left = nl + 'px'; w.style.top = nt + 'px';
        // snap zone detection
        const zone = this._snapZone(e.clientX, e.clientY);
        if (zone !== drag.zone) { drag.zone = zone; this._showSnapPreview(zone); }
      } else if (rsz) {
        const dx = e.clientX - rsz.sx, dy = e.clientY - rsz.sy, mw = o.app.minW || 280, mh = o.app.minH || 180;
        if (rsz.dir.includes('r')) w.style.width = Math.max(mw, rsz.wd + dx) + 'px';
        if (rsz.dir.includes('b')) w.style.height = Math.max(mh, rsz.ht + dy) + 'px';
        if (rsz.dir.includes('l')) { const nw = clamp(rsz.wd - dx, mw, rsz.l + rsz.wd - 12); w.style.width = nw + 'px'; w.style.left = rsz.l + rsz.wd - nw + 'px'; }
        if (rsz.dir.includes('t')) { const nh = clamp(rsz.ht - dy, mh, rsz.t + rsz.ht - 26); w.style.height = nh + 'px'; w.style.top = rsz.t + rsz.ht - nh + 'px'; }
      }
    };
    const up = () => {
      if (drag && drag.zone) { this._applySnap(o, drag.zone); }
      else if (rsz || drag) { Persist.saveSession(); }
      this._hideSnapPreview();
      drag = rsz = null;
    };
    w._move = move; w._up = up;
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
  },

  /* ---- window snapping ---- */
  _snapZone(x, y) {
    const t = 30, W = window.innerWidth, H = window.innerHeight, top = 26;
    if (y <= top + 4) return 'max';
    if (x <= t) return y < H / 3 ? 'tl' : y > H * 2 / 3 ? 'bl' : 'left';
    if (x >= W - t) return y < H / 3 ? 'tr' : y > H * 2 / 3 ? 'br' : 'right';
    return null;
  },
  _snapRect(zone) {
    const W = window.innerWidth, H = window.innerHeight, top = 26, dockGap = 80;
    const availH = H - top - dockGap, halfW = W / 2, halfH = availH / 2;
    const R = { max: [0, top, W, availH], left: [0, top, halfW, availH], right: [halfW, top, halfW, availH],
      tl: [0, top, halfW, halfH], tr: [halfW, top, halfW, halfH], bl: [0, top + halfH, halfW, halfH], br: [halfW, top + halfH, halfW, halfH] };
    return R[zone];
  },
  _showSnapPreview(zone) {
    const p = $('#snap-preview');
    if (!zone) { p.classList.add('hidden'); return; }
    const [x, y, wd, ht] = this._snapRect(zone);
    Object.assign(p.style, { left: x + 6 + 'px', top: y + 6 + 'px', width: wd - 12 + 'px', height: ht - 12 + 'px' });
    p.classList.remove('hidden');
  },
  _hideSnapPreview() { $('#snap-preview').classList.add('hidden'); },
  _applySnap(o, zone) {
    const w = o.el; const [x, y, wd, ht] = this._snapRect(zone);
    if (!o.snapped && !o.maximized) o.prev = { left: w.style.left, top: w.style.top, width: w.style.width, height: w.style.height };
    w.classList.add('snapping');
    Object.assign(w.style, { left: x + 'px', top: y + 'px', width: wd + 'px', height: ht + 'px' });
    o.snapped = zone;
    setTimeout(() => w.classList.remove('snapping'), 200);
    Sound.play('snap'); Persist.saveSession();
  },
  _unsnapForDrag(o, e) {
    const w = o.el;
    if (o.prev) { const pw = parseFloat(o.prev.width); w.style.width = o.prev.width; w.style.height = o.prev.height;
      // keep window under cursor horizontally
      w.style.left = clamp(e.clientX - pw / 2, 0, window.innerWidth - pw) + 'px'; }
    o.snapped = null; w.classList.remove('snapped');
  },

  focus(id) {
    const w = this.wins.get(id); if (!w) return;
    if (this.focused && this.focused !== id) { const pw = this.wins.get(this.focused); if (pw) pw.classList.add('unfocused'); }
    w.classList.remove('unfocused');
    w.style.zIndex = ++this.z;
    this.focused = id;
    Menu.setApp(w._obj.app);
  },

  close(id) {
    const w = this.wins.get(id); if (!w) return;
    // remember last position for this app
    const o = w._obj;
    this._lastPos[o.appId] = { x: parseFloat(w.style.left), y: parseFloat(w.style.top), w: w.offsetWidth, h: w.offsetHeight };
    const appId = w._obj.appId;
    w.classList.add('closing');
    document.removeEventListener('pointermove', w._move);
    document.removeEventListener('pointerup', w._up);
    if (w._obj.app.onClose) try { w._obj.app.onClose(w._obj); } catch {}
    Sound.play('close');
    setTimeout(() => {
      w.remove(); this.wins.delete(id);
      if (![...this.wins.values()].some(x => x._obj.appId === appId)) Dock.setRunning(appId, false);
      if (this.focused === id) {
        const rest = [...this.wins.values()].filter(x => x._obj.spaceId === ((typeof Spaces !== 'undefined' && Spaces) ? Spaces.current : 0) && !x._obj.minimized).sort((a, b) => b.style.zIndex - a.style.zIndex)[0];
        if (rest) this.focus(rest.dataset.id); else { this.focused = null; Menu.setApp(APPS.finder); }
      }
      Persist.saveSession();
    }, 160);
  },

  minimize(id) {
    const w = this.wins.get(id); if (!w || w._obj.minimized) return;
    w._obj.minimized = true;
    w.classList.add('minimizing');
    Sound.play('min');
    setTimeout(() => { w.style.display = 'none'; w.classList.remove('minimizing'); }, 400);
    Dock.addMinimized(w._obj);
    if (this.focused === id) {
      const rest = [...this.wins.values()].filter(x => !x._obj.minimized && x._obj.spaceId === ((typeof Spaces !== 'undefined' && Spaces) ? Spaces.current : 0)).sort((a, b) => b.style.zIndex - a.style.zIndex)[0];
      if (rest) this.focus(rest.dataset.id);
    }
    Persist.saveSession();
  },
  restore(id) {
    const w = this.wins.get(id); if (!w) return;
    w._obj.minimized = false; w.style.display = '';
    w.classList.remove('show'); requestAnimationFrame(() => w.classList.add('show'));
    Dock.removeMinimized(id); this.focus(id);
  },
  toggleMax(id) {
    const w = this.wins.get(id), o = w._obj; if (!w) return;
    if (o.maximized) {
      Object.assign(w.style, o.prev); o.maximized = false; w.classList.remove('maximized');
    } else {
      if (!o.snapped) o.prev = { left: w.style.left, top: w.style.top, width: w.style.width, height: w.style.height };
      o.snapped = null; w.classList.remove('snapped');
      Object.assign(w.style, { left: '0px', top: 'var(--menubar-h)', width: '100vw', height: 'calc(100vh - var(--menubar-h) - 74px)' });
      o.maximized = true; w.classList.add('maximized');
    }
    Persist.saveSession();
  },
  byApp(appId) { return [...this.wins.values()].filter(w => w._obj.appId === appId).map(w => w._obj); },
};

/* ---------- TIME HELPERS ---------- */
const fmtTime = d => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const fmtDay = d => d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
const fmtFullDate = d => d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });

/* ---------- TOAST / NOTIFICATION ---------- */
const NOTIF_LOG = [];
function notify(title, msg, iconId = 'settings') {
  NOTIF_LOG.unshift({ title, msg, iconId, at: new Date() });
  if (NOTIF_LOG.length > 30) NOTIF_LOG.pop();
  if (typeof Widgets !== 'undefined' && Widgets.open) Widgets.refresh();
  Sound.play('notify');
  const wrap = $('#notifications');
  const n = el('div', 'notif');
  n.setAttribute('role', 'alert');
  n.innerHTML = `<div class="notif-ic" style="width:38px;height:38px">${ICONS[iconId] || ICONS.settings}</div>
    <div class="notif-body"><div class="notif-title">${title}</div><div class="notif-msg">${msg}</div></div>
    <div class="notif-time">now</div>`;
  wrap.appendChild(n);
  const kill = () => { n.classList.add('out'); setTimeout(() => n.remove(), 300); };
  n.addEventListener('click', kill);
  setTimeout(kill, 4600);
}
