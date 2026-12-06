(function () {
  "use strict";

  const legacyKeys = ["background", "surface", "raised", "line", "primary", "text", "muted", "focus", "error"];
  const keys = [...legacyKeys, "onPrimary", "statusBar", "onStatusBar", "navigationBar", "onNavigationBar"];
  const optionalKeys = ["inactiveTab", "onInactiveTab"];
  const modes = ["light", "dark", "system"];
  const defaults = {
    light: {
      background: "#e8eff5", surface: "#f9fbfd", raised: "#e5eef7", line: "#aab9c5",
      primary: "#2563eb", text: "#17283a", muted: "#40586e", focus: "#1d4ed8",
      error: "#a61b35", onPrimary: "#ffffff", statusBar: "#f9fbfd", onStatusBar: "#17283a",
      navigationBar: "#f9fbfd", onNavigationBar: "#17283a"
    },
    dark: {
      background: "#10151e", surface: "#18212e", raised: "#243143", line: "#526179",
      primary: "#2563eb", text: "#f1f5f9", muted: "#bac7d8", focus: "#fbbf24",
      error: "#fda4af", onPrimary: "#ffffff", statusBar: "#18212e", onStatusBar: "#f1f5f9",
      navigationBar: "#18212e", onNavigationBar: "#f1f5f9"
    }
  };

  function createTheme() {
    return {
      version: 1,
      mode: "system",
      palettes: { light: { ...defaults.light }, dark: { ...defaults.dark } }
    };
  }

  function readColors(value, allowed, requireAll = false) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error("Die Datei enthält keine gültige Farbpalette.");
    }
    const colors = {};
    for (const key of allowed) {
      if (!Object.hasOwn(value, key)) {
        if (requireAll) throw new Error(`Die Farbe „${key}“ fehlt.`);
        continue;
      }
      if (typeof value[key] !== "string" || !/^#[0-9a-f]{6}$/i.test(value[key])) {
        throw new Error(`Die Farbe „${key}“ muss das Format #RRGGBB haben.`);
      }
      colors[key] = value[key].toLowerCase();
    }
    if (!Object.keys(colors).length) throw new Error("Die Datei enthält keine bekannten Farben.");
    return colors;
  }

  function readGradients(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Ungültige Verläufe.");
    const result = {};
    for (const mode of ["light", "dark"]) {
      if (!Object.hasOwn(value, mode)) continue;
      const gradient = value[mode];
      if (!gradient || !Number.isInteger(gradient.angle) || gradient.angle < 0 || gradient.angle > 359 ||
          !Array.isArray(gradient.stops) || gradient.stops.length < 2 || gradient.stops.length > 5) {
        throw new Error("Der Verlauf braucht einen Winkel von 0 bis 359 Grad und zwei bis fünf Farbstopps.");
      }
      let previous = -1;
      const stops = gradient.stops.map(stop => {
        if (!stop || typeof stop.color !== "string" || !/^#[0-9a-f]{6}$/i.test(stop.color) ||
            !Number.isInteger(stop.at) || stop.at <= previous || stop.at > 100) {
          throw new Error("Die Verlaufstopps brauchen gültige Farben und aufsteigende Positionen von 0 bis 100.");
        }
        previous = stop.at;
        return { color: stop.color.toLowerCase(), at: stop.at };
      });
      if (stops[0].at !== 0 || stops.at(-1).at !== 100) throw new Error("Der Verlauf beginnt bei 0 und endet bei 100.");
      result[mode] = { angle: gradient.angle, stops };
    }
    return result;
  }

  function parseTheme(text, targetPalette = "dark") {
    const value = JSON.parse(text.replace(/^\uFEFF/, ""));
    if (value && Object.hasOwn(value, "version")) {
      if (value.version !== 1) throw new Error("Diese Theme-Version wird nicht unterstützt.");
      if (!modes.includes(value.mode)) throw new Error("Der Darstellungsmodus ist ungültig.");
      const theme = {
        version: 1,
        mode: value.mode,
        palettes: {
          light: readPalette(value.palettes?.light),
          dark: readPalette(value.palettes?.dark)
        }
      };
      if (typeof value.name === "string" && value.name.trim()) theme.name = value.name.trim().slice(0, 60);
      if (Object.hasOwn(value, "gradients")) theme.gradients = readGradients(value.gradients);
      return theme;
    }
    if (!Object.hasOwn(defaults, targetPalette)) throw new Error("Die Zielpalette ist ungültig.");
    const colors = readColors(value?.EigeneFarben ?? value, legacyKeys);
    const palette = { ...colors };
    if (colors.surface) palette.statusBar = palette.navigationBar = colors.surface;
    if (colors.text) palette.onStatusBar = palette.onNavigationBar = colors.text;
    return { targetPalette, palette };
  }

  function readPalette(input) {
    const palette = readColors(input, keys, true);
    for (const key of optionalKeys)
      if (Object.hasOwn(input, key)) palette[key] = readColors(input, [key], true)[key];
    return palette;
  }

  function restoreLibrary(text) {
    const state = JSON.parse(text);
    if (!Array.isArray(state.entries) || !Number.isInteger(state.selected)) throw new Error("Ungültige Theme-Sammlung.");
    const entries = state.entries.map(value => {
      const theme = parseTheme(JSON.stringify(value));
      if (!theme.name) throw new Error("Ein gespeichertes Theme hat keinen Namen.");
      return theme;
    });
    const selected = Math.min(Math.max(0, state.selected), entries.length - 1);
    return { entries, selected };
  }

  function legacyPalette(theme, mode) {
    const palette = theme.palettes[mode];
    return Object.fromEntries(legacyKeys.map(key => [key, palette[key]]));
  }

  function exportTheme(theme, resolvedMode) {
    return { ...theme, ...legacyPalette(theme, resolvedMode) };
  }

  function contrast(first, second) {
    function luminance(color) {
      const channels = color.slice(1).match(/../g).map(part => parseInt(part, 16) / 255);
      const [red, green, blue] = channels.map(value =>
        value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
      return red * 0.2126 + green * 0.7152 + blue * 0.0722;
    }
    const a = luminance(first);
    const b = luminance(second);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  }

  const theme = { keys, optionalKeys, createTheme, parseTheme, restoreLibrary, legacyPalette, exportTheme, contrast };
  if (typeof module === "object" && module.exports) module.exports = theme;
  else globalThis.AppTheme = theme;
})();
