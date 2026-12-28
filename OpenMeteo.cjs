// Adapter for MMM-OneCallWeather's metric One Call data model.
function icon(code,day=true) {
  const n=code===0?'01':code===1?'02':code===2?'03':code===3?'04':code<50?'50':
    code>=95?'11':(code>=71&&code<=77)||code>=85?'13':code>=80?'09':'10'
  return [{icon:n+(day?'d':'n')}]
}
let cache,expires=0,pending
module.exports=async function weather({latitude,longitude}) {
  const common='temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,is_day,rain,snowfall'
  const params=new URLSearchParams({latitude,longitude,current:common,hourly:common,
    daily:'weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,sunrise,sunset,wind_speed_10m_max,wind_direction_10m_dominant,rain_sum,snowfall_sum',
    timezone:'auto',timeformat:'unixtime',wind_speed_unit:'ms',forecast_days:8})
  const url='https://api.open-meteo.com/v1/forecast?'+params
  if(cache&&expires>Date.now())return cache
  if(pending)return pending
  pending=fetch(url,{signal:AbortSignal.timeout(20000)}).then(async r=>{
    if(!r.ok)throw Error('Open-Meteo '+r.status)
    const {daily:d,current:c,hourly:h,utc_offset_seconds:timezone_offset}=await r.json()
    const current={dt:c.time,temp:c.temperature_2m,feels_like:c.apparent_temperature,humidity:c.relative_humidity_2m,
      sunrise:d.sunrise[0],sunset:d.sunset[0],wind_speed:c.wind_speed_10m,wind_deg:c.wind_direction_10m,weather:icon(c.weather_code,c.is_day)}
    const hourly=h.time.map((dt,i)=>({dt,temp:h.temperature_2m[i],feels_like:{day:h.apparent_temperature[i]},humidity:h.relative_humidity_2m[i],
      wind_speed:h.wind_speed_10m[i],wind_deg:h.wind_direction_10m[i],weather:icon(h.weather_code[i],h.is_day[i]),
      rain:{'1h':h.rain[i]},snow:{'1h':h.snowfall[i]*10}})).filter(x=>x.dt>=c.time).slice(0,48)
    const daily=d.time.map((dt,i)=>({dt:dt+43200,temp:{max:d.temperature_2m_max[i],min:d.temperature_2m_min[i]},
      feels_like:{day:d.apparent_temperature_max[i]},sunrise:d.sunrise[i],sunset:d.sunset[i],wind_speed:d.wind_speed_10m_max[i],
      wind_deg:d.wind_direction_10m_dominant[i],weather:icon(d.weather_code[i]),rain:d.rain_sum[i],snow:d.snowfall_sum[i]*10}))
    expires=Date.now()+540000
    return cache={current,hourly,daily,timezone_offset}
  }).finally(()=>{pending=null})
  return pending
}
