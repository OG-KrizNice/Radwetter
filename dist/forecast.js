{
  const forecast = $('#forecast');
  const ranges = $$('[data-days]');
  const status = $('#forecastStatus');
  const retry = $('#forecastRetry');
  const fields = ['weather_code', 'temperature_2m_min', 'temperature_2m_max',
    'precipitation_sum', 'wind_speed_10m_max', 'wind_gusts_10m_max',
    'precipitation_probability_max', 'sunshine_duration'];
  const hourlyFields = ['weather_code', 'temperature_2m', 'apparent_temperature',
    'precipitation_probability', 'precipitation', 'wind_speed_10m', 'wind_gusts_10m'];
  const detailTimes = ['07:00', '12:00', '17:00', '22:00'];
  let count = 3;
  let request = 0;
  let current = null;

  function drawDetails(day) {
    const list = document.createElement('ul');
    list.className = 'forecastHours';
    for (const hour of day.hours || []) {
      const item = document.createElement('li');
      const time = document.createElement('strong');
      time.textContent = hour.time;
      const weather = document.createElement('span');
      weather.insertAdjacentHTML('beforeend', weatherIcon(hour.code));
      weather.append(' ' + label(hour.code) + ' · ' + number(hour.temp) + ' °C');
      const details = document.createElement('small');
      details.textContent = 'Gefühlt ' + number(hour.feels) + ' °C · Regen ' + number(hour.prob) +
        ' % / ' + number(hour.rain, 1) + ' mm · Wind ' + number(hour.wind) +
        ' km/h · Böen ' + number(hour.gust) + ' km/h';
      item.append(time, weather, details);
      list.append(item);
    }
    return list;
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
        [rwT('Niederschlag'), number(day.rain, 1) + ' mm'],
        ['Wind max.', number(day.wind) + ' km/h'],
        ['Böen max.', number(day.gust) + ' km/h']
      ];
      if (count <= 3) rows.push(
        ['Regenwahrscheinlichkeit max.', number(day.prob) + ' %'],
        ['Sonnenschein', number(day.sun == null ? null : day.sun / 3600, 1) + ' h']
      );
      for (const [name, value] of rows) {
        const dt = document.createElement('dt');
        const dd = document.createElement('dd');
        dt.textContent = name;
        dd.textContent = value;
        values.append(dt, dd);
      }
      card.append(title, condition, values);
      if (count <= 3 && day.hours?.length) card.append(drawDetails(day));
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
      forecast_days: '16', daily: fields.join(','), hourly: hourlyFields.join(',')
    });
    try {
      const {daily, hourly} = await json('https://api.open-meteo.com/v1/forecast?' + params);
      if (id !== request) return;
      const days = daily.time.map((date, index) => {
        const [code, min, max, rain, wind, gust, prob, sun] = fields.map(field => daily[field]?.[index]);
        const hours = index < 4 ? detailTimes.flatMap(time => {
          const position = hourly?.time?.indexOf(date + 'T' + time) ?? -1;
          if (position < 0) return [];
          const [code, temp, feels, prob, rain, wind, gust] = hourlyFields.map(field => hourly[field]?.[position]);
          return [{time, code, temp, feels, prob, rain, wind, gust}];
        }) : [];
        return {date, code, min, max, rain, wind, gust, prob, sun, hours};
      }).filter(entry => entry.date >= day);
      if (!days.length) throw Error('Keine Vorhersagetage');
      current = {day, days, stamp: new Date().toLocaleString(rwLocale)};
      save(cacheKey, current);
      status.textContent = 'Quelle: Open-Meteo · Modellprognose';
      draw();
    } catch {
      if (id !== request) return;
      status.textContent = current ? 'Open-Meteo · Gespeichert am ' + current.stamp
        : rwT('Vorhersage derzeit nicht abrufbar.');
      retry.hidden = false;
    }
  }

  document.addEventListener('radwetter:page', ({detail}) => {
    if (detail === 'forecast') loadForecast();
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

  const settings = $('#settings');
  $('#settingsButton').onclick = () => settings.showModal();
  if (new URLSearchParams(location.search).get('android') === '1') {
    $('#widgetSetting').hidden = false;
    $('#setWidgetPlace').onclick = () => {
      const locationParams = new URLSearchParams({
        name: place.name, lat: place.lat, lon: place.lon, tz: place.tz || 'Europe/Berlin'
      });
      location.href = '/widget-place?' + locationParams;
    };
  }
  $('#closeSettings').onclick = () => settings.close();
}
