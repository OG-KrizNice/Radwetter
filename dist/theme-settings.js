(() => {
  const ui = globalThis.AppTheme;
  const root = document.documentElement;
  const mode = document.querySelector('#theme');
  const list = document.querySelector('#themeLibrary');
  const file = document.querySelector('#themeFile');
  const remove = document.querySelector('#themeRemove');
  const status = document.querySelector('#themeStatus');
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const params = new URLSearchParams(location.search);
  const android = params.get('android') === '1';
  let systemDark = android && params.has('androidDark') ? params.get('androidDark') === '1' : media.matches;
  const settingKey = 'rw-theme-library:v1';
  const modeIsValid = value => ['light', 'dark', 'system'].includes(value);
  let state = { modes: 'system', entries: [], selected: null };
  let lastBars;

  function load() {
    try {
      const legacy = JSON.parse(localStorage.getItem('rw-theme'));
      if (modeIsValid(legacy)) state.modes = legacy;
      const raw = localStorage.getItem(settingKey);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (!Array.isArray(data.entries) || data.entries.length > 32 || !modeIsValid(data.modes)) return;
      const entries = data.entries.map(entry => {
        if (typeof entry.id !== 'string' || typeof entry.name !== 'string') throw Error();
        const theme = ui.parseTheme(JSON.stringify(entry.theme));
        if (theme.version !== 1) throw Error();
        return {id: entry.id, name: entry.name.slice(0, 60), theme};
      });
      state = { modes: data.modes, entries, selected: entries.some(entry => entry.id === data.selected) ? data.selected : null };
    } catch { status.textContent = 'Gespeicherte Designs konnten nicht gelesen werden.'; }
  }

  function apply() {
    const active = state.entries.find(entry => entry.id === state.selected);
    const resolved = state.modes === 'system' ? (systemDark ? 'dark' : 'light') : state.modes;
    root.dataset.theme = resolved;
    root.toggleAttribute('data-custom-theme', Boolean(active));
    const colors = active?.theme.palettes[resolved];
    for (const key of ui.keys) {
      if (colors) root.style.setProperty('--rw-' + key, colors[key]);
      else root.style.removeProperty('--rw-' + key);
    }
    const gradient = active?.theme.gradients?.[resolved];
    if (gradient) {
      root.style.setProperty('--rw-header', 'linear-gradient(' + gradient.angle + 'deg, ' +
        gradient.stops.map(stop => stop.color + ' ' + stop.at + '%').join(', ') + ')');
    } else root.style.removeProperty('--rw-header');
    const bar = colors?.statusBar || (resolved === 'dark' ? '#10241b' : '#193e30');
    document.querySelector('meta[name="theme-color"]').content = bar;
    if (android) {
      const params = new URLSearchParams({
        status: bar,
        nav: colors?.navigationBar || bar,
        darkStatusIcons: colors && ui.contrast(colors.onStatusBar, '#000000') < ui.contrast(colors.onStatusBar, '#ffffff') ? '1' : '0',
        darkNavIcons: colors && ui.contrast(colors.onNavigationBar, '#000000') < ui.contrast(colors.onNavigationBar, '#ffffff') ? '1' : '0'
      });
      const target = '/theme-bars?' + params;
      if (target !== lastBars) {
        lastBars = target;
        setTimeout(() => { if (lastBars === target) location.href = target; }, 0);
      }
    }
  }

  function render() {
    list.replaceChildren(new Option(rwT('Radwetter (Standard)'), ''));
    for (const entry of state.entries) list.append(new Option(entry.name, entry.id));
    list.value = state.selected || '';
    mode.value = state.modes;
    remove.disabled = !state.selected;
    apply();
  }

  function commit(next, label) {
    try { localStorage.setItem(settingKey, JSON.stringify(next)); }
    catch {
      status.textContent = 'Design konnte nicht gespeichert werden.';
      render();
      return;
    }
    state = next;
    render();
    status.textContent = label;
  }

  mode.addEventListener('change', () => commit({...state, modes: mode.value}, rwT('Darstellung gespeichert.')));
  list.addEventListener('change', () => {
    const entry = state.entries.find(item => item.id === list.value);
    commit({...state, selected: entry?.id || null, modes: entry?.theme.mode || 'system'}, rwT('Design ausgewählt.'));
  });
  remove.addEventListener('click', () => {
    if (!state.selected) return;
    commit({...state, entries: state.entries.filter(entry => entry.id !== state.selected),
      selected: null, modes: 'system'}, rwT('Design entfernt.'));
  });
  function showImportError(error) {
    status.textContent = rwT('Design nicht übernommen: ') +
      (error instanceof SyntaxError ? 'Ungültiges JSON.' : error.message);
  }

  function importText(nameHint, source) {
    try {
      if (state.entries.length >= 32) throw Error('Bitte entferne zuerst eines der 32 gespeicherten Designs.');
      const resolved = root.dataset.theme === 'dark' ? 'dark' : 'light';
      const parsed = ui.parseTheme(source, resolved);
      const theme = parsed.version === 1 ? parsed : ui.createTheme();
      if (parsed.version !== 1) {
        theme.mode = parsed.targetPalette;
        Object.assign(theme.palettes[parsed.targetPalette], parsed.palette);
      }
      const name = theme.name || nameHint.replace(/\.json$/i, '').trim().slice(0,60) || rwT('Importiertes Design');
      const id = Array.from(crypto.getRandomValues(new Uint32Array(2))).join('-');
      commit({...state, entries: [...state.entries, {id,name,theme}], selected: id, modes: theme.mode},
        rwT('Design hinzugefügt: ') + name);
    } catch (error) { showImportError(error); }
  }

  if (android) {
    const picker = document.createElement('button');
    picker.type = 'button';
    picker.textContent = rwT('Design-JSON auswählen');
    file.closest('label').replaceWith(picker);
    picker.addEventListener('click', () => { location.href = '/theme-import'; });
    document.addEventListener('radwetter:theme-file', ({detail}) => importText(detail[0], detail[1]));
  } else {
    file.addEventListener('change', async () => {
      const selected = file.files[0];
      file.value = '';
      if (!selected) return;
      try {
        if (selected.size > 65536) throw Error('Die Design-Datei darf höchstens 64 KiB groß sein.');
        importText(selected.name, await selected.text());
      } catch (error) { showImportError(error); }
    });
  }
  function setSystemDark(dark) {
    systemDark = dark;
    if (state.modes === 'system') apply();
  }
  if (android) {
    document.addEventListener('radwetter:system-mode', event => setSystemDark(event.detail === true));
  } else media.addEventListener('change', event => setSystemDark(event.matches));
  load();
  render();
})();