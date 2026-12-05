let comparisonRequest=0;
const dailyFields=['temperature_2m_min','temperature_2m_max','precipitation_sum','wind_speed_10m_max','wind_gusts_10m_max'];

function comparisonDates(day,first,last){
  const suffix=day.slice(4),dates=[];
  for(let year=Number(last.slice(0,4));year>=Number(first.slice(0,4));year--){
    const date=year+suffix;
    if(date>=first && date<=last && iso(parse(date))===date) dates.push(date);
  }
  return dates;
}

async function comparisonValues(location,date,localToday){
  const cacheKey='rw-year:'+key(location)+':'+date;
  const recent=(parse(localToday)-parse(date))<6*86400000;
  const cached=read(cacheKey,null);
  if(cached && (!recent || Date.now()-cached.updated<3600000)) return cached.values;
  const params=new URLSearchParams({latitude:location.lat,longitude:location.lon,timezone:'auto',start_date:date,end_date:date,daily:dailyFields.join(',')});
  try{
    const base=recent?'https://api.open-meteo.com/v1/forecast':'https://archive-api.open-meteo.com/v1/archive';
    const {daily}=await json(base+'?'+params);
    if(daily?.time?.[0]!==date) return null;
    const values=dailyFields.map(field=>daily[field]?.[0]??null);
    if(!values.some(Number.isFinite)) return null;
    save(cacheKey,{updated:Date.now(),values});
    return values;
  }catch(error){
    if(cached && !recent) return cached.values;
    throw error;
  }
}

async function loadComparison(){
  const request=++comparisonRequest,location=place,localToday=today;
  const dates=comparisonDates(selected,earliest(),localToday);
  $('#compareTitle').textContent=fmtDate(selected,{day:'numeric',month:'long'})+' · '+location.name;
  const body=$('#compareBody');
  body.replaceChildren();
  const rows=dates.map(date=>{
    const row=body.insertRow(),year=document.createElement('th');
    year.scope='row';year.textContent=date.slice(0,4);
    if(date===selected) row.className='picked';
    if(date===localToday){
      const note=document.createElement('small');note.textContent=rwT('Prognose');year.append(note);
    }
    row.append(year);
    const cell=row.insertCell();cell.colSpan=4;cell.textContent='Lädt …';
    return row;
  });
  let nextIndex=0,failed=0,available=0;
  $('#compareRetry').hidden=true;
  $('#compareStatus').textContent='Jahreswerte werden geladen …';
  async function worker(){
    while(request===comparisonRequest && nextIndex<dates.length){
      const index=nextIndex++,row=rows[index];
      try{
        const values=await comparisonValues(location,dates[index],localToday);
        if(request!==comparisonRequest)return;
        if(!values){row.cells[1].textContent=rwT('Keine Daten');continue}
        available++;row.deleteCell(1);
        const [min,max,rain,wind,gust]=values;
        for(const value of [number(min)+' / '+number(max),number(rain,1),number(wind),number(gust)])row.insertCell().textContent=value;
      }catch{
        if(request!==comparisonRequest)return;
        failed++;row.cells[1].textContent='Abruf fehlgeschlagen';
      }
    }
  }
  await Promise.all([worker(),worker(),worker()]);
  if(request!==comparisonRequest)return;
  $('#compareStatus').textContent='Open-Meteo · Daten für '+available+' von '+dates.length+' Jahren verfügbar.';
  $('#compareRetry').hidden=failed===0;
}

function setCompareMode(enabled){
  $('#comparison').hidden=!enabled;
  $('#singleMode').setAttribute('aria-pressed',String(!enabled));
  $('#compareMode').setAttribute('aria-pressed',String(enabled));
  $('#archiveHint').textContent=enabled?rwT('Wähle einen Kalendertag für den Vergleich der letzten zehn Jahre.'):rwT('Wähle einen Tag für die Wetterübersicht.');
  if(enabled){loadComparison();$('#comparison').scrollIntoView()}else comparisonRequest++;
}
$('#singleMode').onclick=()=>setCompareMode(false);
$('#compareMode').onclick=()=>setCompareMode(true);
$('#compareRetry').onclick=loadComparison;
