{
  const section = $('#radar');
  const map = $('#radarMap');
  const timeline = $('#radarTimeline');
  const play = $('#radarPlay');
  const retry = $('#radarRetry');
  const progress = $('#radarProgress');
  const status = $('#radarStatus');
  const zoomSelect = $('#radarZoom');
  const radarZoom = 7;
  const viewWidth = 2.5;
  let frames = [], index = 0, request = 0, timer, playing = false;

  function layer() {
    const element = document.createElement('div');
    element.className = 'radarTiles';
    return element;
  }

  function loadTile(element, url, left, top, size) {
    return new Promise(resolve => {
      const tile = new Image();
      const timeout = setTimeout(() => finish(false), 9000);
      function finish(ok) {
        clearTimeout(timeout);
        tile.onload = tile.onerror = null;
        if (!ok) tile.remove();
        resolve(ok);
      }
      tile.alt = '';
      tile.style.left = left + '%';
      tile.style.top = top + '%';
      tile.style.width = tile.style.height = size + '%';
      tile.onload = () => finish(true);
      tile.onerror = () => finish(false);
      tile.src = url;
      element.append(tile);
    });
  }

  function loadLayer(element, zoom, center, url) {
    const world = 2 ** zoom;
    const span = center.width * world;
    const left = center.x * world - span / 2;
    const top = center.top * world;
    const pending = [];
    for (let y = Math.floor(top); y < Math.ceil(top + span); y++) {
      for (let x = Math.floor(left); x < Math.ceil(left + span); x++) {
        const coordinate = zoom + '/' + ((x + world) % world) + '/' + y;
        pending.push(loadTile(element, url(coordinate), (x - left) / span * 100,
          (y - top) / span * 100, 100 / span));
      }
    }
    return Promise.all(pending);
  }

  function drawFrame(next) {
    frames[index].element.hidden = true;
    index = next;
    frames[index].element.hidden = false;
    progress.value = index;
    progress.setAttribute('aria-valuetext', frames[index].label + ' Uhr Ortszeit');
    $('#radarTime').textContent = frames[index].label + ' Uhr ┬À Ortszeit';
  }

  function schedule() {
    clearTimeout(timer);
    if (!playing || section.hidden || document.hidden || frames.length < 2) return;
    timer = setTimeout(() => {
      if (section.hidden) return;
      drawFrame((index + 1) % frames.length);
      schedule();
    }, index === frames.length - 1 ? 1400 : 550);
  }

  function setPlaying(value) {
    playing = value;
    play.textContent = playing ? rwT('Pause') : rwT('Abspielen');
    schedule();
  }

  async function loadRadar() {
    const id = ++request;
    setPlaying(false);
    frames = [];
    index = 0;
    progress.disabled = true;
    const mapZoom = Number(zoomSelect.value);
    const currentPlace = place;
    const timeZone = currentPlace.tz || 'Europe/Berlin';
    const day = localDay(currentPlace);
    const dateFormat = new Intl.DateTimeFormat('sv-SE', {timeZone, year:'numeric', month:'2-digit', day:'2-digit'});
    const timeFormat = new Intl.DateTimeFormat(rwLocale, {timeZone, hour:'2-digit', minute:'2-digit'});
    map.hidden = timeline.hidden = retry.hidden = true;
    status.textContent = 'Radardaten f├╝r heute werden geladen ÔÇª';
    try {
      const data = await json('https://api.rainviewer.com/public/weather-maps.json');
      if (id !== request || section.hidden) return;
      const host = new URL(data.host).origin;
      if (host !== 'https://tilecache.rainviewer.com') throw Error('Unbekannter Radarserver');
      const available = data.radar.past.filter(frame => Number.isFinite(frame.time) &&
        dateFormat.format(frame.time * 1000) === day && /^\/v2\/radar\/[\w-]+$/.test(frame.path))
        .sort((a, b) => a.time - b.time);
      if (!available.length) {
        status.textContent = 'F├╝r heute sind noch keine Radarbilder verf├╝gbar.';
        retry.hidden = false;
        return;
      }

      const latitude = Math.max(-85.0511, Math.min(85.0511, currentPlace.lat)) * Math.PI / 180;
      const center = {x:(currentPlace.lon + 180) / 360, y:(1 - Math.asinh(Math.tan(latitude)) / Math.PI) / 2};
      const span = viewWidth / 2 ** mapZoom;
      center.width = span;
      center.top = Math.max(0, Math.min(1 - span, center.y - span / 2));
      const base = layer();
      const coverage = layer();
      coverage.classList.add('radarCoverage');
      const baseTiles = loadLayer(base, mapZoom, center, coord => 'https://tile.openstreetmap.org/' + coord + '.png');
      const coverageTiles = loadLayer(coverage, radarZoom, center, coord => host + '/v2/coverage/0/512/' + coord + '/0/0_0.png');
      const radarFrames = available.map(async frame => {
        const element = layer();
        element.classList.add('radarRain');
        element.hidden = true;
        const tiles = await loadLayer(element, radarZoom, center, coord => host + frame.path + '/512/' + coord + '/2/1_1.png');
        return {element, label:timeFormat.format(frame.time * 1000), tiles};
      });
      const [baseResults, coverageResults, loaded] = await Promise.all([baseTiles, coverageTiles, Promise.all(radarFrames)]);
      if (id !== request || section.hidden) return;

      const marker = document.createElement('span');
      marker.className = 'radarMarker';
      marker.style.left = '50%';
      marker.style.top = (center.y - center.top) / span * 100 + '%';
      marker.title = currentPlace.name;
      frames = loaded.filter(frame => frame.tiles.every(Boolean));
      map.setAttribute('role', 'img');
      map.setAttribute('aria-label', 'Niederschlagsradar um ' + currentPlace.name);
      map.replaceChildren(base, coverage, ...frames.map(frame => frame.element), marker);
      map.hidden = !baseResults.some(Boolean) && !frames.length;
      const missing = frames.length !== available.length || !baseResults.every(Boolean) || !coverageResults.every(Boolean);
      status.textContent = !frames.length ? rwT('Radardaten sind derzeit nicht erreichbar.')
        : missing ? 'Teile der Karte oder Radardaten fehlen.' : '';
      retry.hidden = !missing;
      if (!frames.length) return;
      timeline.hidden = false;
      play.disabled = frames.length < 2;
      progress.max = frames.length - 1;
      progress.disabled = frames.length < 2;
      $('#radarStart').textContent = frames[0].label;
      $('#radarEnd').textContent = frames.at(-1).label;
      drawFrame(0);
      setPlaying(frames.length > 1);
    } catch {
      if (id !== request) return;
      status.textContent = rwT('Regenradar derzeit nicht erreichbar.');
      retry.hidden = false;
    }
  }

  $('#radarTab').onclick = () => {
    showPage('radar');
    loadRadar();
    window.scrollTo({top:0, behavior:'smooth'});
  };
  retry.onclick = loadRadar;
  zoomSelect.onchange = loadRadar;
  play.onclick = () => setPlaying(!playing);
  progress.addEventListener('pointerdown', () => setPlaying(false));
  progress.addEventListener('input', () => {
    if (progress.disabled) return;
    setPlaying(false);
    drawFrame(progress.valueAsNumber);
  });
  document.addEventListener('visibilitychange', schedule);
  document.addEventListener('radwetter:place', () => {
    if (!section.hidden) loadRadar();
  });
}
