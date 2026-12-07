(() => {
  const ui = globalThis.AppTheme;
  const catalog = new Map((globalThis.RadwetterThemeCatalog || []).map(theme => [theme.id, theme]));
  const builtIn = {
    "palettes": {
      "light": {
        "background": "#f6f7f1",
        "surface": "#ffffff",
        "raised": "#edf1e8",
        "line": "#dce1d7",
        "primary": "#234d38",
        "text": "#203e30",
        "muted": "#586b5c",
        "focus": "#baa022",
        "error": "#a61b35",
        "onPrimary": "#ffffff",
        "statusBar": "#193e30",
        "onStatusBar": "#ffffff",
        "navigationBar": "#193e30",
        "onNavigationBar": "#ffffff",
        "inactiveTab": "#dce1d7",
        "onInactiveTab": "#8d9d7d"
      },
      "dark": {
        "background": "#101a16",
        "surface": "#192823",
        "raised": "#23362e",
        "line": "#3a5146",
        "primary": "#355d4a",
        "text": "#e7f2eb",
        "muted": "#b2c7ba",
        "focus": "#fbbf24",
        "error": "#fda4af",
        "onPrimary": "#ffffff",
        "statusBar": "#10241b",
        "onStatusBar": "#e7f2eb",
        "navigationBar": "#10241b",
        "onNavigationBar": "#e7f2eb"
      }
    },
    "gradients": {
      "light": {
        "angle": 112,
        "stops": [
          {
            "at": 0,
            "color": "#133328"
          },
          {
            "at": 62,
            "color": "#285441"
          },
          {
            "at": 100,
            "color": "#4b603b"
          }
        ]
      },
      "dark": {
        "angle": 112,
        "stops": [
          {
            "at": 0,
            "color": "#10241b"
          },
          {
            "at": 65,
            "color": "#204737"
          },
          {
            "at": 100,
            "color": "#3c5033"
          }
        ]
      }
    }
  };
  const root = document.documentElement;
  const mode = document.querySelector('#theme');
  const gradientToggle = document.querySelector('#themeGradient');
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
  let state = { modes: 'system', entries: [], selected: null, gradientsEnabled: true };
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
      const imported = entries.some(entry => entry.id === data.selected);
      const bundled = !imported && catalog.has(data.selected);
      const selected = imported || (bundled && data.modes !== 'system') ? data.selected : null;
      state = { modes: data.selected && !selected ? 'system' : data.modes, entries, selected,
        gradientsEnabled: data.gradientsEnabled !== false };
    } catch { status.textContent = 'Gespeicherte Designs konnten nicht gelesen werden.'; }
  }

  function paletteGradient(colors) {
    const accent = colors.primary === colors.surface ? colors.text : colors.primary;
    const end = [1, 3, 5].map(offset => {
      const base = parseInt(colors.surface.slice(offset, offset + 2), 16);
      const accentChannel = parseInt(accent.slice(offset, offset + 2), 16);
      return Math.round(base + (accentChannel - base) * 0.4).toString(16).padStart(2, '0');
    }).join('');
    return {angle:112, stops:[{at:0, color:colors.surface}, {at:100, color:'#' + end}]};
  }

  function apply() {
    const active = state.entries.find(entry => entry.id === state.selected);
    const resolved = state.modes === 'system' ? (systemDark ? 'dark' : 'light') : state.modes;
    root.dataset.theme = resolved;
    root.setAttribute('data-app-theme', '');
    root.toggleAttribute('data-custom-theme', Boolean(active));
    const design = active?.theme || catalog.get(state.selected) || builtIn;
    const colors = design.palettes[resolved];
    for (const key of ui.keys) root.style.setProperty('--rw-' + key, colors[key]);
    for (const key of ui.optionalKeys) {
      if (colors[key]) root.style.setProperty('--rw-' + key, colors[key]);
      else root.style.removeProperty('--rw-' + key);
    }
    const gradient = state.gradientsEnabled ? (design.gradients?.[resolved] ?? paletteGradient(colors)) : null;
    const readableInk = backgrounds => {
      const contrast = ink => Math.min(...backgrounds.map(background => ui.contrast(ink, background)));
      return contrast('#ffffff') >= contrast('#000000') ? '#ffffff' : '#000000';
    };
    root.style.setProperty('--rw-header-ink', gradient
      ? readableInk(gradient.stops.map(stop => stop.color))
      : readableInk([colors.surface]));
    root.style.setProperty('--rw-drawer-ink', readableInk([colors.surface]));
    if (gradient) {
      root.style.setProperty('--rw-header', 'linear-gradient(' + gradient.angle + 'deg, ' +
        gradient.stops.map(stop => stop.color + ' ' + stop.at + '%').join(', ') + ')');
    } else root.style.removeProperty('--rw-header');
    const bar = colors.statusBar;
    document.querySelector('meta[name="theme-color"]').content = bar;
    if (android) {
      const params = new URLSearchParams({
        status: bar,
        nav: colors.navigationBar,
        darkStatusIcons: ui.contrast(colors.onStatusBar, '#000000') < ui.contrast(colors.onStatusBar, '#ffffff') ? '1' : '0',
        darkNavIcons: ui.contrast(colors.onNavigationBar, '#000000') < ui.contrast(colors.onNavigationBar, '#ffffff') ? '1' : '0'
      });
      const target = '/theme-bars?' + params;
      if (target !== lastBars) {
        lastBars = target;
        const syncBars = () => { if (lastBars === target) location.href = target; };
        // A WebView navigation can interrupt loading the scripts that follow this one.
        if (document.readyState === 'loading') {
          document.addEventListener('DOMContentLoaded', syncBars, {once:true});
        } else {
          setTimeout(syncBars, 0);
        }
      }
    }
  }

  function render() {
    list.replaceChildren(new Option(rwT('Radwetter (Standard)'), ''));
    const palettes = document.createElement('optgroup');
    palettes.label = rwT('Farbpaletten');
    for (const theme of catalog.values()) palettes.append(new Option(theme.name, theme.id));
    if (catalog.size) list.append(palettes);
    if (state.entries.length) {
      const custom = document.createElement('optgroup');
      custom.label = rwT('Eigene Designs');
      for (const entry of state.entries) custom.append(new Option(entry.name, entry.id));
      list.append(custom);
    }
    list.value = state.selected || '';
    mode.value = state.modes;
    gradientToggle.checked = state.gradientsEnabled;
    remove.disabled = !state.entries.some(entry => entry.id === state.selected);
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

  mode.addEventListener('change', () => {
    const selected = mode.value === 'system' && catalog.has(state.selected) ? null : state.selected;
    commit({...state, modes: mode.value, selected}, rwT('Darstellung gespeichert.'));
  });
  gradientToggle.addEventListener('change', () => {
    commit({...state, gradientsEnabled: gradientToggle.checked}, rwT('Darstellung gespeichert.'));
  });
  list.addEventListener('change', () => {
    const entry = state.entries.find(item => item.id === list.value);
    const bundled = catalog.get(list.value);
    commit({...state, selected: entry?.id || bundled?.id || null,
      modes: entry?.theme.mode || bundled?.mode || 'system'}, rwT('Design ausgewählt.'));
  });
  remove.addEventListener('click', () => {
    if (!state.entries.some(entry => entry.id === state.selected)) return;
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
