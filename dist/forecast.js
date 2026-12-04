{
  const forecast = $('#forecast');
  const forecastTab = $('#forecastTab');
  const overviewTab = $('nav [data-home]');
  const ranges = $$('[data-days]');
  const status = $('#forecastStatus');
  const retry = $('#forecastRetry');
  const fields = ['weather_code', 'temperature_2m_min', 'temperature_2m_max',
    'precipitation_sum', 'wind_speed_10m_max', 'wind_gusts_10m_max'];
  let count = 10;
  let request = 0;
  let current = null;

  function showForecast(show) {
    forecast.hidden = !show;
    $('#overview').hidden = show;
    forecastTab.classList.toggle('active', show);
    overviewTab.classList.toggle('active', !show);
    (show ? forecastTab : overviewTab).setAttribute('aria-current', 'page');
    (show ? overviewTab : forecastTab).removeAttribute('aria-current');
    $('#pageTitle').textContent = show ? 'Voraussichtlich' : 'Wetterübersicht';
  }

  function draw() {
    const days = (current?.days || []).filter(day => count === 16 || day.date > current.day);
    const cards = days.slice(0, count).map(day => {
      const card = document.createElement('article');
      card.className = 'forecastDay';
      const title = document.createElement('h2');
      title.textContent = fmtDate(day.date, {weekday:'long', day:'numeric', month:'long'});
      const condition = document.createElement('div');
      condition.className = 'forecastCondition';
      condition.innerHTML = weatherIcon(day.code);
      condition.append(' ' + label(day.code));
      const values = document.createElement('dl');
      const rows = [
        ['Min. / Max.', number(day.min) + ' / ' + number(day.max) + ' °C'],
        ['Niederschlag', number(day.rain, 1) + ' mm'],
        ['Wind max.', number(day.wind) + ' km/h'],
        ['Böen max.', number(day.gust) + ' km/h']
      ];
      for (const [name, value] of rows) {
        const dt = document.createElement('dt');
        const dd = document.createElement('dd');
        dt.textContent = name;
        dd.textContent = value;
        values.append(dt, dd);
      }
      card.append(title, condition, values);
      return card;
    });
    $('#forecastDays').replaceChildren(...cards);
  }

  async function loadForecast() {
    const id = ++request;
    const day = localDay(place);
    const cacheKey = 'rw-forecast:' + key(place);
    const stored = read(cacheKey, null);
    current = stored?.day === day ? stored : null;
    draw();
    status.textContent = current ? 'Gespeicherte Prognose · ' + current.stamp : 'Vorhersage wird geladen …';
    retry.hidden = true;
    const params = new URLSearchParams({
      latitude: place.lat, longitude: place.lon, timezone: place.tz || 'auto',
      forecast_days: '16', daily: fields.join(',')
    });
    try {
      const {daily} = await json('https://api.open-meteo.com/v1/forecast?' + params);
      if (id !== request) return;
      const days = daily.time.map((date, index) => {
        const [code, min, max, rain, wind, gust] = fields.map(field => daily[field]?.[index]);
        return {date, code, min, max, rain, wind, gust};
      }).filter(entry => entry.date >= day);
      if (!days.length) throw Error('Keine Vorhersagetage');
      current = {day, days, stamp: new Date().toLocaleString('de-DE')};
      save(cacheKey, current);
      status.textContent = 'Quelle: Open-Meteo · Modellprognose';
      draw();
    } catch {
      if (id !== request) return;
      status.textContent = current ? 'Open-Meteo · Gespeichert am ' + current.stamp
        : 'Vorhersage derzeit nicht abrufbar.';
      retry.hidden = false;
    }
  }

  forecastTab.onclick = () => { showForecast(true); loadForecast(); };
  $$('[data-home], [data-archive]').forEach(button => {
    button.addEventListener('click', () => showForecast(false), {capture:true});
  });
  document.addEventListener('radwetter:place', () => {
    if (!forecast.hidden) loadForecast();
  });
  retry.onclick = loadForecast;
  for (const button of ranges) {
    button.onclick = () => {
      count = Number(button.dataset.days);
      ranges.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      draw();
    };
  }
  showForecast(false);

  const settings = $('#settings');
  const theme = $('#theme');
  function setTheme(value) {
    document.documentElement.dataset.theme = value;
    theme.value = value;
  }
  setTheme(read('rw-theme', 'light') === 'dark' ? 'dark' : 'light');
  theme.onchange = () => { setTheme(theme.value); save('rw-theme', theme.value); };
  $('#settingsButton').onclick = () => settings.showModal();
  $('#closeSettings').onclick = () => settings.close();
}
