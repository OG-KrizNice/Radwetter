{
  const section = $('#observation');
  const tab = $('#observationTab');
  const dateInput = $('#observationDate');
  const status = $('#observationStatus');
  const refresh = $('#captureObservation');
  const fields = ['temperature_2m', 'apparent_temperature', 'precipitation_probability',
    'precipitation', 'weather_code', 'wind_speed_10m', 'wind_gusts_10m'];
  let request = 0;

  function storeKey() { return 'rw-observation:' + key(place) + ':' + dateInput.value; }
  function snapshots() { return read(storeKey(), []); }
  function bounds() {
    const min = localDay(place);
    const maxDate = parse(min);
    maxDate.setDate(maxDate.getDate() + 15);
    dateInput.min = min;
    dateInput.max = iso(maxDate);
    if (!dateInput.value || dateInput.value < min || dateInput.value > dateInput.max) dateInput.value = min;
    $('#observationPlace').textContent = place.name;
  }
  function mean(rows, field) {
    const values = rows.map(row => row[field]).filter(Number.isFinite);
    return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
  }
  function max(rows, field) {
    const values = rows.map(row => row[field]).filter(Number.isFinite);
    return values.length ? Math.max(...values) : null;
  }
  function period(rows, name, start, end) {
    const matches = rows.filter(row => {
      const hour = Number(row.time.slice(0, 2));
      return hour >= start && hour < end;
    });
    const codes = matches.map(row => row.code).filter(Number.isFinite);
    const code = codes.length ? codes.reduce((a, b) => a + b, 0) / codes.length : null;
    const rain = matches.map(row => row.rain).filter(Number.isFinite);
    return {name, temp: mean(matches, 'temp'), rain: rain.length ? rain.reduce((sum, value) => sum + value, 0) : null,
      probability: max(matches, 'prob'), wind: max(matches, 'wind'), gust: max(matches, 'gust'),
      code: code == null ? null : codes.sort((a, b) => Math.abs(a - code) - Math.abs(b - code))[0]};
  }
  function periodsFor(snapshot) {
    const rows = snapshot?.hours || [];
    return [period(rows, 'Morgen', 6, 11), period(rows, 'Mittag', 11, 16), period(rows, 'Abend', 16, 22)];
  }
  function displayPeriods(snapshot) {
    const cards = periodsFor(snapshot).map(item => {
      const card = document.createElement('article');
      card.className = 'periodCard';
      const title = document.createElement('h3');
      title.textContent = item.name;
      const weather = document.createElement('div');
      weather.className = 'periodWeather';
      weather.insertAdjacentHTML('beforeend', weatherIcon(item.code));
      weather.append(' ' + label(item.code));
      const facts = document.createElement('p');
      facts.textContent = 'Ø ' + number(item.temp) + ' °C · Regen ' + number(item.rain, 1) +
        ' mm · Wind ' + number(item.wind) + ' km/h · Böen ' + number(item.gust) + ' km/h';
      const probability = document.createElement('small');
      probability.textContent = 'Regenwahrscheinlichkeit bis ' + number(item.probability) + ' %';
      card.append(title, weather, facts, probability);
      return card;
    });
    $('#observationPeriods').replaceChildren(...cards);
  }
  function displayHours(snapshot) {
    const body = $('#observationHours');
    const rows = (snapshot?.hours || []).map(row => {
      const tr = document.createElement('tr');
      const values = [row.time, label(row.code), number(row.temp) + ' °C',
        number(row.prob) + ' % · ' + number(row.rain, 1) + ' mm',
        number(row.wind) + ' km/h', number(row.gust) + ' km/h'];
      values.forEach((value, index) => {
        const td = document.createElement('td');
        if (index === 0) td.className = 'timeCell';
        if (index === 1) {
          td.insertAdjacentHTML('beforeend', weatherIcon(row.code));
          td.append(' ' + value);
        }
        else td.textContent = value;
        tr.append(td);
      });
      return tr;
    });
    body.replaceChildren(...rows);
  }
  function displayHistory(items) {
    const container = $('#observationHistory');
    $('#observationCount').textContent = items.length + (items.length === 1 ? ' Stand' : ' Stände');
    const prior = items.length > 1 ? items[items.length - 2] : null;
    const latest = items[items.length - 1];
    if (prior && latest) {
      const previous = periodsFor(prior);
      const changes = periodsFor(latest).map((current, index) => {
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
        return current.name + ': ' + (facts.join(', ') || 'Keine Änderung in den Vergleichswerten');
      });
      $('#observationChange').textContent = 'Seit dem vorherigen Stand · ' + changes.join(' · ');
    } else {
      $('#observationChange').textContent = items.length ? 'Beim nächsten Besuch kannst du sehen, wie sich die Prognose verändert hat.' : 'Noch keine Prognosestände gespeichert.';
    }
    container.replaceChildren(...[...items].reverse().map((snapshot, reverseIndex) => {
      const article = document.createElement('article');
      article.className = 'historyItem';
      const header = document.createElement('div');
      header.className = 'historyHeader';
      const heading = document.createElement('strong');
      heading.textContent = reverseIndex === 0 ? 'Neueste Prognose' : 'Prognosestand';
      const time = document.createElement('time');
      time.dateTime = snapshot.capturedAt;
      time.textContent = new Date(snapshot.capturedAt).toLocaleString('de-DE', {weekday:'short', day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit'});
      const detail = document.createElement('p');
      detail.textContent = label(snapshot.daily?.code) + ' · ' + number(snapshot.daily?.min) + '–' +
        number(snapshot.daily?.max) + ' °C · ' + number(snapshot.daily?.rain, 1) + ' mm Regen · Böen bis ' +
        number(snapshot.daily?.gust) + ' km/h';
      header.append(heading, time);
      article.append(header, detail);
      return article;
    }));
  }
  function render(items) {
    const latest = items[items.length - 1];
    $('#observationStamp').textContent = latest ? 'Abgerufen ' + new Date(latest.capturedAt).toLocaleString('de-DE') : '';
    $('#observationSummary').textContent = latest
      ? label(latest.daily.code) + ' · Tageshöchstwert ' + number(latest.daily.max) + ' °C · Tiefstwert ' +
        number(latest.daily.min) + ' °C · ' + number(latest.daily.rain, 1) + ' mm Niederschlag · Windspitzen ' +
        number(latest.daily.gust) + ' km/h'
      : 'Für diesen Tourtag gibt es noch keinen gespeicherten Prognosestand.';
    displayPeriods(latest);
    displayHours(latest);
    displayHistory(items);
  }
  async function capture() {
    bounds();
    const id = ++request;
    const targetDate = dateInput.value;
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
      if (id !== request) return;
      if (result.daily?.time?.[0] !== targetDate || !result.hourly?.time?.length) throw Error('Keine Prognosedaten');
      const hours = result.hourly.time.map((time, index) => ({
        time: time.slice(11, 16), temp: result.hourly.temperature_2m[index],
        feels: result.hourly.apparent_temperature[index], prob: result.hourly.precipitation_probability[index],
        rain: result.hourly.precipitation[index], code: result.hourly.weather_code[index],
        wind: result.hourly.wind_speed_10m[index], gust: result.hourly.wind_gusts_10m[index]
      }));
      const daily = Object.fromEntries([
        ['code', 'weather_code'], ['min', 'temperature_2m_min'], ['max', 'temperature_2m_max'],
        ['rain', 'precipitation_sum'], ['wind', 'wind_speed_10m_max'], ['gust', 'wind_gusts_10m_max']
      ].map(([short, field]) => [short, result.daily[field]?.[0] ?? null]));
      const items = snapshots();
      const forecastData = JSON.stringify({hours, daily});
      const previous = items[items.length - 1];
      const unchanged = previous && JSON.stringify({hours: previous.hours, daily: previous.daily}) === forecastData;
      if (!unchanged) {
        items.push({capturedAt: new Date().toISOString(), targetDate, hours, daily});
        save(storageKey, items.slice(-50));
        status.textContent = 'Prognosestand gespeichert. Komm später wieder, um die Entwicklung zu vergleichen.';
      } else {
        status.textContent = 'Seit dem letzten Stand hat sich die Prognose nicht verändert.';
      }
      render(items);
    } catch {
      if (id !== request) return;
      const items = snapshots();
      status.textContent = items.length ? 'Open-Meteo ist gerade nicht erreichbar. Deine gespeicherten Stände bleiben verfügbar.' : 'Für dieses Datum ist momentan keine Prognose abrufbar.';
      render(items);
    } finally {
      if (id === request) refresh.disabled = false;
    }
  }
  function show() {
    section.hidden = false;
    $('#overview').hidden = true;
    $('#forecast').hidden = true;
    tab.classList.add('active');
    $('#forecastTab').classList.remove('active');
    $('nav [data-home]').classList.remove('active');
    tab.setAttribute('aria-current', 'page');
    $('#forecastTab').removeAttribute('aria-current');
    $('nav [data-home]').removeAttribute('aria-current');
    $('#pageTitle').textContent = 'Beobachtung';
    bounds();
    render(snapshots());
    capture();
    window.scrollTo({top:0, behavior:'smooth'});
  }
  function hide() { section.hidden = true; tab.classList.remove('active'); tab.removeAttribute('aria-current'); }
  tab.addEventListener('click', show);
  refresh.addEventListener('click', capture);
  dateInput.addEventListener('change', () => { render(snapshots()); capture(); });
  document.addEventListener('radwetter:place', () => {
    bounds();
    render(snapshots());
    if (!section.hidden) capture();
  });
  $$('[data-home]').forEach(button => button.addEventListener('click', hide));
  $('#forecastTab').addEventListener('click', hide);
  $('nav [data-archive]').addEventListener('click', hide);
  document.addEventListener('radwetter:archive', hide);
  bounds();
  render(snapshots());
}
