{
  const section = $('#observation');
  const dateInput = $('#observationDate');
  const status = $('#observationStatus');
  const refresh = $('#captureObservation');
  const fields = ['temperature_2m', 'apparent_temperature', 'precipitation_probability',
    'precipitation', 'weather_code', 'wind_speed_10m', 'wind_gusts_10m'];
  const comparisonTimes = ['07:00', '12:00', '17:00', '22:00'];
  const comparisonLabels = ['Morgen', 'Mittag', 'Nachmittag', 'Abend'];
  const comparisonViews = $$('[data-observation-view]');
  let request = 0;
  let preview;

  function storeKey() { return 'rw-observation:' + key(place) + ':' + dateInput.value; }
  function snapshots() { return read(storeKey(), []); }
  function writeSnapshots(storageKey, items) {
    try {
      if (items.length) localStorage.setItem(storageKey, JSON.stringify(items));
      else localStorage.removeItem(storageKey);
      return true;
    } catch { return false; }
  }
  function bounds() {
    const min = localDay(place);
    const maxDate = parse(min);
    maxDate.setDate(maxDate.getDate() + 15);
    dateInput.min = min;
    dateInput.max = iso(maxDate);
    if (!dateInput.value || dateInput.value < min || dateInput.value > dateInput.max) dateInput.value = min;
    $('#observationPlace').textContent = place.name;
  }
  function comparisonHours(snapshot) {
    return comparisonTimes.map(time => {
      const row = snapshot?.hours?.find(item => item.time === time);
      return {
        time, temp: row?.temp ?? null, feels: row?.feels ?? null, prob: row?.prob ?? null,
        rain: row?.rain ?? null, code: row?.code ?? null, wind: row?.wind ?? null, gust: row?.gust ?? null
      };
    });
  }
  function hourlyFacts(row) {
    return number(row.temp) + ' °C · Regen ' + number(row.rain, 1) + ' mm · Wind ' +
      number(row.wind) + ' km/h · Böen ' + number(row.gust) + ' km/h';
  }
  function capturedLabel(date) {
    return new Date(date).toLocaleString(rwLocale, {
      timeZone: place.tz || 'Europe/Berlin',
      day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit'
    });
  }
  function comparisonTable(entries) {
    const wrapper = document.createElement('div');
    wrapper.className = 'compareTable observationCompareTable';
    const table = document.createElement('table');
    const heading = table.createTHead().insertRow();
    for (const name of ['Abgerufen am', 'Wetter', 'Temperatur', 'Gefühlt', 'Regen', 'Regenrisiko', 'Wind', 'Böen']) {
      const cell = document.createElement('th');
      cell.scope = 'col';
      cell.textContent = rwT(name);
      heading.append(cell);
    }
    const body = table.createTBody();
    for (const {capturedAt, row} of entries) {
      const cells = body.insertRow();
      for (const value of [capturedLabel(capturedAt), label(row.code), number(row.temp, 1) + ' °C',
        number(row.feels, 1) + ' °C', number(row.rain, 1) + ' mm', number(row.prob) + ' %',
        number(row.wind) + ' km/h', number(row.gust) + ' km/h']) cells.insertCell().textContent = value;
    }
    wrapper.append(table);
    return wrapper;
  }
  function temperatureChart(entries, limits) {
    const figure = document.createElement('figure');
    figure.className = 'observationChart';
    const values = entries.map(({row}) => row.temp);
    if (!values.some(Number.isFinite)) {
      figure.textContent = 'Keine Temperaturwerte gespeichert.';
      return figure;
    }
    const [min, max] = limits;
    const x = index => values.length === 1 ? 330 : 62 + index * 570 / (values.length - 1);
    const y = value => 132 - (value - min) * 112 / (max - min);
    const svgTag = (name, attrs = {}) => {
      const element = document.createElementNS('http://www.w3.org/2000/svg', name);
      for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, value);
      return element;
    };
    const svg = svgTag('svg', {viewBox:'0 0 650 150', role:'img',
      'aria-label': 'Temperatur je Prognosestand: ' + entries.map(({capturedAt, row}) =>
        capturedLabel(capturedAt) + ': ' + (Number.isFinite(row.temp) ? number(row.temp, 1) + ' °C' : 'keine Angabe')).join('; ')});
    for (const value of [min, (min + max) / 2, max]) {
      svg.append(svgTag('line', {x1:62, x2:632, y1:y(value), y2:y(value), class:'chartGrid'}));
      const tick = svgTag('text', {x:52, y:y(value) + 4, 'text-anchor':'end'});
      tick.textContent = number(value, 1) + ' °C';
      svg.append(tick);
    }
    let path = '', next = 'M';
    for (let i = 0; i < values.length; i++) {
      const value = values[i];
      if (!Number.isFinite(value)) {
        next = 'M';
        continue;
      }
      path += next + x(i) + ' ' + y(value) + ' ';
      next = 'L';
    }
    svg.append(svgTag('path', {d:path, class:'chartSeries'}));
    values.forEach((value, i) => {
      if (!Number.isFinite(value)) return;
      const dot = svgTag('circle', {cx:x(i), cy:y(value), r:4, class:'chartPoint'});
      const title = svgTag('title');
      title.textContent = capturedLabel(entries[i].capturedAt) + ' · ' + number(value, 1) + ' °C';
      dot.append(title);
      svg.append(dot);
    });
    const dates = document.createElement('figcaption');
    dates.textContent = 'Abruf: ' + (values.length === 1 ? capturedLabel(entries[0].capturedAt)
      : capturedLabel(entries[0].capturedAt) + ' → ' + capturedLabel(entries.at(-1).capturedAt));
    figure.append(svg, dates);
    return figure;
  }
  function displayComparison(items) {
    const comparison = $('#observationComparison');
    comparison.hidden = items.length === 0;
    if (!items.length) return;
    $('#observationComparisonTitle').textContent = 'Prognosestände für ' + fmtDate(dateInput.value, {dateStyle:'long'});
    const chronological = [...items].sort((a, b) => Date.parse(a.capturedAt) - Date.parse(b.capturedAt))
      .map(snapshot => ({capturedAt:snapshot.capturedAt, hours:comparisonHours(snapshot)}));
    const temperatures = chronological.flatMap(snapshot => snapshot.hours.map(row => row.temp)).filter(Number.isFinite);
    const min = temperatures.length ? Math.floor(Math.min(...temperatures)) : 0;
    const max = temperatures.length ? Math.max(min + 1, Math.ceil(Math.max(...temperatures))) : 1;
    const chart = comparisonViews.some(button => button.dataset.observationView === 'chart' && button.getAttribute('aria-pressed') === 'true');
    const groups = comparisonTimes.map((time, index) => {
      const group = document.createElement('section');
      group.className = 'observationCompareGroup';
      const title = document.createElement('h3');
      title.textContent = comparisonLabels[index] + ' (' + time + ')';
      const entries = chronological.map(snapshot => ({capturedAt:snapshot.capturedAt, row:snapshot.hours[index]}));
      group.append(title, chart ? temperatureChart(entries, [min, max]) : comparisonTable(entries));
      return group;
    });
    $('#observationGroups').replaceChildren(...groups);
  }
  function displayPeriods(snapshot) {
    const cards = snapshot ? comparisonHours(snapshot).map(row => {
      const card = document.createElement('article');
      card.className = 'periodCard';
      const title = document.createElement('h3');
      title.textContent = row.time + ' Uhr';
      const weather = document.createElement('div');
      weather.className = 'periodWeather';
      weather.insertAdjacentHTML('beforeend', weatherIcon(row.code));
      weather.append(' ' + label(row.code));
      const facts = document.createElement('p');
      facts.textContent = hourlyFacts(row);
      const probability = document.createElement('small');
      probability.textContent = 'Regenwahrscheinlichkeit ' + number(row.prob) + ' %';
      card.append(title, weather, facts, probability);
      return card;
    }) : [];
    $('#observationPeriods').replaceChildren(...cards);
  }
  function displayHistory(items) {
    const container = $('#observationHistory');
    $('#observationCount').textContent = items.length + (items.length === 1 ? ' Stand' : ' Stände');
    const prior = items.length > 1 ? items[items.length - 2] : null;
    const latest = items[items.length - 1];
    if (prior && latest) {
      const previous = comparisonHours(prior);
      const changes = comparisonHours(latest).map((current, index) => {
        const old = previous[index];
        const facts = [];
        for (const [field, unit] of [['temp', '°C'], ['rain', 'mm Regen'], ['gust', 'km/h Böen']]) {
          if (!Number.isFinite(current[field]) || !Number.isFinite(old[field])) continue;
          const delta = Math.round((current[field] - old[field]) * 10) / 10;
          if (delta) facts.push((delta > 0 ? '+' : '') + number(delta, 1) + ' ' + unit);
        }
        if (old.code != null && current.code != null && label(old.code) !== label(current.code)) {
          facts.push(label(old.code) + ' → ' + label(current.code));
        }
        return current.time + ' Uhr: ' + (facts.join(', ') || 'Keine Änderung in den Vergleichswerten');
      });
      $('#observationChange').textContent = 'Seit dem vorherigen Stand · ' + changes.join(' · ');
    } else {
      $('#observationChange').textContent = items.length ? 'Speichere später einen weiteren Stand, um Änderungen zu vergleichen.' : 'Noch keine Prognosestände gespeichert.';
    }
    container.replaceChildren(...[...items].reverse().map((snapshot, reverseIndex) => {
      const article = document.createElement('article');
      article.className = 'historyItem';
      const header = document.createElement('div');
      header.className = 'historyHeader';
      const heading = document.createElement('strong');
      const target = fmtDate(snapshot.targetDate || dateInput.value, {dateStyle:'long'});
      heading.textContent = (reverseIndex === 0 ? 'Neueste Prognose für ' : 'Prognose für ') + target;
      const time = document.createElement('time');
      time.dateTime = snapshot.capturedAt;
      time.textContent = 'Abgerufen am ' + capturedLabel(snapshot.capturedAt);
      const detail = document.createElement('p');
      detail.textContent = label(snapshot.daily?.code) + ' · ' + number(snapshot.daily?.min) + '–' +
        number(snapshot.daily?.max) + ' °C · ' + number(snapshot.daily?.rain, 1) + ' mm Regen · Böen bis ' +
        number(snapshot.daily?.gust) + ' km/h';
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'historyDelete';
      remove.textContent = rwT('Löschen');
      remove.setAttribute('aria-label', rwT('Prognosestand löschen') + ' · ' + time.textContent);
      const storageKey = storeKey();
      remove.addEventListener('click', () => {
        if (storageKey !== storeKey()) return;
        const remaining = snapshots();
        const index = remaining.findIndex(item => item.capturedAt === snapshot.capturedAt);
        if (index < 0) return;
        remaining.splice(index, 1);
        if (writeSnapshots(storageKey, remaining)) {
          renderObservation(remaining);
          status.textContent = rwT('Prognosestand gelöscht.');
        } else status.textContent = rwT('Prognosestand konnte nicht gelöscht werden.');
      });
      header.append(heading, time, remove);
      const hours = document.createElement('ul');
      hours.className = 'observationHistoryHours';
      for (const row of comparisonHours(snapshot)) {
        const item = document.createElement('li');
        const timeLabel = document.createElement('strong');
        timeLabel.textContent = row.time + ' Uhr';
        item.append(timeLabel, ' · ' + label(row.code) + ' · ' + hourlyFacts(row) + ' · ' +
          number(row.prob) + ' % Regenwahrscheinlichkeit');
        hours.append(item);
      }
      article.append(header, detail, hours);
      return article;
    }));
  }
  function renderObservation(items) {
    const latest = preview?.storageKey === storeKey() ? preview.snapshot : items[items.length - 1];
    $('#observationStamp').textContent = latest ? 'Abgerufen am ' + capturedLabel(latest.capturedAt) : '';
    const tourDate = dateInput.value ? fmtDate(dateInput.value, {dateStyle:'long'}) : '';
    $('#observationSummary').textContent = latest
      ? tourDate + ' · ' + label(latest.daily?.code) + ' · Tageshöchstwert ' + number(latest.daily?.max) + ' °C · Tiefstwert ' +
        number(latest.daily?.min) + ' °C · ' + number(latest.daily?.rain, 1) + ' mm Niederschlag · Windspitzen ' +
        number(latest.daily?.gust) + ' km/h'
      : tourDate ? tourDate + ' · Für diesen Tourtag liegt noch keine Prognose vor.' : 'Bitte wähle ein Tourdatum.';
    displayPeriods(latest);
    displayHistory(items);
    displayComparison(items);
  }
  async function capture(shouldSave = false) {
    const id = ++request;
    const targetDate = dateInput.value;
    if (!targetDate || !dateInput.validity.valid) {
      refresh.disabled = false;
      status.textContent = 'Bitte wähle ein gültiges Tourdatum.';
      return;
    }
    const storageKey = storeKey();
    refresh.disabled = true;
    status.textContent = 'Prognose wird abgerufen …';
    const params = new URLSearchParams({
      latitude: place.lat, longitude: place.lon, timezone: place.tz || 'auto',
      start_date: targetDate, end_date: targetDate,
      daily: 'weather_code,temperature_2m_min,temperature_2m_max,precipitation_sum,wind_speed_10m_max,wind_gusts_10m_max',
      hourly: fields.join(',')
    });
    try {
      const result = await json('https://api.open-meteo.com/v1/forecast?' + params);
      if (id !== request || storageKey !== storeKey()) return;
      const dayIndex = result.daily?.time?.indexOf(targetDate) ?? -1;
      const hourly = result.hourly;
      if (dayIndex < 0 || !comparisonTimes.some(time => hourly?.time?.includes(targetDate + 'T' + time))) {
        throw Error('Keine Prognosedaten für den Tourtag');
      }
      const hours = comparisonHours({hours: comparisonTimes.map(time => {
        const index = hourly.time.indexOf(targetDate + 'T' + time);
        return {time, temp: hourly.temperature_2m?.[index], feels: hourly.apparent_temperature?.[index],
          prob: hourly.precipitation_probability?.[index], rain: hourly.precipitation?.[index],
          code: hourly.weather_code?.[index], wind: hourly.wind_speed_10m?.[index], gust: hourly.wind_gusts_10m?.[index]};
      })});
      const daily = Object.fromEntries([
        ['code', 'weather_code'], ['min', 'temperature_2m_min'], ['max', 'temperature_2m_max'],
        ['rain', 'precipitation_sum'], ['wind', 'wind_speed_10m_max'], ['gust', 'wind_gusts_10m_max']
      ].map(([short, field]) => [short, result.daily[field]?.[dayIndex] ?? null]));
      const items = snapshots();
      const snapshot = {capturedAt: new Date().toISOString(), targetDate, hours, daily};
      preview = {storageKey, snapshot};
      if (!shouldSave) {
        status.textContent = 'Aktuelle Prognose geladen.';
      } else {
        const previous = items.at(-1);
        const unchanged = previous && JSON.stringify({hours: comparisonHours(previous), daily: previous.daily})
          === JSON.stringify({hours, daily});
        if (unchanged) {
          status.textContent = 'Seit dem letzten Stand hat sich die Prognose nicht verändert.';
        } else {
          const next = [...items, snapshot].slice(-50);
          if (writeSnapshots(storageKey, next)) {
            status.textContent = 'Prognose für ' + fmtDate(targetDate, {dateStyle:'long'}) + ' gespeichert.';
            renderObservation(next);
            return;
          }
          status.textContent = 'Prognosestand konnte nicht gespeichert werden.';
        }
      }
      renderObservation(items);
    } catch {
      if (id !== request || storageKey !== storeKey()) return;
      const items = snapshots();
      status.textContent = items.length ? 'Open-Meteo ist gerade nicht erreichbar. Deine gespeicherten Stände bleiben verfügbar.' : 'Für dieses Datum ist momentan keine Prognose abrufbar.';
      renderObservation(items);
    } finally {
      if (id === request) refresh.disabled = false;
    }
  }
  document.addEventListener('radwetter:page', ({detail}) => {
    if (detail !== 'observation') return;
    bounds();
    renderObservation(snapshots());
    capture();
  });
  refresh.addEventListener('click', () => capture(true));
  for (const button of comparisonViews) button.addEventListener('click', () => {
    for (const view of comparisonViews) view.setAttribute('aria-pressed', String(view === button));
    displayComparison(snapshots());
  });
  dateInput.addEventListener('change', () => { renderObservation(snapshots()); capture(); });
  document.addEventListener('radwetter:place', () => {
    bounds();
    renderObservation(snapshots());
    if (!section.hidden) capture();
  });
  bounds();
  renderObservation(snapshots());
}
