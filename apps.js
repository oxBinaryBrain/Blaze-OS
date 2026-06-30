/* ============================================================
   Blaze OS — apps.js
   Each app: { id, title, icon, width, height, render(body, win), menus? }
   ============================================================ */

const APPS = {};

/* persistent in-session state */
const STORE = {
  notes: [
    { id: 1, title: 'Welcome to Blaze OS', body: 'This is Notes.\n\nEverything is live and editable. Create a new note with the + button.\n\nYour edits persist while Blaze OS is open.' },
    { id: 2, title: 'Shortcuts', body: 'Cmd/Ctrl + Space — Spotlight\nClick the flame — Blaze menu\nDrag titlebars, resize edges\nDouble-click titlebar to maximize' },
    { id: 3, title: 'Grocery list', body: 'Coffee\nOat milk\nBread\nTomatoes' },
  ],
  notesSeq: 4,
  wallpaper: 0,
  theme: 'dark',
  accent: '#0a84ff',
  fileTypes: { '.jpg': 'preview', '.jpeg': 'preview', '.png': 'preview', '.md': 'markdown', '.js': 'code', '.json': 'code', '.css': 'code', '.html': 'code', '.ts': 'code', '.py': 'code' },
  lockPassword: '',
  brightness: 90,
};

/* ============================================================
   FINDER
   ============================================================ */
APPS.finder = {
  id: 'finder', title: 'Finder', icon: ICONS.finder, width: 780, height: 500,
  menus: ['File', 'Edit', 'View', 'Go'],
  render(body, win) {
    win.state.path = win.state.path || '/Users/blaze';
    win.state.history = [win.state.path]; win.state.hIdx = 0;
    win.state.view = win.state.view || 'icon';
    win.state.sel = null;
    win.state.searchFilter = null;
    win.state.clipboard = null; // { path, action: 'copy' | 'cut' }
    body.style.flexDirection = 'row';
    const sidebar = el('div', 'app-sidebar');
    const places = [
      ['Desktop', '/Users/blaze/Desktop', LI.desktop],
      ['Documents', '/Users/blaze/Documents', LI.docs],
      ['Downloads', '/Users/blaze/Downloads', LI.download],
      ['Pictures', '/Users/blaze/Pictures', LI.docs],
      ['blaze', '/Users/blaze', LI.home],
    ];
    sidebar.innerHTML = `<div class="sb-section">Favorites</div>`;
    places.forEach(([name, path, ic]) => {
      const it = el('div', 'sb-item');
      it.innerHTML = `<span class="sb-ic">${ic}</span>${name}`;
      it.onclick = () => { go(path); };
      it.dataset.path = path;
      sidebar.appendChild(it);
    });
    const trashItem = el('div', 'sb-item');
    trashItem.innerHTML = `<span class="sb-ic">${ICONS.trash}</span>Trash`;
    trashItem.onclick = () => { go('/Trash'); };
    trashItem.dataset.path = '/Trash';
    sidebar.appendChild(trashItem);
    const main = el('div', 'app-col');
    const toolbar = el('div', 'app-toolbar');
    toolbar.innerHTML = `<div class="iconbtn" data-nav="back" title="Back" tabindex="0" role="button">${LI.back}</div><div class="iconbtn" data-nav="fwd" title="Forward" tabindex="0" role="button">${LI.fwd}</div>
      <div style="font-weight:600;font-size:14px;margin-left:6px" class="finder-title"></div>
      <div style="flex:1"></div>
      <div class="seg-toggle">
        <div class="seg" data-view="icon" title="Icon view" tabindex="0" role="button">${LI.apps}</div>
        <div class="seg" data-view="list" title="List view" tabindex="0" role="button"><svg width="16" height="16" viewBox="0 0 16 16"><path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></div>
      </div>
      <div class="iconbtn" data-act="newfolder" title="New Folder" tabindex="0" role="button">${LI.plus}</div>
      <div class="iconbtn" data-act="newfile" title="New File" tabindex="0" role="button">${LI.docs}</div>
      <input class="finder-search" type="text" placeholder="Search" style="width:120px;margin-left:8px;padding:4px 8px;border-radius:6px;background:var(--input-bg);color:var(--text);border:1px solid var(--divider);font-size:12px" />`;
    const content = el('div'); content.style.cssText = 'flex:1;overflow:auto';
    const pathbar = el('div', 'finder-path');
    main.append(toolbar, content, pathbar);
    body.append(sidebar, main);

    const openFile = (path, node) => {
      const name = path.split('/').pop();
      const ext = '.' + name.split('.').pop().toLowerCase();
      const app = STORE.fileTypes[ext];
      if (app && APPS[app]) { WM.open(app, { file: { name, path, node } }); return; }
      if (node.kind === 'image') { WM.open('preview', { file: { name, node } }); return; }
      WM.open('textedit', { file: { name, path, node } });
    };

    const fmtSize = node => node.type === 'dir' ? `${(node.children || []).length} items` : ((node.content || '').length ? (node.content.length + ' B') : '—');

    const selectItem = (cp, elm, container) => { win.state.sel = cp; $$('.fg-item,.fl-row', container).forEach(x => x.classList.remove('sel')); elm.classList.add('sel'); };

    const beginRename = (cp, labelEl, isList) => {
      const oldName = cp.split('/').pop();
      const input = el('input'); input.value = oldName;
      labelEl.innerHTML = ''; labelEl.appendChild(input);
      input.focus(); input.select();
      const commit = save => {
        const newName = input.value.trim();
        if (save && newName && newName !== oldName) { const np = fsRename(cp, newName); win.state.sel = np; }
        go(win.state.path, false);
      };
      input.onkeydown = e => { if (e.key === 'Enter') commit(true); else if (e.key === 'Escape') commit(false); e.stopPropagation(); };
      input.onblur = () => commit(true);
    };

    const itemMenu = (cp, node, x, y) => {
      const placesMenu = [
        ['Desktop', '/Users/blaze/Desktop'],
        ['Documents', '/Users/blaze/Documents'],
        ['Downloads', '/Users/blaze/Downloads'],
      ].filter(([, p]) => p !== fsParent(cp) && !p.startsWith(cp + '/')).map(([label, dest]) => ({
        label: `Move to ${label}`,
        act: () => { const np = fsMove(cp, dest); go(win.state.path, false); notify('Finder', `Moved “${np.split('/').pop()}” to ${label}.`, 'finder'); }
      }));
      ContextMenu.show(x, y, [
        { label: 'Open', act: () => node.type === 'dir' ? go(cp) : openFile(cp, node) },
        { label: 'Rename', act: () => { const elm = content.querySelector('.sel .fg-name, .sel .fl-name'); if (elm) beginRename(cp, elm, win.state.view === 'list'); } },
        { label: 'Duplicate', act: () => { const n = JSON.parse(JSON.stringify(node)); const base = cp.split('/').pop(); fsCreate(fsParent(cp), base.replace(/(\.[^.]+)?$/, ' copy$1'), n); go(win.state.path, false); } },
        { label: 'Copy', act: () => { win.state.clipboard = { path: cp, action: 'copy' }; notify('Finder', `"${cp.split('/').pop()}" copied.`, 'finder'); } },
        { label: 'Cut', act: () => { win.state.clipboard = { path: cp, action: 'cut' }; notify('Finder', `"${cp.split('/').pop()}" cut.`, 'finder'); } },
        ...placesMenu,
        { sep: 1 },
        { label: 'Move to Trash', act: () => { fsTrash(cp); Sound.play('trash'); go(win.state.path, false); notify('Finder', `”${cp.split('/').pop()}” moved to Trash.`, 'trash'); } },
      ]);
    };

    const go = (path, record = true) => {
      if (!FS[path] || FS[path].type !== 'dir') { const node = FS[path]; if (node && node.type === 'file') return openFile(path, node); return; }
      win.state.path = path;
      if (record) { win.state.history = win.state.history.slice(0, win.state.hIdx + 1); win.state.history.push(path); win.state.hIdx++; }
      $$('.sb-item', sidebar).forEach(s => s.classList.toggle('active', s.dataset.path === path));
      $('.finder-title', toolbar).textContent = path === '/Users/blaze' ? 'blaze' : (path.split('/').pop() || 'Blaze');
      $$('.seg', toolbar).forEach(s => s.classList.toggle('active', s.dataset.view === win.state.view));
      // breadcrumb
      const parts = path.split('/').filter(Boolean);
      pathbar.innerHTML = ''; let acc = '';
      pathbar.append(Object.assign(el('span'), { textContent: '🖥 Blaze', onclick: () => go('/') }));
      parts.forEach(p => { acc += '/' + p; const a = acc; pathbar.append(el('span', null, ' › '), Object.assign(el('span'), { textContent: p, onclick: () => go(a) })); });
      // content
      content.innerHTML = '';
      const items = fsList(path);
      const filteredItems = items.filter(({ name }) => !win.state.searchFilter || name.toLowerCase().includes(win.state.searchFilter));
      if (!filteredItems.length) { content.innerHTML = `<div class="empty-state">${win.state.searchFilter ? 'No matches for "' + win.state.searchFilter + '"' : 'This folder is empty'}</div>`; return; }

      if (win.state.view === 'list') {
        const list = el('div', 'finder-list');
        list.innerHTML = `<div class="fl-head"><div>Name</div><div>Kind</div><div>Size</div><div>Modified</div></div>`;
        filteredItems.forEach(({ name, path: cp, node }) => {
          const row = el('div', 'fl-row' + (cp === win.state.sel ? ' sel' : ''));
          row.innerHTML = `<div class="fl-name"><span class="fl-ic">${fileIcon(name, node)}</span><span>${name}</span></div><div class="fl-meta">${node.type === 'dir' ? 'Folder' : (name.split('.').pop().toUpperCase() + ' file')}</div><div class="fl-meta">${fmtSize(node)}</div><div class="fl-meta">${node.modified ? new Date(node.modified).toLocaleDateString([], {month:'short',day:'numeric'}) : '—'}</div>`;
          row.ondblclick = () => node.type === 'dir' ? go(cp) : openFile(cp, node);
          row.onclick = () => selectItem(cp, row, list);
          row.oncontextmenu = e => { e.preventDefault(); e.stopPropagation(); selectItem(cp, row, list); itemMenu(cp, node, e.clientX, e.clientY); };
          row.draggable = true;
          row.ondragstart = e => { e.dataTransfer.setData('text/plain', cp); e.dataTransfer.effectAllowed = 'move'; };
          row.ondragover = e => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; row.classList.add('drag-over'); };
          row.ondragleave = () => { row.classList.remove('drag-over'); };
          row.ondrop = e => { e.preventDefault(); e.stopPropagation(); row.classList.remove('drag-over');
            const srcPath = e.dataTransfer.getData('text/plain');
            if (!srcPath || srcPath === cp || !FS[srcPath]) return;
            if (node.type === 'dir') { fsMove(srcPath, cp); go(win.state.path, false); notify('Finder', 'Moved.', 'finder'); }
          };
          list.appendChild(row);
        });
        content.appendChild(list);
      } else {
        const grid = el('div', 'finder-grid');
        filteredItems.forEach(({ name, path: cp, node }) => {
          const it = el('div', 'fg-item' + (cp === win.state.sel ? ' sel' : ''));
          it.innerHTML = `<div class="fg-ic">${fileIcon(name, node)}</div><div class="fg-name">${name}</div>`;
          it.ondblclick = () => node.type === 'dir' ? go(cp) : openFile(cp, node);
          it.onclick = () => selectItem(cp, it, grid);
          it.oncontextmenu = e => { e.preventDefault(); e.stopPropagation(); selectItem(cp, it, grid); itemMenu(cp, node, e.clientX, e.clientY); };
          it.draggable = true;
          it.ondragstart = e => { e.dataTransfer.setData('text/plain', cp); e.dataTransfer.effectAllowed = 'move'; };
          it.ondragover = e => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; it.classList.add('drag-over'); };
          it.ondragleave = () => { it.classList.remove('drag-over'); };
          it.ondrop = e => { e.preventDefault(); e.stopPropagation(); it.classList.remove('drag-over');
            const srcPath = e.dataTransfer.getData('text/plain');
            if (!srcPath || srcPath === cp || !FS[srcPath]) return;
            if (node.type === 'dir') { fsMove(srcPath, cp); go(win.state.path, false); notify('Finder', 'Moved.', 'finder'); }
          };
          grid.appendChild(it);
        });
        content.appendChild(grid);
      }
    };

    win.state.go = go;
    win.state.newFolder = () => { const p = fsCreate(win.state.path, 'untitled folder', { type: 'dir', children: [] }); go(win.state.path, false); win.state.sel = p; const elm = content.querySelector('.sel .fg-name, .sel .fl-name'); if (elm) beginRename(p, elm); };
    win.state.newFile = () => { const p = fsCreate(win.state.path, 'untitled.txt', { type: 'file', kind: 'text', content: '' }); go(win.state.path, false); win.state.sel = p; const elm = content.querySelector('.sel .fg-name, .sel .fl-name'); if (elm) beginRename(p, elm); };
    win.state.deleteSel = () => { if (win.state.sel) { const n = win.state.sel.split('/').pop(); fsTrash(win.state.sel); Sound.play('trash'); win.state.sel = null; go(win.state.path, false); notify('Finder', `”${n}” moved to Trash.`, 'trash'); } };
    win.state.emptyTrash = () => { if (win.state.path === '/Trash') { fsEmptyTrash(); Sound.play('trash'); go('/Trash', false); notify('Trash', 'Trash emptied.', 'trash'); } };

    toolbar.querySelector('[data-nav="back"]').onclick = () => { if (win.state.hIdx > 0) { win.state.hIdx--; go(win.state.history[win.state.hIdx], false); } };
    toolbar.querySelector('[data-nav="fwd"]').onclick = () => { if (win.state.hIdx < win.state.history.length - 1) { win.state.hIdx++; go(win.state.history[win.state.hIdx], false); } };
    toolbar.querySelector('[data-act="newfolder"]').onclick = () => win.state.newFolder();
    toolbar.querySelector('[data-act="newfile"]').onclick = () => win.state.newFile();
    $$('.seg', toolbar).forEach(s => s.onclick = () => { win.state.view = s.dataset.view; go(win.state.path, false); });
    // search input
    const searchInput = toolbar.querySelector('.finder-search');
    searchInput.oninput = () => {
      win.state.searchFilter = searchInput.value.trim().toLowerCase() || null;
      go(win.state.path, false);
      if (searchInput.value) searchInput.focus();
    };
    // empty-area context menu
    content.oncontextmenu = e => {
      if (e.target.closest('.fg-item') || e.target.closest('.fl-row')) return;
      e.preventDefault();
      const items = [
        { label: 'New Folder', act: () => win.state.newFolder() },
        { label: 'New File', act: () => win.state.newFile() },
        { sep: 1 },
        ...(win.state.clipboard && FS[win.state.clipboard.path] ? [{ label: 'Paste', act: () => {
          if (win.state.clipboard.action === 'copy') { fsCopy(win.state.clipboard.path, win.state.path); go(win.state.path, false); notify('Finder', 'Item pasted.', 'finder'); }
          else { fsMove(win.state.clipboard.path, win.state.path); win.state.clipboard = null; go(win.state.path, false); notify('Finder', 'Item moved.', 'finder'); }
        }}] : []),
        { label: win.state.view === 'icon' ? 'as List' : 'as Icons', act: () => { win.state.view = win.state.view === 'icon' ? 'list' : 'icon'; go(win.state.path, false); } },
      ];
      if (win.state.path === '/Trash') {
        items.push({ sep: 1 });
        items.push({ label: 'Empty Trash', act: () => win.state.emptyTrash() });
      }
      ContextMenu.show(e.clientX, e.clientY, items);
    };
    content.ondragover = e => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; };
    content.ondrop = e => { e.preventDefault();
      const srcPath = e.dataTransfer.getData('text/plain');
      if (!srcPath || !FS[srcPath]) return;
      fsMove(srcPath, win.state.path); go(win.state.path, false); notify('Finder', 'Moved to this folder.', 'finder');
    };
    // keyboard: Delete removes selection, Enter opens
    win.el.addEventListener('keydown', e => {
      if (!win.state.sel) return;
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); win.state.deleteSel(); }
      else if (e.key === 'Enter') { e.preventDefault(); const node = FS[win.state.sel]; if (node) node.type === 'dir' ? go(win.state.sel) : openFile(win.state.sel, node); }
      else if ((e.ctrlKey || e.metaKey) && (e.key === 'c' || e.key === 'C')) {
        if (win.state.sel && FS[win.state.sel]) { win.state.clipboard = { path: win.state.sel, action: 'copy' }; e.preventDefault(); notify('Finder', `"${win.state.sel.split('/').pop()}" copied.`, 'finder'); }
      }
      else if ((e.ctrlKey || e.metaKey) && (e.key === 'x' || e.key === 'X')) {
        if (win.state.sel && FS[win.state.sel]) { win.state.clipboard = { path: win.state.sel, action: 'cut' }; e.preventDefault(); notify('Finder', `"${win.state.sel.split('/').pop()}" cut.`, 'finder'); }
      }
      else if ((e.ctrlKey || e.metaKey) && (e.key === 'v' || e.key === 'V')) {
        if (win.state.clipboard && FS[win.state.clipboard.path]) {
          if (win.state.clipboard.action === 'copy') { fsCopy(win.state.clipboard.path, win.state.path); go(win.state.path, false); }
          else { fsMove(win.state.clipboard.path, win.state.path); win.state.clipboard = null; go(win.state.path, false); }
          notify('Finder', 'Item pasted.', 'finder');
          e.preventDefault();
        }
      }
    });
    go(win.state.path, false);
  }
};

/* ============================================================
   TEXTEDIT (opens text files) + PREVIEW (images)
   ============================================================ */
APPS.textedit = {
  id: 'textedit', title: 'TextEdit', icon: ICONS.file, width: 560, height: 460,
  menus: ['File', 'Edit', 'Format'],
  render(body, win) {
    const file = win.opts && win.opts.file;
    const content = file ? (file.node.content || '') : '';
    if (file) win.title = file.name, win.el && ($('.titlebar-title', win.el).textContent = file.name);
    const ta = el('textarea', 'notes-textarea');
    ta.value = content;
    ta.spellcheck = false;
    ta.oninput = () => { if (file && file.node) { file.node.content = ta.value; Persist.saveFS(); } };
    body.appendChild(ta);
    setTimeout(() => ta.focus(), 100);
  }
};
APPS.preview = {
  id: 'preview', title: 'Preview', icon: ICONS.image, width: 720, height: 520,
  menus: ['View', 'Tools'],
  render(body, win) {
    const file = win.opts && win.opts.file;
    body.style.cssText = 'display:flex;flex-direction:column;background:#1c1c1e;overflow:hidden';
    // toolbar
    const toolbar = el('div', 'app-toolbar');
    toolbar.style.cssText = 'display:flex;align-items:center;gap:8px;padding:0 12px';
    const zoomLabel = el('span', 'prev-zoom-label');
    zoomLabel.style.cssText = 'font-size:12px;color:var(--text-dim);min-width:40px;text-align:center';

    const img = el('img', 'prev-img');
    img.style.cssText = 'flex:1;object-fit:contain;padding:16px;transition:transform 0.15s;max-width:100%;max-height:100%';
    img.draggable = false;

    let scale = 1;
    const applyScale = () => { img.style.transform = `scale(${scale})`; zoomLabel.textContent = Math.round(scale * 100) + '%'; };

    // controls: zoom out, zoom label, zoom in, fit
    const zoomOut = el('div', 'iconbtn'); zoomOut.title = 'Zoom Out'; zoomOut.innerHTML = LI.plus;
    const zoomIn = el('div', 'iconbtn'); zoomIn.title = 'Zoom In'; zoomIn.innerHTML = LI.plus;
    const fitBtn = el('div', 'iconbtn'); fitBtn.title = 'Fit to Window'; fitBtn.style.marginLeft = '4px'; fitBtn.innerHTML = ICONS.desktop;
    toolbar.append(zoomOut, zoomLabel, zoomIn, fitBtn);    const bodyEl = el('div', 'prev-body');
    bodyEl.style.cssText = 'flex:1;display:flex;align-items:center;justify-content:center;overflow:auto;cursor:grab';
    bodyEl.appendChild(img);

    // zoom controls
    zoomIn.onclick = () => { scale = Math.min(scale + 0.25, 4); applyScale(); };
    zoomOut.onclick = () => { scale = Math.max(scale - 0.25, 0.25); applyScale(); };
    fitBtn.onclick = () => { scale = 1; applyScale(); };

    // scroll to zoom
    bodyEl.addEventListener('wheel', e => {
      e.preventDefault();
      scale = clamp(scale - e.deltaY * 0.001, 0.25, 4);
      applyScale();
    });

    // render image
    const renderImg = () => {
      if (file?.node?.content && file.node.content.startsWith('data:')) {
        img.src = file.node.content;
        img.style.display = '';
      } else {
        // generate a placeholder with gradient based on filename
        const grad = ['#ff9500,#ff5e3a', '#0a84ff,#3fd0ff', '#30d158,#0a84ff', '#fc5c7d,#6a82fb'][Math.floor((file?.name?.length || 3) % 4)];
        img.style.display = 'none';
        const placeholder = el('div');
        placeholder.style.cssText = `width:70%;height:70%;border-radius:12px;background:linear-gradient(135deg,${grad});box-shadow:0 16px 50px rgba(0,0,0,.5);display:flex;align-items:flex-end;padding:18px;color:#fff;font-weight:600;font-size:15px`;
        placeholder.textContent = file?.name || 'Image';
        bodyEl.appendChild(placeholder);
      }
    };

    body.appendChild(toolbar);
    body.appendChild(bodyEl);
    renderImg();
  }
};

/* ============================================================
   TERMINAL
   ============================================================ */
APPS.terminal = {
  id: 'terminal', title: 'Terminal', icon: ICONS.terminal, width: 660, height: 420,
  menus: ['Shell', 'Edit', 'View'],
  render(body, win) {
    const term = el('div', 'terminal');
    body.appendChild(term);
    let cwd = '/Users/blaze';
    const host = 'blaze-os';
    const promptHTML = () => `<span class="term-prompt-user">blaze</span><span class="term-dim">@</span><span class="term-prompt-host">${host}</span> <span class="term-prompt-path">${cwd.replace('/Users/blaze', '~')}</span> <span class="term-green">%</span> `;

    const print = (html, cls = '') => { const l = el('div', 'term-line ' + cls, html); term.appendChild(l); term.scrollTop = term.scrollHeight; };
    print(`<span class="term-yellow">Blaze OS</span> Terminal — type <span class="term-blue">help</span> to begin.`);

    const resolve = p => {
      if (!p) return cwd;
      if (p === '~') return '/Users/blaze';
      if (p.startsWith('~/')) p = '/Users/blaze/' + p.slice(2);
      if (!p.startsWith('/')) p = (cwd === '/' ? '' : cwd) + '/' + p;
      const parts = []; for (const seg of p.split('/')) { if (seg === '' || seg === '.') continue; if (seg === '..') parts.pop(); else parts.push(seg); }
      return '/' + parts.join('/');
    };

    const cmds = {
      help: () => print(`Commands: <span class="term-blue">ls cd pwd cat echo whoami date clear neofetch open mkdir touch help</span>`),
      pwd: () => print(cwd),
      whoami: () => print('blaze'),
      date: () => print(new Date().toString()),
      clear: () => { term.innerHTML = ''; },
      echo: a => print(a.join(' ')),
      ls: a => {
        const path = a[0] ? resolve(a[0]) : cwd;
        const node = FS[path];
        if (!node) return print(`ls: ${a[0]}: No such file or directory`, 'term-red');
        if (node.type === 'file') return print(path.split('/').pop());
        const items = node.children;
        if (!items.length) return;
        print(items.map(n => { const cp = path === '/' ? '/' + n : path + '/' + n; return FS[cp]?.type === 'dir' ? `<span class="term-blue">${n}</span>` : n; }).join('   '));
      },
      cd: a => {
        if (!a[0] || a[0] === '~') { cwd = '/Users/blaze'; return; }
        const path = resolve(a[0]);
        if (FS[path]?.type === 'dir') cwd = path;
        else print(`cd: ${a[0]}: Not a directory`, 'term-red');
      },
      cat: a => {
        if (!a[0]) return print('cat: missing operand', 'term-red');
        const path = resolve(a[0]); const node = FS[path];
        if (!node) return print(`cat: ${a[0]}: No such file`, 'term-red');
        if (node.type === 'dir') return print(`cat: ${a[0]}: Is a directory`, 'term-red');
        print((node.content || '').replace(/</g, '&lt;') || '');
      },
      mkdir: a => { if (!a[0]) return print('mkdir: missing operand', 'term-red'); const path = resolve(a[0]); const parent = path.split('/').slice(0, -1).join('/') || ''; if (FS[parent]?.type === 'dir') { fsCreate(parent, path.split('/').pop(), { type: 'dir', children: [] }); } },
      touch: a => { if (!a[0]) return; const path = resolve(a[0]); const parent = path.split('/').slice(0, -1).join('/') || ''; if (FS[parent]?.type === 'dir' && !FS[path]) fsCreate(parent, path.split('/').pop(), { type: 'file', kind: 'text', content: '' }); },
      open: a => { if (a[0] === '.') { WM.open('finder'); return; } const app = a[0] && APPS[a[0].toLowerCase()]; if (app) WM.open(app.id); else print(`open: cannot open ${a[0]||''}`, 'term-red'); },
      neofetch: () => print(`<span class="term-yellow">                    blaze@blaze-os</span>
<span class="term-yellow">      /\\        </span>  ------------------
<span class="term-yellow">     /  \\       </span>  <span class="term-blue">OS</span>: Blaze OS 1.0 "Ember"
<span class="term-yellow">    / /\\ \\      </span>  <span class="term-blue">Kernel</span>: blaze 1.0.0
<span class="term-yellow">   / ////\\ \\    </span>  <span class="term-blue">Shell</span>: blaze-sh
<span class="term-yellow">  / //  // \\ \\  </span>  <span class="term-blue">DE</span>: Aqua-like
<span class="term-yellow"> /_//____//__\\_\\ </span>  <span class="term-blue">Uptime</span>: just now
<span class="term-red"> ████ ████ ████ </span>  <span class="term-blue">Apps</span>: ${Object.keys(APPS).length}`),
    };

    const run = raw => {
      const line = raw.trim();
      const frag = el('div', 'term-line');
      frag.innerHTML = promptHTML() + line.replace(/</g, '&lt;');
      term.appendChild(frag);
      if (!line) return newLine();
      win.state.hist.push(line); win.state.hi = win.state.hist.length;
      const [cmd, ...args] = line.split(/\s+/);
      if (cmds[cmd]) { try { cmds[cmd](args); } catch (e) { print(String(e), 'term-red'); } }
      else print(`blaze-sh: command not found: ${cmd}`, 'term-red');
      newLine();
    };

    win.state.hist = []; win.state.hi = 0;
    const newLine = () => {
      const line = el('div', 'term-input-line');
      line.innerHTML = `<span>${promptHTML()}</span>`;
      const input = el('input', 'term-input');
      input.spellcheck = false; input.autocapitalize = 'off';
      line.appendChild(input);
      term.appendChild(line);
      input.focus();
      term.scrollTop = term.scrollHeight;
      input.onkeydown = e => {
        if (e.key === 'Enter') { const v = input.value; input.disabled = true; line.querySelector('.term-input').replaceWith(Object.assign(el('span'), { textContent: v })); run(v); }
        else if (e.key === 'ArrowUp') { if (win.state.hi > 0) { win.state.hi--; input.value = win.state.hist[win.state.hi] || ''; } e.preventDefault(); }
        else if (e.key === 'ArrowDown') { if (win.state.hi < win.state.hist.length) { win.state.hi++; input.value = win.state.hist[win.state.hi] || ''; } e.preventDefault(); }
        else if (e.key === 'Tab') {
          e.preventDefault();
          const v = input.value.trim();
          if (!v) return;
          const parts = v.split(/\s+/);
          const last = parts[parts.length - 1];
          // resolve partial path
          const partial = last.startsWith('/') ? last : (cwd === '/' ? '/' : cwd + '/') + last;
          const partialDir = partial.includes('/') ? partial.split('/').slice(0, -1).join('/') || '/' : cwd;
          const partialName = partial.split('/').pop().toLowerCase();
          // find matches in current directory
          const dirNode = FS[partialDir];
          if (!dirNode || dirNode.type !== 'dir') return;
          const matches = (dirNode.children || []).filter(n => n.toLowerCase().startsWith(partialName));
          if (matches.length === 1) {
            const childPath = partialDir === '/' ? '/' + matches[0] : partialDir + '/' + matches[0];
            const childNode = FS[childPath];
            const completed = last.startsWith('/') ? '/' + matches[0] : matches[0];
            input.value = (parts.length > 1 ? parts.slice(0, -1).join(' ') + ' ' : '') + completed + (childNode?.type === 'dir' ? '/' : ' ');
          } else if (matches.length > 1) {
            print(matches.map(n => { const cp = partialDir === '/' ? '/' + n : partialDir + '/' + n; return FS[cp]?.type === 'dir' ? `<span class="term-blue">${n}/</span>` : n; }).join('  '));
          }
        }
        else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); term.innerHTML = ''; newLine(); }
      };
    };
    newLine();
    term.onclick = () => { const i = term.querySelector('.term-input:last-of-type, .term-input'); const all = $$('.term-input', term); if (all.length) all[all.length - 1].focus(); };
  }
};

/* ============================================================
   NOTES
   ============================================================ */
APPS.notes = {
  id: 'notes', title: 'Notes', icon: ICONS.notes, width: 720, height: 470, singleton: true,
  menus: ['File', 'Edit', 'Format'],
  render(body, win) {
    body.style.flexDirection = 'row';
    const list = el('div', 'notes-list');
    const editor = el('div', 'notes-editor');
    const toolbar = el('div', 'app-toolbar');
    toolbar.innerHTML = `<div class="iconbtn" id="note-new" title="New Note">${LI.plus}</div><div class="iconbtn" id="note-del" title="Delete">${LI.trash}</div>`;
    const ta = el('textarea', 'notes-textarea');
    ta.placeholder = 'Start writing…';
    editor.append(toolbar, ta);
    body.append(list, editor);
    let active = STORE.notes[0]?.id;

    const renderList = () => {
      list.innerHTML = '';
      if (!STORE.notes.length) { list.innerHTML = `<div class="empty-state" style="padding:30px 10px;font-size:13px">No notes</div>`; ta.value = ''; return; }
      STORE.notes.forEach(n => {
        const it = el('div', 'note-item' + (n.id === active ? ' active' : ''));
        const firstLine = (n.body || '').split('\n')[0] || 'New Note';
        const preview = (n.body || '').split('\n').slice(1).join(' ') || 'No additional text';
        it.innerHTML = `<div class="ni-title">${(n.title || firstLine || 'New Note').replace(/</g, '&lt;')}</div><div class="ni-preview">${preview.replace(/</g, '&lt;')}</div>`;
        it.onclick = () => { active = n.id; load(); renderList(); };
        list.appendChild(it);
      });
    };
    const load = () => {
      const n = STORE.notes.find(x => x.id === active);
      ta.value = n ? n.body : '';
    };
    ta.oninput = () => {
      const n = STORE.notes.find(x => x.id === active); if (!n) return;
      n.body = ta.value; n.title = ta.value.split('\n')[0] || 'New Note';
      const item = list.children[STORE.notes.indexOf(n)];
      if (item) { item.querySelector('.ni-title').textContent = n.title; item.querySelector('.ni-preview').textContent = ta.value.split('\n').slice(1).join(' ') || 'No additional text'; }
      Persist.save();
    };
    $('#note-new', toolbar).onclick = () => { const n = { id: STORE.notesSeq++, title: 'New Note', body: '' }; STORE.notes.unshift(n); active = n.id; renderList(); load(); ta.focus(); Persist.save(); };
    $('#note-del', toolbar).onclick = () => { const i = STORE.notes.findIndex(x => x.id === active); if (i < 0) return; STORE.notes.splice(i, 1); active = STORE.notes[0]?.id; renderList(); load(); Persist.save(); };
    renderList(); load();
  }
};

/* ============================================================
   CALCULATOR
   ============================================================ */
APPS.calculator = {
  id: 'calculator', title: 'Calculator', icon: ICONS.calculator, width: 250, height: 360, minW: 230, minH: 320,
  render(body, win) {
    const calc = el('div', 'calc');
    const disp = el('div', 'calc-display', '0');
    const grid = el('div', 'calc-grid');
    calc.append(disp, grid);
    body.appendChild(calc);
    let cur = '0', prev = null, op = null, fresh = true;
    const fmt = n => { if (n === Infinity || n === -Infinity || isNaN(n)) return 'Error'; let s = parseFloat(n.toPrecision(12)).toString(); return s; };
    const upd = () => { let d = cur; if (d === 'Error') { disp.textContent = 'Error'; disp.style.fontSize = '44px'; return; } if (d.length > 9 && !isNaN(+d)) d = (+d).toExponential(4); disp.textContent = d; disp.style.fontSize = d.length > 7 ? '34px' : d.length > 5 ? '44px' : '52px'; };
    const calcOp = () => { const a = parseFloat(prev), b = parseFloat(cur); if (op === '÷' && b === 0) return null; return op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : op === '÷' ? a / b : b; };
    const buttons = [
      ['AC', 'fn'], ['±', 'fn'], ['%', 'fn'], ['÷', 'op'],
      ['7', ''], ['8', ''], ['9', ''], ['×', 'op'],
      ['4', ''], ['5', ''], ['6', ''], ['−', 'op'],
      ['1', ''], ['2', ''], ['3', ''], ['+', 'op'],
      ['0', 'zero'], ['.', ''], ['=', 'op'],
    ];
    buttons.forEach(([label, cls]) => {
      const b = el('button', 'calc-btn ' + cls, label);
      b.onclick = () => {
        $$('.calc-btn.op', grid).forEach(x => x.classList.remove('active'));
        if (/[0-9]/.test(label)) { cur = fresh ? label : (cur === '0' ? label : cur + label); fresh = false; }
        else if (label === '.') { if (fresh) { cur = '0.'; fresh = false; } else if (!cur.includes('.')) cur += '.'; }
        else if (label === 'AC') { cur = '0'; prev = null; op = null; fresh = true; }
        else if (label === '±') cur = fmt(parseFloat(cur) * -1);
        else if (label === '%') cur = fmt(parseFloat(cur) / 100);
        else if (['+', '−', '×', '÷'].includes(label)) { if (op && !fresh) { const r = calcOp(); if (r === null) { cur = 'Error'; prev = null; op = null; fresh = true; upd(); return; } cur = fmt(r); } prev = cur; op = label; fresh = true; b.classList.add('active'); }
        else if (label === '=') { if (op) { const r = calcOp(); if (r === null) { cur = 'Error'; } else { cur = fmt(r); } op = null; prev = null; fresh = true; } }
        upd();
      };
      grid.appendChild(b);
    });
    upd();
  }
};

/* ============================================================
   SETTINGS
   ============================================================ */
APPS.settings = {
  id: 'settings', title: 'System Settings', icon: ICONS.settings, width: 720, height: 500, singleton: true,
  render(body, win) {
    body.style.flexDirection = 'row';
    const sidebar = el('div', 'app-sidebar');
    const sections = [['Appearance', '🎨'], ['Wallpaper', '🖼'], ['Dock', '📊'], ['Spaces', '🗂'], ['Defaults', '📄'], ['Sound', '🔊'], ['About', 'ⓘ']];
    sidebar.innerHTML = `<div class="sb-item" style="margin-bottom:8px"><div class="lock-avatar" style="width:36px;height:36px;font-size:16px">B</div><div style="margin-left:8px"><div style="font-size:13.5px;font-weight:600">Blaze User</div><div style="font-size:11.5px;color:var(--text-dim)">Blaze ID</div></div></div>`;
    const main = el('div', 'app-main settings-pane');
    body.append(sidebar, main);
    let active = 'Appearance';
    sections.forEach(([name, emoji]) => {
      const it = el('div', 'sb-item' + (name === active ? ' active' : ''));
      it.innerHTML = `<span class="sb-ic" style="font-size:15px">${emoji}</span>${name}`;
      it.onclick = () => { active = name; $$('.sb-item', sidebar).forEach(s => s.classList.remove('active')); it.classList.add('active'); paint(); };
      sidebar.appendChild(it);
    });

    const paint = () => {
      main.innerHTML = `<div class="settings-title">${active}</div>`;
      if (active === 'Appearance') {
        const themes = [['dark', 'Dark'], ['light', 'Light']];
        const g = el('div', 'set-group');
        const row = el('div', 'set-row');
        row.innerHTML = `<div><div class="sr-label">Appearance</div><div class="sr-sub">Choose light or dark mode</div></div>`;
        const seg = el('div'); seg.style.cssText = 'display:flex;gap:8px';
        themes.forEach(([val, label]) => {
          const sw = el('div'); sw.style.cssText = `padding:7px 16px;border-radius:8px;cursor:default;font-size:13px;font-weight:500;border:2px solid ${STORE.theme === val ? 'var(--accent)' : 'transparent'};background:var(--input-bg)`;
          sw.textContent = label;
          sw.onclick = () => { STORE.theme = val; document.documentElement.dataset.theme = val; Persist.save(); paint(); };
          seg.appendChild(sw);
        });
        row.appendChild(seg); g.appendChild(row); main.appendChild(g);

        const ag = el('div', 'set-group');
        const arow = el('div', 'set-row');
        arow.innerHTML = `<div><div class="sr-label">Accent color</div><div class="sr-sub">Used across buttons and highlights</div></div>`;
        const accents = ['#0a84ff', '#ff453a', '#30d158', '#ff9f0a', '#bf5af2', '#ff375f', '#64d2ff'];
        const arow2 = el('div', 'accent-row');
        accents.forEach(c => {
          const d = el('div', 'accent-dot' + (STORE.accent === c ? ' active' : '')); d.style.background = c; d.style.color = c;
          d.onclick = () => { STORE.accent = c; setAccent(c); Persist.save(); paint(); };
          arow2.appendChild(d);
        });
        ag.append(arow, el('div', 'set-row', '').appendChild(arow2).parentElement); main.appendChild(ag);
      }
      else if (active === 'Wallpaper') {
        const grid = el('div', 'wall-grid');
        WALLPAPERS.forEach((w, i) => {
          const o = el('div', 'wall-opt' + (STORE.wallpaper === i ? ' active' : ''));
          o.style.background = w.css;
          o.onclick = () => { STORE.wallpaper = i; setWallpaper(i); Persist.save(); $$('.wall-opt', grid).forEach(x => x.classList.remove('active')); o.classList.add('active'); };
          grid.appendChild(o);
        });
        main.appendChild(grid);
      }
      else if (active === 'Dock') {
        const g = el('div', 'set-group');
        const mkToggle = (label, sub, key) => {
          const row = el('div', 'set-row');
          row.innerHTML = `<div><div class="sr-label">${label}</div><div class="sr-sub">${sub}</div></div>`;
          const sw = el('div', 'switch' + (Dock.opts[key] ? ' on' : ''));
          sw.setAttribute('role', 'switch'); sw.setAttribute('aria-checked', !!Dock.opts[key]); sw.setAttribute('tabindex', '0');
          const toggle = () => { Dock.opts[key] = !Dock.opts[key]; sw.classList.toggle('on'); sw.setAttribute('aria-checked', !!Dock.opts[key]); Dock.applyOpts(); Persist.save(); };
          sw.onclick = toggle; sw.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } };
          row.appendChild(sw); return row;
        };
        g.append(mkToggle('Magnification', 'Enlarge dock icons on hover', 'magnify'), mkToggle('Auto-hide Dock', 'Hide the dock when not in use', 'autohide'));
        main.appendChild(g);
      }
      else if (active === 'Sound') {
        const g = el('div', 'set-group');
        const row = el('div', 'set-row');
        row.innerHTML = `<div><div class="sr-label">UI Sound Effects</div><div class="sr-sub">Clicks, window open/close, notifications</div></div>`;
        const sw = el('div', 'switch' + (Sound.enabled ? ' on' : ''));
        sw.setAttribute('role', 'switch'); sw.setAttribute('aria-checked', Sound.enabled); sw.setAttribute('tabindex', '0');
        const toggle = () => { Sound.enabled = !Sound.enabled; sw.classList.toggle('on'); sw.setAttribute('aria-checked', Sound.enabled); if (Sound.enabled) Sound.play('open'); Persist.save(); };
        sw.onclick = toggle; sw.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } };
        row.appendChild(sw); g.appendChild(row);
        const vrow = el('div', 'set-row');
        vrow.innerHTML = `<div><div class="sr-label">Volume</div></div>`;
        const vol = el('input'); vol.type = 'range'; vol.min = 0; vol.max = 100; vol.value = Math.round(Sound.volume * 100); vol.style.width = '160px';
        vol.oninput = () => { Sound.volume = vol.value / 100; };
        vol.onchange = () => { Sound.play('snap'); Persist.save(); };
        vrow.appendChild(vol); g.appendChild(vrow);
        main.appendChild(g);

        const cg = el('div', 'set-group');
        const chimeRow = el('div', 'set-row');
        chimeRow.innerHTML = `<div><div class="sr-label">Startup Chime</div><div class="sr-sub">Play the Blaze chime now</div></div>`;
        const playBtn = el('div', 'tbtn active'); playBtn.style.cssText = 'background:var(--accent);color:#fff;padding:6px 16px'; playBtn.textContent = 'Play';
        playBtn.onclick = () => Sound.chime();
        chimeRow.appendChild(playBtn); cg.appendChild(chimeRow); main.appendChild(cg);
      }
      else if (active === 'Spaces') {
        const g = el('div', 'set-group');
        const row = el('div', 'set-row');
        row.innerHTML = `<div><div class="sr-label">Desktops (Spaces)</div><div class="sr-sub">Virtual desktops you can switch between with Ctrl + ← →</div></div>`;
        const ctr = el('div'); ctr.style.cssText = 'display:flex;align-items:center;gap:14px';
        const minus = el('div', 'clock-btn'); minus.textContent = '−'; minus.style.cssText = 'padding:4px 16px';
        const count = el('div'); count.style.cssText = 'font-size:18px;font-weight:600;min-width:20px;text-align:center'; count.textContent = Spaces.count;
        const plus = el('div', 'clock-btn'); plus.textContent = '+'; plus.style.cssText = 'padding:4px 16px';
        minus.onclick = () => { if (Spaces.count > 1) { // move windows off removed space
          [...WM.wins.values()].forEach(w => { if (w._obj.spaceId >= Spaces.count - 1) w._obj.spaceId = Spaces.count - 2; });
          Spaces.count--; if (Spaces.current >= Spaces.count) Spaces.switchTo(Spaces.count - 1); Spaces.renderIndicator(); Spaces.apply(); count.textContent = Spaces.count; Persist.save(); } };
        plus.onclick = () => { Spaces.add(); count.textContent = Spaces.count; };
        ctr.append(minus, count, plus); row.appendChild(ctr); g.appendChild(row); main.appendChild(g);
        const note = el('div', 'set-row'); note.innerHTML = `<div class="sr-sub">Open Mission Control (F3) to see all desktops and drag windows between them.</div>`;
        g.appendChild(note);
      }
      else if (active === 'Defaults') {
        const g = el('div', 'set-group');
        const row = el('div', 'set-row');
        row.innerHTML = `<div><div class="sr-label">Default Apps</div><div class="sr-sub">Choose which app opens each file type</div></div>`;
        g.appendChild(row);
        const apps = ['textedit', 'markdown', 'code', 'preview'];
        Object.entries(STORE.fileTypes).forEach(([ext, appId]) => {
          const r = el('div', 'set-row');
          r.innerHTML = `<div><div class="sr-label">${ext}</div></div>`;
          const sel = el('select'); sel.style.cssText = 'padding:4px 8px;border-radius:6px;background:var(--input-bg);color:var(--text);border:1px solid var(--divider)';
          apps.forEach(a => { const o = document.createElement('option'); o.value = a; o.textContent = APPS[a].title; if (a === appId) o.selected = true; sel.appendChild(o); });
          sel.onchange = () => { STORE.fileTypes[ext] = sel.value; Persist.save(); };
          r.appendChild(sel); g.appendChild(r);
        });
        main.appendChild(g);
      }
      else if (active === 'About') {
        main.innerHTML = '';
        const a = el('div', 'about');
        a.innerHTML = `<div class="about-logo"><svg viewBox="0 0 100 100" width="72" height="72"><defs><linearGradient id="ab" x1="0" y1="1" x2="0.4" y2="0"><stop offset="0" stop-color="#ff5e3a"/><stop offset="0.5" stop-color="#ff9500"/><stop offset="1" stop-color="#ffd60a"/></linearGradient></defs><path d="M50 6 C58 28 78 34 74 58 C71 78 58 90 50 94 C42 90 29 78 26 58 C22 34 42 28 50 6 Z M50 40 C54 52 64 55 61 68 C59 80 54 86 50 88 C46 86 41 80 39 68 C36 55 46 52 50 40 Z" fill="url(#ab)" fill-rule="evenodd"/></svg></div>
          <h1>Blaze<span>OS</span></h1><div class="ver">Version 1.0 "Ember"</div>
          <div class="row"><b>Chip</b> Blaze M1 (virtual)</div>
          <div class="row"><b>Memory</b> 16 GB</div>
          <div class="row"><b>Startup</b> Blaze SSD</div>
          <div class="row"><b>Graphics</b> WebGL Renderer</div>
          <div class="row" style="margin-top:16px"><div class="tbtn" style="border:1px solid var(--divider);padding:6px 16px" id="reset-os">Reset Blaze OS…</div></div>
          <div class="row" style="margin-top:10px;color:var(--text-faint)">© 2026 Blaze OS Project</div>`;
        main.appendChild(a);
        $('#reset-os', a).onclick = () => { if (confirm('Reset Blaze OS? This clears all saved notes, files, and settings.')) Persist.reset(); };
      }
    };
    paint();
  }
};

/* ============================================================
   BROWSER (Blaze Browser) — tabs, bookmarks, history, search
   ============================================================ */
APPS.browser = {
  id: 'browser', title: 'Blaze', icon: ICONS.browser, width: 920, height: 600,
  render(body, win) {
    body.style.display = 'flex';
    body.style.flexDirection = 'column';

    // Load bookmarks from Persist or STORE
    if (!STORE.bookmarks) STORE.bookmarks = [
      { title: 'BlazeSearch', url: 'blazesearch.com' },
      { title: 'Mail', url: 'blaze://mail' },
    ];

    // Tab state
    let tabs = [{ id: Date.now(), url: 'blaze://home', title: 'New Tab', history: ['blaze://home'], hIdx: 0 }];
    let activeTabId = tabs[0].id;
    let bookmarks = STORE.bookmarks || [];

    // DOM refs
    const tabBar = el('div', 'browser-tabs-bar');
    const bar = el('div', 'browser-bar');
    const viewWrap = el('div', 'browser-view-wrap');

    // --- TAB BAR ---
    const renderTabs = () => {
      tabBar.innerHTML = '';
      tabBar.style.cssText = 'display:flex;align-items:flex-end;padding:0 8px 0 8px;background:var(--glass-strong);border-bottom:1px solid var(--divider);height:36px;gap:1px;overflow-x:auto;flex-shrink:0';
      tabs.forEach((t, i) => {
        const tab = el('div', 'browser-tab' + (t.id === activeTabId ? ' active' : ''));
        tab.style.cssText = `display:flex;align-items:center;gap:6px;padding:6px 12px;font-size:12px;cursor:default;border-radius:8px 8px 0 0;max-width:180px;min-width:80px;flex-shrink:0;
          ${t.id === activeTabId ? 'background:var(--win-bg);color:var(--text)' : 'background:transparent;color:var(--text-dim)'}`;
        tab.innerHTML = `<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1">${t.title}</span>`;
        // close btn (not on the only tab)
        if (tabs.length > 1) {
          const x = el('span', 'tab-close');
          x.style.cssText = 'font-size:14px;opacity:0.4;cursor:default;line-height:1';
          x.textContent = '×';
          x.onmouseenter = () => x.style.opacity = '0.8';
          x.onmouseleave = () => x.style.opacity = '0.4';
          x.onclick = e => { e.stopPropagation(); closeTab(t.id); };
          tab.appendChild(x);
        }
        tab.onclick = () => { activeTabId = t.id; renderTabs(); renderBar(); showView(); };
        tabBar.appendChild(tab);
      });
      // + button
      const plus = el('div', 'tab-plus');
      plus.style.cssText = 'font-size:18px;cursor:default;padding:0 8px;color:var(--text-dim);align-self:center';
      plus.textContent = '+';
      plus.onclick = () => { addTab(); };
      tabBar.appendChild(plus);
    };

    const getTab = id => tabs.find(t => t.id === id);
    const activeTab = () => getTab(activeTabId);

    const addTab = (url = 'blaze://home') => {
      const t = { id: Date.now() + Math.random(), url, title: url === 'blaze://home' ? 'New Tab' : url, history: [url], hIdx: 0 };
      tabs.push(t);
      activeTabId = t.id;
      renderTabs(); renderBar(); showView();
    };

    const closeTab = id => {
      const idx = tabs.findIndex(t => t.id === id);
      if (idx < 0) return;
      tabs.splice(idx, 1);
      if (activeTabId === id) {
        activeTabId = tabs[Math.min(idx, tabs.length - 1)]?.id;
      }
      renderTabs(); renderBar(); showView();
    };

    // --- URL BAR ---
    const backBtn = el('div', 'iconbtn'); backBtn.innerHTML = LI.back;
    const fwdBtn = el('div', 'iconbtn'); fwdBtn.innerHTML = LI.fwd;
    const reloadBtn = el('div', 'iconbtn'); reloadBtn.innerHTML = LI.reload;
    const urlInput = el('input', 'browser-url');
    urlInput.placeholder = 'Search or type URL';
    urlInput.style.flex = '1';
    const bookmarkBtn = el('div', 'iconbtn');
    bookmarkBtn.innerHTML = LI.star;
    bookmarkBtn.title = 'Bookmark this page';

    bar.innerHTML = '';
    bar.append(backBtn, fwdBtn, reloadBtn, urlInput, bookmarkBtn);

    // Bookmark toggle
    const updateBookmarkIcon = () => {
      const t = activeTab();
      if (!t) return;
      const isBm = bookmarks.find(b => b.url === t.url);
      bookmarkBtn.innerHTML = isBm ? LI.star : LI.star;
      bookmarkBtn.style.color = isBm ? '#ff9500' : '';
      bookmarkBtn.title = isBm ? 'Remove bookmark' : 'Bookmark this page';
    };
    bookmarkBtn.onclick = () => {
      const t = activeTab(); if (!t || t.url === 'blaze://home') return;
      const idx = bookmarks.findIndex(b => b.url === t.url);
      if (idx >= 0) {
        bookmarks.splice(idx, 1);
        notify('Bookmarks', `Removed "${t.title}"`, 'browser');
      } else {
        bookmarks.push({ title: t.title, url: t.url });
        notify('Bookmarks', `Saved "${t.title}"`, 'browser');
      }
      STORE.bookmarks = bookmarks;
      Persist.save();
      updateBookmarkIcon();
    };

    // --- SITES ---
    const sites = {
      'blaze://home': null,
      'blazesearch.com': q => {
        const results = [
          { title: `${q || 'Blaze'} OS — Official Site`, url: 'blazeos.dev', desc: 'A fast, beautiful desktop operating system running in your browser. Open source and free.' },
          { title: `About "${q}" — Wikipedia`, url: 'wikipedia.org', desc: `${q || 'Blaze'} is a term that may refer to a fire, a desktop OS, or the speed of light.` },
          { title: `${q || 'Blaze'} Tutorial — Getting Started`, url: 'learn.blazeos.dev', desc: 'Learn how to use Blaze OS with our interactive tutorials and documentation.' },
          { title: `${q || 'Blaze'} — News & Updates`, url: 'news.blazeos.dev', desc: 'Latest news, changelog, and community updates from the Blaze OS project.' },
          { title: `Download ${q || 'Blaze'} OS`, url: 'get.blazeos.dev', desc: 'Download the latest version of Blaze OS. Free and open source.' },
        ];
        return `<div style="padding:20px 40px">
          <div style="font-size:26px;font-weight:700;margin-bottom:4px">Blaze<span style="color:#ff9500">Search</span></div>
          <div style="font-size:13px;color:var(--text-dim);margin-bottom:24px">${results.length} results for "${q || 'blaze'}"</div>
          ${results.map((r, i) => `<div style="margin-bottom:20px;cursor:default" data-url="${r.url}" class="search-result">
            <div style="color:var(--text-dim);font-size:12px;margin-bottom:2px">${r.url}</div>
            <div style="color:var(--accent);font-size:15px;font-weight:500;margin-bottom:4px">${r.title}</div>
            <div style="color:var(--text-dim);font-size:13px;line-height:1.4">${r.desc}</div>
          </div>`).join('')}
        </div>`;
      },
    };

    // --- NAVIGATION ---
    const navigate = (query, pushHistory = true) => {
      query = query.trim(); if (!query) return;
      const t = activeTab(); if (!t) return;

      if (query === 'blaze://home' || query === 'home') {
        t.url = 'blaze://home'; t.title = 'New Tab';
        if (pushHistory) { t.history = t.history.slice(0, t.hIdx + 1); t.history.push('blaze://home'); t.hIdx++; }
        urlInput.value = 'blaze://home';
        showView(); updateBookmarkIcon(); renderTabs();
        return;
      }

      // Check bookmarks
      const bm = bookmarks.find(b => b.title.toLowerCase() === query.toLowerCase());
      if (bm) { navigate(bm.url, pushHistory); return; }

      // Check if URL
      const isUrl = /\.[a-z]{2,}/.test(query) && !query.includes(' ');
      if (isUrl) {
        t.url = query; t.title = query;
      } else {
        t.url = 'blazesearch.com/?q=' + encodeURIComponent(query);
        t.title = `"${query}" — BlazeSearch`;
      }

      if (pushHistory) {
        t.history = t.history.slice(0, t.hIdx + 1);
        t.history.push(t.url);
        t.hIdx++;
      }

      urlInput.value = t.url;
      showView(); updateBookmarkIcon(); renderTabs();
    };

    // --- RENDER VIEWS ---
    const showView = () => {
      const t = activeTab(); if (!t) return;
      urlInput.value = t.url;
      viewWrap.innerHTML = '';

      if (t.url === 'blaze://home') {
        renderHome(viewWrap);
      } else if (t.url.startsWith('blazesearch.com')) {
        const q = decodeURIComponent((t.url.split('?q=')[1] || ''));
        const html = sites['blazesearch.com']?.(q) || '<div style="padding:40px">No results</div>';
        viewWrap.innerHTML = html;
        // wire search result clicks
        $$('.search-result', viewWrap).forEach(el => {
          el.onclick = () => { navigate(el.dataset.url); };
        });
      } else {
        loadExternal(t.url, viewWrap);
      }
    };

    const renderHome = container => {
      const shortcuts = [
        ['B', 'BlazeSearch', '#ff9500', 'blazesearch.com'],
        ['M', 'Mail', '#1f8bff', null],
        ['N', 'Notes', '#ffcb2e', 'notes'],
        ['M', 'Music', '#fa2d6e', 'music'],
        ['C', 'Calendar', '#ff453a', 'calendar'],
        ['S', 'Settings', '#6e7078', 'settings'],
        ['T', 'Terminal', '#3fd66e', 'terminal'],
        ['F', 'Files', '#0a84ff', 'finder'],
      ];

      const h = el('div', 'browser-home');
      h.innerHTML = `<div class="bh-logo">Blaze<span>Search</span></div>`;
      const search = el('input', 'bh-search');
      search.placeholder = 'Search the web or type a URL';
      search.onkeydown = e => { if (e.key === 'Enter') navigate(search.value); };
      h.appendChild(search);

      // Bookmarks row
      if (bookmarks.length) {
        const bmRow = el('div', 'bm-row');
        bmRow.style.cssText = 'display:flex;gap:10px;justify-content:center;margin-top:16px;flex-wrap:wrap';
        bookmarks.forEach(bm => {
          const sc = el('div', 'bh-sc');
          sc.innerHTML = `<div class="bh-sc-ic" style="background:var(--accent);font-size:13px">★</div><div class="bh-sc-label">${bm.title}</div>`;
          sc.onclick = () => navigate(bm.url);
          bmRow.appendChild(sc);
        });
        h.appendChild(bmRow);
      }

      const grid = el('div', 'bh-shortcuts');
      shortcuts.forEach(([letter, label, color, target]) => {
        const sc = el('div', 'bh-sc');
        sc.innerHTML = `<div class="bh-sc-ic" style="background:${color}">${letter}</div><div class="bh-sc-label">${label}</div>`;
        sc.onclick = () => { if (target && APPS[target]) WM.open(target); else if (target) navigate(target); };
        grid.appendChild(sc);
      });
      h.appendChild(grid);
      container.appendChild(h);
      setTimeout(() => search.focus(), 80);
    };

    const loadExternal = (url, container) => {
      container.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text-faint)">Loading...</div>';
      const fetchUrl = url.startsWith('http') ? url : 'https://' + url;
      const proxyUrl = 'https://api.allorigins.win/raw?url=' + encodeURIComponent(fetchUrl);
      fetch(proxyUrl, { mode: 'cors' })
        .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(html => {
          const safe = html.replace(/<script[\s\S]*?<\/script>/gi, '<!-- script removed -->')
            .replace(/<iframe[\s\S]*?<\/iframe>/gi, '<!-- iframe removed -->');
          const encoded = safe.replace(/"/g, '&quot;');
          container.innerHTML = `<iframe srcdoc="${encoded}" style="width:100%;height:100%;border:none;background:#fff"></iframe>`;
        })
        .catch(() => {
          container.innerHTML = `<div style="padding:40px;text-align:center">
            <div style="font-size:48px;margin-bottom:16px;color:var(--text-faint)">&#x1f310;</div>
            <div style="font-size:16px;font-weight:600;margin-bottom:8px">Can't reach ${url}</div>
            <div style="font-size:13px;color:var(--text-faint)">The site may block cross-origin requests or the connection failed.</div>
            <div style="margin-top:16px;font-size:12px;color:var(--text-faint)">Try: blaze://home</div>
          </div>`;
        });
    };

    // --- BAR EVENTS ---
    urlInput.onkeydown = e => { if (e.key === 'Enter') navigate(urlInput.value); };
    backBtn.onclick = () => { const t = activeTab(); if (t && t.hIdx > 0) { t.hIdx--; t.url = t.history[t.hIdx]; t.title = t.url === 'blaze://home' ? 'New Tab' : t.url; renderTabs(); showView(); updateBookmarkIcon(); } };
    fwdBtn.onclick = () => { const t = activeTab(); if (t && t.hIdx < t.history.length - 1) { t.hIdx++; t.url = t.history[t.hIdx]; t.title = t.url === 'blaze://home' ? 'New Tab' : t.url; renderTabs(); showView(); updateBookmarkIcon(); } };
    reloadBtn.onclick = () => showView();

    // Expose navigate for Spotlight handoff
    win.state.navigateTo = navigate;

    // --- ASSEMBLE ---
    body.appendChild(tabBar);
    body.appendChild(bar);
    body.appendChild(viewWrap);

    renderTabs(); renderBar(); showView(); updateBookmarkIcon();

    function renderBar() {
      // nothing extra needed — bar is already assembled
    }
  }
};

/* ============================================================
   CALENDAR
   ============================================================ */
APPS.calendar = {
  id: 'calendar', title: 'Calendar', icon: ICONS.calendar, width: 760, height: 540, singleton: true,
  render(body, win) {
    let view = new Date();
    // Load events from STORE or seed defaults
    if (!STORE.calendarEvents) {
      const today = new Date();
      const todayStr = today.toDateString();
      const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
      const nextWeek = new Date(today); nextWeek.setDate(today.getDate() + 5);
      STORE.calendarEvents = [
        { id: 1, title: 'Launch Blaze OS 🔥', date: todayStr, time: '10:00', allDay: false },
        { id: 2, title: 'Team standup', date: todayStr, time: '09:00', allDay: false },
        { id: 3, title: 'Design review', date: tomorrow.toDateString(), time: '14:00', allDay: false },
        { id: 4, title: 'Weekend trip', date: nextWeek.toDateString(), time: '', allDay: true },
      ];
      STORE.eventSeq = 5;
    }
    let events = STORE.calendarEvents;
    let selectedDate = null;
    let editingEvent = null;

    const col = el('div', 'app-col');
    body.appendChild(col);

    const saveEvents = () => { STORE.calendarEvents = events; Persist.save(); };

    const draw = () => {
      col.innerHTML = '';
      const head = el('div', 'cal-head');
      head.innerHTML = `<div class="cal-month">${view.toLocaleDateString([], { month: 'long', year: 'numeric' })}</div>`;
      const nav = el('div', 'cal-nav');
      const prev = el('div', 'iconbtn', LI.back), today = el('div', 'tbtn', 'Today'), next = el('div', 'iconbtn', LI.fwd);
      prev.onclick = () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); draw(); };
      next.onclick = () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); draw(); };
      today.onclick = () => { view = new Date(); draw(); };
      nav.append(prev, today, next); head.appendChild(nav); col.appendChild(head);

      const grid = el('div', 'cal-grid');
      ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].forEach(d => grid.appendChild(el('div', 'cal-dow', d)));
      const first = new Date(view.getFullYear(), view.getMonth(), 1);
      const start = first.getDay();
      const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
      const prevDays = new Date(view.getFullYear(), view.getMonth(), 0).getDate();
      const todayStr = new Date().toDateString();

      for (let i = 0; i < 42; i++) {
        const dn = i - start + 1;
        const cell = el('div', 'cal-cell');
        let date, dim = false;
        if (dn < 1) { date = new Date(view.getFullYear(), view.getMonth() - 1, prevDays + dn); dim = true; }
        else if (dn > days) { date = new Date(view.getFullYear(), view.getMonth() + 1, dn - days); dim = true; }
        else date = new Date(view.getFullYear(), view.getMonth(), dn);

        if (dim) cell.classList.add('dim');
        if (date.toDateString() === todayStr) cell.classList.add('today');
        if (selectedDate && date.toDateString() === selectedDate.toDateString()) cell.classList.add('selected');

        const dateStr = date.toDateString();
        const dayEvents = events.filter(e => e.date === dateStr);
        cell.innerHTML = `<span class="cc-num">${date.getDate()}</span>`;
        dayEvents.slice(0, 2).forEach(ev => {
          const evEl = el('div', 'cal-ev' + (ev.allDay ? ' allday' : ''));
          evEl.textContent = ev.title;
          evEl.style.cursor = 'default';
          evEl.onclick = e => { e.stopPropagation(); showEventEditor(ev); };
          cell.appendChild(evEl);
        });
        if (dayEvents.length > 2) {
          cell.appendChild(el('div', 'cal-ev-more', `+${dayEvents.length - 2} more`));
        }

        // Click cell to add event
        cell.onclick = e => {
          if (e.target.classList.contains('cal-ev') || e.target.classList.contains('cal-ev-more')) return;
          selectedDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
          draw();
          showAddEvent(selectedDate);
        };

        grid.appendChild(cell);
        if (i >= 35 && dn > days) { /* trim trailing empty week */ }
      }
      col.appendChild(grid);
    };

    // Event editor modal
    const showEventEditor = (ev) => {
      const overlay = el('div', 'cal-overlay');
      overlay.innerHTML = `<div class="cal-modal">
        <div class="cal-modal-title">${ev.allDay ? 'All-day Event' : ev.time || 'Event'}</div>
        <input id="cal-edit-title" value="${esc(ev.title)}" style="padding:8px 12px;border-radius:8px;background:var(--input-bg);color:var(--text);border:1px solid var(--divider);font-size:14px" />
        <div style="display:flex;gap:8px;align-items:center">
          <label style="font-size:13px;color:var(--text-dim)">Date:</label>
          <input id="cal-edit-date" type="date" value="${esc(ev.date)}" style="padding:6px 10px;border-radius:6px;background:var(--input-bg);color:var(--text);border:1px solid var(--divider);font-size:13px" />
          ${!ev.allDay ? `<label style="font-size:13px;color:var(--text-dim)">Time:</label><input id="cal-edit-time" type="time" value="${esc(ev.time)}" style="padding:6px 10px;border-radius:6px;background:var(--input-bg);color:var(--text);border:1px solid var(--divider);font-size:13px" />` : ''}
        </div>
        <label style="display:flex;gap:6px;align-items:center;font-size:13px;color:var(--text-dim)">
          <input type="checkbox" id="cal-edit-allday" ${ev.allDay ? 'checked' : ''} /> All day
        </label>
        <div class="cal-modal-actions">
          <div class="tbtn" id="cal-edit-del" style="color:#ff453a;border:1px solid #ff453a;padding:6px 14px;font-size:13px">Delete</div>
          <div class="tbtn" id="cal-edit-cancel" style="border:1px solid var(--divider);padding:6px 14px;font-size:13px">Cancel</div>
          <div class="tbtn active" id="cal-edit-save" style="background:var(--accent);color:#fff;padding:6px 16px;font-size:13px">Save</div>
        </div>
      </div>`;
      document.body.appendChild(overlay);

      $('#cal-edit-save', overlay).onclick = () => {
        ev.title = $('#cal-edit-title', overlay).value || 'Event';
        ev.date = new Date($('#cal-edit-date', overlay).value).toDateString();
        ev.allDay = $('#cal-edit-allday', overlay).checked;
        const timeInput = $('#cal-edit-time', overlay);
        if (timeInput) ev.time = timeInput.value;
        saveEvents(); overlay.remove(); draw();
      };
      $('#cal-edit-cancel', overlay).onclick = () => overlay.remove();
      $('#cal-edit-del', overlay).onclick = () => {
        if (confirm(`Delete "${ev.title}"?`)) { events = events.filter(e => e.id !== ev.id); saveEvents(); }
        overlay.remove(); draw();
      };
      overlay.onclick = e => { if (e.target === overlay) overlay.remove(); };
    };

    const showAddEvent = (date) => {
      const overlay = el('div', 'cal-overlay');
      overlay.innerHTML = `<div class="cal-modal">
        <div class="cal-modal-title">New Event — ${date.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}</div>
        <input id="cal-new-title" placeholder="Event title" style="padding:8px 12px;border-radius:8px;background:var(--input-bg);color:var(--text);border:1px solid var(--divider);font-size:14px" />
        <div style="display:flex;gap:8px;align-items:center">
          <label style="font-size:13px;color:var(--text-dim)">Time:</label>
          <input id="cal-new-time" type="time" value="10:00" style="padding:6px 10px;border-radius:6px;background:var(--input-bg);color:var(--text);border:1px solid var(--divider);font-size:13px" />
          <label style="display:flex;gap:4px;align-items:center;font-size:13px;color:var(--text-dim)">
            <input type="checkbox" id="cal-new-allday" /> All day
          </label>
        </div>
        <div class="cal-modal-actions">
          <div class="tbtn" id="cal-new-cancel" style="border:1px solid var(--divider);padding:6px 14px;font-size:13px">Cancel</div>
          <div class="tbtn active" id="cal-new-save" style="background:var(--accent);color:#fff;padding:6px 16px;font-size:13px">Add Event</div>
        </div>
      </div>`;
      document.body.appendChild(overlay);
      setTimeout(() => $('#cal-new-title', overlay).focus(), 100);

      $('#cal-new-save', overlay).onclick = () => {
        const title = $('#cal-new-title', overlay).value.trim();
        if (!title) { notify('Calendar', 'Please enter a title.', 'calendar'); return; }
        const allDay = $('#cal-new-allday', overlay).checked;
        events.push({ id: STORE.eventSeq++, title, date: date.toDateString(), time: allDay ? '' : $('#cal-new-time', overlay).value, allDay });
        saveEvents(); overlay.remove(); draw();
        notify('Calendar', `"${title}" added.`, 'calendar');
      };
      $('#cal-new-cancel', overlay).onclick = () => overlay.remove();
      overlay.onclick = e => { if (e.target === overlay) overlay.remove(); };
    };

    draw();
  }
};

/* ============================================================
   PHOTOS
   ============================================================ */
APPS.photos = {
  id: 'photos', title: 'Photos', icon: ICONS.photos, width: 860, height: 580,
  render(body, win) {
    body.style.flexDirection = 'row';
    const sidebar = el('div', 'app-sidebar');

    // Load albums from STORE
    if (!STORE.photoAlbums) STORE.photoAlbums = [];
    if (!STORE.photoAlbumData) STORE.photoAlbumData = {};
    if (!STORE.photoFavorites) STORE.photoFavorites = [];
    let albums = STORE.photoAlbums;
    let favorites = STORE.photoFavorites;
    let currentView = 'all'; // 'all' | 'favorites' | album-name
    let selectedPhotos = new Set();

    // Find existing photos
    const picDir = '/Users/blaze/Pictures';
    let photos = [];
    if (FS[picDir]) {
      (FS[picDir].children || []).forEach(name => {
        const path = picDir + '/' + name;
        if (FS[path] && FS[path].kind === 'image') photos.push({ name, path, added: FS[path].created || Date.now() });
      });
    }
    // Sort by date added, newest first
    photos.sort((a, b) => b.added - a.added);

    // Sidebar
    const drawSidebar = () => {
      sidebar.innerHTML = `<div class="sb-section">Library</div>`;
      const libraryItems = [
        { key: 'all', label: 'All Photos', icon: LI.image },
        { key: 'favorites', label: 'Favorites', icon: LI.star },
      ];
      libraryItems.forEach(item => {
        const it = el('div', 'sb-item' + (currentView === item.key ? ' active' : ''));
        it.innerHTML = `<span class="sb-ic">${item.icon}</span>${item.label}`;
        it.onclick = () => { currentView = item.key; drawSidebar(); renderGallery(); };
        sidebar.appendChild(it);
      });

      sidebar.appendChild(el('div', 'sb-section', 'Albums'));
      albums.forEach((name, i) => {
        const it = el('div', 'sb-item' + (currentView === 'album:' + name ? ' active' : ''));
        it.innerHTML = `<span class="sb-ic">📁</span>${name}`;
        it.onclick = () => { currentView = 'album:' + name; drawSidebar(); renderGallery(); };
        it.oncontextmenu = e => {
          e.preventDefault();
          ContextMenu.show(e.clientX, e.clientY, [
            { label: 'Rename Album', act: () => { const newName = prompt('Album name:', name); if (newName && newName !== name) { albums[i] = newName; Persist.save(); drawSidebar(); } } },
            { label: 'Delete Album', act: () => { if (confirm(`Delete album "${name}"?`)) { albums.splice(i, 1); Persist.save(); drawSidebar(); } } },
          ]);
        };
        sidebar.appendChild(it);
      });

      // Add album button
      const addAlbum = el('div');
      addAlbum.style.cssText = 'padding:8px;border-top:1px solid var(--divider)';
      const addBtn = el('div', 'tbtn');
      addBtn.style.cssText = 'border:1px solid var(--divider);padding:6px 12px;font-size:12px;text-align:center;width:100%';
      addBtn.textContent = '+ New Album';
      addBtn.onclick = () => {
        const name = prompt('Album name:');
        if (name && name.trim()) { albums.push(name.trim()); Persist.save(); drawSidebar(); }
      };
      addAlbum.appendChild(addBtn);
      sidebar.appendChild(addAlbum);
    };

    const main = el('div', 'app-main');
    main.style.cssText = 'display:flex;flex-direction:column;flex:1;overflow:hidden';
    body.append(sidebar, main);

    // Toolbar
    const toolbar = el('div', 'app-toolbar');
    const photoCount = el('div');
    photoCount.style.cssText = 'font-weight:600;font-size:14px';
    toolbar.appendChild(photoCount);
    toolbar.appendChild(el('div', 'flex-spacer'));
    const deleteBtn = el('div', 'iconbtn');
    deleteBtn.innerHTML = LI.trash;
    deleteBtn.title = 'Delete selected';
    deleteBtn.style.display = 'none';
    deleteBtn.onclick = () => {
      if (!selectedPhotos.size) return;
      if (!confirm(`Delete ${selectedPhotos.size} photo(s)?`)) return;
      [...selectedPhotos].forEach(path => {
        fsDelete(path);
        photos = photos.filter(p => p.path !== path);
      });
      selectedPhotos.clear();
      renderGallery(); drawSidebar();
    };
    toolbar.appendChild(deleteBtn);
    main.appendChild(toolbar);

    // Drop zone
    const dropZone = el('div');
    dropZone.style.cssText = 'border:2px dashed var(--divider);border-radius:12px;padding:20px;text-align:center;color:var(--text-faint);margin:12px;flex-shrink:0';
    dropZone.innerHTML = '📸 Drop images here to import';
    dropZone.ondragover = e => { e.preventDefault(); dropZone.style.borderColor = 'var(--accent)'; };
    dropZone.ondragleave = () => { dropZone.style.borderColor = 'var(--divider)'; };
    dropZone.ondrop = e => {
      e.preventDefault();
      dropZone.style.borderColor = 'var(--divider)';
      const files = e.dataTransfer.files;
      if (!files || !files.length) return;
      [...files].forEach(file => {
        if (!file.type.startsWith('image/')) return;
        const reader = new FileReader();
        reader.onload = () => {
          const content = reader.result;
          const name = file.name;
          const path = fsCreate(picDir, name, { type: 'file', kind: 'image', content, created: Date.now() });
          if (path) { photos.unshift({ name, path, added: Date.now() }); renderGallery(); drawSidebar(); notify('Photos', `Imported "${name}"`, 'photos'); }
        };
        reader.readAsDataURL(file);
      });
    };
    main.appendChild(dropZone);

    // Gallery
    const gallery = el('div');
    gallery.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:6px;padding:6px;overflow:auto;flex:1';
    main.appendChild(gallery);

    // Get visible photos based on current view
    const getVisiblePhotos = () => {
      if (currentView === 'favorites') return photos.filter(p => favorites.includes(p.path));
      if (currentView.startsWith('album:')) {
        const albumName = currentView.slice(6);
        const albumPaths = STORE.photoAlbumData?.[albumName] || [];
        return photos.filter(p => albumPaths.includes(p.path));
      }
      return photos;
    };

    const renderGallery = () => {
      gallery.innerHTML = '';
      const visible = getVisiblePhotos();
      photoCount.textContent = `${visible.length} photo${visible.length !== 1 ? 's' : ''}`;
      deleteBtn.style.display = selectedPhotos.size ? '' : 'none';

      if (!visible.length) {
        gallery.innerHTML = `<div class="empty-state" style="grid-column:1/-1;padding:60px 10px">${currentView === 'favorites' ? 'No favorites yet. Click the heart on any photo.' : currentView.startsWith('album:') ? 'This album is empty. Drag photos here from All Photos.' : 'No photos yet. Import images from Finder or drop them here.'}</div>`;
        return;
      }

      visible.forEach(p => {
        const cell = el('div', 'photo-cell' + (selectedPhotos.has(p.path) ? ' selected' : ''));
        cell.style.cssText = 'aspect-ratio:1;border-radius:8px;overflow:hidden;cursor:pointer;background:var(--input-bg);position:relative;transition:outline 0.15s';
        if (selectedPhotos.has(p.path)) cell.style.outline = '2px solid var(--accent)';
        const node = FS[p.path];
        if (node?.content && node.content.startsWith('data:')) {
          cell.innerHTML = `<img src="${node.content}" style="width:100%;height:100%;object-fit:cover" />`;
        } else {
          cell.innerHTML = `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:32px">${ICONS.image}</div>`;
        }

        // Heart overlay
        const isFav = favorites.includes(p.path);
        const heart = el('div', 'photo-heart');
        heart.style.cssText = `position:absolute;top:6px;right:6px;font-size:16px;cursor:default;opacity:${isFav ? '1' : '0'};transition:opacity 0.15s;padding:2px 6px;border-radius:6px;background:rgba(0,0,0,0.4)`;
        heart.innerHTML = '♥';
        heart.style.color = isFav ? '#ff453a' : '#fff';
        heart.onclick = e => { e.stopPropagation(); toggleFavorite(p.path); };
        cell.onmouseenter = () => heart.style.opacity = '1';
        cell.onmouseleave = () => heart.style.opacity = isFav ? '1' : '0';
        cell.appendChild(heart);

        // Click to open fullscreen
        cell.onclick = e => { if (e.target === heart || e.target.closest('.photo-heart')) return; openViewer(p); };

        // Ctrl/Cmd click to select
        cell.ondblclick = e => { e.preventDefault(); toggleSelect(p.path); };

        gallery.appendChild(cell);
      });
    };

    const toggleFavorite = (path) => {
      const idx = favorites.indexOf(path);
      if (idx >= 0) favorites.splice(idx, 1); else favorites.push(path);
      STORE.photoFavorites = favorites;
      Persist.save();
      renderGallery();
    };

    const toggleSelect = (path) => {
      if (selectedPhotos.has(path)) selectedPhotos.delete(path); else selectedPhotos.add(path);
      renderGallery();
    };

    // Fullscreen viewer
    const openViewer = (photo) => {
      const visible = getVisiblePhotos();
      const idx = visible.findIndex(p => p.path === photo.path);
      if (idx < 0) return;

      const overlay = el('div', 'photo-overlay');
      overlay.style.cssText = 'position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,0.92);display:flex;flex-direction:column;align-items:center;justify-content:center;backdrop-filter:blur(8px)';

      const img = el('img');
      img.style.cssText = 'max-width:90vw;max-height:80vh;object-fit:contain;border-radius:4px;box-shadow:0 20px 80px rgba(0,0,0,0.6)';
      img.draggable = false;
      const node = FS[photo.path];
      img.src = node?.content?.startsWith('data:') ? node.content : '';
      img.alt = photo.name;

      // Info bar
      const info = el('div');
      info.style.cssText = 'color:#fff;font-size:14px;margin-top:16px;text-align:center';
      info.innerHTML = `<div style="font-weight:500">${photo.name}</div><div style="font-size:12px;color:rgba(255,255,255,0.5);margin-top:4px">${idx + 1} of ${visible.length}</div>`;

      // Controls
      const controls = el('div');
      controls.style.cssText = 'display:flex;gap:16px;margin-top:12px;align-items:center';
      const isFav = favorites.includes(photo.path);
      const prevBtn = el('div', 'viewer-nav');
      prevBtn.style.cssText = 'font-size:24px;cursor:default;padding:8px 16px;color:rgba(255,255,255,0.7)';
      prevBtn.textContent = '‹';
      prevBtn.onclick = () => { const prev = visible[(idx - 1 + visible.length) % visible.length]; openViewer(prev); overlay.remove(); };
      const nextBtn = el('div', 'viewer-nav');
      nextBtn.style.cssText = 'font-size:24px;cursor:default;padding:8px 16px;color:rgba(255,255,255,0.7)';
      nextBtn.textContent = '›';
      nextBtn.onclick = () => { const next = visible[(idx + 1) % visible.length]; openViewer(next); overlay.remove(); };
      const favBtn = el('div');
      favBtn.style.cssText = 'font-size:20px;cursor:default;padding:8px 16px';
      favBtn.innerHTML = isFav ? '♥' : '♡';
      favBtn.style.color = isFav ? '#ff453a' : 'rgba(255,255,255,0.5)';
      favBtn.onclick = () => { toggleFavorite(photo.path); overlay.remove(); };
      const delBtn = el('div');
      delBtn.style.cssText = 'font-size:14px;cursor:default;padding:8px 16px;color:rgba(255,255,255,0.5)';
      delBtn.innerHTML = LI.trash;
      delBtn.onclick = () => {
        if (confirm(`Delete "${photo.name}"?`)) {
          fsDelete(photo.path);
          photos = photos.filter(p => p.path !== photo.path);
          favorites = favorites.filter(p => p !== photo.path);
          STORE.photoFavorites = favorites;
          Persist.save();
        }
        overlay.remove(); renderGallery(); drawSidebar();
      };
      const closeBtn = el('div');
      closeBtn.style.cssText = 'font-size:20px;cursor:default;padding:8px 16px;color:rgba(255,255,255,0.5)';
      closeBtn.textContent = '✕';
      closeBtn.onclick = () => { document.removeEventListener('keydown', onKey); overlay.remove(); };

      controls.append(prevBtn, favBtn, delBtn, nextBtn);

      overlay.append(img, info, controls);
      overlay.onclick = e => { if (e.target === overlay) { document.removeEventListener('keydown', onKey); overlay.remove(); } };
      document.body.appendChild(overlay);

      // Keyboard nav
      const onKey = e => {
        if (e.key === 'Escape') { overlay.remove(); document.removeEventListener('keydown', onKey); }
        else if (e.key === 'ArrowLeft') { const prev = visible[(idx - 1 + visible.length) % visible.length]; document.removeEventListener('keydown', onKey); openViewer(prev); overlay.remove(); }
        else if (e.key === 'ArrowRight') { const next = visible[(idx + 1) % visible.length]; document.removeEventListener('keydown', onKey); openViewer(next); overlay.remove(); }
        else if (e.key === 'Delete') { delBtn.onclick(); }
      };
      document.addEventListener('keydown', onKey);
    };

    drawSidebar(); renderGallery();
  }
};

/* ============================================================
   MUSIC
   ============================================================ */
APPS.music = {
  id: 'music', title: 'Music', icon: ICONS.music, width: 860, height: 560, singleton: true,
  render(body, win) {
    let tracks = [
      ['Ignition', 'The Embers', '#fa2d6e,#fc5c7d'], ['Slow Burn', 'Cinder', '#ff9500,#ff5e3a'],
      ['Afterglow', 'Nova Lane', '#0a84ff,#3fd0ff'], ['Wildfire', 'The Embers', '#30d158,#0a84ff'],
      ['Spark', 'Lumen', '#bf5af2,#ff375f'], ['Smolder', 'Cinder', '#ffd60a,#ff9500'],
      ['Phoenix', 'Nova Lane', '#64d2ff,#0a84ff'], ['Ash & Ember', 'Lumen', '#ff453a,#ff9f0a'],
    ];
    // Add custom tracks from STORE if any
    if (STORE.musicTracks) tracks = STORE.musicTracks;

    let idx = 0, playing = false, timer = null, prog = 0;
    let shuffleOn = false, repeatMode = 0; // 0=off, 1=all, 2=one
    let appVolume = 80; // 0-100

    const music = el('div', 'music');
    const mainCol = el('div', 'music-main');
    const now = el('div', 'music-now');
    mainCol.appendChild(now);
    const list = el('div', 'music-list');
    music.append(mainCol, list);
    body.appendChild(music);

    const ic = {
      play: `<svg width="30" height="30" viewBox="0 0 30 30"><path d="M9 6l16 9-16 9z" fill="currentColor"/></svg>`,
      pause: `<svg width="30" height="30" viewBox="0 0 30 30"><rect x="8" y="6" width="5" height="18" rx="1.5" fill="currentColor"/><rect x="17" y="6" width="5" height="18" rx="1.5" fill="currentColor"/></svg>`,
      prev: `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M7 5v14M20 5L9 12l11 7z" fill="currentColor"/></svg>`,
      next: `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M17 5v14M4 5l11 7L4 19z" fill="currentColor"/></svg>`,
      shuffle: `<svg width="20" height="20" viewBox="0 0 24 24"><path d="M3 7l5-4 5 4M3 17l5 4 5-4M17 3l4 4-4 4M17 17l4-4-4-4M8 7h8M8 17h8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
      repeat: `<svg width="20" height="20" viewBox="0 0 24 24"><path d="M7 7h10v10M17 7v4M17 7l-4 4M17 17H7V7M7 17v-4M7 17l4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
      volume: `<svg width="18" height="18" viewBox="0 0 24 24"><path d="M11 5L6 9H2v6h4l5 4V5zM16 9c2 2 2 4 0 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg>`,
    };

    // Real audio: generate tone pattern per track using Web Audio
    let audioCtx = null, audioOsc = null, audioGain = null;
    const startAudio = () => {
      if (audioCtx) return;
      const ctx = Sound.ensure(); if (!ctx) return;
      audioCtx = ctx;
      const freqs = [[261, 330, 392], [293, 370, 440], [330, 415, 494], [349, 440, 523], [392, 494, 587]];
      let noteI = 0;
      const playNote = () => {
        if (!playing) return;
        if (audioOsc) { try { audioOsc.stop(); } catch {} }
        const trackIdx = idx % freqs.length;
        const freq = freqs[trackIdx][noteI % 3];
        audioOsc = ctx.createOscillator();
        audioGain = ctx.createGain();
        audioOsc.type = 'sine';
        audioOsc.frequency.value = freq;
        audioGain.gain.value = 0.06 * Sound.volume * (appVolume / 100);
        audioGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
        audioOsc.connect(audioGain); audioGain.connect(ctx.destination);
        audioOsc.start(); audioOsc.stop(ctx.currentTime + 0.5);
        noteI++;
      };
      audioCtx._musicInterval = setInterval(() => { if (playing) playNote(); }, 400);
      playNote();
    };
    const stopAudio = () => {
      if (audioCtx?._musicInterval) { clearInterval(audioCtx._musicInterval); delete audioCtx._musicInterval; }
      if (audioOsc) { try { audioOsc.stop(); } catch {} audioOsc = null; }
      audioCtx = null; audioGain = null;
    };

    const nextTrack = () => {
      if (shuffleOn) { idx = Math.floor(Math.random() * tracks.length); }
      else { idx = (idx + 1) % tracks.length; }
      prog = 0; drawNow(); drawList();
    };

    const drawNow = () => {
      const [title, artist, grad] = tracks[idx];
      const shuffleCls = shuffleOn ? ' active' : '';
      const repeatLabel = repeatMode === 2 ? '1' : '';
      const repeatCls = repeatMode > 0 ? ' active' : '';

      now.innerHTML = `<div class="music-art" style="background:linear-gradient(135deg,${grad})"></div>
        <div><div class="music-track">${title}</div><div class="music-artist">${artist}</div></div>
        <div class="music-prog"><div class="music-prog-fill" style="width:${prog}%"></div></div>
        <div class="music-controls">
          <div class="music-ctrl${shuffleCls}" id="m-shuffle" title="Shuffle">${ic.shuffle}</div>
          <div class="music-ctrl" id="m-prev">${ic.prev}</div>
          <div class="music-ctrl" id="m-play">${playing ? ic.pause : ic.play}</div>
          <div class="music-ctrl" id="m-next">${ic.next}</div>
          <div class="music-ctrl${repeatCls}" id="m-repeat" title="Repeat">${ic.repeat}${repeatLabel ? `<span style="position:absolute;font-size:9px;font-weight:700">${repeatLabel}</span>` : ''}</div>
        </div>
        <div class="music-volume">
          ${ic.volume}
          <input type="range" min="0" max="100" value="${appVolume}" id="m-vol" style="width:100px" />
        </div>`;

      // Position repeat label
      if (repeatLabel) {
        const repeatEl = $('#m-repeat', now);
        repeatEl.style.position = 'relative';
        const labelEl = $('span', repeatEl);
        if (labelEl) {
          labelEl.style.cssText = 'position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);color:var(--accent)';
        }
      }

      $('#m-play', now).onclick = toggle;
      $('#m-prev', now).onclick = () => { idx = (idx - 1 + tracks.length) % tracks.length; prog = 0; drawNow(); drawList(); };
      $('#m-next', now).onclick = nextTrack;
      $('#m-shuffle', now).onclick = () => { shuffleOn = !shuffleOn; drawNow(); };
      $('#m-repeat', now).onclick = () => { repeatMode = (repeatMode + 1) % 3; drawNow(); };
      const volSlider = $('#m-vol', now);
      if (volSlider) volSlider.oninput = () => { appVolume = +volSlider.value; };
    };

    const toggle = () => {
      playing = !playing; drawNow();
      if (playing) {
        startAudio(); clearInterval(timer); timer = setInterval(() => { prog += 0.5; if (prog >= 100) {
          if (repeatMode === 2) { prog = 0; } // repeat one
          else if (repeatMode === 1) { clearInterval(timer); nextTrack(); startAudio(); return; }
          else if (idx < tracks.length - 1 || shuffleOn) { clearInterval(timer); nextTrack(); startAudio(); return; }
          else { playing = false; clearInterval(timer); drawNow(); return; }
          prog = 0; startAudio();
        } const f = $('.music-prog-fill', now); if (f) f.style.width = prog + '%'; }, 200);
      } else { stopAudio(); clearInterval(timer); }
    };

    const drawList = () => {
      list.innerHTML = `<div class="sb-section">Library</div>`;
      tracks.forEach(([title, artist, grad], i) => {
        const r = el('div', 'music-row' + (i === idx ? ' playing' : ''));
        r.innerHTML = `<div class="mr-art" style="background:linear-gradient(135deg,${grad})"></div><div style="flex:1;min-width:0"><div style="font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${title}</div><div style="font-size:11.5px;color:var(--text-dim)">${artist}</div></div>`;
        r.onclick = () => { idx = i; prog = 0; drawNow(); drawList(); if (!playing) toggle(); };
        list.appendChild(r);
      });
    };

    win.app.onClose = () => { stopAudio(); clearInterval(timer); };
    drawNow(); drawList();
  }
};

/* ============================================================
   MAIL (lightweight)
   ============================================================ */
APPS.mail = {
  id: 'mail', title: 'Mail', icon: ICONS.mail, width: 900, height: 580, singleton: true,
  render(body, win) {
    // Initialize or load mail data from STORE
    if (!STORE.mailInbox) {
      STORE.mailInbox = [
        { id: 1, from: 'Blaze OS Team', fromEmail: 'team@blazeos.dev', to: 'blaze@blazeos.dev', subject: 'Welcome to Blaze OS 🔥', body: 'Thanks for trying Blaze OS! Here are a few tips to get you started:\n\n• Use Cmd/Ctrl+Space for Spotlight\n• Try dragging windows to screen edges to snap\n• Right-click the desktop for quick actions\n• Press F3 for Mission Control\n\nEnjoy!\n— The Blaze OS Team', time: '9:41 AM', date: 'Today', read: false, starred: false, folder: 'inbox' },
        { id: 2, from: 'App Store', fromEmail: 'noreply@appstore.dev', to: 'blaze@blazeos.dev', subject: 'Your apps are up to date', body: 'All 9 of your apps are running the latest version. No updates needed at this time.', time: 'Yesterday', date: 'Yesterday', read: true, starred: false, folder: 'inbox' },
        { id: 3, from: 'Nova Lane', fromEmail: 'music@novalane.dev', to: 'blaze@blazeos.dev', subject: 'New album: Afterglow', body: 'Listen now in the Music app.\n\nAfterglow features 12 new tracks blending ambient and electronic styles. Stream it now or add to your library.', time: 'Yesterday', date: 'Yesterday', read: true, starred: true, folder: 'inbox' },
        { id: 4, from: 'BlazeSearch', fromEmail: 'digest@blazesearch.dev', to: 'blaze@blazeos.dev', subject: 'Your weekly digest', body: 'Here is what happened in tech this week:\n\n1. Blaze OS 1.0 released\n2. New web standards adopted\n3. AI research breakthroughs\n\nRead more on BlazeSearch.', time: 'Mon', date: 'Monday', read: true, starred: false, folder: 'inbox' },
        { id: 5, from: 'Calendar', fromEmail: 'calendar@blazeos.dev', to: 'blaze@blazeos.dev', subject: 'Event reminder', body: 'You have an event today:\n\nLaunch Blaze OS — 10:00 AM\nLocation: Home Office\n\nThis is an automated reminder.', time: 'Mon', date: 'Monday', read: true, starred: false, folder: 'inbox' },
      ];
      STORE.mailSeq = 6;
    }
    if (!STORE.mailSent) STORE.mailSent = [];
    if (!STORE.mailTrash) STORE.mailTrash = [];
    if (!STORE.mailDrafts) STORE.mailDrafts = [];

    let inbox = STORE.mailInbox;
    let sent = STORE.mailSent;
    let trash = STORE.mailTrash;
    let drafts = STORE.mailDrafts;
    let active = null; // active message id
    let currentFolder = 'inbox'; // inbox | sent | trash | drafts
    let composeMode = null; // null | 'new' | 'reply' | 'forward' | 'compose'
    let searchQuery = '';

    body.style.flexDirection = 'row';

    // Sidebar
    const sidebar = el('div', 'app-sidebar');
    sidebar.style.width = '200px';
    const folders = [
      { key: 'inbox', label: 'Inbox', icon: '📥' },
      { key: 'sent', label: 'Sent', icon: '📤' },
      { key: 'drafts', label: 'Drafts', icon: '📝' },
      { key: 'trash', label: 'Trash', icon: '🗑️' },
    ];
    sidebar.innerHTML = `<div class="sb-section">Mailboxes</div>`;
    folders.forEach(f => {
      const it = el('div', 'sb-item' + (f.key === currentFolder ? ' active' : ''));
      const count = f.key === 'inbox' ? inbox.filter(m => !m.read).length : 0;
      it.innerHTML = `<span class="sb-ic" style="font-size:15px">${f.icon}</span>${f.label}${count ? `<span class="mail-badge">${count}</span>` : ''}`;
      it.onclick = () => { currentFolder = f.key; active = null; composeMode = null; searchQuery = ''; renderSidebar(); renderList(); renderReader(); };
      sidebar.appendChild(it);
    });

    // Message list column
    const listCol = el('div', 'mail-list-col');
    listCol.style.cssText = 'width:280px;display:flex;flex-direction:column;border-right:1px solid var(--divider)';

    // Reader pane
    const reader = el('div', 'app-col');
    reader.style.cssText = 'flex:1;display:flex;flex-direction:column;overflow:hidden';

    body.append(sidebar, listCol, reader);

    const saveAll = () => {
      STORE.mailInbox = inbox; STORE.mailSent = sent; STORE.mailTrash = trash; STORE.mailDrafts = drafts;
      Persist.save();
    };

    const getMessages = () => {
      let msgs = currentFolder === 'inbox' ? inbox : currentFolder === 'sent' ? sent : currentFolder === 'trash' ? trash : drafts;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        msgs = msgs.filter(m => m.from.toLowerCase().includes(q) || m.subject.toLowerCase().includes(q) || m.body.toLowerCase().includes(q) || m.to.toLowerCase().includes(q));
      }
      return msgs;
    };

    const renderSidebar = () => {
      sidebar.querySelectorAll('.sb-item').forEach((it, i) => {
        it.classList.toggle('active', folders[i].key === currentFolder);
        const badge = it.querySelector('.mail-badge');
        if (badge) badge.remove();
        if (folders[i].key === 'inbox') {
          const count = inbox.filter(m => !m.read).length;
          if (count) it.appendChild(el('span', 'mail-badge', String(count)));
        }
      });
    };

    const renderList = () => {
      listCol.innerHTML = '';
      // Search bar
      const searchRow = el('div');
      searchRow.style.cssText = 'padding:8px;border-bottom:1px solid var(--divider);flex-shrink:0';
      const searchInput = el('input');
      searchInput.style.cssText = 'width:100%;padding:6px 10px;border-radius:8px;background:var(--input-bg);color:var(--text);border:1px solid var(--divider);font-size:12px';
      searchInput.placeholder = 'Search mail';
      searchInput.value = searchQuery;
      searchInput.oninput = () => { searchQuery = searchInput.value; renderList(); };
      searchRow.appendChild(searchInput);
      listCol.appendChild(searchRow);

      // Compose button (inbox/drafts only)
      if (currentFolder === 'inbox' || currentFolder === 'drafts') {
        const composeBtn = el('div');
        composeBtn.style.cssText = 'padding:6px 10px;border-bottom:1px solid var(--divider);flex-shrink:0';
        const btn = el('div', 'tbtn active');
        btn.style.cssText = 'background:var(--accent);color:#fff;padding:6px 14px;font-size:12px;text-align:center;width:100%';
        btn.textContent = '✉️ Compose';
        btn.onclick = () => { composeMode = 'new'; active = null; renderList(); renderReader(); };
        composeBtn.appendChild(btn);
        listCol.appendChild(composeBtn);
      }

      // Messages
      const msgs = getMessages();
      const scrollList = el('div');
      scrollList.style.cssText = 'flex:1;overflow:auto';
      if (!msgs.length) {
        scrollList.innerHTML = `<div class="empty-state" style="padding:40px 10px;font-size:13px">${searchQuery ? 'No matching messages' : currentFolder === 'trash' ? 'Trash is empty' : currentFolder === 'sent' ? 'No sent messages' : 'Inbox is empty'}</div>`;
      }
      msgs.forEach((m, i) => {
        const it = el('div', 'note-item' + (m.id === active ? ' active' : ''));
        it.style.cssText = m.read ? '' : 'background:rgba(var(--accent-rgb),0.08)';
        it.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center">
          <div class="ni-title" style="${m.read ? '' : 'font-weight:600'}">${m.from}</div>
          <div style="font-size:11px;color:var(--text-faint)">${m.time}</div>
        </div>
        <div class="ni-title" style="font-weight:${m.read ? '500' : '700'};font-size:12.5px;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${m.subject}</div>
        <div class="ni-preview">${m.body.substring(0, 50).replace(/\n/g, ' ')}${m.body.length > 50 ? '…' : ''}</div>`;
        it.onclick = () => { active = m.id; m.read = true; renderList(); renderReader(); saveAll(); };
        scrollList.appendChild(it);
      });
      listCol.appendChild(scrollList);
    };

    const renderReader = () => {
      reader.innerHTML = '';
      const msg = active ? getMessages().find(m => m.id === active) : null;

      if (composeMode) {
        renderCompose(msg);
        return;
      }

      if (!msg) {
        reader.innerHTML = `<div class="empty-state" style="display:flex;align-items:center;justify-content:center;flex:1;font-size:14px;color:var(--text-faint)">Select a message to read</div>`;
        return;
      }

      // Toolbar
      const toolbar = el('div', 'app-toolbar');
      const backBtn = el('div', 'iconbtn'); backBtn.innerHTML = LI.back; backBtn.title = 'Back';
      backBtn.onclick = () => { active = null; composeMode = null; renderList(); renderReader(); };
      const replyBtn = el('div', 'iconbtn'); replyBtn.innerHTML = '↩'; replyBtn.title = 'Reply'; replyBtn.style.fontSize = '16px';
      replyBtn.onclick = () => { composeMode = 'reply'; renderReader(); };
      const fwdBtn2 = el('div', 'iconbtn'); fwdBtn2.innerHTML = '↪'; fwdBtn2.title = 'Forward'; fwdBtn2.style.fontSize = '16px';
      fwdBtn2.onclick = () => { composeMode = 'forward'; renderReader(); };
      const delBtn = el('div', 'iconbtn'); delBtn.innerHTML = LI.trash; delBtn.title = 'Delete';
      delBtn.onclick = () => {
        // Move to trash
        inbox = inbox.filter(m => m.id !== msg.id);
        sent = sent.filter(m => m.id !== msg.id);
        drafts = drafts.filter(m => m.id !== msg.id);
        msg.folder = 'trash';
        trash.push(msg);
        active = null; saveAll(); renderSidebar(); renderList(); renderReader();
        notify('Mail', 'Message moved to Trash.', 'mail');
      };
      const starBtn = el('div', 'iconbtn');
      starBtn.innerHTML = LI.star;
      starBtn.style.color = msg.starred ? '#ffcb2e' : '';
      starBtn.title = msg.starred ? 'Unstar' : 'Star';
      starBtn.onclick = () => { msg.starred = !msg.starred; saveAll(); renderReader(); };

      toolbar.append(backBtn, replyBtn, fwdBtn2, delBtn);
      toolbar.appendChild(el('div', 'flex-spacer'));
      toolbar.appendChild(starBtn);
      reader.appendChild(toolbar);

      // Message body
      const body2 = el('div');
      body2.style.cssText = 'padding:24px 30px;overflow:auto;flex:1';
      body2.innerHTML = `
        <div style="font-size:20px;font-weight:700;margin-bottom:8px">${msg.subject}</div>
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:20px;padding-bottom:16px;border-bottom:0.5px solid var(--divider)">
          <div class="lock-avatar" style="width:38px;height:38px;font-size:16px;background:linear-gradient(135deg,#0a84ff,#3fd0ff)">${msg.from[0]}</div>
          <div style="flex:1">
            <div style="font-weight:600;font-size:14px">${msg.from} &lt;${msg.fromEmail}&gt;</div>
            <div style="font-size:12px;color:var(--text-dim)">to: ${msg.to} · ${msg.date} ${msg.time}</div>
          </div>
        </div>
        <div style="font-size:14px;line-height:1.8;color:var(--text);white-space:pre-wrap">${msg.body.replace(/</g, '&lt;')}</div>`;
      reader.appendChild(body2);
    };

    const renderCompose = (origMsg) => {
      reader.innerHTML = '';
      const toolbar = el('div', 'app-toolbar');
      const backBtn = el('div', 'iconbtn'); backBtn.innerHTML = LI.back; backBtn.title = 'Back to Mail';
      backBtn.onclick = () => { composeMode = null; active = origMsg?.id || null; renderList(); renderReader(); };
      const sendBtn = el('div', 'tbtn active');
      sendBtn.style.cssText = 'background:var(--accent);color:#fff;padding:6px 14px;font-size:12px';
      sendBtn.textContent = 'Send';
      toolbar.append(backBtn, el('div', 'flex-spacer'), sendBtn);
      reader.appendChild(toolbar);

      const form = el('div');
      form.style.cssText = 'padding:16px;display:flex;flex-direction:column;gap:10px;flex:1;overflow:auto';
      form.innerHTML = `
        <div style="display:flex;align-items:center;gap:8px">
          <label style="font-size:13px;color:var(--text-dim);width:40px">To:</label>
          <input id="mail-to" value="${composeMode === 'reply' || composeMode === 'forward' ? origMsg.from : ''}" placeholder="Recipient" style="flex:1;padding:8px 12px;border-radius:8px;background:var(--input-bg);color:var(--text);border:1px solid var(--divider);font-size:13px" />
        </div>
        <div style="display:flex;align-items:center;gap:8px">
          <label style="font-size:13px;color:var(--text-dim);width:40px">Subject:</label>
          <input id="mail-subj" value="${composeMode === 'reply' ? (origMsg.subject.startsWith('Re:') ? origMsg.subject : 'Re: ' + origMsg.subject) : composeMode === 'forward' ? (origMsg.subject.startsWith('Fwd:') ? origMsg.subject : 'Fwd: ' + origMsg.subject) : ''}" placeholder="Subject" style="flex:1;padding:8px 12px;border-radius:8px;background:var(--input-bg);color:var(--text);border:1px solid var(--divider);font-size:13px" />
        </div>
        <textarea id="mail-body" placeholder="Write your message..." style="flex:1;padding:12px;border-radius:8px;background:var(--input-bg);color:var(--text);border:1px solid var(--divider);font-size:13px;resize:none;font-family:inherit;min-height:240px">${composeMode === 'reply' ? '\n\n--- Original MESSAGE ---\nOn ' + (origMsg.date || '') + ', ' + (origMsg.from || '') + ' wrote:\n' + (origMsg.body || '') : composeMode === 'forward' ? '\n\n--- Forwarded MESSAGE ---\nFrom: ' + (origMsg.from || '') + '\nTo: ' + (origMsg.to || '') + '\nSubject: ' + (origMsg.subject || '') + '\n\n' + (origMsg.body || '') : ''}</textarea>
      `;
      reader.appendChild(form);

      setTimeout(() => {
        if (composeMode === 'reply' || composeMode === 'forward') {
          const ta = $('#mail-body', reader);
          const idx = ta.value.indexOf('\n\n---');
          if (idx >= 0) { ta.setSelectionRange(0, 0); }
          else ta.setSelectionRange(ta.value.length, ta.value.length);
        }
      }, 100);

      sendBtn.onclick = () => {
        const to = $('#mail-to', reader).value.trim();
        const subj = $('#mail-subj', reader).value.trim();
        const bodyText = $('#mail-body', reader).value.trim();
        if (!to) { notify('Mail', 'Please enter a recipient.', 'mail'); return; }
        const now = new Date();
        const msg = { id: STORE.mailSeq++, from: 'blaze@blazeos.dev', fromEmail: 'blaze@blazeos.dev', to, subject: subj || '(no subject)', body: bodyText || '', time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), date: now.toLocaleDateString(), read: true, starred: false, folder: 'sent' };
        sent.unshift(msg);
        composeMode = null; active = null;
        saveAll(); renderSidebar(); renderList(); renderReader();
        notify('Mail', `Message sent to ${to}`, 'mail');
        Sound.play('notify');
      };
    };

    renderSidebar(); renderList(); renderReader();
  }
};

/* ============================================================
   CLOCK (World Clock / Timer / Stopwatch)
   ============================================================ */
APPS.clock = {
  id: 'clock', title: 'Clock', icon: ICONS.clock, width: 420, height: 460, minW: 360, minH: 420, singleton: true,
  render(body, win) {
    const app = el('div', 'clock-app');
    const tabs = el('div', 'clock-tabs');
    const face = el('div', 'clock-face');
    app.append(tabs, face); body.appendChild(app);
    let tab = 'World', tickTimer = null, swTimer = null, swElapsed = 0, swRunning = false, tmRemain = 0, tmTimer = null, tmRunning = false, alarms = STORE.alarms || [];
    STORE.alarms = STORE.alarms || [];
    alarms = STORE.alarms;
    const clearTimers = () => { clearInterval(tickTimer); tickTimer = null; clearInterval(swTimer); clearInterval(tmTimer); };
    win.app.onClose = () => { clearInterval(tickTimer); clearInterval(swTimer); clearInterval(tmTimer); };

    const tabNames = ['World', 'Clock', 'Stopwatch', 'Timer', 'Alarms'];
    const drawTabs = () => { tabs.innerHTML = ''; tabNames.forEach(t => { const b = el('div', 'clock-tab' + (t === tab ? ' active' : ''), t); b.onclick = () => { tab = t; clearTimers(); draw(); }; tabs.appendChild(b); }); };

    const pad = n => String(n).padStart(2, '0');
    const draw = () => {
      drawTabs(); face.innerHTML = '';
      if (tab === 'World') {
        const zones = [['Blaze City', 0], ['London', 0], ['New York', -5], ['Tokyo', +9], ['Sydney', +11]];
        const wrap = el('div'); wrap.style.cssText = 'width:100%;align-self:flex-start';
        const upd = () => { const now = new Date(); $$('.worldclock-row', wrap).forEach((r, i) => { const off = zones[i][1]; const t = new Date(now.getTime() + (off * 60 - now.getTimezoneOffset()) * 60000); $('.wc-t', r).textContent = t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }); };
        zones.forEach(([city, off]) => { const r = el('div', 'worldclock-row'); r.innerHTML = `<div><div class="wc-city">${city}</div><div class="wc-sub">${off === 0 ? 'Local' : 'GMT' + (off >= 0 ? '+' : '') + off}</div></div><div class="wc-t">—</div>`; wrap.appendChild(r); });
        face.appendChild(wrap); upd(); tickTimer = setInterval(upd, 1000);
      } else if (tab === 'Clock') {
        const analog = el('div', 'analog');
        for (let i = 0; i < 12; i++) { const t = el('div', 'tick'); t.style.transform = `rotate(${i * 30}deg)`; analog.appendChild(t); }
        const hr = el('div', 'hand h-hr'), mn = el('div', 'hand h-min'), sc = el('div', 'hand h-sec'), pin = el('div', 'pin');
        analog.append(hr, mn, sc, pin);
        const digital = el('div', 'digital-big');
        face.append(analog, digital);
        const upd = () => { const d = new Date(); const h = d.getHours() % 12, m = d.getMinutes(), s = d.getSeconds();
          hr.style.transform = `rotate(${h * 30 + m * 0.5}deg)`; mn.style.transform = `rotate(${m * 6}deg)`; sc.style.transform = `rotate(${s * 6}deg)`;
          digital.textContent = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }); };
        upd(); tickTimer = setInterval(upd, 1000);
      } else if (tab === 'Stopwatch') {
        const disp = el('div', 'timer-display'); const btns = el('div', 'clock-btns');
        const fmt = ms => { const t = Math.floor(ms / 10); return `${pad(Math.floor(t / 6000))}:${pad(Math.floor(t / 100) % 60)}.${pad(t % 100)}`; };
        const render = () => disp.textContent = fmt(swElapsed);
        const startBtn = el('button', 'clock-btn primary', swRunning ? 'Stop' : 'Start');
        const resetBtn = el('button', 'clock-btn', 'Reset');
        startBtn.onclick = () => { swRunning = !swRunning; if (swRunning) { const t0 = performance.now() - swElapsed; swTimer = setInterval(() => { swElapsed = performance.now() - t0; render(); }, 31); startBtn.textContent = 'Stop'; startBtn.classList.remove('primary'); } else { clearInterval(swTimer); startBtn.textContent = 'Start'; startBtn.classList.add('primary'); } };
        resetBtn.onclick = () => { clearInterval(swTimer); swRunning = false; swElapsed = 0; render(); startBtn.textContent = 'Start'; startBtn.classList.add('primary'); };
        btns.append(resetBtn, startBtn); face.append(disp, btns); render();
      } else if (tab === 'Timer') {
        const disp = el('div', 'timer-display'); const btns = el('div', 'clock-btns');
        const presets = el('div', 'clock-btns'); presets.style.marginBottom = '4px';
        const fmt = s => `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
        const render = () => disp.textContent = fmt(Math.max(0, Math.ceil(tmRemain)));
        [['1:00', 60], ['5:00', 300], ['10:00', 600]].forEach(([l, s]) => { const b = el('button', 'clock-btn', l); b.onclick = () => { tmRemain = s; render(); }; presets.appendChild(b); });
        const startBtn = el('button', 'clock-btn primary', 'Start');
        startBtn.onclick = () => { if (tmRunning || tmRemain <= 0) { clearInterval(tmTimer); tmRunning = false; startBtn.textContent = 'Start'; startBtn.classList.add('primary'); return; } tmRunning = true; startBtn.textContent = 'Pause'; startBtn.classList.remove('primary'); const end = performance.now() + tmRemain * 1000; tmTimer = setInterval(() => { tmRemain = (end - performance.now()) / 1000; if (tmRemain <= 0) { clearInterval(tmTimer); tmRunning = false; tmRemain = 0; render(); startBtn.textContent = 'Start'; startBtn.classList.add('primary'); notify('Timer', 'Time is up! ⏰', 'clock'); Sound.play('notify'); } else render(); }, 100); };
        btns.append(startBtn); face.append(presets, disp, btns); if (tmRemain === 0) tmRemain = 300; render();
      } else if (tab === 'Alarms') {
        const list = el('div'); list.style.cssText = 'width:100%;align-self:flex-start;padding:8px';
        const renderAlarmsList = () => {
          list.innerHTML = '';
          if (!alarms.length) { list.innerHTML = '<div class="empty-state" style="padding:20px">No alarms. Add one below.</div>'; }
          alarms.forEach((a, i) => {
            const row = el('div'); row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid var(--divider)';
            row.innerHTML = `<div><div style="font-size:22px;font-weight:600">${a.time}</div><div style="font-size:11px;color:var(--text-fint)">${a.enabled ? 'Active' : 'Disabled'}</div></div>`;
            const toggle = el('div', 'switch' + (a.enabled ? ' on' : ''));
            toggle.setAttribute('role', 'switch'); toggle.setAttribute('aria-checked', a.enabled); toggle.setAttribute('tabindex', '0');
            toggle.onclick = () => { alarms[i].enabled = !alarms[i].enabled; Persist.save(); renderAlarmsList(); };
            const del = el('div', 'iconbtn', '✕'); del.style.cssText = 'font-size:12px;opacity:0.5';
            del.onclick = () => { alarms.splice(i, 1); Persist.save(); renderAlarmsList(); };
            row.append(toggle, del); list.appendChild(row);
          });
          const addRow = el('div'); addRow.style.cssText = 'display:flex;gap:8px;align-items:center;margin-top:16px;justify-content:center';
          const hInput = el('input'); hInput.type = 'number'; hInput.min = 0; hInput.max = 23; hInput.value = 8; hInput.style.cssText = 'width:50px;padding:4px 8px;border-radius:6px;background:var(--input-bg);color:var(--text);border:1px solid var(--divider);text-align:center';
          const mInput = el('input'); mInput.type = 'number'; mInput.min = 0; mInput.max = 59; mInput.value = 0; mInput.style.cssText = 'width:50px;padding:4px 8px;border-radius:6px;background:var(--input-bg);color:var(--text);border:1px solid var(--divider);text-align:center';
          const addBtn = el('button', 'clock-btn', '+ Add Alarm');
          addBtn.onclick = () => {
            const h = String(Math.max(0, Math.min(23, +hInput.value || 0))).padStart(2, '0');
            const m = String(Math.max(0, Math.min(59, +mInput.value || 0))).padStart(2, '0');
            alarms.push({ time: `${h}:${m}`, enabled: true });
            Persist.save(); renderAlarmsList();
          };
          addRow.append(hInput, document.createTextNode(':'), mInput, addBtn); list.appendChild(addRow);
        };
        renderAlarmsList();
        face.appendChild(list);
        const checkAlarms = () => {
          const now = new Date();
          const currentTime = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
          alarms.forEach(a => {
            if (a.enabled && a.time === currentTime && now.getSeconds() === 0) {
              notify('Alarm', `It's ${a.time}! ⏰`, 'clock');
              Sound.play('notify');
            }
          });
        };
        tickTimer = setInterval(checkAlarms, 1000);
      }
    };
    draw();
  }
};

/* ============================================================
   WEATHER
   ============================================================ */
APPS.weather = {
  id: 'weather', title: 'Weather', icon: ICONS.weather, width: 480, height: 600, minW: 360,
  render(body, win) {
    // Generate realistic simulated weather data
    const conditions = [
      { name: 'Sunny', icon: '☀️', grad: 'linear-gradient(180deg, #5ab9ff 0%, #1f7fe0 100%)' },
      { name: 'Partly Cloudy', icon: '⛅', grad: 'linear-gradient(180deg, #7ec8e3 0%, #3a7ca5 100%)' },
      { name: 'Cloudy', icon: '☁️', grad: 'linear-gradient(180deg, #9ca3af 0%, #6b7280 100%)' },
      { name: 'Light Rain', icon: '🌧️', grad: 'linear-gradient(180deg, #64748b 0%, #334155 100%)' },
      { name: 'Clear Night', icon: '🌙', grad: 'linear-gradient(180deg, #1e3a5f 0%, #0a1628 100%)' },
    ];

    // Use time-based seed for consistent "weather"
    const now = new Date();
    const hour = now.getHours();
    const dayOfYear = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000);
    const seed = dayOfYear * 24 + hour;
    const seeded = n => { let s = Math.sin(seed * 9301 + n * 49297) * 233280; return s - Math.floor(s); };

    const ci = Math.floor(seeded(0) * conditions.length);
    const current = conditions[ci];
    const baseTemp = 18 + Math.floor(seeded(1) * 10);

    // Hourly forecast
    const hourly = Array.from({ length: 24 }, (_, i) => {
      const h = (hour + i) % 24;
      const hi = Math.floor(seeded(10 + i) * 6) - 3;
      const isNight = h < 6 || h > 20;
      return {
        hour: i === 0 ? 'Now' : `${h}:00`,
        temp: baseTemp + hi,
        icon: isNight ? '🌙' : conditions[Math.floor(seeded(20 + i) * conditions.length)].icon,
      };
    });

    // 10-day forecast
    const daily = Array.from({ length: 10 }, (_, i) => {
      const d = new Date(now); d.setDate(d.getDate() + i);
      const hi = baseTemp + Math.floor(seeded(30 + i) * 5) + 2;
      const lo = baseTemp - Math.floor(seeded(40 + i) * 5) - 2;
      return {
        day: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : d.toLocaleDateString([], { weekday: 'short' }),
        icon: conditions[Math.floor(seeded(50 + i) * conditions.length)].icon,
        high: hi, low: lo,
      };
    });

    const app = el('div', 'weather-app');
    app.innerHTML = `
      <div class="weather-hero">
        <div class="wh-loc">Blaze City</div>
        <div class="wh-temp">${baseTemp}°</div>
        <div class="wh-cond">${current.icon} ${current.name}</div>
        <div style="opacity:.85;font-size:13px;margin-top:4px">H:${daily[0].high}° L:${daily[0].low}°</div>
      </div>
      <div class="weather-hours">${hourly.map(h => `<div class="weather-hour">${h.hour}<div style="font-size:20px;margin:6px 0">${h.icon}</div><b>${h.temp}°</b></div>`).join('')}</div>
      <div class="weather-days">${daily.map(d => `<div class="weather-day"><div style="width:60px">${d.day}</div><div style="font-size:18px">${d.icon}</div><div style="opacity:.7">${d.low}°</div><div style="flex:1;max-width:100px;height:4px;background:rgba(255,255,255,0.25);border-radius:2px;margin:0 6px;position:relative"><div style="height:100%;width:${Math.max(10, ((d.high - d.low) / 15) * 100)}%;background:linear-gradient(90deg,#ffd60a,#ff9500);border-radius:2px;position:absolute;left:${Math.max(0, ((d.low - 10) / 25) * 100)}%"></div></div><div>${d.high}°</div></div>`).join('')}</div>
      <div class="weather-details">
        <div class="weather-detail"><div class="wd-label">💧 Humidity</div><div class="wd-value">${Math.floor(40 + seeded(100) * 30)}%</div></div>
        <div class="weather-detail"><div class="wd-label">💨 Wind</div><div class="wd-value">${Math.floor(5 + seeded(101) * 15)} km/h</div></div>
        <div class="weather-detail"><div class="wd-label">👁 Visibility</div><div class="wd-value">${Math.floor(8 + seeded(102) * 10)} km</div></div>
        <div class="weather-detail"><div class="wd-label">☀️ UV Index</div><div class="wd-value">${Math.floor(seeded(103) * 8)}</div></div>
      </div>
    `;
    body.appendChild(app);
  }
};

/* ============================================================
   MARKDOWN editor (live preview)
   ============================================================ */
APPS.markdown = {
  id: 'markdown', title: 'Markdown', icon: ICONS.markdown, width: 760, height: 520,
  menus: ['File', 'Edit', 'View'],
  render(body, win) {
    const file = win.opts && win.opts.file;
    if (file) { win.title = file.name; win.el && ($('.titlebar-title', win.el).textContent = file.name); }
    const start = file ? (file.node.content || '') : '# Hello, Blaze OS\n\nThis is the **Markdown** editor with _live preview_.\n\n## Features\n\n- Lists\n- `inline code`\n- [Links](blaze://home)\n\n> Type on the left, see it render on the right.\n\n```\ncode block\n```';
    const md = el('div', 'md-app');
    const left = el('div', 'md-pane'); const ta = el('textarea', 'md-textarea'); ta.value = start; ta.spellcheck = false; left.appendChild(ta);
    const right = el('div', 'md-pane'); const prev = el('div', 'md-preview'); right.appendChild(prev);
    md.append(left, right); body.appendChild(md);
    const render = () => { prev.innerHTML = mdToHtml(ta.value); };
    ta.oninput = () => { render(); if (file && file.node) { file.node.content = ta.value; Persist.saveFS(); } };
    render();
    setTimeout(() => ta.focus(), 100);
  }
};
/* tiny markdown -> html (safe-ish: escapes first) */
function mdToHtml(src) {
  let s = src.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const blocks = [];
  s = s.replace(/```([\s\S]*?)```/g, (m, c) => { blocks.push(`<pre><code>${c.replace(/^\n/, '')}</code></pre>`); return `SENT${blocks.length - 1}SENT`; });
  s = s.replace(/^###### (.*)$/gm, '<h6>$1</h6>').replace(/^##### (.*)$/gm, '<h5>$1</h5>').replace(/^#### (.*)$/gm, '<h4>$1</h4>')
       .replace(/^### (.*)$/gm, '<h3>$1</h3>').replace(/^## (.*)$/gm, '<h2>$1</h2>').replace(/^# (.*)$/gm, '<h1>$1</h1>');
  s = s.replace(/^&gt; (.*)$/gm, '<blockquote>$1</blockquote>');
  s = s.replace(/^(---|\*\*\*)$/gm, '<hr>');
  // lists
  s = s.replace(/(?:^[-*] .*(?:\n|$))+/gm, m => '<ul>' + m.trim().split('\n').map(l => `<li>${l.replace(/^[-*] /, '')}</li>`).join('') + '</ul>');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, '<em>$1</em>').replace(/_([^_]+)_/g, '<em>$1</em>');
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="#" onclick="return false">$1</a>');
  // paragraphs
  s = s.split(/\n{2,}/).map(b => /^\s*<(h\d|ul|pre|blockquote|hr)/.test(b.trim()) || b.includes('SENT') ? b : (b.trim() ? `<p>${b.replace(/\n/g, '<br>')}</p>` : '')).join('\n');
  s = s.replace(/SENT(\d+)SENT/g, (m, i) => blocks[+i]);
  return s;
}

/* ============================================================
   CODE editor (syntax-highlighted, read/write)
   ============================================================ */
APPS.code = {
  id: 'code', title: 'Code', icon: ICONS.code, width: 760, height: 520,
  menus: ['File', 'Edit', 'View'],
  render(body, win) {
    const file = win.opts && win.opts.file;
    if (file) { win.title = file.name; win.el && ($('.titlebar-title', win.el).textContent = file.name); }
    const name = file ? file.name : 'untitled.js';
    const start = file ? (file.node.content || '') : `// Welcome to Blaze Code\nfunction greet(name) {\n  const msg = "Hello, " + name + "!";\n  console.log(msg);\n  return 42;\n}\n\ngreet("Blaze OS");`;
    const app = el('div', 'code-app');
    const tabbar = el('div', 'code-tabbar'); tabbar.innerHTML = `<div class="code-tab active">${name}</div>`;
    const wrap = el('div', 'code-wrap');
    const gutter = el('div', 'code-gutter');
    const area = el('div', 'code-area'); area.contentEditable = 'plaintext-only'; area.spellcheck = false;
    wrap.append(gutter, area); app.append(tabbar, wrap); body.appendChild(app);

    const highlight = code => {
      let s = code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const store = [];
      s = s.replace(/(\/\/[^\n]*)/g, m => { store.push(`<span class="tok-com">${m}</span>`); return `${store.length - 1}`; });
      s = s.replace(/("[^"]*"|'[^']*'|`[^`]*`)/g, m => { store.push(`<span class="tok-str">${m}</span>`); return `${store.length - 1}`; });
      s = s.replace(/\b(const|let|var|function|return|if|else|for|while|class|new|import|export|from|async|await|true|false|null|undefined|this|typeof)\b/g, '<span class="tok-key">$1</span>');
      s = s.replace(/\b(\d+\.?\d*)\b/g, '<span class="tok-num">$1</span>');
      s = s.replace(/([a-zA-Z_$][\w$]*)(\s*\()/g, '<span class="tok-fn">$1</span>$2');
      s = s.replace(/(\d+)/g, (m, i) => store[+i]);
      return s;
    };
    const renderGutter = () => { const lines = area.innerText.split('\n').length; gutter.innerHTML = Array.from({ length: lines }, (_, i) => i + 1).join('<br>'); };
    const paint = () => { const text = area.innerText; const pos = saveCaret(area); area.innerHTML = highlight(text); restoreCaret(area, pos); renderGutter(); };
    area.innerText = start;
    paint();
    let t;
    area.oninput = () => { clearTimeout(t); renderGutter(); t = setTimeout(() => { paint(); if (file && file.node) { file.node.content = area.innerText; Persist.saveFS(); } }, 350); };
    setTimeout(() => area.focus(), 100);
  }
};
/* caret save/restore for contenteditable repaint */
function saveCaret(elm) {
  const sel = window.getSelection(); if (!sel.rangeCount) return 0;
  const range = sel.getRangeAt(0); const pre = range.cloneRange();
  pre.selectNodeContents(elm); pre.setEnd(range.endContainer, range.endOffset);
  return pre.toString().length;
}
function restoreCaret(elm, pos) {
  let node, off = pos, found = false;
  const walk = document.createTreeWalker(elm, NodeFilter.SHOW_TEXT);
  while ((node = walk.nextNode())) { if (node.length >= off) { found = true; break; } off -= node.length; }
  if (!found) return;
  const sel = window.getSelection(), range = document.createRange();
  try { range.setStart(node, off); range.collapse(true); sel.removeAllRanges(); sel.addRange(range); } catch {}
}

/* ============================================================
   APP STORE
   ============================================================ */
APPS.appstore = {
  id: 'appstore', title: 'App Store', icon: ICONS.appstore, width: 820, height: 580, singleton: true,
  render(body, win) {
    body.style.flexDirection = 'column';

    // App catalog
    const catalog = [
      { id: 'notes', name: 'Notes', icon: ICONS.notes, category: 'Productivity', desc: 'Quick notes with auto-save', installed: true },
      { id: 'calculator', name: 'Calculator', icon: ICONS.calculator, category: 'Utilities', desc: 'Basic and scientific calculator', installed: true },
      { id: 'clock', name: 'Clock', icon: ICONS.clock, category: 'Utilities', desc: 'World clock, stopwatch, timer', installed: true },
      { id: 'calendar', name: 'Calendar', icon: ICONS.calendar, category: 'Productivity', desc: 'Manage your schedule', installed: true },
      { id: 'weather', name: 'Weather', icon: ICONS.weather, category: 'Utilities', desc: 'Live weather forecasts', installed: true },
      { id: 'music', name: 'Music', icon: ICONS.music, category: 'Entertainment', desc: 'Listen to your music library', installed: true },
      { id: 'photos', name: 'Photos', icon: ICONS.photos, category: 'Creative', desc: 'Browse and organize photos', installed: true },
      { id: 'markdown', name: 'Markdown', icon: ICONS.markdown, category: 'Developer', desc: 'Write markdown with live preview', installed: true },
      { id: 'code', name: 'Code', icon: ICONS.code, category: 'Developer', desc: 'Code editor with syntax highlighting', installed: true },
      { id: 'terminal', name: 'Terminal', icon: ICONS.terminal, category: 'Developer', desc: 'Command line interface', installed: true },
      { id: 'browser', name: 'Blaze Browser', icon: ICONS.browser, category: 'Internet', desc: 'Web browser with tabs', installed: true },
      { id: 'mail', name: 'Mail', icon: ICONS.mail, category: 'Internet', desc: 'Email client', installed: true },
      { id: 'textedit', name: 'TextEdit', icon: ICONS.file, category: 'Productivity', desc: 'Plain text editor', installed: true },
      { id: 'preview', name: 'Preview', icon: ICONS.image, category: 'Creative', desc: 'Image viewer', installed: true },
      { id: 'finder', name: 'Finder', icon: ICONS.finder, category: 'System', desc: 'File manager', installed: true },
      { id: 'settings', name: 'Settings', icon: ICONS.settings, category: 'System', desc: 'System preferences', installed: true },
    ];

    // Additional installable apps (not yet in OS)
    const extraApps = [
      { id: 'maps', name: 'Maps', icon: `<svg viewBox="0 0 64 64" width="100%" height="100%"><rect width="64" height="64" rx="15" fill="#34c759"/><path d="M16 16l8-4 16 8 8-4v32l-8 4-16-8-8 4z" fill="none" stroke="#fff" stroke-width="2.5"/><path d="M24 12v32M40 20v32" stroke="#fff" stroke-width="2" opacity="0.6"/><circle cx="32" cy="28" r="4" fill="#ff453a"/></svg>`, category: 'Utilities', desc: 'Explore maps and navigation', installed: false },
      { id: 'reminders', name: 'Reminders', icon: `<svg viewBox="0 0 64 64" width="100%" height="100%"><defs><linearGradient id="g-rem" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5ac8fa"/><stop offset="1" stop-color="#007aff"/></linearGradient></defs><rect width="64" height="64" rx="15" fill="url(#g-rem)"/><circle cx="22" cy="26" r="5" fill="none" stroke="#fff" stroke-width="2.5"/><path d="M22 26l4 4" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/><path d="M16 36h20M16 42h14" stroke="#fff" stroke-width="2" opacity="0.5" stroke-linecap="round"/></svg>`, category: 'Productivity', desc: 'Stay on top of your tasks', installed: false },
      { id: 'stickies', name: 'Stickies', icon: `<svg viewBox="0 0 64 64" width="100%" height="100%"><rect width="64" height="64" rx="15" fill="#fff"/><rect x="14" y="10" width="36" height="44" rx="3" fill="#ffe27a"/><path d="M22 24h20M22 32h20M22 40h14" stroke="#c49000" stroke-width="2.5" stroke-linecap="round" opacity="0.6"/></svg>`, category: 'Productivity', desc: 'Desktop sticky notes', installed: false },
    ];

    const allApps = [...catalog, ...extraApps];
    let activeCategory = 'All';

    // Toolbar
    const toolbar = el('div', 'app-toolbar');
    toolbar.style.cssText = 'padding:0 20px';
    toolbar.innerHTML = `<div style="font-weight:700;font-size:20px;padding:12px 0">Discover</div>`;

    // Category tabs
    const categories = ['All', ...new Set(allApps.map(a => a.category))];
    const catBar = el('div');
    catBar.style.cssText = 'display:flex;gap:8px;overflow-x:auto;padding-bottom:12px';
    categories.forEach(c => {
      const tab = el('div', 'store-tab' + (c === activeCategory ? ' active' : ''));
      tab.style.cssText = `padding:6px 16px;border-radius:20px;font-size:13px;font-weight:500;cursor:default;white-space:nowrap;
        ${c === activeCategory ? 'background:var(--accent);color:#fff' : 'background:var(--input-bg);color:var(--text-dim)'}`;
      tab.textContent = c;
      tab.onclick = () => { activeCategory = c; render(); };
      catBar.appendChild(tab);
    });

    const grid = el('div');
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:16px;padding:8px 0 20px;overflow:auto;flex:1';

    body.append(toolbar, catBar, grid);

    const render = () => {
      grid.innerHTML = '';
      const filtered = activeCategory === 'All' ? allApps : allApps.filter(a => a.category === activeCategory);
      filtered.forEach(app => {
        const card = el('div', 'store-card');
        card.style.cssText = 'background:var(--input-bg);border-radius:16px;padding:16px;display:flex;gap:12px;cursor:default;transition:transform 0.15s;border:1px solid transparent';
        card.onmouseenter = () => card.style.transform = 'translateY(-2px)';
        card.onmouseleave = () => card.style.transform = '';

        const isInstalled = app.installed;
        card.innerHTML = `<div style="width:56px;height:56px;flex-shrink:0;border-radius:14px;overflow:hidden">${app.icon}</div>
          <div style="flex:1;min-width:0">
            <div style="font-weight:600;font-size:15px">${app.name}</div>
            <div style="font-size:12px;color:var(--text-dim);margin-top:2px">${app.category}</div>
            <div style="font-size:11.5px;color:var(--text-faint);margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${app.desc}</div>
          </div>
          <div class="store-btn" style="padding:6px 16px;border-radius:20px;font-size:13px;font-weight:600;cursor:default;flex-shrink:0;margin-left:8px;align-self:center;
            ${isInstalled ? 'border:1px solid var(--accent);color:var(--accent);background:transparent' : 'background:var(--accent);color:#fff;border:none'}">${isInstalled ? 'OPEN' : 'GET'}</div>`;

        const btn = $('.store-btn', card);
        btn.onclick = e => {
          e.stopPropagation();
          if (app.installed) {
            WM.open(app.id);
          } else {
            btn.textContent = '...';
            btn.style.pointerEvents = 'none';
            setTimeout(() => {
              app.installed = true;
              btn.textContent = 'OPEN';
              btn.style.color = 'var(--accent)';
              btn.style.border = '1px solid var(--accent)';
              btn.style.background = 'transparent';
              btn.style.pointerEvents = '';
              // Add to dock
              if (!Dock.items.includes(app.id)) {
                Dock.items.push(app.id);
                Dock.render();
              }
              notify('App Store', `"${app.name}" installed!`, 'appstore');
              Sound.play('notify');
            }, 800 + Math.random() * 700);
          }
        };

        grid.appendChild(card);
      });

      // Update category tabs
      catBar.querySelectorAll('.store-tab').forEach((tab, i) => {
        const c = categories[i];
        tab.style.cssText = `padding:6px 16px;border-radius:20px;font-size:13px;font-weight:500;cursor:default;white-space:nowrap;
          ${c === activeCategory ? 'background:var(--accent);color:#fff' : 'background:var(--input-bg);color:var(--text-dim)'}`;
      });
    };

    render();
  }
};

/* ============================================================
   LAUNCHPAD (full-screen app grid)
   ============================================================ */
APPS.launchpad = {
  id: 'launchpad', title: 'Launchpad', icon: ICONS.launchpad, noChrome: true, width: 9999, height: 9999,
  render(body, win) { /* handled specially in shell.js */ }
};

/* ---------- WALLPAPERS ---------- */
const WALLPAPERS = [
  { name: 'Ember', css: 'radial-gradient(circle at 30% 20%, #ff9500 0%, #ff5e3a 25%, #7a2f5e 55%, #1a1033 100%)' },
  { name: 'Midnight', css: 'linear-gradient(160deg, #1a1a3a 0%, #2d1b4e 45%, #0a0a1f 100%)' },
  { name: 'Aurora', css: 'linear-gradient(160deg, #0a2540 0%, #1f6b6b 40%, #30d158 80%, #a8e063 100%)' },
  { name: 'Sunset', css: 'linear-gradient(160deg, #ff6e7f 0%, #bf5af2 50%, #1f3a93 100%)' },
  { name: 'Ocean', css: 'linear-gradient(160deg, #0a84ff 0%, #064b8f 50%, #021a33 100%)' },
  { name: 'Graphite', css: 'linear-gradient(160deg, #3a3a3e 0%, #1c1c1e 60%, #0a0a0c 100%)' },
  { name: 'Bloom', css: 'radial-gradient(circle at 70% 30%, #fc5c7d 0%, #6a82fb 50%, #1a1033 100%)' },
  { name: 'Forest', css: 'linear-gradient(160deg, #134e5e 0%, #71b280 100%)' },
];
