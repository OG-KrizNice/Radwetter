const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const paths={pin:'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v5m10-5v5M3 11h18"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',wind:'<path d="M3 8h11c5 0 4-7 0-5M2 12h16c6 0 5 8 1 6M4 16h6c4 0 3 6 0 5"/>',drop:'<path d="M12 2S5 10 5 15a7 7 0 0 0 14 0c0-5-7-13-7-13Z"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',gust:'<path d="M3 6h12l-3-3m3 3-3 3M5 12h16l-3-3m3 3-3 3M2 18h12l-3-3m3 3-3 3"/>',chevron:'<path d="m6 9 6 6 6-6"/>'};
paths.bike = '<g transform="scale(.75)"><path d="M1.45,18.9 a4.65,4.65 0,1 0,9.3,0 a4.65,4.65 0,1 0,-9.3,0 M21.25,18.9 a4.65,4.65 0,1 0,9.3,0 a4.65,4.65 0,1 0,-9.3,0 M6.1,18.9 L10.7,11.9 L13.7,18 L6.1,18.9 M10.7,11.9 L20.3,8.5 L13.7,18 M10.7,11.9 L9.1,8.4 L6.6,8.4 L10.6,8.4 M13.7,18 L15.1,20 L17.2,20 M19.3,7.3 L25.9,18.9 M21.5,7 L27,16.9 M19.3,7.3 L21.5,7 M20.9,10.2 L23.1,9.9 M20.5,8.4 L18.7,5.3 L23.8,4"/></g>';
paths.settings = '<path d="m9.5 3-.5 2-1.5.9-2-.6-2 3.5L5 10.3v1.8l-1.5 1.5 2 3.5 2-.6 1.5.9.5 2h4l.5-2 1.5-.9 2 .6 2-3.5L18 12.1v-1.8l1.5-1.5-2-3.5-2 .6-1.5-.9-.5-2z" transform="translate(.5 .8)"/>' +
  '<circle cx="12" cy="12" r="2.8"/>';
paths.menu = '<path d="M4 6h16M4 12h16M4 18h16"/>';
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+paths[k]+'</svg>';
$$('[data-i]').forEach(e=>e.innerHTML=icon(e.dataset.i));
const seeds=[['Freiburg im Breisgau','Baden-Württemberg','Deutschland',47.996,7.85],['München','Bayern','Deutschland',48.137,11.576],['Berlin','Berlin','Deutschland',52.52,13.405],['Hamburg','Hamburg','Deutschland',53.55,9.99],['Innsbruck','Tirol','Österreich',47.27,11.40],['Zürich','Zürich','Schweiz',47.38,8.54],['Köln','Nordrhein-Westfalen','Deutschland',50.94,6.96]].map(([name,region,country,lat,lon])=>({name,region,country,lat,lon,tz:'Europe/Berlin'}));
function read(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
const key=p=>p.lat+','+p.lon;
const defaultPlace={name:'Wolfsburg',region:'Niedersachsen',country:'Deutschland',lat:52.4245,lon:10.781,tz:'Europe/Berlin'};
seeds.unshift(defaultPlace);
let places=read('rw-places',[defaultPlace]),place=places.find(p=>key(p)===read('rw-selected',''))||places[0]||defaultPlace;
function localDay(p){return new Intl.DateTimeFormat('sv-SE',{timeZone:p.tz||'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())}
const parse=s=>new Date(s+'T12:00:00'), iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
let today=localDay(place),selected=today,month=parse(today),seq=0;
function earliest(){let d=parse(today);d.setFullYear(d.getFullYear()-10);return iso(d)}
function fmtDate(d,opts){return parse(d).toLocaleDateString(rwLocale,opts)}
function calendar(){const m=month.getMonth(),y=month.getFullYear(),first=new Date(y,m,1),last=new Date(y,m+1,0),min=earliest();
$('#month').innerHTML=Array.from({length:12},(_,i)=>'<option value="'+i+'" '+(i===m?'selected ':'')+(iso(new Date(y,i+1,0))<min||iso(new Date(y,i,1))>today?'disabled':'')+'>'+new Date(y,i,1).toLocaleString(rwLocale,{month:'long'})+'</option>').join('');
$('#year').innerHTML=Array.from({length:11},(_,i)=>Number(today.slice(0,4))-i).map(n=>'<option '+(n===y?'selected':'')+'>'+n+'</option>').join('');
$('#prev').disabled=iso(first)<=min;$('#next').disabled=iso(last)>=today;
let html=Array.from({length:7},(_,i)=>new Date(2024,0,1+i).toLocaleDateString(rwLocale,{weekday:'short'})).map(x=>'<b>'+x+'</b>').join('')+'<span></span>'.repeat((first.getDay()+6)%7);
for(let n=1;n<=last.getDate();n++){let date=iso(new Date(y,m,n));html+='<button data-day="'+date+'" aria-label="'+fmtDate(date,{dateStyle:'long'})+'" class="'+(date===selected?'selected':'')+'" '+(date>today||date<min?'disabled':'')+'>'+n+'</button>'}$('#calendar').innerHTML=html}
function choose(d, fromArchive=false){
  selected=d;month=parse(d);calendar();load();
  if(!$('#comparison').hidden){
    loadComparison();
    if(fromArchive){$('#comparison').scrollIntoView();return}
  }
  window.scrollTo({top:0,behavior:'smooth'})
}
$('#calendar').onclick=e=>{if(e.target.dataset.day)choose(e.target.dataset.day,true)};
$('#prev').onclick=()=>{month=new Date(month.getFullYear(),month.getMonth()-1,1);calendar()};$('#next').onclick=()=>{month=new Date(month.getFullYear(),month.getMonth()+1,1);calendar()};$('#today').onclick=()=>choose(today,true);
$('#month').onchange=$('#year').onchange=()=>{let d=iso(new Date(+$('#year').value,+$('#month').value,1));month=parse(d<earliest()?earliest():d>today?today:d);calendar()};
const currentFields='temperature_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m';
async function json(url){
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const response = await fetch(url, {signal: controller.signal});
    if (!response.ok) throw Error('HTTP ' + response.status);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}
function label(c){if(c==null)return rwT('Keine Angabe');if(c===0)return rwT('Klar');if(c===1)return rwT('Meist sonnig');if(c===2)return rwT('Leicht bewölkt');if(c===3)return rwT('Bedeckt');if(c<50)return rwT('Neblig');if(c<60)return rwT('Nieselregen');if(c<70)return rwT('Regen');if(c<80)return rwT('Schneefall');if(c<83)return rwT('Regenschauer');if(c<90)return rwT('Schneeschauer');return rwT('Gewitter')}
function weatherIcon(code){if(code==null)return '–';const sunny=code<=2,cloud=code>=2;return '<span class="wx"><svg viewBox="0 0 36 32" aria-hidden="true">'+(sunny?'<g transform="translate('+(cloud?'10 0':'6 3')+')" stroke="#dcaa32" stroke-width="1.7"><circle cx="12" cy="12" r="6" fill="#f3c64f"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4"/></g>':'')+(cloud?'<path d="M7 25a5 5 0 1 1 1-10 7 7 0 0 1 13-1 5.5 5.5 0 1 1 1 11Z" fill="#e1e9e9" stroke="#90a5a3"/>':'')+(code>=50?'<path d="m10 27-1 3m8-3-1 3m8-3-1 3" stroke="#5d9bb4"/>':'')+'</svg></span>'}
const number=(n,d=0)=>n==null?'–':Number(n).toLocaleString(rwLocale,{maximumFractionDigits:d});
const sample={temp:18,feels:18,code:2,min:11,max:21,wind:12,dir:225,rain:0,sun:6.5,gust:22,hours:[11,13,16,18,21,20,17,14].map((t,i)=>({time:('0'+(6+2*i)).slice(-2)+':00',temp:t,code:[2,2,1,0,0,2,2,3][i],rain:0}))};
function render(data,status,source){const d=data||{},now=selected===today;
const code=d.code;
$('.hero').dataset.weather=now&&code!=null&&status!=='Beispieldaten'&&status!=='Beispielansicht'
  ? code<=1?'sunny':code<=48?'cloudy':(code>=71&&code<=77)||code===85||code===86?'snow':'rain'
  : '';
$('#city').textContent=place.name;$('#region').textContent=[place.region,place.country].filter(Boolean).join(', ');$('#day').innerHTML=icon('calendar')+(now?'Heute, ':'')+fmtDate(selected,{weekday:'long',day:'numeric',month:'long',year:'numeric'});$('#temp').textContent=number(d.temp)+'°';$('#condition').innerHTML=weatherIcon(d.code)+' '+(data?label(d.code):rwT('Keine Wetterdaten'));$('#feels').textContent=now&&d.currentAvailable!==false?rwT('Gefühlt')+' '+number(d.feels)+'°':rwT('Tagesmittel');$('#extremes').innerHTML='<span>↑ '+number(d.max)+'°</span><span>↓ '+number(d.min)+'°</span>';$('#status').textContent=status;$('#hourDay').textContent=now?rwT('Heute'):fmtDate(selected,{day:'2-digit',month:'2-digit'});$('#source').textContent=source;
const compass=['N','NO','O','SO','S','SW','W','NW'];
$('#metrics').innerHTML=[['wind',rwT('Wind'),number(d.wind),'km/h',d.dir!=null?'Aus '+compass[Math.round(d.dir/45)%8]+(now?'':' · Tagesmaximum'):rwT('Windgeschwindigkeit')],['drop',rwT('Niederschlag'),number(d.rain,1),'mm',rwT('Tagessumme')],['sun',rwT('Sonnenschein'),number(d.sun,1),'h',rwT('Sonnenscheindauer')],['gust',rwT('Windböen'),number(d.gust),'km/h',now?rwT('Aktuelle Böen'):rwT('Spitzenböen')]].map(([i,title,v,u,desc])=>'<div class="metric"><div class="label"><span class="iconbox">'+icon(i)+'</span>'+title+'</div><div class="value">'+v+' <small>'+u+'</small></div><div class="detail">'+desc+'</div></div>').join('');
$('#hours').innerHTML=(d.hours||[]).map(h=>'<div class="hour"><span>'+h.time+'</span>'+weatherIcon(h.code)+'<b>'+number(h.temp)+'°</b><small>'+icon('drop')+number(h.rain,1)+' mm</small></div>').join('')||'<span class="small">Keine Stundenwerte verfügbar.</span>'}
const renderOverview=render;
function renderInsight(data){
  const box=$('#weatherInsight'),title=$('#insightTitle'),copy=$('#insightText'),d=data||{};
  if(!box)return;
  if(!data){title.textContent='Wetterhinweis nicht verfügbar';copy.textContent='Für diesen Zeitpunkt liegen keine aktuellen Wetterwerte vor. Prüfe die Verbindung oder lade die Ansicht später erneut.';return}
  const now=selected===today,code=d.code,weatherLabel=label(code),hours=d.hours||[];
  if(now && data.currentAvailable === false){
    title.textContent='Hinweis zur Tagesprognose';
    copy.textContent='Die aktuellen Werte fehlen. Die Stundenvorschau hilft dir bei der Tourenplanung.';
    return;
  }
  if(!now){title.textContent='Wetterrückblick';copy.textContent='Der Archivdatensatz zeigt '+weatherLabel.toLowerCase()+', Temperaturen von '+number(d.min)+' bis '+number(d.max)+' °C und '+number(d.rain,1)+' mm Niederschlag.';return}
  const clock=new Date().getHours(),upcoming=hours.filter(h=>!now||Number(h.time.slice(0,2))>=clock+1);
  const rainy=code>=51&&code<80, foggy=code===45||code===48;
  const later=rainy?upcoming.find(h=>h.code<51&&!(h.code>=45&&h.code<=48))||upcoming.find(h=>h.code>=51):foggy?upcoming.find(h=>!(h.code>=45&&h.code<=48)):upcoming.find(h=>h.code>=51)||upcoming.find(h=>h.code<=2);
  const laterRain=later&&later.code>=51&&later.code<80;
  let headline='Gute Fahrt!',message='Die Bedingungen wirken ruhig. Prüfe vor dem Start noch einmal Wind und Regenradar.';
  if(foggy){headline='Vorsicht bei schlechter Sicht';message='Es ist '+weatherLabel.toLowerCase()+'. Schalte dein Licht ein und plane mehr Abstand ein.';if(laterRain)message+=' Später ist zusätzlich Regen möglich – eine Regenjacke gehört besser in die Tasche.'}
  else if(rainy){headline='Regen zum Start';message='Es regnet derzeit. Regenjacke und möglichst wasserdichte Schuhe halten dich trocken.';if(later&&later.code<51)message+=' Ab etwa '+later.time+' Uhr lässt der Regen voraussichtlich nach'+(later.code<=2?' und es wird freundlicher.':' – eine trockene Phase ist möglich.')+' Die Regenkleidung kannst du dann eventuell ausziehen.'}
  else if(laterRain){headline='Später wird es nass';message='Aktuell ist es '+weatherLabel.toLowerCase()+', aber gegen '+later.time+' Uhr ist Regen in der Prognose. Nimm Regenjacke und Überschuhe mit.'}
  else if(later&&foggy===false&&later.code>=95){headline='Gewitter möglich';message='Die Prognose zeigt später Gewitter. Plane eine Ausweichmöglichkeit ein und meide dann offene Flächen.'}
  else if(Number(d.gust)>=45){headline='Kräftige Böen';message='Es sind Böen bis etwa '+number(d.gust)+' km/h möglich. Eine winddichte Schicht hilft, besonders auf freien Strecken.'}
  else if(Number(d.min)<8){headline='Kühle Tour';message='Morgens kann es auf etwa '+number(d.min)+' °C abkühlen. Zieh dich in Schichten an, damit du später etwas ausziehen kannst.'}
  else if(Number(d.rain)>2){headline='Regen einplanen';message='Für den Tag sind rund '+number(d.rain,1)+' mm Niederschlag vorhergesagt. Eine leichte Regenjacke ist sinnvoll.'}
  else if(Number(d.max)>=20){headline='Gute Aussichten';message='Es wird mild bis warm. Nimm etwas zu trinken mit und packe eine leichte Schicht für die Rückfahrt ein.'}
  title.textContent=rwT(headline);copy.textContent=message;
  const symbol=rainy||laterRain?'☂':foggy?'〰':Number(d.gust)>=45?'↗':Number(d.min)<8?'❄':'☀';
  box.querySelector('.insightIcon').textContent=symbol;
}
render=function(data,status,source){renderOverview(data,status,source);renderInsight(data)};
async function load(){let id=++seq,now=selected===today,cacheKey='rw:'+key(place)+':'+selected,cached=read(cacheKey,null),demo=now&&key(place)===key(seeds[1]);render(cached?.data||(demo?sample:null),cached?'Gespeicherte Daten':demo?'Beispielansicht':'Lädt …',cached?'Quelle: Open-Meteo · '+cached.stamp:demo?'Beispieldaten · Live-Daten werden abgerufen.':'Wetterdaten werden abgerufen.');
  try {
    const recent = (parse(today) - parse(selected)) < 6 * 86400000;
    const forecast = 'https://api.open-meteo.com/v1/forecast';
    const endpoint = recent ? forecast : 'https://archive-api.open-meteo.com/v1/archive';
    const location = {latitude: place.lat, longitude: place.lon, timezone: place.tz || 'Europe/Berlin'};
    const daily = ['temperature_2m_max', 'temperature_2m_min', 'precipitation_sum', 'sunshine_duration',
      'wind_speed_10m_max', 'wind_gusts_10m_max', 'wind_direction_10m_dominant', 'weather_code'];
    const hourly = ['temperature_2m', 'precipitation', 'weather_code', 'wind_speed_10m', 'wind_gusts_10m'];
    if (recent) hourly.push('precipitation_probability');
    const params = new URLSearchParams({ ...location, daily: daily.join(','), hourly: hourly.join(','),
      ...(now ? {forecast_days: '1'} : {start_date: selected, end_date: selected}) });
    const [dayResult, currentResult] = await Promise.allSettled([
      json(endpoint + '?' + params),
      now ? json(forecast + '?' + new URLSearchParams({...location, forecast_days: '1', current: currentFields})) : null
    ]);
    if (id !== seq) return;

    const day = dayResult.value || {};
    const dayIndex = day.daily?.time?.indexOf(selected) ?? -1;
    const value = field => day.daily?.[field]?.[dayIndex];
    const h = day.hourly;
    const c = currentResult.value?.current;
    const current = c?.time?.startsWith(selected + 'T') && Number.isFinite(c.temperature_2m) ? c : null;
    const hours = (h?.time || []).flatMap((time, index) => time.startsWith(selected + 'T') ? [{
      time: time.slice(11, 16), temp: h.temperature_2m?.[index], rain: h.precipitation?.[index],
      prob: h.precipitation_probability?.[index], wind: h.wind_speed_10m?.[index],
      gust: h.wind_gusts_10m?.[index], code: h.weather_code?.[index]
    }] : []);
    const temperatures = hours.map(hour => hour.temp).filter(Number.isFinite);
    const mean = temperatures.length ? temperatures.reduce((sum, temp) => sum + temp, 0) / temperatures.length : null;
    if (!current && mean == null && !Number.isFinite(value('temperature_2m_max'))) throw Error('Keine Temperaturdaten');
    const data = {
      temp: current?.temperature_2m ?? mean, feels: current?.apparent_temperature, currentAvailable: Boolean(current),
      code: current?.weather_code ?? value('weather_code'), min: value('temperature_2m_min'),
      max: value('temperature_2m_max'), wind: current?.wind_speed_10m ?? value('wind_speed_10m_max'),
      dir: current?.wind_direction_10m ?? value('wind_direction_10m_dominant'),
      gust: current?.wind_gusts_10m ?? value('wind_gusts_10m_max'), rain: value('precipitation_sum'),
      sun: value('sunshine_duration') == null ? null : value('sunshine_duration') / 3600,
      hours: hours.filter(hour => ['06','08','10','12','14','16','18','20'].includes(hour.time.slice(0,2)))
    };
    const stamp = new Date().toLocaleString(rwLocale);
    if (!cached || !now || (current && dayIndex >= 0)) save(cacheKey, {stamp, data});
    render(data, now ? (current ? 'Aktuelles Wetter' : 'Tagesprognose') : 'Archivdaten',
      'Quelle: Open-Meteo · ' + (now ? (current ? 'Aktuelle Modellwerte' : 'Aktuelle Werte fehlen · Tagesmodell') : 'Historische Modelldaten'));
  } catch {
    if (id === seq) render(cached?.data||(demo?sample:null),cached?'Gespeicherte Daten':demo?'Beispieldaten':'Keine Daten',cached?'Open-Meteo · Gespeichert am '+cached.stamp:demo?'Beispieldaten für Freiburg · Open-Meteo ist zurzeit nicht erreichbar.':'Für diesen Tag sind derzeit keine Daten abrufbar.');
  }
}
function locationRow(p,removable){let row=document.createElement('div');row.className='location';let b=document.createElement('button');b.textContent=p.name;let s=document.createElement('small');s.textContent=[p.region,p.country].filter(Boolean).join(', ');b.append(s);b.onclick=()=>{selectPlace(p);placesDialog.close()};row.append(b);if(removable){let del=document.createElement('button');del.textContent='×';del.setAttribute('aria-label',p.name+' entfernen');del.onclick=()=>{places=places.filter(x=>key(x)!==key(p));save('rw-places',places);renderPlaceSelect();saved()};row.append(del)}return row}
function saved(){$('#saved').replaceChildren(...places.map(p=>locationRow(p,true)));if(!places.length)$('#saved').textContent=rwT('Noch keine Orte gespeichert.')}
const placeSelect = $('#placeSelect');
const placesDialog = $('#places');
function renderPlaceSelect() {
  const options = places.some(p => key(p) === key(place)) ? places : [place, ...places];
  placeSelect.replaceChildren(...options.map(p => new Option(p.name, key(p))), new Option('Orte verwalten …', 'manage'));
  placeSelect.value = key(place);
}
function selectPlace(nextPlace) {
  if (!places.some(p => key(p) === key(nextPlace))) places.push(nextPlace);
  place = nextPlace;
  save('rw-selected', key(place));
  save('rw-places', places);
  today = localDay(place);
  renderPlaceSelect();
  choose(today);
  document.dispatchEvent(new Event('radwetter:place'));
}
function openPlaces() {
  saved();
  $('#results').replaceChildren();
  $('#query').value = '';
  placesDialog.showModal();
}
let searchId = 0;
$$('[data-places]').forEach(button => button.onclick = openPlaces);
$('#close').onclick = () => placesDialog.close();
placesDialog.onclose = () => { searchId++; };
placeSelect.onchange = () => {
  if (placeSelect.value === 'manage') {
    placeSelect.value = key(place);
    openPlaces();
  } else {
    const nextPlace = places.find(p => key(p) === placeSelect.value);
    if (nextPlace) selectPlace(nextPlace);
  }
};
renderPlaceSelect();
$('#search').onsubmit=async e=>{e.preventDefault();let id=++searchId,q=$('#query').value.trim(),matches=seeds.filter(p=>p.name.toLowerCase().includes(q.toLowerCase()));$('#results').textContent='Suche läuft …';let failed=false;try{let r=await json('https://geocoding-api.open-meteo.com/v1/search?language='+encodeURIComponent(rwLocale.split('-')[0])+'&count=7&name='+encodeURIComponent(q));if(r.results?.length)matches=r.results.map(p=>({name:p.name,region:p.admin1,country:p.country,lat:p.latitude,lon:p.longitude,tz:p.timezone}))}catch{failed=true}if(id!==searchId)return;$('#results').replaceChildren(...matches.map(p=>locationRow(p,false)));if(!matches.length)$('#results').textContent=failed?'Ortssuche derzeit offline. Bitte später erneut versuchen.':rwT('Keine Orte gefunden.')};
const pages = [
  ['overview', 'nav [data-home]', 'Wetterübersicht'],
  ['forecast', '#forecastTab', 'Voraussichtlich'],
  ['observation', '#observationTab', 'Beobachtung'],
  ['radar', '#radarTab', 'Regenradar'],
];
const drawer = $('#navigationDrawer');
const openNavigation = $('#openNavigation');
openNavigation.onclick = () => {
  drawer.showModal();
  openNavigation.setAttribute('aria-expanded', 'true');
};
$('#closeNavigation').onclick = () => drawer.close();
drawer.addEventListener('close', () => {
  openNavigation.setAttribute('aria-expanded', String(drawer.open));
});
drawer.addEventListener('click', event => {
  if (event.target !== drawer) return;
  const {left, right, top, bottom} = drawer.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) drawer.close();
});
drawer.querySelector('nav').addEventListener('click', event => {
  if (event.target.closest('button')) drawer.close();
}, {capture:true});

function showPage(id) {
  for (const [section, selector, title] of pages) {
    const active = section === id;
    const tab = $(selector);
    $('#' + section).hidden = !active;
    tab.classList.toggle('active', active);
    if (active) {
      tab.setAttribute('aria-current', 'page');
      $('#pageTitle').textContent = rwT(title);
    } else {
      tab.removeAttribute('aria-current');
    }
  }
}
function openPage(section) {
  showPage(section);
  if (section === 'overview') {
    today = localDay(place);
    choose(today);
    return;
  }
  window.scrollTo({top:0, behavior:'instant'});
  document.dispatchEvent(new CustomEvent('radwetter:page', {detail:section}));
}
for (const [section, selector] of pages.slice(1)) {
  $(selector).addEventListener('click', () => openPage(section));
}
$$('[data-home]').forEach(button => button.onclick = event => {
  event.preventDefault();
  openPage('overview');
});
$('[data-archive]').onclick = () => {
  showPage('overview');
  $('#archive').scrollIntoView();
};
let swipeStart;
document.addEventListener('touchstart', event => {
  swipeStart = null;
  if (event.touches.length !== 1 || $('dialog[open]') ||
      !event.target.closest('main,#observation') ||
      event.target.closest('button,input,select,a,label,#hours,.compareTable')) return;
  const {clientX, clientY, identifier} = event.touches[0];
  if (clientX < 24 || clientX > window.innerWidth - 24) return;
  swipeStart = {clientX, clientY, identifier};
}, {passive:true});
document.addEventListener('touchcancel', () => { swipeStart = null; }, {passive:true});
document.addEventListener('touchend', event => {
  const start = swipeStart;
  swipeStart = null;
  if (!start || $('dialog[open]')) return;
  const finger = Array.from(event.changedTouches).find(touch => touch.identifier === start.identifier);
  if (!finger) return;
  const horizontal = finger.clientX - start.clientX;
  const vertical = finger.clientY - start.clientY;
  if (Math.abs(horizontal) < 70 || Math.abs(horizontal) < Math.abs(vertical) * 1.5) return;
  const active = pages.findIndex(([,selector]) => $(selector).getAttribute('aria-current') === 'page');
  const direction = document.documentElement.dir === 'rtl' ? -1 : 1;
  const next = pages[active - Math.sign(horizontal) * direction];
  if (next) {
    if (event.cancelable) event.preventDefault();
    openPage(next[0]);
  }
}, {passive:false});
showPage('overview');
calendar();
load();
